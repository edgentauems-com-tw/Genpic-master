import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildEditSnapshot, buildOutlineSnapshot, mergeSettings } = require("../deckChatPlan");

const baseOf = (count = 5) => buildOutlineSnapshot({
  raw: { title: "成本報告", slides: Array.from({ length: count }, (_, index) => ({
    title: `重點 ${index + 1}`, page_role: index === 1 ? "toc" : "content",
    key_points: index === 3 ? ["詳見第 3 頁"] : [],
  })) },
  settings: mergeSettings({ slideCount: count, imageDensity: "none" }),
});

describe("deck chat plans", () => {
  it("keeps only recognized, unique slide IDs while revising an outline", () => {
    const base = baseOf(4);
    const [first, second, third, last] = base.outline.slides;
    const revised = buildOutlineSnapshot({
      raw: { ...base.outline, slides: [second, first, { ...third, slideId: first.slideId }, { ...last, slideId: "caller-id" }] },
      settings: base.settings, previous: base.outline,
    });
    const ids = revised.outline.slides.map(({ slideId }) => slideId);
    expect(ids.slice(0, 2)).toEqual([second.slideId, first.slideId]);
    expect(new Set(ids).size).toBe(4);
    expect(ids).not.toContain("caller-id");
  });

  it("lets an explicit page override the captured selection for a direct edit", () => {
    const base = baseOf();
    const [first, , third] = base.outline.slides;
    const result = buildEditSnapshot({ base, selection: first.slideId,
      operations: [{ type: "revise", page: 3, instruction: "比較成本", content: { title: "成本比較", key_points: ["既有方案"] } }],
    });
    expect(result.needsConfirmation).toBe(false);
    expect(result.changes[0].slideId).toBe(third.slideId);
    expect(result.outline.slides[2].title).toBe("成本比較");
  });

  it("resolves original anchors and confirms combined moves, edits and dependent page updates", () => {
    const base = baseOf();
    const [first, toc, third, fourth, last] = base.outline.slides;
    const result = buildEditSnapshot({ base, operations: [
      { type: "move", page: 3, afterPage: 5 },
      { type: "move", page: 5, afterPage: 1 },
      { type: "revise", page: 3, instruction: "加入成本資訊" },
      { type: "delete", page: 4 },
    ] });
    expect(result.needsConfirmation).toBe(true);
    expect(result.outline.slides.map(({ slideId }) => slideId)).toEqual([first, last, third, toc].map(({ slideId }) => slideId));
    expect(result.changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ slideId: toc.slideId, type: "reference" }),
      expect.objectContaining({ slideId: third.slideId, type: "revise" }),
      expect.objectContaining({ slideId: fourth.slideId, type: "delete" }),
    ]));
  });

  it.each([
    [{ type: "move", page: 2, afterPage: 3 }, { type: "move", page: 3, afterPage: 2 }],
    [{ type: "move", page: 2, afterPage: 3 }, { type: "delete", page: 3 }],
    [{ type: "delete", page: 2 }, { type: "delete", page: 3 }],
    [{ type: "repaint", page: 6, instruction: "更新" }],
  ])("rejects an ambiguous or out-of-range batch: %j", (...operations) => {
    expect(() => buildEditSnapshot({ base: baseOf(), operations })).toThrow();
  });

  it("keeps illustration references only from the turn's research or the existing pages", () => {
    const found = "https://example.com/mascot";
    const kept = "https://example.com/brand";
    const slides = [found, kept, "https://made-up.example/", ""].map((url, index) => ({
      title: `頁 ${index + 1}`, page_role: "content", needs_image: true, image_prompt: "mascot", image_reference_url: url,
    }));
    const { outline } = buildOutlineSnapshot({
      raw: { title: "品牌介紹", slides },
      settings: mergeSettings({ slideCount: 4, imageDensity: "every" }),
      referenceUrls: new Set([found, kept]),
    });
    expect(outline.slides.map((slide) => slide.image_reference_url)).toEqual([found, kept, "", ""]);

    const base = { ...baseOf(), settings: mergeSettings({ slideCount: 5, imageDensity: "every" }) };
    const inserted = buildEditSnapshot({ base, referenceUrls: new Set([found]), operations: [
      { type: "insert", afterPage: 1, content: { title: "吉祥物", needs_image: true, image_prompt: "mascot", image_reference_url: found } },
      { type: "insert", afterPage: 2, content: { title: "其他", needs_image: true, image_prompt: "x", image_reference_url: "https://made-up.example/" } },
    ] });
    expect(inserted.outline.slides.map((slide) => slide.image_reference_url).filter(Boolean)).toEqual([found]);
  });

  it("keeps only the source document's own pictures and places real subjects as originals", () => {
    const slides = [
      { source_image: "source-01.png" },
      { source_image: "source-09.png" },
      { image_reference_url: "https://example.com/product" },
      { image_reference_url: "https://example.com/mascot", image_reference_use: "redraw" },
    ].map((fields, index) => ({
      title: `頁 ${index + 1}`, page_role: "content", needs_image: true, image_prompt: "x", ...fields,
    }));
    const { outline } = buildOutlineSnapshot({
      raw: { title: "產品介紹", slides },
      settings: mergeSettings({ slideCount: 4, imageDensity: "every" }),
      referenceUrls: new Set(["https://example.com/product", "https://example.com/mascot"]),
      sourceImages: new Set(["source-01.png"]),
    });
    expect(outline.slides.map(({ source_image, image_reference_use }) => [source_image, image_reference_use]))
      .toEqual([["source-01.png", ""], ["", ""], ["", "original"], ["", "redraw"]]);

    const base = { ...baseOf(), outline: { ...baseOf().outline, slides: baseOf().outline.slides.map((slide, index) =>
      index === 0 ? { ...slide, image_reference_url: "https://example.com/product", image_reference_use: "original" } : slide) } };
    const repainted = buildEditSnapshot({ base, operations: [{ type: "repaint", page: 1, instruction: "改成插畫" }] });
    expect(repainted.outline.slides[0]).toMatchObject({ image_reference_url: "", image_reference_use: "", source_image: "" });
  });

  it("rejects a 21st page and refuses incomplete outlines instead of silently trimming", () => {
    const base = baseOf(20);
    expect(() => buildEditSnapshot({ base, operations: [
      { type: "insert", afterPage: 20, content: { title: "附錄" } },
    ] })).toThrow(/4–20/);
    expect(() => buildOutlineSnapshot({ raw: base.outline, settings: mergeSettings() })).toThrow(/頁數/);
  });
});
