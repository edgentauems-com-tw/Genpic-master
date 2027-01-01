import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const llmRuntime = require("../llmRuntime");

llmRuntime.generateJson = vi.fn();

const { chooseDeckSettings } = require("../deckSettingsChoice");

const templates = { styles: ["investor-pitch"], layouts: ["formal-report"] };
const choose = (overrides) => chooseDeckSettings({
  llm: {}, text: "做一份募資簡報，10 頁", history: [], settings: {}, locked: {}, templates, ...overrides,
});

describe("chooseDeckSettings", () => {
  beforeEach(() => vi.resetAllMocks());

  it("fills open settings, keeps locked ones and locks only what the user stated", async () => {
    llmRuntime.generateJson.mockResolvedValue({
      settings: { slideCount: 10, recipeId: "pitch-deck", imageDensity: "every", styleId: "investor-pitch", layoutId: "unknown" },
      requested: ["slideCount", "imageDensity", "purpose"],
      reason: "募資簡報需完整說明問題、方案與資金用途",
    });

    const choice = await choose({ settings: { imageDensity: "none" }, locked: { imageDensity: "none" } });

    expect(choice).toEqual({
      settings: { slideCount: 10, recipeId: "pitch-deck", imageDensity: "none", styleId: "investor-pitch" },
      requested: ["slideCount"],
      reason: "募資簡報需完整說明問題、方案與資金用途",
    });
    const { userMessage } = llmRuntime.generateJson.mock.calls[0][0];
    expect(JSON.parse(userMessage).recipes).toContainEqual(expect.objectContaining({
      id: "pitch-deck", suggestedSlideCount: 12, preferredStyleId: "investor-pitch",
    }));
  });

  it("fails instead of drafting an outline without a page count", async () => {
    llmRuntime.generateJson.mockResolvedValue({ settings: { recipeId: "general", imageDensity: "key" } });
    await expect(choose()).rejects.toThrow("AI 沒有決定完整的簡報設定");
  });

  it("rejects an out-of-range page count", async () => {
    llmRuntime.generateJson.mockResolvedValue({ settings: { slideCount: 40, recipeId: "general", imageDensity: "key" } });
    await expect(choose()).rejects.toThrow("AI 選擇的簡報設定無效");
  });

  it("instructs the planner not to compress short pure-topic prompts into thin 4-6 slide decks", async () => {
    llmRuntime.generateJson.mockResolvedValue({
      settings: { slideCount: 8, recipeId: "general", imageDensity: "key", styleId: "investor-pitch" },
      requested: [],
      reason: "純主題介紹需完整起承轉合",
    });

    await choose({ text: "做一個簡報介紹皮卡丘" });

    const { systemMessage } = llmRuntime.generateJson.mock.calls[0][0];
    expect(systemMessage).toContain("壓成 4–6 頁");
    expect(systemMessage).toContain("8–10 頁");
  });
});
