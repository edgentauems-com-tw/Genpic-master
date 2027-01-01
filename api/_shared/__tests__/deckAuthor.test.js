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

const deckOf = (count) => ({
  title: "AI 策略",
  slides: Array.from({ length: count }, (_, index) => ({
    ...outline.slides[0],
    slide_number: index + 1,
    title: `頁面${index + 1}`,
  })),
});

describe("authorDeck parallel authoring", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pptMaster.writeSlide.mockResolvedValue({});
    pptMaster.checkDeck.mockResolvedValue({ passed: true, files: [], projectIssues: [] });
  });

  it("authors pages side by side, keeps each in its own file and never reports progress backwards", async () => {
    let inFlight = 0;
    let peak = 0;
    llmRuntime.generateJson.mockImplementation(async ({ userMessage }) => {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      const page = Number(userMessage.match(/頁面(\d)/)[1]);
      await new Promise((resolve) => setTimeout(resolve, (6 - page) * 5));
      inFlight -= 1;
      return { svg: svg.replace("標題", `內容${page}`) };
    });
    const progress = [];

    await authorDeck({
      deckId: "deck",
      outline: deckOf(5),
      systemMessage: "",
      llm: {},
      onProgress: async (event) => progress.push(event),
    });

    expect(peak).toBe(3);
    const written = Object.fromEntries(
      pptMaster.writeSlide.mock.calls.map(([{ name, content }]) => [name, content.match(/內容\d/)[0]])
    );
    expect(Object.values(Object.fromEntries(Object.entries(written).sort()))).toEqual([
      "內容1", "內容2", "內容3", "內容4", "內容5",
    ]);
    const counts = progress.filter((event) => event.step === "slides" && event.current != null).map((event) => event.current);
    expect(counts).toEqual([0, 1, 2, 3, 4, 5, 5]);
  });
});

describe("authorDeck early gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pptMaster.writeSlide.mockResolvedValue({});
  });

  it("checks the first five pages of a long deck and hands their shared problems to the rest", async () => {
    const writesAtEarlyCheck = [];
    pptMaster.checkDeck.mockImplementation(async ({ stage }) => {
      if (stage !== "early") return { passed: true, files: [], projectIssues: [] };
      writesAtEarlyCheck.push(pptMaster.writeSlide.mock.calls.length);
      return {
        passed: true,
        projectIssues: [],
        files: [
          { file: "01.svg", errors: [], warnings: ["body text 14px below 16px floor"] },
          { file: "02.svg", errors: [], warnings: ["body text 12px below 16px floor", "one-off note"] },
        ],
      };
    });
    llmRuntime.generateJson.mockImplementation(async ({ userMessage }) => ({
      svg: svg.replace("標題", userMessage.match(/頁面\d/)[0]),
    }));

    await authorDeck({ deckId: "deck", outline: deckOf(7), systemMessage: "規範", llm: {} });

    expect(writesAtEarlyCheck).toEqual([5]);
    expect(pptMaster.checkDeck.mock.calls.map(([request]) => request.stage)).toEqual(["early", "final"]);
    const systemFor = (page) => llmRuntime.generateJson.mock.calls
      .find(([request]) => request.userMessage.includes(`頁面${page}`))[0].systemMessage;
    expect(systemFor(5)).toBe("規範");
    expect(systemFor(6)).toContain("- body text 14px below 16px floor");
    expect(systemFor(7)).not.toContain("one-off note");
  });

  it("skips the early gate on short decks", async () => {
    pptMaster.checkDeck.mockResolvedValue({ passed: true, files: [], projectIssues: [] });
    llmRuntime.generateJson.mockResolvedValue({ svg });

    await authorDeck({ deckId: "deck", outline: deckOf(6), systemMessage: "", llm: {} });

    expect(pptMaster.checkDeck.mock.calls.map(([request]) => request.stage)).toEqual(["final"]);
  });
});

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
