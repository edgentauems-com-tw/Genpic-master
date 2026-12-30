import { act, renderHook, cleanup, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import usePptMasterDeck from "../usePptMasterDeck";
import { getDeckJob, getDeckSlidePreview, waitForDeckJob } from "@/services/aiService";

vi.mock("@/services/aiService", () => ({
  downloadDeckJobPptx: vi.fn(), getDeckJob: vi.fn(), getDeckSlidePreview: vi.fn(), waitForDeckJob: vi.fn(),
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

it("keeps unchanged previews and reloads only the revised slide", async () => {
  let progress;
  waitForDeckJob.mockImplementation(({ onProgress }) => {
    progress = onProgress;
    return new Promise(() => {});
  });
  getDeckSlidePreview.mockResolvedValue(new Blob(["preview"]));
  let urls = 0;
  vi.stubGlobal("URL", Object.assign(class extends URL {}, {
    createObjectURL: vi.fn(() => `blob:test-${++urls}`), revokeObjectURL: vi.fn(),
  }));
  const { result, unmount } = renderHook(() => usePptMasterDeck({ jobId: "job", tracking: true }));
  const slides = [{ slideId: "first", slideNumber: 1, revision: 1, title: "First" },
    { slideId: "second", slideNumber: 2, revision: 1, title: "Second" }];
  act(() => progress({ jobId: "job", status: "processing", slides }));
  await waitFor(() => expect(result.current.slidePreviews[2]).toBeTruthy());
  const first = result.current.slidePreviews[1].url;
  const before = result.current.slidePreviews[2].url;
  act(() => progress({ jobId: "job", status: "processing", slides: [slides[0], { ...slides[1], revision: 2 }] }));
  await waitFor(() => expect(result.current.slidePreviews[2].url).not.toBe(before));
  expect(result.current.slidePreviews[1].url).toBe(first);
  expect(getDeckSlidePreview.mock.calls.map(([{ slideNumber }]) => slideNumber)).toEqual([1, 2, 2]);
  expect(getDeckJob).not.toHaveBeenCalled();
  unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
});
