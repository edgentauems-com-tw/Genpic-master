"""Thin, deterministic wrapper around the vendored ppt-master skill.

Everything here shells out to the official scripts. The skill directory is
treated as immutable: `attribution_guard.py` exits with code 78 when any of its
gate files, `LICENSE`, or `SKILL.md` metadata are modified.
"""

from __future__ import annotations

import base64
import json
import logging
import re
import shutil
import subprocess
import sys
import threading
import uuid
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import unquote

from . import config

logger = logging.getLogger("ppt-master-service")

SAFE_NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$")
IMAGE_SUFFIXES = frozenset({".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"})
SOURCE_SUFFIXES = frozenset(
    {
        ".pdf", ".docx", ".doc", ".odt", ".rtf", ".pptx", ".txt", ".md",
        ".html", ".htm", ".epub", ".ipynb", ".xlsx", ".xlsm", ".csv",
    }
)
TEMPLATE_KINDS = {
    "brand": "brands",
    "style": "styles",
    "layout": "layouts",
    "deck": "decks",
}
CHECK_REPORTS = {
    "early": "svg_quality_early_report.json",
    "final": "svg_quality_report.json",
}
MOTIONS = frozenset({"entrance", "transition"})
SOURCE_IMAGE_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}
# Smaller images are bullets, icons and rules rather than pictures worth a slide.
SOURCE_IMAGE_MIN_SIDE = 200
SOURCE_IMAGE_LIMIT = 24
MARKDOWN_IMAGE = re.compile(r"!\[([^\]]*)\]\(<?([^)>\s]+)>?(?:\s+\"[^\"]*\")?\)")
PUBLISHED_PPTX = re.compile(r"^\[PPTX\] (.+\.pptx)$", re.M)

_MANIFEST_LOCK = threading.Lock()


class SkillError(RuntimeError):
    """A ppt-master script failed or was used incorrectly."""

    def __init__(self, message: str, *, stdout: str = "", stderr: str = "", code: int = 0):
        super().__init__(message)
        self.stdout = stdout
        self.stderr = stderr
        self.code = code


@dataclass(frozen=True)
class CommandResult:
    code: int
    stdout: str
    stderr: str


def _safe_name(name: str, allowed_suffixes: frozenset[str] | None = None) -> str:
    candidate = Path(name).name
    if not SAFE_NAME.match(candidate):
        raise SkillError(f"unsafe file name: {name!r}")
    if allowed_suffixes is not None and Path(candidate).suffix.lower() not in allowed_suffixes:
        raise SkillError(f"unsupported file extension: {name!r}")
    return candidate


def run_script(script: str, args: list[str], *, timeout: int | None = None) -> CommandResult:
    """Run one skill script from the skill directory."""
    script_path = config.SKILL_DIR / "scripts" / script
    if not script_path.is_file():
        raise SkillError(f"skill script not found: {script}")

    completed = subprocess.run(
        [sys.executable, str(script_path), *args],
        cwd=str(config.SKILL_DIR),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout or config.COMMAND_TIMEOUT,
    )
    return CommandResult(completed.returncode, completed.stdout, completed.stderr)


def check_integrity() -> CommandResult:
    """Run the upstream attribution guard. Exit code 78 means the skill was modified."""
    return run_script("attribution_guard.py", [], timeout=120)


def deck_root(deck_id: str) -> Path:
    return config.WORKDIR / _safe_name(deck_id)


def project_path(deck_id: str) -> Path:
    """Resolve the dated project directory created by project_manager.py init."""
    root = deck_root(deck_id)
    if not root.is_dir():
        raise SkillError(f"deck not found: {deck_id}")
    children = sorted(child for child in root.iterdir() if child.is_dir())
    if not children:
        raise SkillError(f"deck project directory missing: {deck_id}")
    return children[0]


