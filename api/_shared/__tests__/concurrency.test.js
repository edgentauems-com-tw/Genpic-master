import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { mapWithConcurrency } = require("../concurrency");

describe("mapWithConcurrency", () => {
  it("never exceeds the requested fan-out and still visits every item", async () => {
    const seen = [];
    let inFlight = 0;
    let peak = 0;

    await mapWithConcurrency([1, 2, 3, 4, 5, 6, 7], 2, async (item) => {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 1));
      seen.push(item);
      inFlight -= 1;
    });

    expect(peak).toBe(2);
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("does nothing when there is nothing to do", async () => {
    let calls = 0;
    await mapWithConcurrency([], 2, async () => {
      calls += 1;
    });

    expect(calls).toBe(0);
  });

  it("stops starting work after a failure and rejects only once running work has settled", async () => {
    const started = [];
    const settled = [];

    await expect(
      mapWithConcurrency([1, 2, 3, 4], 2, async (item) => {
        started.push(item);
        if (item === 1) throw new Error("第一頁失敗");
        await new Promise((resolve) => setTimeout(resolve, 5));
        settled.push(item);
      })
    ).rejects.toThrow("第一頁失敗");

    expect(started).toEqual([1, 2]);
    expect(settled).toEqual([2]);
  });
});
