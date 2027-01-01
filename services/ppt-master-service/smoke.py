"""Zero-AI smoke test for the ppt-master pipeline.

Mirrors the upstream script-only check: author a minimal SVG roster, run the
quality gate, export a deck, and assert the package contains native slide XML.
Run inside the container image after a build.
"""

from __future__ import annotations

import sys
import zipfile
from io import BytesIO

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.opc.constants import CONTENT_TYPE as CT

from app import deck_template, skill

COVER_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" lang="en-US" data-pptx-page-role="cover">
  <rect x="0" y="0" width="1280" height="720" fill="#FFFFFF"/>
  <g id="cover-title" data-pptx-bounds="96 260 1088 140">
    <text x="96" y="330" font-family="DejaVu Sans, sans-serif" font-size="56" font-weight="700" fill="#1E293B">Pixora Smoke Deck</text>
    <text x="96" y="390" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#475569">Headless pipeline verification</text>
  </g>
</svg>
"""

CONTENT_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" lang="en-US" data-pptx-page-role="content">
  <rect x="0" y="0" width="1280" height="720" fill="#FFFFFF"/>
  <g id="content-heading" data-pptx-bounds="96 88 1088 72">
    <text x="96" y="140" font-family="DejaVu Sans, sans-serif" font-size="40" font-weight="700" fill="#1E293B">Deterministic export</text>
  </g>
  <g id="content-points" data-pptx-bounds="96 216 1088 240">
    <text x="96" y="260" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#475569">Quality gate runs before every export.</text>
    <text x="96" y="316" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#475569">Shapes stay natively editable in PowerPoint.</text>
    <text x="96" y="372" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#475569">No agent participates in this run.</text>
  </g>
</svg>
"""

CHART_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" lang="en-US" data-pptx-page-role="content">
  <rect x="0" y="0" width="1280" height="720" fill="#FFFFFF"/>
  <g id="chart-heading" data-pptx-bounds="96 88 1088 72">
    <text x="96" y="140" font-family="DejaVu Sans, sans-serif" font-size="40" font-weight="700" fill="#1E293B">Chart marker</text>
  </g>
  <g id="smoke-chart" data-pptx-replace-with="chart" data-pptx-bounds="96 216 480 320">
    <metadata type="application/json">{{"name":"smoke-chart","type":"column","categories":["Q1","Q2"],"series":[{{"name":"Cloud","values":[10,20]}}]{legend}}}</metadata>
    <rect x="140" y="380" width="120" height="100" fill="#2F6FEB"/>
    <rect x="340" y="280" width="120" height="200" fill="#2F6FEB"/>
    <text x="180" y="516" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#475569">Q1</text>
    <text x="380" y="516" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#475569">Q2</text>
  </g>
</svg>
"""


PHOTO_SVG = """<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1280 720" lang="en-US" data-pptx-page-role="content">
  <rect x="0" y="0" width="1280" height="720" fill="#FFFFFF"/>
  <g id="photo-heading" data-pptx-bounds="96 88 1088 72">
    <text x="96" y="140" font-family="DejaVu Sans, sans-serif" font-size="40" font-weight="700" fill="#1E293B">Sourced photo</text>
  </g>
  <g id="photo-picture" data-pptx-bounds="96 200 640 360">
    <image href="../images/photo.png" x="96" y="200" width="640" height="360" preserveAspectRatio="xMidYMid slice"/>
  </g>
  {credit}