def create_deck(*, name: str = "pixora_deck", canvas_format: str | None = None) -> dict:
    """Create a quick-generate project and return its identifiers."""
    deck_id = uuid.uuid4().hex
    root = deck_root(deck_id)
    root.mkdir(parents=True, exist_ok=False)

    project_name = re.sub(r"[^A-Za-z0-9_-]+", "_", name).strip("_") or "pixora_deck"
    result = run_script(
        "project_manager.py",
        [
            "init",
            project_name[:60],
            "--format",
            canvas_format or config.CANVAS_FORMAT,
            "--quick-generate",
            "--dir",
            str(root),
        ],
    )
    if result.code != 0:
        shutil.rmtree(root, ignore_errors=True)
        raise SkillError(
            "project_manager.py init failed",
            stdout=result.stdout,
            stderr=result.stderr,
            code=result.code,
        )

    project = project_path(deck_id)
    (project / "images").mkdir(exist_ok=True)
    return {"deckId": deck_id, "projectName": project.name}


def delete_deck(deck_id: str) -> None:
    shutil.rmtree(deck_root(deck_id), ignore_errors=True)


def write_slide(deck_id: str, name: str, content: str) -> Path:
    file_name = _safe_name(name, frozenset({".svg"}))
    target = project_path(deck_id) / "svg_output" / file_name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")
    return target


def list_slides(deck_id: str) -> list[str]:
    slides = project_path(deck_id) / "svg_output"
    return sorted(item.name for item in slides.glob("*.svg"))


def delete_slide(deck_id: str, name: str) -> None:
    file_name = _safe_name(name, frozenset({".svg"}))
    (project_path(deck_id) / "svg_output" / file_name).unlink(missing_ok=True)


def _record_image_source(images: Path, file_name: str, credit: str | None, source_url: str | None) -> None:
    """Keep images/image_sources.json in step with the image files.

    A credited entry makes the quality gate require visible text naming the
    credit on every slide that uses the image (image-searcher.md §7).
    """
    manifest = images / "image_sources.json"
    with _MANIFEST_LOCK:
        items = []
        if manifest.is_file():
            items = json.loads(manifest.read_text(encoding="utf-8")).get("items") or []
        items = [item for item in items if item.get("filename") != file_name]
        if credit:
            items.append({
                "filename": file_name,
                "provider": "web",
                "source_url": source_url or "",
                "license_tier": "attribution-required",
                "attribution_required": True,
                "license_name": "Source credit",
                "author": credit,
                "attribution_text": f"圖片來源：{credit}",
            })
        if items or manifest.is_file():
            manifest.write_text(json.dumps({"items": items}, ensure_ascii=False, indent=2), encoding="utf-8")


def write_image(
    deck_id: str, name: str, payload: bytes, *, credit: str | None = None, source_url: str | None = None,
) -> Path:
    file_name = _safe_name(name, IMAGE_SUFFIXES)
    target = project_path(deck_id) / "images" / file_name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(payload)
    _record_image_source(target.parent, file_name, credit, source_url)
    return target


STAMP_ERROR = re.compile(r"^Error: .*?([^/\\]+\.svg): \1: (.+)$")


def _stamp_native_fallbacks(project: Path) -> dict[str, list[str]]:
    """Bind chart/table JSON to the artwork currently in svg_output/.

    An invalid marker leaves only its own slide unstamped. The checker then
    reports that slide only as "requires data-pptx-fallback-sha256", so the
    stamper's own reason is returned per file for the report to lead with.
    """
    result = run_script(
        "stamp_native_fallbacks.py", [str(project / "svg_output"), "--write"]
    )
    errors: dict[str, list[str]] = {}
    if result.code != 0:
        logger.warning(
            "stamp_native_fallbacks.py exit=%s stderr=%s",
            result.code,
            result.stderr.strip()[-2000:],
        )
        for line in result.stderr.splitlines():
            match = STAMP_ERROR.match(line.strip())
            if match:
                errors.setdefault(match.group(1), []).append(match.group(2))
    return errors


def _blocking_project_issues(report: dict) -> list[str]:
    """Flatten the report's per-category project issues to blocking messages."""
    return [
        issue["message"]
        for issues in (report.get("project_issues") or {}).values()
        for issue in issues
        if issue["severity"] == "error"
    ]


