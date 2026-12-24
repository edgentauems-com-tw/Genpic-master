import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const llmRuntime = require("../llmRuntime");
const pptMaster = require("../pptMasterClient");

llmRuntime.generateJson = vi.fn();
pptMaster.writeSlide = vi.fn();
pptMaster.checkDeck = vi.fn();

const { authorDeck } = require("../deckAuthor");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" lang="zh-TW" data-pptx-page-role="cover"><g id="title" data-pptx-bounds="120 260 1040 140"><text x="120" y="330" font-size="56" fill="#111827">標題</text></g></svg>`;

const outline = {
  title: "AI 策略",
  slides: [
    { slide_number: 1, page_role: "cover", frame: "cover-centered", title: "封面", subtitle: "", key_points: [] },
  ],
};

describe("authorDeck quality gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    llmRuntime.generateJson.mockResolvedValue({ svg });
    pptMaster.writeSlide.mockResolvedValue({});
  });

  it("names a deck-level issue that belongs to no single slide", async () => {
    pptMaster.checkDeck.mockResolvedValue({
      passed: false,
      files: [{ file: "01_slide.svg", errors: [] }],
      projectIssues: ["Mixed canvas sizes across the roster"],
    });

    await expect(authorDeck({ deckId: "deck", outline, systemMessage: "", llm: {} })).rejects.toThrow(
      "Mixed canvas sizes across the roster"
    );
  });
});
