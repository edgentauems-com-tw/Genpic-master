import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PptMasterStudio from "../PptMasterStudio";
import { createDeckChat, createDeckJob, deleteDeckChat, getCurrentDeckChat, sendDeckChatMessage } from "@/services/aiService";
import { uploadFile } from "@/services/storageService";
import usePptMasterDeck from "@/hooks/usePptMasterDeck";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import useDeckChat from "@/hooks/useDeckChat";

vi.mock("@/services/aiService", () => ({
  cancelDeckProposal: vi.fn(), createDeckChat: vi.fn(), createDeckJob: vi.fn(), deleteDeckChat: vi.fn(),
  getCurrentDeckChat: vi.fn(), restoreDeckVersion: vi.fn(), sendDeckChatMessage: vi.fn(),
  listPptTemplates: vi.fn().mockResolvedValue({ styles: [], layouts: [] }),
}));
vi.mock("@/services/storageService", () => ({ uploadFile: vi.fn() }));
vi.mock("@/hooks/usePptMasterDeck", () => ({ default: vi.fn(), downloadDeck: vi.fn() }));
vi.mock("@/hooks/useMediaQuery", () => ({ useMediaQuery: vi.fn(), MOBILE_LAYOUT_QUERY: "" }));

const base = { id: "chat", revision: 3, versionId: null, jobs: [], turns: [], proposal: null };
const completed = {
  ...base, versionId: "current", jobs: [
    { id: "current", status: "succeeded", deck_title: "成本報告" },
    { id: "previous", status: "succeeded", deck_title: "成本初稿" },
  ],
};
const slides = [
  { slideId: "first", slideNumber: 1, title: "總覽" },
  { slideId: "second", slideNumber: 2, title: "設備採購" },
];
const proposal = {
  id: "new-proposal", baseVersionId: null,
  snapshot: {
    kind: "generate",
    settings: { imageDensity: "none", recipeId: "general" },
    outline: { title: "成本報告", slides: [{ slideId: "page", title: "設備採購", key_points: ["已核對報價"] }] },
  },
};

const reportWorkspace = vi.fn();

function Studio() {
  const deckChat = useDeckChat({ enabled: true, poll: true });
  const isMobile = useMediaQuery();
  return <PptMasterStudio deckChat={deckChat} layout={{ mode: "deck", active: true, isMobile, reportWorkspace }} />;
}