NATIVE_EXPORT_BLOCKER = "(blocks --native-charts-and-tables export)"


def check_deck(deck_id: str, *, stage: str = "final", canvas_format: str | None = None) -> dict:
    """Run the quality gate and return its structured report.

    `early` checks the pages written so far without whole-deck rules, so
    systematic problems surface before the rest of the deck repeats them.
    Errors block the export; warnings are advisory and never block. The
    checker reports chart/table details missing from marker metadata as
    warnings, but export_deck always uses --native-charts-and-tables, which
    refuses them, so they are errors here.
    """
    if stage not in CHECK_REPORTS:
        raise SkillError(f"unknown check stage: {stage!r}")
    project = project_path(deck_id)
    stamp_errors = _stamp_native_fallbacks(project)
    result = run_script(
        "svg_quality_checker.py",
        [
            str(project),
            "--quick-generate",
            "--canonical-authoring",
            "--format",
            canvas_format or config.CANVAS_FORMAT,
            "--stage",
            stage,
            "--json",
        ],
    )

    report_path = project / "validation" / CHECK_REPORTS[stage]
    if not report_path.is_file():
        raise SkillError(
            "svg_quality_checker.py produced no report",
            stdout=result.stdout,
            stderr=result.stderr,
            code=result.code,
        )

    report = json.loads(report_path.read_text(encoding="utf-8"))
    files = []
    native_blocked = False
    for entry in report.get("files") or []:
        warnings = list(entry.get("warnings") or [])
        blockers = [warning for warning in warnings if NATIVE_EXPORT_BLOCKER in warning]
        native_blocked = native_blocked or bool(blockers)
        files.append({
            "file": entry.get("file"),
            "passed": bool(entry.get("passed")) and not blockers,
            "errors": [
                *stamp_errors.get(entry.get("file"), []),
                *(entry.get("errors") or []),
                *blockers,
            ],
            "warnings": [warning for warning in warnings if NATIVE_EXPORT_BLOCKER not in warning],
        })
    return {
        "passed": result.code == 0 and not native_blocked,
        "exitCode": result.code,
        "files": files,
        "projectIssues": _blocking_project_issues(report),
        "summary": report.get("summary") or {},
    }


def _script_failure(message: str, result: CommandResult) -> SkillError:
    return SkillError(message, stdout=result.stdout, stderr=result.stderr, code=result.code)


def export_deck(deck_id: str, *, motion: str) -> bytes:
    """Verify and publish svg_output/ as a native PPTX, returning its bytes.

    Follows the Quick Mode delivery path: `quick-verify` runs the final gate,
    a draft export with native charts and tables, the LibreOffice preview and
    the delivery check; `--publish-draft` then promotes that exact draft.
    `entrance` scaffolds conservative fade-in builds; `transition` keeps
    page transitions only, as upstream recommends for dense reading decks.
    """
    if motion not in MOTIONS:
        raise SkillError(f"unknown motion: {motion!r}")
    project = project_path(deck_id)
    if motion == "entrance":
        scaffold = run_script("animation_config.py", ["scaffold", str(project), "--auto-plan"])
        if scaffold.code != 0:
            raise _script_failure("animation_config.py scaffold failed", scaffold)
        motion_flags = ["--with-animations"]
    else:
        motion_flags = ["-a", "none"]

    verify = run_script(
        "project_manager.py",
        ["quick-verify", str(project), "--native-charts-and-tables", "--no-notes", *motion_flags, "--json"],
    )
    try:
        receipt = json.loads(verify.stdout)
    except json.JSONDecodeError as error:
        raise _script_failure("quick-verify returned no receipt", verify) from error
    if receipt.get("status") != "passed":
        raise _script_failure(
            f"quick-verify failed at {receipt.get('failed_step')}: {receipt.get('error')}", verify
        )

    published = run_script("svg_to_pptx.py", [str(project), "--publish-draft"])
    match = PUBLISHED_PPTX.search(published.stdout)
    if published.code != 0 or not match:
        raise _script_failure("svg_to_pptx.py --publish-draft failed", published)
    return Path(match.group(1)).read_bytes()


