import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { IDLE_MAX_MS, SWEEP_MS, createJobPoller } = require("../jobPoller");

describe("job poller", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("backs off while idle, caps the interval, and returns to the minimum after work", async () => {
    let work = false;
    const cycle = vi.fn(async () => work);
    createJobPoller({ name: "test", minMs: 1000, cycle }).start();
    await vi.advanceTimersByTimeAsync(0);
    expect(cycle).toHaveBeenCalledTimes(1);
    // 2s, 4s, 8s, 16s, then capped at 30s.
    await vi.advanceTimersByTimeAsync(2000 + 4000 + 8000 + 16000);
    expect(cycle).toHaveBeenCalledTimes(5);
    await vi.advanceTimersByTimeAsync(IDLE_MAX_MS - 1);
    expect(cycle).toHaveBeenCalledTimes(5);
    work = true;
    await vi.advanceTimersByTimeAsync(1);
    expect(cycle).toHaveBeenCalledTimes(6);
    await vi.advanceTimersByTimeAsync(1000);
    expect(cycle).toHaveBeenCalledTimes(7);
  });

  it("runs a woken cycle immediately, and once more after a wake during a running cycle", async () => {
    let finish;
    const cycle = vi.fn(async () => false);
    const poller = createJobPoller({ name: "test", minMs: 1000, cycle });
    poller.wake();
    expect(cycle).not.toHaveBeenCalled();
    poller.start();
    await vi.advanceTimersByTimeAsync(10000);
    const idleCalls = cycle.mock.calls.length;
    poller.wake();
    await vi.advanceTimersByTimeAsync(0);
    expect(cycle).toHaveBeenCalledTimes(idleCalls + 1);

    cycle.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    poller.wake();
    await vi.advanceTimersByTimeAsync(0);
    poller.wake();
    finish(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(cycle).toHaveBeenCalledTimes(idleCalls + 3);
  });

  it("sweeps at most once per interval and keeps polling after a failed cycle", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sweep = vi.fn(async () => {});
    const cycle = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValue(true);
    createJobPoller({ name: "test", minMs: 1000, cycle, sweep }).start();
    await vi.advanceTimersByTimeAsync(SWEEP_MS - 1);
    expect(sweep).toHaveBeenCalledTimes(1);
    expect(cycle.mock.calls.length).toBeGreaterThan(10);
    await vi.advanceTimersByTimeAsync(1000);
    expect(sweep).toHaveBeenCalledTimes(2);
    expect(console.error).toHaveBeenCalledWith("[test] Worker cycle failed:", { name: "Error", code: undefined });
  });
});
