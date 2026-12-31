"""Import visual parts only. Sample slide text and relationships never enter the deck."""

from __future__ import annotations

import re
import subprocess
from copy import deepcopy
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from lxml import etree
from pptx import Presentation
from pptx.enum.shapes import PP_PLACEHOLDER
from pptx.opc.constants import CONTENT_TYPE as CT, RELATIONSHIP_TYPE as RT
from pptx.opc.packuri import PackURI
from pptx.oxml.ns import qn
from pptx.package import Package

ROLES = ("cover", "content", "section", "ending")
HEX = re.compile(r"[0-9a-fA-F]{6}")


class TemplateError(ValueError):
    pass


def _theme(master):
    return master.part.part_related_by(RT.THEME)


def _copy_visuals(source, target, owner):
    """Rebind embedded artwork to fresh local image parts, never copy arbitrary rels."""
    tree = deepcopy(source)
    for node in list(tree.iter()):
        if node.tag in {qn(tag) for tag in (
            "p:graphicFrame", "p:oleObj", "p:control", "p:extLst", "a:extLst",
            "a:hlinkClick", "a:hlinkMouseOver", "a:videoFile", "a:audioFile",
        )}:
            node.getparent().remove(node)
            continue
        for key in list(node.attrib):
            if not key.startswith("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"):
                continue
            rid = node.attrib.pop(key)
            if not rid or node.tag != qn("a:blip") or key != qn("r:embed"):
                continue
            rel = owner.part.rels[rid]
            if rel.is_external or rel.reltype != RT.IMAGE:
                raise TemplateError("範本圖片必須內嵌在 PowerPoint 檔案中")
            _, new_id = target.part.get_or_add_image_part(BytesIO(rel.target_part.blob))
            node.set(key, new_id)
    return tree


def _pick_pages(source):
    slides = list(source.slides)
    layouts = list(source.slide_layouts)
    by_type = {layout._element.get("type"): layout for layout in layouts}
    cover = slides[0] if slides else None
    body = next((s for s in slides[1:] if s.slide_layout._element.get("type") in ("obj", "tx")), None)
    if body is None and len(slides) > 1:
        body = slides[1]
    section = next((s for s in slides if s.slide_layout._element.get("type") == "secHead"), None)
    last = slides[-1] if len(slides) > 2 else None
    content = body.slide_layout if body else by_type.get("obj", by_type.get("tx", layouts[0]))
    return [
        (cover.slide_layout if cover else by_type.get("title", layouts[0]), cover),
        (content, body),
        (section.slide_layout if section else by_type.get("secHead", content), section or body),
        (last.slide_layout if last else content, last or body),
    ]


def _import_template(payload: bytes):
    with ZipFile(BytesIO(payload)) as archive:
        if len(archive.filelist) > 5000 or sum(f.file_size for f in archive.filelist) > 200 * 1024**2:
            raise TemplateError("範本解壓後過大，請移除不需要的投影片或圖片")
    part = Package.open(BytesIO(payload)).main_document_part
    if part.content_type not in (CT.PML_PRESENTATION_MAIN, CT.PML_TEMPLATE_MAIN):
        raise TemplateError("僅支援不含巨集的 PPTX 或 POTX 範本")
    source = part.presentation
    if not source.slide_height or abs(source.slide_width / source.slide_height - 16 / 9) > 0.005:
        raise TemplateError("請使用 16:9 寬螢幕 PowerPoint 範本")

    clean = Presentation()
    clean.slide_width, clean.slide_height = source.slide_width, source.slide_height
    pages = _pick_pages(source)
    original = pages[1][0].slide_master
    master = clean.slide_master
    theme = etree.fromstring(_theme(original).blob, etree.XMLParser(resolve_entities=False, no_network=True))
    if theme.tag != qn("a:theme"):
        raise TemplateError("範本缺少可用的佈景主題")
    _theme(master).blob = etree.tostring(theme)
    for tag in ("p:cSld", "p:clrMap", "p:txStyles"):
        item = original._element.find(qn(tag))
        if item is not None:
            master._element.replace(master._element.find(qn(tag)), _copy_visuals(item, master, original))

    # A logo pasted on slides rather than their master is often reused across layouts.
    pictures = {}
    for number, slide in enumerate(source.slides):
        for shape in slide.shapes:
            if shape._element.tag == qn("p:pic") and not shape.is_placeholder:
                pictures.setdefault(shape.image.sha1, set()).add(number)
    for layout in list(clean.slide_layouts)[len(ROLES):]:
        clean.slide_layouts.remove(layout)
    for target, (layout, sample) in zip(clean.slide_layouts, pages):
        new = _copy_visuals(layout._element.cSld, target, layout)
        target._element.replace(target._element.cSld, new)
        target._element.set("type", layout._element.get("type", "cust"))
        target._element.set("showMasterSp", layout._element.get("showMasterSp", "1"))
        override = layout._element.find(qn("p:clrMapOvr"))
        if sample is not None and sample._element.find(".//" + qn("a:overrideClrMapping")) is not None:
            override = sample._element.find(qn("p:clrMapOvr"))
        if override is not None:
            current = target._element.find(qn("p:clrMapOvr"))
            if current is not None:
                target._element.remove(current)
            target._element.insert(1, deepcopy(override))
        if sample is None:
            continue
        background = sample._element.cSld.bg
        if background is not None:
            if new.bg is not None:
                new.remove(new.bg)
            new.insert(0, _copy_visuals(background, target, sample))
        tree = new.find(qn("p:spTree"))
        next_id = max(int(node.get("id")) for node in tree.iter(qn("p:cNvPr"))) + 1
        for shape in sample.shapes:
            if shape._element.tag != qn("p:pic") or shape.is_placeholder:
                continue
            if len(pictures[shape.image.sha1]) < 2 or shape.height > source.slide_height * 0.25:
                continue
            logo = _copy_visuals(shape._element, target, sample)
            logo.find(".//" + qn("p:cNvPr")).set("id", str(next_id))
            next_id += 1
            tree.append(logo)
    return clean