def _collect_source_images(markdown: str, output: Path) -> tuple[str, list[dict]]:
    """Give each extracted picture a stable name the outline can choose.

    References to decorative or unsupported assets keep only their alt text,
    so the outline never sees an image it cannot place.
    """
    from PIL import Image

    root = output.parent.resolve()
    images: list[dict] = []
    names: dict[Path, str | None] = {}

    def keep(path: Path) -> str | None:
        content_type = SOURCE_IMAGE_TYPES.get(path.suffix.lower())
        if content_type is None or len(images) >= SOURCE_IMAGE_LIMIT:
            return None
        with Image.open(path) as picture:
            width, height = picture.size
        if min(width, height) < SOURCE_IMAGE_MIN_SIDE:
            return None
        name = f"source-{len(images) + 1:02d}{path.suffix.lower()}"
        images.append({
            "name": name,
            "contentType": content_type,
            "width": width,
            "height": height,
            "data": base64.b64encode(path.read_bytes()).decode("ascii"),
        })
        return name

    def replace(match: re.Match) -> str:
        alt, target = match.group(1), unquote(match.group(2))
        if re.match(r"^[a-z][a-z0-9+.-]*:", target, re.I):
            return match.group(0)
        path = (root / target).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            return alt
        if path not in names:
            names[path] = keep(path)
        name = names[path]
        return f"![{alt}]({name})" if name else alt

    return MARKDOWN_IMAGE.sub(replace, markdown), images


def convert_source(name: str, payload: bytes) -> dict:
    """Convert an uploaded document into Markdown plus its embedded pictures."""
    file_name = _safe_name(name, SOURCE_SUFFIXES)
    staging = config.WORKDIR / "sources" / uuid.uuid4().hex
    staging.mkdir(parents=True, exist_ok=True)
    try:
        source = staging / file_name
        source.write_bytes(payload)
        output = staging / f"{source.stem}.md"
        result = run_script("source_to_md.py", [str(source), "-o", str(output)])
        if not output.is_file():
            raise SkillError(
                "source_to_md.py produced no Markdown",
                stdout=result.stdout,
                stderr=result.stderr,
                code=result.code,
            )
        markdown, images = _collect_source_images(output.read_text(encoding="utf-8", errors="replace"), output)
        return {"markdown": markdown, "images": images}
    finally:
        shutil.rmtree(staging, ignore_errors=True)


def read_catalog() -> dict:
    """Read the sanctioned template discovery indexes.

    Each index is a JSON object keyed by template id; it is the only supported
    discovery source, so the template directories are never scanned.
    """
    catalog: dict[str, list] = {}
    for kind, directory in TEMPLATE_KINDS.items():
        index_path = config.SKILL_DIR / "templates" / directory / f"{directory}_index.json"
        if not index_path.is_file():
            catalog[kind] = []
            continue
        data = json.loads(index_path.read_text(encoding="utf-8"))
        catalog[kind] = [
            {"id": template_id, "kind": kind, **(entry if isinstance(entry, dict) else {})}
            for template_id, entry in sorted(data.items())
        ]
    return catalog


def read_template_spec(kind: str, template_id: str) -> str:
    """Return a template's design_spec.md, which is prompt text for the model."""
    directory = TEMPLATE_KINDS.get(kind)
    if directory is None:
        raise SkillError(f"unknown template kind: {kind!r}")
    spec = (
        config.SKILL_DIR
        / "templates"
        / directory
        / _safe_name(template_id)
        / "templates"
        / "design_spec.md"
    )
    if not spec.is_file():
        raise SkillError(f"template spec not found: {kind}/{template_id}")
    return spec.read_text(encoding="utf-8")


def installed_fonts() -> list[str]:
    """List font families available to the exporter inside this container."""
    try:
        completed = subprocess.run(
            ["fc-list", "--format", "%{family[0]}\\n"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=60,
        )
    except (OSError, subprocess.SubprocessError):
        return []
    if completed.returncode != 0:
        return []
    return sorted({line.strip() for line in completed.stdout.splitlines() if line.strip()})