describe("deck conversation workspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentDeckChat.mockResolvedValue({ chat: base });
    useMediaQuery.mockReturnValue(false);
    usePptMasterDeck.mockImplementation(({ jobId, preview }) => (
      completed.jobs.some(({ id }) => id === jobId)
        ? { job: { slideCount: slides.length, slides }, slidePreviews: preview === false ? {} : {
          1: { url: "/first.svg", title: "總覽" }, 2: { url: "/second.svg", title: "設備採購" },
        } }
        : {}
    ));
  });
  afterEach(cleanup);

  it("keeps a completed job's history on its own reply after a new question", async () => {
    getCurrentDeckChat.mockResolvedValue({ chat: {
      ...completed,
      turns: [
        { id: "first", status: "succeeded", text: "成本報告", reply: "好", job_id: "current" },
        { id: "next", status: "processing", text: "什麼是成本？" },
      ],
      jobs: [{ ...completed.jobs[0], events: [{ step: "export", status: "succeeded" }] }],
    } });
    render(<Studio />);
    const title = await screen.findByText("已完成 2 個步驟");
    expect(screen.getByText("正在規劃簡報…").closest("details")).toHaveAttribute("open");
    expect(screen.getByText("匯出 PowerPoint").closest("details")).toBe(title.closest("details"));
    expect(title.closest("details")).not.toHaveAttribute("open");
  });

  it.each(["pointer", "Enter", "Space"])("fills the draft via %s without sending and pulses only for a pointer", async (action) => {
    const user = userEvent.setup();
    render(<Studio />);
    const suggestion = await screen.findByRole("button", { name: "專案進度" });
    if (action === "pointer") {
      await user.click(suggestion);
    } else {
      suggestion.focus();
      await user.keyboard(`[${action}]`);
    }
    const input = screen.getByRole("textbox", { name: "簡報訊息" });
    expect(input.value).toContain("里程碑");
    expect(document.activeElement).toBe(input);
    expect(screen.getByRole("region", { name: "開始創作" }).hasAttribute("data-suggestion-pulse")).toBe(action === "pointer");
    expect(sendDeckChatMessage).not.toHaveBeenCalled();
    expect(createDeckJob).not.toHaveBeenCalled();
  });

  it("presents a restored outline and submits only that proposal when confirmed", async () => {
    getCurrentDeckChat.mockResolvedValue({ chat: { ...base, proposal } });
    createDeckJob.mockResolvedValue({ jobId: "job" });
    render(<Studio />);
    const card = await screen.findByRole("region", { name: "簡報大綱" });
    expect(within(within(screen.getByRole("region", { name: "簡報對話" })).getByRole("list", { name: "逐頁大綱" })).getByText("已核對報價")).toBeTruthy();
    expect(screen.queryByRole("complementary")).toBeNull();
    expect(createDeckJob).not.toHaveBeenCalled();

    await userEvent.click(within(card).getByRole("button", { name: "一鍵生成" }));
    expect(createDeckJob).toHaveBeenCalledExactlyOnceWith({
      chatId: base.id, revision: base.revision, proposalId: proposal.id, baseVersionId: null,
      requestId: expect.any(String), signal: expect.any(AbortSignal),
    });
  });

  it.each(["queued", "processing"])("opens the canvas with progress for the first %s job", async (status) => {
    getCurrentDeckChat.mockResolvedValue({ chat: { ...base, jobs: [{ id: "working", status }] } });
    render(<Studio />);
    await screen.findByRole("button", { name: "停止追蹤" });
    expect(screen.queryByRole("button", { name: "簡報預覽" })).toBeNull();
    const canvas = screen.getByRole("complementary", { name: "投影片預覽" });
    expect(within(canvas).getByRole("status")).toHaveTextContent("準備中");
    expect(usePptMasterDeck).toHaveBeenCalledWith({ jobId: "working", tracking: true, preview: false });
  });

  it("opens a restored deck automatically and can close and reopen it without losing the draft or selected page", async () => {
    getCurrentDeckChat.mockResolvedValue({ chat: completed });
    const user = userEvent.setup();
    render(<Studio />);
    const sidebar = within(await screen.findByRole("complementary", { name: "投影片預覽" }));
    const input = screen.getByRole("textbox", { name: "簡報訊息" });
    await user.type(input, "修改第二頁");
    expect(usePptMasterDeck).toHaveBeenCalledWith({ jobId: "current", preview: true });
    await user.click(sidebar.getByRole("button", { name: "第 2 頁：設備採購" }));
    await user.click(sidebar.getByText("簡報版本", { selector: "summary" }));
    await user.click(sidebar.getByRole("button", { name: "預覽" }));
    expect(sidebar.getByRole("button", { name: "回到目前版本" })).toBeTruthy();
    expect(within(sidebar.getByRole("list", { name: "投影片頁面" })).queryByRole("button")).toBeNull();
    expect(usePptMasterDeck).toHaveBeenCalledWith({ jobId: "previous" });
    await user.click(sidebar.getByRole("button", { name: "回到目前版本" }));
    await user.click(sidebar.getByRole("button", { name: "收合畫布" }));
    expect(screen.queryByRole("complementary")).toBeNull();
    expect(usePptMasterDeck).toHaveBeenCalledWith({ jobId: "current", preview: false });
    const open = screen.getByRole("button", { name: "簡報預覽" });
    await waitFor(() => expect(document.activeElement).toBe(open));
    expect(input.value).toBe("修改第二頁");
    await user.click(open);
    expect(screen.getByRole("button", { name: "第 2 頁：設備採購", pressed: true })).toBeTruthy();
  });

  it("opens the finished deck in a dialog on mobile and restores focus when dismissed", async () => {
    useMediaQuery.mockReturnValue(true);
    getCurrentDeckChat.mockResolvedValue({ chat: completed });
    const user = userEvent.setup();
    render(<Studio />);
    const open = await screen.findByRole("button", { name: "開啟簡報" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(open);
    const dialog = within(screen.getByRole("dialog", { name: "投影片預覽" }));
    expect(dialog.getByRole("button", { name: "下載 PPTX", exact: true })).toBeTruthy();
    expect(screen.queryByRole("complementary")).toBeNull();
    await user.keyboard("{Escape}");
    await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(open);
    });
  });

  it("retains the draft and document on a failed send and retries the same request", async () => {
    sendDeckChatMessage.mockRejectedValueOnce(new Error("連線中斷")).mockResolvedValueOnce({ id: "turn" });
    uploadFile.mockResolvedValue({ uploadId: "owned-document" });
    const { container } = render(<Studio />);
    await screen.findByText("今天想創作什麼？");
    const input = screen.getByRole("textbox", { name: "簡報訊息" });
    await userEvent.type(input, "做一份成本報告");
    const file = new File(["test"], "brief.txt", { type: "text/plain" });
    fireEvent.change(container.querySelector("input[type=file]"), { target: { files: [file] } });
    const send = screen.getByRole("button", { name: "送出", exact: true });
    await userEvent.click(send);
    await screen.findByText("連線中斷");
    expect(input.value).toBe("做一份成本報告");
    expect(screen.getByText("brief.txt")).toBeTruthy();
    await userEvent.click(send);
    await waitFor(() => expect(input.value).toBe(""));
    expect(uploadFile).toHaveBeenCalledExactlyOnceWith(file, "document");
    expect(sendDeckChatMessage.mock.calls[1][0]).toMatchObject({
      text: "做一份成本報告", sourceUploadId: "owned-document",
      requestId: sendDeckChatMessage.mock.calls[0][0].requestId,
    });
    expect(createDeckJob).not.toHaveBeenCalled();
    expect(createDeckChat).not.toHaveBeenCalled();
  });

  it("keeps template and reference uploads separate across removal and retry", async () => {
    const user = userEvent.setup({ applyAccept: false });
    uploadFile.mockImplementation(async (file) => ({ uploadId: file.name }));
    sendDeckChatMessage.mockRejectedValueOnce(new Error("連線中斷")).mockResolvedValueOnce({ id: "turn" });
    const { container } = render(<Studio />);
    await screen.findByRole("button", { name: "上傳範本" });
    const template = screen.getByLabelText("選擇簡報範本");
    const submit = screen.getByRole("button", { name: "送出", exact: true });
    await user.upload(template, new File(["data"], "brief.docx"));
    expect(screen.getByRole("alert")).toHaveTextContent(".pptx");
    const brand = new File(["ppt"], "識別.potx");
    await user.upload(template, brand);
    expect(submit).toBeDisabled();
    await user.upload(container.querySelector("input[type=file]"), new File(["content"], "brief.txt"));
    await user.click(screen.getByRole("button", { name: "移除簡報範本" }));
    expect(screen.getByText("brief.txt")).toBeTruthy();
    await user.upload(template, brand);
    await user.click(submit);
    await screen.findByText("連線中斷");
    await user.click(submit);
    await waitFor(() => expect(screen.queryByText("範本：識別.potx")).toBeNull());
    expect(uploadFile).toHaveBeenCalledTimes(2);
    expect(sendDeckChatMessage.mock.calls[1][0]).toMatchObject({
      sourceUploadId: "brief.txt", templateUploadId: "識別.potx", requestId: sendDeckChatMessage.mock.calls[0][0].requestId,
    });
  });

  it("restyles the entire finished deck only after confirmation, not just the selected slide", async () => {
    const user = userEvent.setup();
    getCurrentDeckChat.mockResolvedValue({ chat: completed });
    uploadFile.mockResolvedValue({ uploadId: "template-upload" });
    sendDeckChatMessage.mockImplementationOnce(async () => {
      getCurrentDeckChat.mockResolvedValue({ chat: { ...completed, revision: 5, proposal: {
        ...proposal, baseVersionId: "current", snapshot: { ...proposal.snapshot, kind: "restyle", templateName: "品牌.pptx" },
      } } });
    });
    render(<Studio />);
    await screen.findByRole("button", { name: "開啟簡報" });
    await user.upload(screen.getByLabelText("選擇簡報範本"), new File(["pptx"], "品牌.pptx"));
    await user.click(screen.getByRole("button", { name: "送出", exact: true }));
    const confirm = await screen.findByRole("button", { name: "套用並另存新版" });
    expect(sendDeckChatMessage.mock.calls[0][0]).toMatchObject({
      templateUploadId: "template-upload", sourceUploadId: undefined, selection: undefined,
    });
    expect(createDeckJob).not.toHaveBeenCalled();
    await user.click(confirm);
    expect(createDeckJob).toHaveBeenCalledWith(expect.objectContaining({ baseVersionId: "current", revision: 5 }));
  });

  it("prevents confirming the old outline while a replacement template is unsent", async () => {
    const user = userEvent.setup();
    getCurrentDeckChat.mockResolvedValue({ chat: { ...base, proposal } });
    render(<Studio />);
    const confirm = await screen.findByRole("button", { name: "一鍵生成" });
    await user.upload(screen.getByLabelText("選擇簡報範本"), new File(["pptx"], "新版.pptx"));
    expect(confirm).toBeDisabled();
    expect(screen.getByRole("button", { name: "送出", exact: true })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "移除簡報範本" }));
    expect(confirm).toBeEnabled();
  });

  it("explains the AI-chosen settings and sends only the adjusted ones", async () => {
    sendDeckChatMessage.mockResolvedValue({ id: "turn" });
    getCurrentDeckChat.mockResolvedValue({ chat: { ...base, proposal: { ...proposal, snapshot: {
      ...proposal.snapshot, settings: { slideCount: 6, imageDensity: "none", recipeId: "general" }, reason: "成本主題六頁即可",
    } } } });
    render(<Studio />);
    const card = await screen.findByRole("region", { name: "簡報大綱" });
    expect(within(card).getByText("成本主題六頁即可")).toBeTruthy();
    expect(within(card).queryByRole("spinbutton", { name: "頁數" })).toBeNull();

    await userEvent.click(within(card).getByRole("button", { name: "調整" }));
    const count = within(card).getByRole("spinbutton", { name: "頁數" });
    await userEvent.clear(count);
    await userEvent.type(count, "10");
    await userEvent.click(within(card).getByRole("button", { name: "依設定更新大綱" }));
    await waitFor(() => expect(sendDeckChatMessage).toHaveBeenCalledOnce());
    expect(sendDeckChatMessage.mock.calls[0][0].settings).toEqual({ slideCount: 10 });
  });
  it("clears the chat only after confirmation and returns to the welcome screen", async () => {
    getCurrentDeckChat.mockResolvedValueOnce({ chat: { ...completed, turns: [{ id: "turn", status: "succeeded", text: "做成本報告", reply: "好" }] } })
      .mockResolvedValue({ chat: null });
    deleteDeckChat.mockResolvedValue(null);
    render(<Studio />);
    await userEvent.click(await screen.findByRole("button", { name: "更多簡報選項" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "清除對話" }));
    const dialog = screen.getByRole("alertdialog", { name: "清除這串簡報對話？" });
    await userEvent.click(within(dialog).getByRole("button", { name: "返回" }));
    expect(deleteDeckChat).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "更多簡報選項" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "清除對話" }));
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "清除對話" }));
    expect(deleteDeckChat).toHaveBeenCalledExactlyOnceWith({ chatId: completed.id, signal: expect.any(AbortSignal) });
    expect(await screen.findByText("今天想創作什麼？")).toBeTruthy();
  });
});