def _background(layout, colors):
    master = layout.slide_master._element
    bg = layout._element.cSld.bg
    if bg is None:
        bg = master.cSld.bg
    if bg is not None:
        fill = bg.find(f"{qn('p:bgPr')}/{qn('a:solidFill')}")
        if fill is None:
            fill = bg.find(qn("p:bgRef"))
        if fill is not None and len(fill):
            value = fill[0].get("val", "")
            if fill[0].tag == qn("a:srgbClr") and HEX.fullmatch(value):
                return "#" + value.upper()
            if fill[0].tag == qn("a:schemeClr"):
                mapping = layout._element.find(".//" + qn("a:overrideClrMapping"))
                if mapping is None:
                    mapping = master.find(qn("p:clrMap"))
                return colors.get(mapping.get(value, value), colors["lt1"])
    return colors["lt1"]


def _profile(deck):
    theme = etree.fromstring(_theme(deck.slide_master).blob, etree.XMLParser(resolve_entities=False))
    colors = {}
    for entry in theme.find(".//" + qn("a:clrScheme")):
        if len(entry):
            value = entry[0].get("lastClr") or entry[0].get("val", "")
            if HEX.fullmatch(value):
                colors[etree.QName(entry).localname] = "#" + value.upper()
    if not {"dk1", "lt1", "accent1"} <= colors.keys():
        raise TemplateError("範本缺少主要色彩設定")
    fonts = {}
    for kind in ("major", "minor"):
        font = theme.find(".//" + qn(f"a:{kind}Font"))
        if font is not None:
            fonts[kind] = {node.get("script", etree.QName(node).localname): node.get("typeface")
                           for node in font if node.get("typeface")}
    backgrounds = {role: _background(layout, colors) for role, layout in zip(ROLES, deck.slide_layouts)}
    return {"colors": colors, "fonts": fonts, "backgrounds": backgrounds}


def prepare(root: Path, payload: bytes, *, saved: bool) -> dict:
    try:
        deck = Presentation(BytesIO(payload)) if saved else _import_template(payload)
        profile = _profile(deck)
        deck.save(str(root / "template.pptx"))
        return profile
    except TemplateError:
        raise
    except Exception as error:
        raise TemplateError("無法讀取 PowerPoint 範本，請確認未加密、檔案完整且圖片已內嵌") from error


def _bounds(shapes):
    x = min(s.left for s in shapes)
    y = min(s.top for s in shapes)
    return x, y, max(s.left + s.width for s in shapes) - x, max(s.top + s.height for s in shapes) - y


def _fit(shapes, slot, ratio):
    if slot is None or any(v is None for v in (slot.left, slot.top, slot.width, slot.height)):
        return None
    _, _, width, height = _bounds(shapes)
    scale = min(ratio, slot.width / max(width, 1), slot.height / max(height, 1))
    return (slot.left, slot.top, scale) if scale >= 0.65 * ratio else None


def _position(shapes, ratio, placement=None):
    x, y, _, _ = _bounds(shapes)
    left, top, scale = placement or (x * ratio, y * ratio, ratio)
    for shape in shapes:
        shape.left = round(left + (shape.left - x) * scale)
        shape.top = round(top + (shape.top - y) * scale)
        if scale != 1:
            shape.width = round(shape.width * scale)
            shape.height = round(shape.height * scale)
            if not hasattr(shape, "shapes"):
                for node in shape._element.iter(qn("a:rPr"), qn("a:defRPr")):
                    if node.get("sz"):
                        node.set("sz", str(round(int(node.get("sz")) * scale)))


