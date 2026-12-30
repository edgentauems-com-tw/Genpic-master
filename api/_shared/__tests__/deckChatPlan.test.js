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

  it("rejects a 21st page and refuses incomplete outlines instead of silently trimming", () => {
    const base = baseOf(20);
    expect(() => buildEditSnapshot({ base, operations: [
      { type: "insert", afterPage: 20, content: { title: "附錄" } },
    ] })).toThrow(/4–20/);
    expect(() => buildOutlineSnapshot({ raw: base.outline, settings: mergeSettings() })).toThrow(/頁數/);
  });
});
