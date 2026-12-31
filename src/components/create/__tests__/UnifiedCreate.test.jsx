import { useState } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useCreateCanvas from "@/hooks/useCreateCanvas";
import CreateStartShell from "../CreateStartShell";
import CreateWorkspaceShell from "../CreateWorkspaceShell";
import UnifiedCreate from "../UnifiedCreate";

const imageChat = {
  chats: [{ id: "i", title: "活動圖片", updatedAt: "2026-01-01T11:00:00Z" }],
  hasMoreChats: true, loadMoreChats: vi.fn(), openChat: vi.fn(), startNewChat: vi.fn(),
};
const deckChat = { chat: {
  id: "d", jobs: [], proposal: null,
  turns: [{ text: "年度報告", status: "processing", created_at: "2026-01-02T00:00:00Z" }],
}, startOver: vi.fn(), clear: vi.fn() };
const videoSessions = { items: [{ id: "v", title: "導覽影片", updatedAt: "2026-01-03T00:00:00Z" }] };
const openVideo = vi.fn();

function Workspace({ layout }) {
  const [draft, setDraft] = useState("");
  const [started, setStarted] = useState(false);
  const [job, setJob] = useState(0);
  const canvas = useCreateCanvas({ layout, hasContent: Boolean(job), generationKey: job || null });
  const input = <input aria-label={`${layout.mode} draft`} value={draft} onChange={(event) => setDraft(event.target.value)} />;
  return !started ? (
    <CreateStartShell layout={layout}>{input}<button onClick={() => setStarted(true)}>開始對話</button></CreateStartShell>
  ) : (
    <CreateWorkspaceShell layout={layout} label="訊息" title="工作中" canvasLabel="結果" canvas={<p>產物</p>}
      canvasOpen={canvas.open} onCloseCanvas={canvas.hide}>
      {input}<button onClick={() => setJob((value) => value + 1)}>生成</button>
    </CreateWorkspaceShell>
  );
}

function App({ videoError, chats = imageChat }) {
  const [mode, setMode] = useState("image");
  return (
    <UnifiedCreate active mode={mode} onModeChange={setMode} videoEnabled imageChat={chats} deckChat={deckChat}
      videoSessions={videoError ? { items: [], listError: videoError } : videoSessions}
      onNewVideo={vi.fn()} onOpenVideo={openVideo} isMobile={false}
      renderMode={(_mode, layout) => <Workspace layout={layout} />} />
  );
}

describe("unified creation", () => {
  beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); });
  afterEach(cleanup);

  it("updates relative times at local midnight and displays ongoing work instead of a timestamp", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 0, 3, 23, 59));
      render(<App chats={{ ...imageChat, chats: [
        { id: "i", title: "活動圖片", updatedAt: new Date(2026, 0, 3, 23, 47).toISOString() },
      ] }} />);
      const image = screen.getByRole("button", { name: /活動圖片/ });
      expect(image).toHaveTextContent("12 分鐘前");
      expect(screen.getByRole("button", { name: /年度報告/ })).toHaveTextContent("處理中");
      act(() => vi.advanceTimersByTime(60000));
      expect(image).toHaveTextContent("昨天");
    } finally {
      vi.useRealTimers();
    }
  });

  it("sorts and filters cross-mode history, then opens the selected mode without losing the other draft", async () => {
    const user = userEvent.setup();
    render(<App />);
    const history = within(screen.getByRole("complementary", { name: "創作紀錄" }));
    expect(history.getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      expect.stringContaining("導覽影片"), expect.stringContaining("年度報告"), expect.stringContaining("活動圖片"),
    ]);
    await user.type(screen.getByRole("textbox", { name: "image draft" }), "保留這段");
    await user.click(history.getByRole("button", { name: "圖片", exact: true }));
    expect(history.queryByRole("button", { name: /導覽影片/ })).toBeNull();
    await user.click(history.getByRole("button", { name: "載入更多圖片紀錄" }));
    expect(imageChat.loadMoreChats).toHaveBeenCalledOnce();
    await user.click(history.getByRole("button", { name: "全部", exact: true }));
    await user.click(history.getByRole("button", { name: /導覽影片/ }));
    expect(openVideo).toHaveBeenCalledWith("v");
    expect(screen.getByRole("textbox", { name: "video draft" })).toBeVisible();
    const modes = within(screen.getByRole("group", { name: "創作模式" }));
    await user.click(modes.getByRole("button", { name: "圖片", exact: true }));
    expect(screen.getByRole("textbox", { name: "image draft" })).toHaveValue("保留這段");
    await user.click(history.getByRole("button", { name: /活動圖片/ }));
    expect(imageChat.openChat).toHaveBeenCalledWith("i");
  });

  it("does not clear a deck when starting a new creation from shared history", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /年度報告/ }));
    expect(screen.getByRole("textbox", { name: "deck draft" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "新創作" }));
    expect(screen.getByRole("textbox", { name: "image draft" })).toBeVisible();
    expect(imageChat.startNewChat).toHaveBeenCalledOnce();
    expect(deckChat.startOver).not.toHaveBeenCalled();
    expect(deckChat.clear).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /年度報告/ })).toBeVisible();
  });

  it("keeps other modes' history available when one source cannot load", () => {
    render(<App videoError="無法載入影片紀錄" />);
    const history = within(screen.getByRole("complementary", { name: "創作紀錄" }));
    expect(history.getByRole("alert")).toHaveTextContent("無法載入影片紀錄");
    expect(history.getByRole("button", { name: /活動圖片/ })).toBeVisible();
    expect(history.getByRole("button", { name: /年度報告/ })).toBeVisible();
  });

  it("floats history in image conversations without changing the start screen preference", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App chats={{ ...imageChat, chat: imageChat.chats[0] }} />);
    expect(screen.queryByRole("complementary", { name: "創作紀錄" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "開啟創作紀錄" }));
    expect(screen.getByRole("complementary", { name: "創作紀錄" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    rerender(<App />);
    expect(screen.queryByRole("button", { name: "開啟創作紀錄" })).toBeNull();
  });

  it("docks history during deck discussion and floats it when a generation opens the canvas", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /年度報告/ }));
    await user.click(screen.getByRole("button", { name: "開始對話" }));
    expect(screen.queryByRole("complementary", { name: "結果" })).toBeNull();
    expect(screen.getByRole("complementary", { name: "創作紀錄" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "生成" }));
    expect(screen.queryByRole("complementary", { name: "創作紀錄" })).toBeNull();
    expect(screen.getByRole("complementary", { name: "結果" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "開啟創作紀錄" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("complementary", { name: "創作紀錄" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "收合畫布" }));
    expect(screen.queryByRole("complementary", { name: "結果" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "生成" }));
    expect(screen.getByRole("complementary", { name: "結果" })).toBeVisible();
  });
});