def _style_slide(slide, layout, width, height, ratio, fonts, colors, original):
    if slide._element.cSld.bg is not None:
        slide._element.cSld.remove(slide._element.cSld.bg)
    shapes = []
    for shape in list(slide.shapes):
        if (shape.width >= width * 0.99 and shape.height >= height * 0.99
                and shape.left <= 0 and shape.top <= 0
                and shape._element.tag in (qn("p:sp"), qn("p:pic"), qn("p:grpSp"))
                and not list(shape._element.iter(qn("a:t"), qn("p:graphicFrame")))):
            slide.shapes._spTree.remove(shape._element)
        else:
            shapes.append(shape)
    if not shapes:
        raise TemplateError("找不到可以套用範本的投影片內容")

    def largest_text(shape):
        return max((int(n.get("sz", 0)) for n in shape._element.iter(qn("a:rPr"))), default=0)

    heading = max(shapes, key=largest_text)
    title = next((s for s in layout.placeholders if s.placeholder_format.type in (
        PP_PLACEHOLDER.TITLE, PP_PLACEHOLDER.CENTER_TITLE)), None)
    body = next((s for s in layout.placeholders if s.placeholder_format.type in (
        PP_PLACEHOLDER.BODY, PP_PLACEHOLDER.OBJECT, PP_PLACEHOLDER.SUBTITLE)), None)
    others = [shape for shape in shapes if shape is not heading]
    # Never move just the title into the body when only one placeholder fits.
    title_fit = _fit([heading], title, ratio) if largest_text(heading) else None
    body_fit = _fit(others, body, ratio) if others else None
    if (title_fit and body_fit and heading.top < _bounds(others)[1]
            and title.top + heading.height * title_fit[2] <= body.top):
        _position([heading], ratio, title_fit)
        _position(others, ratio, body_fit)
    else:
        _position(shapes, ratio, None if others else title_fit)
    for shape in shapes:
        family = fonts.get("major" if shape is heading else "minor", {})
        for node in shape._element.iter(qn("a:srgbClr"), qn("a:schemeClr")):
            value = node.get("val", "")
            if node.tag == qn("a:schemeClr"):
                value = original.get(value, "").lstrip("#")
            value = value.upper()
            if value in colors:
                node.tag = qn("a:srgbClr")
                node.set("val", colors[value])
        for run in shape._element.iter(qn("a:rPr"), qn("a:defRPr")):
            for tag, name in (("a:latin", family.get("latin")), ("a:ea", family.get("ea") or family.get("Hant"))):
                if not name:
                    continue
                font = run.find(qn(tag))
                if font is None:
                    font = etree.SubElement(run, qn(tag))
                font.set("typeface", name)


def apply_template(payload: bytes, template: Path, roles: list[str], colors: dict) -> bytes:
    """Keep generated shapes, charts and notes; replace the visual inheritance chain."""
    deck = Presentation(BytesIO(payload))
    visual = Presentation(template)
    if len(roles) != len(deck.slides):
        raise TemplateError("範本套用頁數不符")
    original = _profile(deck)["colors"]
    fonts = _profile(visual)["fonts"]
    for part in visual.part.package.iter_parts():
        if part.partname.startswith("/ppt/media/"):
            part.partname = PackURI("/ppt/media/template-" + part.partname.filename)
    master = visual.slide_master
    for rel in list(deck.part.rels.values()):
        if rel.reltype in (RT.SLIDE_MASTER, RT.THEME):
            deck.part.drop_rel(rel.rId)
    ids = deck._element.find(qn("p:sldMasterIdLst"))
    ids.clear()
    etree.SubElement(ids, qn("p:sldMasterId"), {
        "id": "2147483648", qn("r:id"): deck.part.relate_to(master.part, RT.SLIDE_MASTER),
    })
    deck.part.relate_to(_theme(master), RT.THEME)
    ratio = visual.slide_width / deck.slide_width
    for slide, role in zip(deck.slides, roles):
        role = role if role in ROLES else "content"
        layout = visual.slide_layouts[ROLES.index(role)]
        old = next(r for r in slide.part.rels.values() if r.reltype == RT.SLIDE_LAYOUT)
        slide.part.drop_rel(old.rId)
        slide.part.relate_to(layout.part, RT.SLIDE_LAYOUT)
        slide._element.set("showMasterSp", "1")
        _style_slide(slide, layout, deck.slide_width, deck.slide_height, ratio, fonts, colors[role], original)
    deck.slide_width, deck.slide_height = visual.slide_width, visual.slide_height
    output = BytesIO()
    deck.save(output)
    return output.getvalue()


def export_bundle(root: Path, payload: bytes, roles: list[str], colors: dict) -> bytes:
    template = root / "template.pptx"
    deck = apply_template(payload, template, roles, colors)
    result = BytesIO()
    with TemporaryDirectory() as directory, ZipFile(result, "w") as bundle:
        work = Path(directory)
        (work / "deck.pptx").write_bytes(deck)
        subprocess.run([
            "soffice", f"-env:UserInstallation={(work / 'profile').as_uri()}",
            "--headless", "--convert-to", "pdf", "deck.pptx",
        ], cwd=work, check=True, timeout=120, capture_output=True)
        subprocess.run([
            "pdftoppm", "-jpeg", "-scale-to", "1280", "deck.pdf", "page",
        ], cwd=work, check=True, timeout=60, capture_output=True)
        pages = sorted(work.glob("page-*.jpg"))
        if len(pages) != len(roles):
            raise TemplateError("無法產生完整的範本預覽")
        bundle.writestr("presentation.pptx", deck)
        bundle.write(template, "template.pptx")
        for number, page in enumerate(pages, 1):
            bundle.write(page, f"preview-{number}.jpg")
    return result.getvalue()
