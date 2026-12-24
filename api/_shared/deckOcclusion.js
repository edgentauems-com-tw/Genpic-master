const { XMLParser } = require("fast-xml-parser");

/**
 * Finds text hidden under something painted later on the same slide.
 *
 * Root modules may overlap, so paint order decides whether a panel sits behind
 * its text or buries it. The sidecar gate rejects colliding text but passes a
 * covering shape and only warns about a covering image.
 */

const ATTRIBUTES = ":@";
const xml = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: "",
  parseTagValue: false,
  trimValues: false,
});

const NON_RENDERED = new Set(["defs", "metadata", "title", "desc", "clipPath", "symbol", "pattern"]);
const COVERING_SHAPES = new Set(["rect", "circle", "ellipse", "image"]);
/** Below this a scrim still lets the text through. */
const OPAQUE_ALPHA = 0.9;

const FULL_WIDTH = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/;

const tagOf = (node) => Object.keys(node).find((key) => key !== ATTRIBUTES);

const numberOf = (value, fallback = 0) => {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : fallback;
};

const inherit = (parent, attributes) => ({
  fill: attributes.fill ?? parent.fill,
  fillOpacity: numberOf(attributes["fill-opacity"], parent.fillOpacity),
  opacity: parent.opacity * numberOf(attributes.opacity, 1),
  fontSize: numberOf(attributes["font-size"], parent.fontSize),
  anchor: attributes["text-anchor"] ?? parent.anchor,
});

const advanceOf = (text, fontSize) =>
  Array.from(text).reduce((sum, char) => sum + (FULL_WIDTH.test(char) ? 1 : 0.55), 0) * fontSize;

/** Split a <text> into painted lines; a tspan with x or dy starts a new one. */
const collectLines = (children, attributes, style) => {
  const lines = [];
  let line = { x: numberOf(attributes.x), y: numberOf(attributes.y), text: "", width: 0, fontSize: 0 };

  const walk = (nodes, current) => {
    for (const node of nodes) {
      const tag = tagOf(node);
      if (tag === "#text") {
        const text = String(node[tag]).replace(/\s+/g, " ");
        const value = line.text ? text : text.trimStart();
        line.text += value;
        line.width += advanceOf(value, current.fontSize);
        line.fontSize = Math.max(line.fontSize, current.fontSize);
      } else if (tag === "tspan") {
        const own = node[ATTRIBUTES] || {};
        if (own.x != null || own.y != null || own.dy != null) {
          lines.push(line);
          line = {
            x: numberOf(own.x, line.x),
            y: numberOf(own.y, line.y) + numberOf(own.dy),
            text: "",
            width: 0,
            fontSize: 0,
          };
        }
        walk(node[tag], inherit(current, own));
      }
    }
  };
  walk(children, style);
  lines.push(line);

  return lines
    .filter((item) => item.text.trim())
    .map((item) => {
      const shift = style.anchor === "middle" ? 0.5 : style.anchor === "end" ? 1 : 0;
      const left = item.x - item.width * shift;
      return {
        text: item.text.trim(),
        left,
        right: left + item.width,
        top: item.y - 0.85 * item.fontSize,
        bottom: item.y + 0.35 * item.fontSize,
      };
    });
};

const shapeBox = (tag, attributes) => {
  if (tag === "circle" || tag === "ellipse") {
    /** The inscribed box, so text beside the curve is not counted as covered. */
    const rx = numberOf(attributes.rx ?? attributes.r) * Math.SQRT1_2;
    const ry = numberOf(attributes.ry ?? attributes.r) * Math.SQRT1_2;
    const cx = numberOf(attributes.cx);
    const cy = numberOf(attributes.cy);
    return { left: cx - rx, right: cx + rx, top: cy - ry, bottom: cy + ry };
  }
  const left = numberOf(attributes.x);
  const top = numberOf(attributes.y);
  return {
    left,
    top,
    right: left + numberOf(attributes.width),
    bottom: top + numberOf(attributes.height),
  };
};

const isOpaque = (tag, style, hasTransparentStops) => {
  if (tag === "image") return style.opacity >= OPAQUE_ALPHA;
  if (style.fill === "none" || style.fill === "transparent") return false;
  if (style.fill.startsWith("url(") && hasTransparentStops) return false;
  return style.opacity * style.fillOpacity >= OPAQUE_ALPHA;
};

/** Covers the middle half of the line, across at least about half a glyph. */
const covers = (box, line) => {
  const height = line.bottom - line.top;
  const width = Math.min(box.right, line.right) - Math.max(box.left, line.left);
  return (
    box.top <= line.top + height * 0.25 &&
    box.bottom >= line.bottom - height * 0.25 &&
    width >= Math.min(height * 0.55, (line.right - line.left) * 0.65)
  );
};

const inspectTextOcclusion = (svg) => {
  let document;
  try {
    document = xml.parse(svg);
  } catch (error) {
    return [`SVG 不是合法的 XML：${error.message}`];
  }

  const hasTransparentStops = /\sstop-opacity="(?!1(\.0+)?")/.test(svg);
  const painted = [];
  const problems = [];

  const walk = (nodes, parentStyle, parentId) => {
    for (const node of nodes) {
      const tag = tagOf(node);
      const attributes = node[ATTRIBUTES] || {};
      /** transform is outside the authoring whitelist, so its geometry is unknown here. */
      if (!tag || NON_RENDERED.has(tag) || attributes.transform) continue;

      const style = inherit(parentStyle, attributes);
      const id = attributes.id || parentId;
      if (tag === "text") {
        painted.push(...collectLines(node[tag], attributes, style).map((line) => ({ ...line, id })));
      } else if (COVERING_SHAPES.has(tag)) {
        if (!isOpaque(tag, style, hasTransparentStops)) continue;
        const box = shapeBox(tag, attributes);
        const hidden = painted.filter((line) => !line.reported && covers(box, line));
        for (const line of hidden) {
          line.reported = true;
          problems.push(
            `<${tag}>（位於 "${id}"）蓋住先畫好的文字「${line.text.slice(0, 28)}」（位於 "${line.id}"）；` +
              "請把色塊或圖片移到該文字之前繪製，或將兩者錯開"
          );
        }
      } else if (Array.isArray(node[tag])) {
        walk(node[tag], style, id);
      }
    }
  };
  walk(document, { fill: "#000000", fillOpacity: 1, opacity: 1, fontSize: 16, anchor: "start" }, "");

  return problems;
};

module.exports = { inspectTextOcclusion };
