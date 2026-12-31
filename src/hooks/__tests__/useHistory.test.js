import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/storageService", () => ({
  addHistoryItem: vi.fn(),
  deleteHistoryItem: vi.fn(),
  listHistory: vi.fn(),
}));

import { addHistoryItem, listHistory } from "../../services/storageService";
import useHistory from "../useHistory";

const user = { id: "user-1" };

describe("useHistory", () => {
  let canvas;
  let drawImage;
  beforeEach(() => {
    vi.clearAllMocks();
    listHistory.mockResolvedValue([]);
    addHistoryItem.mockResolvedValue({ id: "history-1" });
    vi.stubGlobal("Image", class {
      width = 1600;
      height = 1000;
      set src(value) {
        this.url = value;
        queueMicrotask(() => this.onload());
      }
    });
    drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function () {
      canvas = this;
      return { drawImage };
    });
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/jpeg;base64,compressed");
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("loads newly generated images on return to the start view and ignores the previous request", async () => {
    let finishFirst;
    listHistory.mockReturnValueOnce(new Promise((resolve) => { finishFirst = resolve; }));
    const { result, rerender } = renderHook((view) => useHistory({ user, view }), { initialProps: "image" });
    expect(result.current.historyLoading).toBe(true);

    rerender(null);
    const image = { id: "recent", imageUrl: "/api/image-jobs/new/image", source: "chat" };
    listHistory.mockResolvedValueOnce([image]);
    rerender("image");
    await waitFor(() => expect(result.current.historyItems).toEqual([image]));
    expect(result.current.historyLoading).toBe(false);
    await act(async () => finishFirst([]));
    expect(result.current.historyItems).toEqual([image]);
    expect(listHistory).toHaveBeenCalledTimes(2);
  });

  it("distinguishes an empty result from a pending refresh and a failed request", async () => {
    const { result, rerender } = renderHook((view) => useHistory({ user, view }), { initialProps: "image" });
    await waitFor(() => expect(result.current.historyLoading).toBe(false));
    expect(result.current.historyItems).toEqual([]);
    rerender(null);
    listHistory.mockRejectedValueOnce(new Error("讀取作品失敗"));
    rerender("image");
    expect(result.current.historyLoading).toBe(true);
    await waitFor(() => expect(result.current.historyError).toBe("讀取作品失敗"));
    expect(result.current.historyLoading).toBe(false);
  });

  it("ends loading if a newer refresh fails and propagates the failure to the save caller", async () => {
    let finishFirst;
    listHistory.mockReturnValueOnce(new Promise((resolve) => { finishFirst = resolve; }));
    const { result } = renderHook(() => useHistory({ user, view: "image" }));
    listHistory.mockRejectedValueOnce(new Error("無法讀取作品"));
    await act(async () => {
      await expect(result.current.saveHistoryItem({ jobId: "job-1", imageUrl: "image" })).rejects.toThrow("無法讀取作品");
      finishFirst([]);
    });
    expect(result.current.historyLoading).toBe(false);
    expect(result.current.historyError).toBe("無法讀取作品");
  });

  it("preserves jobId while compressing to max width 800 / JPEG 0.6 and refreshing history", async () => {
    const { result } = renderHook(() => useHistory({ user, view: "library" }));
    await waitFor(() => expect(listHistory).toHaveBeenCalledOnce());
    const payload = {
      jobId: "original-job", imageUrl: "provider-image", userScript: "scene",
      stylePrompt: "ink", fullPrompt: "assembled", styleId: "style-1", source: "document",
    };
    listHistory.mockResolvedValueOnce([{ id: "history-1", jobId: "original-job", model: "original-model" }]);
    await act(async () => {
      await result.current.saveHistoryItem({ ...payload, model: "new-policy-model" });
    });
    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(500);
    expect(drawImage).toHaveBeenCalledWith(expect.any(Image), 0, 0, 800, 500);
    expect(canvas.toDataURL).toHaveBeenCalledWith("image/jpeg", 0.6);
    expect(addHistoryItem).toHaveBeenCalledWith({ ...payload, imageUrl: "data:image/jpeg;base64,compressed" });
    expect(result.current.historyItems).toEqual([{ id: "history-1", jobId: "original-job", model: "original-model" }]);
  });

  it("does not compress or post without a job identity", async () => {
    const { result } = renderHook(() => useHistory({ user, view: null }));
    await act(async () => {
      await expect(result.current.saveHistoryItem({ imageUrl: "image" })).rejects.toThrow("工作識別");
    });
    expect(drawImage).not.toHaveBeenCalled();
    expect(addHistoryItem).not.toHaveBeenCalled();
  });

  it("surfaces a failed history save instead of refreshing into a false success", async () => {
    const { result } = renderHook(() => useHistory({ user, view: "library" }));
    await waitFor(() => expect(listHistory).toHaveBeenCalledOnce());
    addHistoryItem.mockRejectedValueOnce(new Error("Job does not belong to user"));
    await act(async () => {
      await expect(result.current.saveHistoryItem({ jobId: "foreign-job", imageUrl: "image" })).rejects.toThrow("Job does not belong");
    });
    expect(listHistory).toHaveBeenCalledOnce();
  });
});