</svg>
"""

PHOTO_CREDIT = """<g id="photo-credit" data-pptx-bounds="96 580 640 32">
    <text x="96" y="604" font-family="DejaVu Sans, sans-serif" font-size="16" fill="#475569">Source: example.com</text>
  </g>"""


def png(width: int, height: int) -> bytes:
    from PIL import Image

    buffer = BytesIO()
    Image.new("RGB", (width, height), (47, 111, 235)).save(buffer, "PNG")
    return buffer.getvalue()


def pptx_with_picture() -> bytes:
    source = Presentation()
    slide = source.slides.add_slide(source.slide_layouts[5])
    slide.shapes.title.text = "Embedded picture"
    slide.shapes.add_picture(BytesIO(png(640, 400)), 0, 1500000)
    buffer = BytesIO()
    source.save(buffer)
    return buffer.getvalue()


def main() -> int:
    integrity = skill.check_integrity()
    if integrity.code != 0:
        print(f"[FAIL] attribution guard exit={integrity.code}\n{integrity.stdout}{integrity.stderr}")
        return 1
    print("[OK] attribution guard passed")

    converted = skill.convert_source(
        "pixora_smoke.txt",
        b"Pixora source conversion smoke test",
    )
    if converted["markdown"].strip() != "Pixora source conversion smoke test" or converted["images"]:
        print(f"[FAIL] source conversion returned unexpected output: {converted!r}")
        return 1
    with_picture = skill.convert_source("pixora_smoke.pptx", pptx_with_picture())
    names = [image["name"] for image in with_picture["images"]]
    if names != ["source-01.png"] or "](source-01.png)" not in with_picture["markdown"]:
        print(f"[FAIL] embedded picture was not kept: {names} {with_picture['markdown']!r}")
        return 1
    print("[OK] source conversion kept the embedded picture")

    deck = skill.create_deck(name="pixora_smoke")
    deck_id = deck["deckId"]
    print(f"[OK] deck created: {deck_id} ({deck['projectName']})")

    try:
        skill.write_slide(deck_id, "01_cover.svg", COVER_SVG)
        skill.write_slide(deck_id, "02_content.svg", CONTENT_SVG)
        if not skill.check_deck(deck_id, stage="early")["passed"]:
            print("[FAIL] early gate rejected the first pages")
            return 1
        print("[OK] early gate passed")
        skill.write_slide(deck_id, "03_chart.svg", CHART_SVG.format(legend=',"show_legend":true'))
        report = skill.check_deck(deck_id, stage="early")
        chart_errors = next(entry["errors"] for entry in report["files"] if entry["file"] == "03_chart.svg")
        if report["passed"] or not any(skill.NATIVE_EXPORT_BLOCKER in error for error in chart_errors):
            print(f"[FAIL] an unprojected chart legend passed the gate: {report}")
            return 1
        print("[OK] quality gate rejects chart details native export would refuse")
        skill.write_slide(deck_id, "03_chart.svg", CHART_SVG.format(legend=""))
        skill.write_image(deck_id, "photo.png", png(1280, 720), credit="example.com", source_url="https://example.com/")
        skill.write_slide(deck_id, "04_photo.svg", PHOTO_SVG.format(credit=""))

        report = skill.check_deck(deck_id)
        photo_errors = next(entry["errors"] for entry in report["files"] if entry["file"] == "04_photo.svg")
        if report["passed"] or not any("example.com" in error for error in photo_errors):
            print(f"[FAIL] an uncredited sourced photo passed the gate: {report}")
            return 1
        print("[OK] quality gate requires the photo credit")
        skill.write_slide(deck_id, "04_photo.svg", PHOTO_SVG.format(credit=PHOTO_CREDIT))

        report = skill.check_deck(deck_id)
        if not report["passed"]:
            print(f"[FAIL] quality gate rejected the roster: {report}")
            return 1
        print(f"[OK] quality gate passed for {len(report['files'])} slide(s)")

        try:
            payload = skill.export_deck(deck_id, motion="entrance")
        except skill.SkillError as error:
            print(
                f"[FAIL] export failed with exit={error.code}\n"
                f"{error}\nstdout:\n{error.stdout}\nstderr:\n{error.stderr}"
            )
            return 1
        with zipfile.ZipFile(BytesIO(payload)) as archive:
            names = set(archive.namelist())
            slide_xml = archive.read("ppt/slides/slide1.xml").decode("utf-8")
            content_xml = archive.read("ppt/slides/slide2.xml").decode("utf-8")
        if not any(name.startswith("ppt/charts/chart") for name in names):
            print("[FAIL] the chart marker was not exported as a native chart")
            return 1
        if "<p:timing" not in content_xml:
            print("[FAIL] the content slide carries no entrance animation")
            return 1
        print("[OK] native chart and entrance animation exported")
        root = skill.deck_root(deck_id)
        template = Presentation()
        standard = BytesIO()
        template.save(standard)
        try:
            deck_template.prepare(root, standard.getvalue(), saved=False)
        except deck_template.TemplateError as error:
            assert "16:9" in str(error)
        else:
            raise AssertionError("accepted a 4:3 template")
        template.slide_width = 12192000
        template.slide_layouts[1].name = "Company content"
        template.slide_layouts[1].placeholders[0].top = 3000000
        template.slide_layouts[1].placeholders[1].height = 10000
        fill = template.slide_master.background.fill
        fill.solid()
        fill.fore_color.rgb = RGBColor(242, 244, 255)
        cover = template.slides.add_slide(template.slide_layouts[0])
        cover.shapes.title.text = "Excluded sample"
        cover.background.fill.solid()
        cover.background.fill.fore_color.rgb = RGBColor(20, 30, 40)
        template.slides.add_slide(template.slide_layouts[1])
        sample = BytesIO()
        template.save(sample)
        potx = BytesIO()
        with zipfile.ZipFile(sample) as source, zipfile.ZipFile(potx, "w") as target:
            for name in source.namelist():
                data = source.read(name)
                if name == "[Content_Types].xml":
                    data = data.replace(CT.PML_PRESENTATION_MAIN.encode(), CT.PML_TEMPLATE_MAIN.encode())
                target.writestr(name, data)
        profile = deck_template.prepare(root, potx.getvalue(), saved=False)
        assert profile["backgrounds"]["cover"] == "#141E28"
        assert profile["backgrounds"]["content"] == "#F2F4FF"
        bundle = deck_template.export_bundle(root, payload, ["cover", "content", "content", "content"], {
            "cover": {"1E293B": "FFFFFF"}, "content": {"1E293B": "902080"},
        })
        with zipfile.ZipFile(BytesIO(bundle)) as archive:
            assert archive.read("preview-4.jpg").startswith(b"\xff\xd8")
            assert not Presentation(BytesIO(archive.read("template.pptx"))).slides
            styled = Presentation(BytesIO(archive.read("presentation.pptx")))
            assert len(styled.slides) == 4
            assert styled.slides[1].slide_layout.name == "Company content"
            assert "FFFFFF" in styled.slides[0]._element.xml
            assert "902080" in styled.slides[1]._element.xml
            assert styled.slides[1].shapes[0].top < 3000000
            assert "Pixora Smoke Deck" in styled.slides[0]._element.xml
            assert "Excluded sample" not in styled.slides[0]._element.xml
            assert "<p:timing" in styled.slides[1]._element.xml
            assert any(shape.has_chart for shape in styled.slides[2].shapes)
        print("[OK] imported template, native content and slide previews")
    finally:
        skill.delete_deck(deck_id)

    expected = {
        "ppt/slides/slide1.xml",
        "ppt/slides/slide2.xml",
        "ppt/slides/slide3.xml",
        "ppt/presentation.xml",
    }
    missing = expected - names
    if missing:
        print(f"[FAIL] exported package is missing parts: {sorted(missing)}")
        return 1
    if "Pixora Smoke Deck" not in slide_xml:
        print("[FAIL] slide1.xml does not contain the authored text")
        return 1
    if "<p:sp>" not in slide_xml:
        print("[FAIL] slide1.xml contains no native shapes")
        return 1

    print(f"[OK] exported {len(payload)} bytes with native shapes")
    print("[PASS] ppt-master pipeline smoke test succeeded")
    return 0


if __name__ == "__main__":
    sys.exit(main())
