import { describe, expect, it } from "vitest";
import { deckActivity, imageActivity, videoActivity } from "../assistantActivity";

describe("creation assistant activity", () => {
  it("follows the latest image reply through a search without reviving old searches after stopping", () => {
    const reply = { role: "assistant", images: [], status: "responding", input: { searches: [{ status: "searching" }] } };
    expect(imageActivity({ messages: [reply] })).toBe("exploring");
    expect(imageActivity({ messages: [{ ...reply, status: "interrupted" }] })).toBe("stopped");
    expect(imageActivity({ messages: [reply, { ...reply, input: {}, content: "新的回覆" }] })).toBe("replying");
  });

  it("waits for all images and never celebrates a partially failed group", () => {
    const activity = (status) => imageActivity({ messages: [{
      role: "assistant", status: "completed", images: [{ status: "succeeded" }, { status }],
    }] });
    expect(activity("queued")).toBe("working");
    expect(activity("failed")).toBe("failed");
    expect(activity("succeeded")).toBe("completed");
  });

  it("follows tool preparation after text starts and storyboard progress before a result exists", () => {
    const input = { steps: [{ kind: "analysis", status: "running", preparing: "generate_image" }] };
    expect(imageActivity({ messages: [{ role: "assistant", status: "responding", input, images: [], content: "好。" }] })).toBe("working");
    expect(videoActivity({ pending: "draft", progress: { step: "writing" } })).toBe("working");
    expect(videoActivity({ pending: "draft", progress: { step: "checking" } })).toBe("thinking");
    expect(videoActivity({ pending: "revise", progress: { step: "researching" } })).toBe("exploring");
    expect(videoActivity({ latest: { message: { kind: "question" } } })).toBe("reviewing");
  });

  it("distinguishes a playable segment from a finished video when a render is required", () => {
    const activity = (needsRender, mergeStatus) => videoActivity({ latest: {
      turn: { status: "succeeded", segments: [{ status: "succeeded" }], needsRender, mergeStatus },
    } });
    expect(activity(false)).toBe("completed");
    expect(activity(true)).toBe("working");
    expect(activity(true, "merging")).toBe("working");
    expect(activity(true, "failed")).toBe("failed");
    expect(activity(true, "merged")).toBe("completed");
  });

  it("prioritizes the new storyboard over an older completed video", () => {
    const latest = { turn: { status: "succeeded", mergeStatus: "merged" } };
    expect(videoActivity({ latest, pending: "draft" })).toBe("exploring");
    expect(videoActivity({ latest: { message: { kind: "storyboard" } } })).toBe("reviewing");
    expect(videoActivity({ latest: { turn: { status: "cancelled" } } })).toBe("stopped");
  });

  it("follows the current deck job rather than an earlier version or individual slide events", () => {
    const chat = { versionId: "old", jobs: [{ status: "succeeded" }], turns: [] };
    const work = { chat, working: { status: "processing" }, tracking: true, pending: true };
    expect(deckActivity({ chat, pending: true })).toBe("thinking");
    expect(deckActivity({ chat: { ...chat, turns: [{ progress: { step: "researching" } }] }, pending: true })).toBe("exploring");
    expect(deckActivity({ chat: { ...chat, proposal: { id: "next" } } })).toBe("reviewing");
    const events = [
      { id: 1, step: "source", status: "running" },
      { id: 2, step: "source", status: "succeeded" },
      { id: 3, step: "slides", status: "running" },
      { id: 4, step: "slides", slideNumber: 1, status: "succeeded" },
    ];
    expect(deckActivity({ ...work, events })).toBe("working");
    expect(deckActivity({ ...work, events, tracking: false })).toBe("stopped");
    expect(deckActivity({ ...work, events: [{ step: "export", status: "running" }] })).toBe("exporting");
    expect(deckActivity({ chat: { ...chat, jobs: [{ status: "failed" }, ...chat.jobs] } })).toBe("failed");
  });
});
