import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { getCurrentDeckChat } from "@/services/aiService";
import useDeckChat from "../useDeckChat";

vi.mock("@/services/aiService", () => ({
  getCurrentDeckChat: vi.fn(),
  cancelDeckProposal: vi.fn(), createDeckChat: vi.fn(), createDeckJob: vi.fn(), deleteDeckChat: vi.fn(),
  restoreDeckVersion: vi.fn(), sendDeckChatMessage: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

it("reads deck history only when creation opens, but keeps tracking admitted work outside the deck mode", async () => {
  vi.useFakeTimers();
  const deck = { id: "deck", turns: [], jobs: [], proposal: null };
  getCurrentDeckChat.mockResolvedValue({ chat: deck });
  const { rerender, result } = renderHook(useDeckChat, { initialProps: { enabled: false, poll: false } });
  await act(() => vi.advanceTimersByTimeAsync(6000));
  expect(getCurrentDeckChat).not.toHaveBeenCalled();

  await act(async () => rerender({ enabled: true, poll: false }));
  expect(getCurrentDeckChat).toHaveBeenCalledOnce();
  expect(result.current.chat).toEqual(deck);
  await act(() => vi.advanceTimersByTimeAsync(6000));
  expect(getCurrentDeckChat).toHaveBeenCalledOnce();

  const processing = { ...deck, jobs: [{ id: "generation", status: "processing" }] };
  const completed = { ...deck, jobs: [{ id: "generation", status: "succeeded" }], versionId: "generation" };
  getCurrentDeckChat.mockResolvedValue({ chat: processing });
  await act(async () => rerender({ enabled: true, poll: true }));
  expect(result.current.pending).toBe(true);
  await act(async () => rerender({ enabled: false, poll: false }));
  getCurrentDeckChat.mockResolvedValue({ chat: completed });
  await act(() => vi.advanceTimersByTimeAsync(1800));
  expect(result.current.chat).toEqual(completed);
  expect(result.current.pending).toBe(false);
  const settledReads = getCurrentDeckChat.mock.calls.length;
  await act(() => vi.advanceTimersByTimeAsync(6000));
  expect(getCurrentDeckChat).toHaveBeenCalledTimes(settledReads);
});
