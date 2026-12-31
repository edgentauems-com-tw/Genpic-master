import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import VideoWorkspace from "../VideoWorkspace";

vi.mock("@/hooks/useMediaQuery", () => ({
  MOBILE_LAYOUT_QUERY: "(max-width: 1023px)",
  useMediaQuery: () => false,
}));

vi.mock("@/hooks/useVideoGeneration", () => ({
  default: ({ initialTurns }) => ({
    turns: initialTurns || [],
    activeTurnId: null,
    setActiveTurnId: vi.fn(),
    submit: vi.fn(),
    retryFailed: vi.fn(),
    mergeTurn: vi.fn(),
    cancelTurn: vi.fn(),
    cancelSegment: vi.fn(),
  }),
}));

const draft = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/useVideoStoryboard", () => ({
  default: ({ initial }) => ({
    messages: initial?.messages || [],
    board: null,
    pending: null,
    pendingJob: null,
    inspection: { status: "idle" },
    draft,
    fromScript: vi.fn(),
    importScript: vi.fn(),
    draftFromDocument: vi.fn(),
    revise: vi.fn(),
    open: vi.fn(),
    close: vi.fn(),
    cancel: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const layout = { mode: "video", active: true, isMobile: false, reportWorkspace: vi.fn() };

const KLING = {
  modelKey: "fal-kling-v3-pro",
  label: "Kling-V3-Pro",
  family: "kling-v3-pro",
  maxDurationSeconds: 15,
  maxResolution: null,
  allowAudio: false,
  capabilities: {
    minDuration: 3,
    maxDuration: 15,
    resolutions: ["1080P"],
    aspectRatios: ["16:9", "9:16", "1:1"],
    supportsAudioToggle: true,
  },
};

const MINIMAX = {
  modelKey: "fal-minimax-h3-max",
  label: "MiniMax-H3-Max",
  family: "minimax-h3-max",
  maxDurationSeconds: 15,
  maxResolution: "1080P",
  allowAudio: true,
  capabilities: {
    minDuration: 1,
    maxDuration: 15,
    resolutions: ["480P", "768P", "1080P"],
    aspectRatios: ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"],
    supportsAudioToggle: false,
  },
};

const createSessions = (initialState = null) => ({
  activeId: null,
  title: "",
  saveStatus: "saved",
  error: "",
  items: [],
  hasMore: false,
  isLoading: false,
  getInitialState: () => initialState,
  record: vi.fn(),
  open: vi.fn(),
  loadMore: vi.fn(),
  startNew: vi.fn(),
  remove: vi.fn(),
});

describe("VideoWorkspace", () => {
  it("keeps the history open while merging, closes it on success and distinguishes stopped drafts", () => {
    const turn = { clientId: "one", projectId: "project", brief: "河流", status: "succeeded",
      segments: [], needsRender: true, mergeStatus: "merging" };
    const workspace = (value) => <VideoWorkspace layout={layout} models={[MINIMAX]} settings={{ remainingQuota: 5 }}
      sessions={createSessions({ turns: [value], settings: {} })} />;
    const { unmount } = render(workspace(turn));
    expect(screen.getByText("執行中…").closest("details")).toHaveAttribute("open");
    expect(screen.getByText("合成影片")).toBeVisible();
    expect(screen.queryByText("生成影片片段")).toBeNull();
    unmount();
    const saved = render(workspace({ ...turn, mergeStatus: "merged" }));
    expect(screen.getByText("已完成 2 個步驟").closest("details")).not.toHaveAttribute("open");
    saved.unmount();
    render(workspace({ clientId: "two", brief: "山林", status: "cancelled" }));
    expect(screen.getByText("執行已停止")).toBeVisible();
  });

  it("keeps uploaded frames in the storyboard message after reopening, without embedding image bytes", () => {
    const props = { layout, models: [MINIMAX], settings: { remainingQuota: 5 } };
    const settings = {
      modelKey: MINIMAX.modelKey,
      source: { sourceUploadId: "start", previewUrl: "data:image/png;base64,AQ==", name: "start.png" },
      endSource: { sourceUploadId: "end", previewUrl: "data:image/png;base64,Ag==", name: "end.png" },
    };
    const { unmount } = render(<VideoWorkspace {...props} sessions={createSessions({ brief: "山景", settings })} />);
    fireEvent.click(screen.getByRole("button", { name: "生成分鏡" }));
    const { attachment } = draft.mock.lastCall[0];
    expect(JSON.stringify(attachment)).not.toContain("data:image");
    unmount();

    const messages = [{ id: "m1", role: "user", text: "山景", attachment }];
    render(<VideoWorkspace {...props} sessions={createSessions({ messages, settings: {} })} />);
    expect(screen.getByRole("img", { name: "首影格" })).toHaveAttribute("src", "/api/uploads/start/image");
    expect(screen.getByRole("img", { name: "尾影格" })).toHaveAttribute("src", "/api/uploads/end/image");
  });

  it("shows a direct generation's own frame even after the composer changes", () => {
    const turns = [{ clientId: "t1", brief: "河流", status: "failed", options: { sourceUploadId: "original" } }];
    render(<VideoWorkspace layout={layout} models={[MINIMAX]} settings={{ remainingQuota: 5 }}
      sessions={createSessions({ turns, settings: { source: { sourceUploadId: "next", name: "new.png" } } })} />);
    expect(screen.getByRole("img", { name: "首影格" })).toHaveAttribute("src", "/api/uploads/original/image");
  });

  it("selects MiniMax by default even when Kling is listed first", () => {
    render(
      <VideoWorkspace
        layout={layout}
        models={[KLING, MINIMAX]}
        settings={{ remainingQuota: 5 }}
        sessions={createSessions()}
      />
    );

    expect(screen.getByRole("button", { name: "影片模型：MiniMax-H3-Max" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "影片設定：5 秒 · 16:9 · 768P" })).toBeInTheDocument();
  });

  it("waits for history before offering video examples and only shows past videos", () => {
    vi.stubGlobal("IntersectionObserver", class {
      observe() {}
      disconnect() {}
    });
    const props = { layout, models: [MINIMAX], settings: { remainingQuota: 5 }, sessions: createSessions() };
    const image = { id: "picture", imageUrl: "picture.png", userScript: "靜態圖片" };
    const video = { id: "video", videoProjectId: "v1", userScript: "旅遊短片" };
    const { rerender } = render(<VideoWorkspace {...props} historyLoading />);
    expect(screen.queryByRole("heading", { name: "提示詞範例" })).toBeNull();

    rerender(<VideoWorkspace {...props} historyItems={[image]} />);
    expect(screen.getByRole("heading", { name: "提示詞範例" })).toBeVisible();
    rerender(<VideoWorkspace {...props} historyItems={[video, image]} />);
    expect(screen.getByRole("button", { name: "旅遊短片" })).toBeVisible();
    expect(screen.queryByText("靜態圖片")).toBeNull();
    expect(screen.queryByRole("heading", { name: "提示詞範例" })).toBeNull();
  });

  it("preserves the saved model when restoring a session", () => {
    render(
      <VideoWorkspace
        layout={layout}
        models={[KLING, MINIMAX]}
        settings={{ remainingQuota: 5 }}
        sessions={createSessions({
          brief: "",
          messages: [],
          turns: [],
          settings: { modelKey: KLING.modelKey, durationSeconds: 5, resolution: "1080P", aspectRatio: "16:9" },
        })}
      />
    );

    expect(screen.getByRole("button", { name: "影片模型：Kling-V3-Pro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "影片設定：5 秒 · 16:9" })).toBeInTheDocument();
  });

  it("falls back to the first available model when MiniMax is not enabled", () => {
    render(
      <VideoWorkspace
        layout={layout}
        models={[KLING]}
        settings={{ remainingQuota: 5 }}
        sessions={createSessions()}
      />
    );

    expect(screen.getByRole("button", { name: "影片模型：Kling-V3-Pro" })).toBeInTheDocument();
  });
});
