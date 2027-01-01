import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const llmRuntime = require("../llmRuntime");
const webReference = require("../webReferenceImage");

llmRuntime.streamResponse = vi.fn();
webReference.fetchWebReferenceImage = vi.fn();

const { researchDeckTurn } = require("../deckResearch");

const llm = { model: { id: "model" }, fallback: null };

describe("researchDeckTurn", () => {
  beforeEach(() => vi.resetAllMocks());

  it("lets the model search the web with the chat history and reports the cited searches", async () => {
    const progress = { id: "ws_1", status: "searching", query: "", sources: [] };
    const cited = {
      id: "ws_1", status: "completed", query: "",
      sources: [
        { url: "https://www.edgentauems.com.tw/", title: "Edgenta UEMS" },
        { url: "https://down.example/", title: "維護中" },
      ],
    };
    llmRuntime.streamResponse.mockImplementation(async ({ onSearch }) => {
      onSearch(progress);
      return { text: "- 公司提供設施管理服務（https://www.edgentauems.com.tw/）", reasoning: "", toolCalls: [], searches: [cited] };
    });
    webReference.fetchWebReferenceImage.mockImplementation(async ({ pageUrl }) => {
      if (pageUrl.includes("down")) throw new webReference.WebReferenceImageError("網站回應 503");
      return Buffer.from("image");
    });
    const onSearch = vi.fn();

    const { notes, imageUrls } = await researchDeckTurn({
      llm,
      text: "參考 https://www.edgentauems.com.tw/ 做公司介紹",
      history: [{ text: "想做公司簡報", reply: "請問是哪家公司？" }],
      onSearch,
    });

    expect(notes).toContain("設施管理");
    expect(imageUrls).toEqual(["https://www.edgentauems.com.tw/"]);
    expect(onSearch.mock.calls.map(([search]) => search)).toEqual([progress, cited]);
    const call = llmRuntime.streamResponse.mock.calls[0][0];
    expect(call).toMatchObject({ llm, tools: [], maxWebSearches: 3 });
    expect(call.systemMessage).toContain("web_search");
    expect(call.messages).toEqual([
      { role: "user", content: "想做公司簡報" },
      { role: "assistant", content: "請問是哪家公司？" },
      { role: "user", content: "參考 https://www.edgentauems.com.tw/ 做公司介紹" },
    ]);
  });

  it("returns no notes when the model decides the request needs no web information", async () => {
    llmRuntime.streamResponse.mockResolvedValue({ text: "無。", reasoning: "", toolCalls: [], searches: [] });
    await expect(researchDeckTurn({ llm, text: "把第三頁移到最前面", history: [], onSearch: vi.fn() }))
      .resolves.toEqual({ notes: "", imageUrls: [] });
  });

  it("guides active research for concrete-entity topics and notes attached documents when hasDocument is true", async () => {
    llmRuntime.streamResponse.mockResolvedValue({ text: "無", reasoning: "", toolCalls: [], searches: [] });

    await researchDeckTurn({ llm, text: "整理這份檔案", history: [], hasDocument: true, onSearch: vi.fn() });

    const call = llmRuntime.streamResponse.mock.calls[0][0];
    expect(call.systemMessage).toContain("具體實體");
    expect(call.messages[0].content).toContain("使用者已附參考文件");
  });
});
