import { beforeEach, describe, it, expect, vi } from "vitest";

vi.mock("../apiClient", () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(() => Promise.resolve({ ok: true })),
  apiGetBlob: vi.fn(() => Promise.resolve(new Blob(["pptx"]))),
}));

import { apiGet, apiPost } from "../apiClient";
import {
  analyzeStyle,
  createDeckJob,
  sendDeckChatMessage,
  draftVideoStoryboard,
  generateImage,
  transformImage,
  waitForDeckJob,
  waitForImageJob,
} from "../aiService";

describe("aiService", () => {
  const admission = { jobId: "job-1", status: "queued", model: "catalog-model", prompt: "assembled" };
  beforeEach(() => {
    vi.clearAllMocks();
    apiPost.mockResolvedValue(admission);
  });
  it("analyzeStyle posts an owner-scoped reference upload ID without a URL", async () => {
    await analyzeStyle({ referenceUploadId: "123e4567-e89b-42d3-a456-426614174000" });
    expect(apiPost).toHaveBeenCalledWith(
      "/api/analyze-style",
      { referenceUploadId: "123e4567-e89b-42d3-a456-426614174000" }
    );
    expect(apiPost.mock.calls.at(-1)[1]).not.toHaveProperty("imageUrl");
  });

  it("generateImage posts the creative inputs, not an assembled prompt", async () => {
    await generateImage({ userScript: "prompt", aspectRatio: "16:9" });
    expect(apiPost).toHaveBeenCalled();
  });

  it("routes every image generation through the backend policy gateway", async () => {
    const result = await generateImage({
      userScript: "a red fox",
      stylePrompt: "watercolor",
      styleTags: ["柔和"],
      purpose: "freeform",
      imageLanguage: "zh-TW",
      aspectRatio: "1:1",
    });
    expect(apiPost).toHaveBeenCalledWith(
      "/api/generate-images",
      {
        userScript: "a red fox",
        stylePrompt: "watercolor",
        styleTags: ["柔和"],
        purpose: "freeform",
        imageLanguage: "zh-TW",
        aspectRatio: "1:1",
        quality: undefined,
        referenceUploadId: undefined,
      },
      { signal: undefined }
    );
    expect(result).toEqual(admission);
  });

  it("generateImage sends a reference upload ID instead of a reference URL", async () => {
    await generateImage({
      userScript: "use the reference",
      referenceUploadId: "123e4567-e89b-42d3-a456-426614174000",
    });

    expect(apiPost.mock.calls.at(-1)).toEqual([
      "/api/generate-images",
      expect.objectContaining({
        userScript: "use the reference",
        referenceUploadId: "123e4567-e89b-42d3-a456-426614174000",
      }),
      { signal: undefined },
    ]);
    expect(apiPost.mock.calls.at(-1)[1]).not.toHaveProperty("imageUrl");
  });

  it("transformImage sends only an owned upload ID, never browser image bytes or URL", async () => {
    await transformImage({
      uploadId: "123e4567-e89b-42d3-a456-426614174000",
      mimeType: "image/png",
      mode: "style_transfer",
      prompt: "watercolor",
    });

    expect(apiPost.mock.calls.at(-1)).toEqual([
      "/api/image-transform",
      expect.objectContaining({
        uploadId: "123e4567-e89b-42d3-a456-426614174000",
        mimeType: "image/png",
      }),
      { signal: undefined },
    ]);
    expect(apiPost.mock.calls.at(-1)[1]).not.toHaveProperty("imageUrl");
    expect(apiPost.mock.calls.at(-1)[1]).not.toHaveProperty("imageBase64");
  });

  it("sends attachments with the planning turn and confirms jobs by proposal only", async () => {
    const turn = { sourceUploadId: "owned-upload", text: "說明", revision: 0, requestId: "turn" };
    await sendDeckChatMessage({ chatId: "chat", ...turn });
    expect(apiPost).toHaveBeenCalledWith("/api/deck-chats/chat/messages", turn, { signal: undefined });
    const confirmation = { chatId: "chat", proposalId: "proposal", baseVersionId: null, revision: 2, requestId: "confirmation" };
    await createDeckJob({ ...confirmation, documentUrl: "https://example.com/untrusted" });
    expect(apiPost).toHaveBeenCalledWith("/api/deck-jobs", confirmation, { signal: undefined });
  });

  it("waits for queued image jobs until the result is ready", async () => {
    const onProgress = vi.fn();
    apiGet
      .mockResolvedValueOnce({ status: "queued", jobId: "job-1", model: "catalog-model", operation: "generate" })
      .mockResolvedValueOnce({ status: "processing", jobId: "job-1", model: "catalog-model", operation: "generate" })
      .mockResolvedValueOnce({
        status: "succeeded",
        jobId: "job-1",
        model: "catalog-model",
        operation: "generate",
        imageUrl: "data:image/png;base64,AAA",
      });

    const result = await waitForImageJob({
      jobId: "job-1",
      onProgress,
      pollIntervalMs: 0,
    });

    expect(onProgress.mock.calls.map(([job]) => job.status)).toEqual(["queued", "processing"]);
    expect(result.imageUrl).toBe("data:image/png;base64,AAA");
    expect(apiGet).toHaveBeenCalledWith("/api/image-jobs/job-1", {
      signal: undefined,
    });
  });

  it.each(["low", "medium", "high", "xhigh", "max", "auto"])("forwards %s unchanged for generation and transforms without selecting a model", async (quality) => {
    await generateImage({ userScript: "scene", imageQuality: quality, model: "untrusted" });
    await transformImage({ uploadId: "upload-1", imageQuality: quality, model: "untrusted" });
    for (const [, body] of apiPost.mock.calls) {
      expect(body.quality).toBe(quality);
      expect(body).not.toHaveProperty("model");
    }
  });

  it.each([generateImage, transformImage])("rejects direct image responses instead of treating them as successful jobs", async (request) => {
    apiPost.mockResolvedValueOnce({ imageUrl: "data:image/png;base64,direct", model: "catalog-model" });
    await expect(request({})).rejects.toThrow("工作識別");
  });

  it.each([
    { jobId: "other" },
    { model: undefined },
    { operation: undefined },
    { status: "pending" },
    { imageUrl: undefined },
  ])("rejects malformed image job status %j", async (override) => {
    apiGet.mockResolvedValueOnce({
      jobId: "job-1", model: "catalog-model", operation: "generate",
      status: "succeeded", imageUrl: "data:image/png;base64,result", ...override,
    });
    await expect(waitForImageJob({ jobId: "job-1", pollIntervalMs: 0 })).rejects.toThrow("圖片工作");
  });

  it("surfaces a failed job without waiting for a success-shaped fallback", async () => {
    apiGet.mockResolvedValueOnce({
      jobId: "job-1", model: "catalog-model", operation: "edit", status: "failed",
      error: { message: "provider rejected quality" },
    });
    await expect(waitForImageJob({ jobId: "job-1" })).rejects.toThrow("provider rejected quality");
  });

  it("rejects missing identity before polling", async () => {
    await expect(waitForImageJob({})).rejects.toThrow("工作識別");
    expect(apiGet).not.toHaveBeenCalled();
  });

  it("surfaces cancellation while waiting for a queued image job", async () => {
    const controller = new AbortController();
    controller.abort();
    apiGet.mockResolvedValueOnce({
      jobId: "job-1", model: "catalog-model", operation: "edit", status: "queued",
    });
    await expect(waitForImageJob({ jobId: "job-1", signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
  });

  it("times out a processing image job without inventing a result", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValueOnce(0).mockReturnValueOnce(0).mockReturnValue(200);
    apiGet.mockResolvedValueOnce({
      jobId: "job-1", model: "catalog-model", operation: "generate", status: "processing",
    });
    try {
      await expect(waitForImageJob({ jobId: "job-1", pollIntervalMs: 0, timeoutMs: 100 })).rejects.toThrow("逾時");
    } finally {
      now.mockRestore();
    }
  });

  it("keeps watching a deck job through transient poll failures", async () => {
    apiGet.mockReset();
    apiGet
      .mockRejectedValueOnce(new Error("網路請求失敗: Failed to fetch"))
      .mockResolvedValueOnce({
        status: "processing",
        jobId: "deck-1",
        phase: "逐頁設計版面",
        progress: { current: 2, total: 8 },
      })
      .mockResolvedValueOnce({
        status: "succeeded",
        jobId: "deck-1",
        deckTitle: "AI 導入策略",
        fileName: "AI 導入策略.pptx",
        slideCount: 8,
        progress: { current: 8, total: 8 },
      });

    const phases = [];
    const job = await waitForDeckJob({
      jobId: "deck-1",
      pollIntervalMs: 0,
      onProgress: (update) => phases.push(update.phase),
    });

    expect(job.deckTitle).toBe("AI 導入策略");
    expect(phases).toEqual(["逐頁設計版面", undefined]);
    expect(apiGet).toHaveBeenCalledTimes(3);
  });

  it("stops watching a deck job that no longer exists", async () => {
    apiGet.mockReset();
    const missing = new Error("找不到簡報生成工作");
    missing.status = 404;
    apiGet.mockRejectedValueOnce(missing);

    await expect(
      waitForDeckJob({ jobId: "deck-missing", pollIntervalMs: 0 })
    ).rejects.toMatchObject({ status: 404 });
    expect(apiGet).toHaveBeenCalledTimes(1);
  });

  it("gives up after repeated deck poll failures", async () => {
    apiGet.mockReset();
    apiGet.mockRejectedValue(new Error("網路請求失敗: Failed to fetch"));

    await expect(
      waitForDeckJob({ jobId: "deck-1", pollIntervalMs: 0 })
    ).rejects.toThrow("網路請求失敗");
    expect(apiGet).toHaveBeenCalledTimes(5);
  });

  it("queues a storyboard agent action and resolves with the finished job's result", async () => {
    apiPost.mockResolvedValueOnce({ jobId: "sb-1", action: "draft", status: "queued" });
    apiGet
      .mockResolvedValueOnce({ jobId: "sb-1", status: "processing", progress: { step: "thinking" } })
      .mockResolvedValueOnce({ jobId: "sb-1", status: "succeeded", progress: { step: "checking" }, result: { title: "晨光" } });
    const onProgress = vi.fn();
    vi.useFakeTimers();
    const pending = draftVideoStoryboard({ modelKey: "kling", brief: "開店", durationSeconds: 5, onProgress });
    await vi.runAllTimersAsync();
    await expect(pending).resolves.toEqual({ title: "晨光" });
    vi.useRealTimers();
    expect(onProgress.mock.calls).toEqual([[{ step: "thinking" }], [{ step: "checking" }]]);
    expect(apiPost.mock.calls[0][1]).not.toHaveProperty("onProgress");
    expect(apiPost.mock.calls[0][1]).toMatchObject({ action: "draft", modelKey: "kling" });
    expect(apiGet).toHaveBeenCalledWith("/api/video-storyboard/jobs/sb-1", { signal: undefined });
  });

  it("surfaces a failed storyboard job's message", async () => {
    apiPost.mockResolvedValueOnce({ jobId: "sb-1", action: "draft", status: "queued" });
    apiGet.mockResolvedValueOnce({ jobId: "sb-1", status: "failed", error: { message: "AI 產生了 1 幕，應為 2 幕，請重試" } });
    vi.useFakeTimers();
    const pending = draftVideoStoryboard({ modelKey: "kling", brief: "開店", durationSeconds: 5 });
    const assertion = expect(pending).rejects.toThrow("應為 2 幕");
    await vi.runAllTimersAsync();
    await assertion;
    vi.useRealTimers();
  });
});
