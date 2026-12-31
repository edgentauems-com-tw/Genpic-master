import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ChatThread from "../ChatThread";

const assistant = (overrides = {}) => ({
  id: "m-1",
  turnId: "t-1",
  role: "assistant",
  content: "",
  images: [],
  status: "responding",
  error: null,
  input: {},
  ...overrides,
});

const renderThread = (message) =>
  render(
    <ChatThread
      messages={[message]}
      hasOlderMessages={false}
      onLoadOlder={vi.fn()}
      isLoading={false}
      selectedJobId={null}
      onSelectVersion={vi.fn()}
      getVersion={() => null}
    />
  );

afterEach(cleanup);

it("reveals the scrollbar only while scrolling and restarts the hide delay on each scroll", () => {
  vi.useFakeTimers();
  try {
    renderThread(assistant({ status: "completed", content: "完成" }));
    const viewport = screen.getByRole("region", { name: "對話內容" });
    fireEvent.scroll(viewport);
    expect(viewport).not.toHaveAttribute("data-scrolling");
    fireEvent.wheel(viewport);
    expect(viewport).not.toHaveAttribute("data-scrolling");
    fireEvent.scroll(viewport);
    expect(viewport).toHaveAttribute("data-scrolling");
    vi.advanceTimersByTime(400);
    fireEvent.scroll(viewport);
    vi.advanceTimersByTime(400);
    expect(viewport).toHaveAttribute("data-scrolling");
    vi.advanceTimersByTime(300);
    expect(viewport).not.toHaveAttribute("data-scrolling");
  } finally {
    vi.useRealTimers();
  }
});

describe("ChatThread user attachments", () => {
  it("opens the sent upload independently of the generated version and keeps the style label", async () => {
    const user = userEvent.setup();
    renderThread({
      role: "user", turnId: "1", content: "請參考這張圖",
      input: { attachmentUploadId: "upload-1", sourceJobId: "job-1", style: { name: "水彩" } },
    });
    expect(screen.getByText("水彩")).toBeVisible();
    expect(screen.getByRole("img", { name: "附圖" })).toHaveAttribute("src", "/api/uploads/upload-1/image");
    await user.click(screen.getByRole("button", { name: "放大查看附圖" }));
    const dialog = screen.getByRole("dialog", { name: "放大查看附圖" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/api/uploads/upload-1/image");
  });

  it("can retry an unavailable upload without losing the message", async () => {
    const user = userEvent.setup();
    renderThread({ role: "user", turnId: "2", content: "改成橫式", input: { attachmentUploadId: "upload-2" } });
    fireEvent.error(screen.getByRole("img", { name: "附圖" }));
    expect(screen.getByText("改成橫式")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /附圖載入失敗/ }));
    expect(screen.getByRole("img", { name: "附圖" })).toHaveAttribute("src", "/api/uploads/upload-2/image");
  });

  it("does not show edit masks as attachments", () => {
    renderThread({ role: "user", turnId: "3", content: "改天空", input: { maskUploadId: "mask", sourceJobId: "job" } });
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("ChatThread reply actions", () => {
  it("copies the reply once and targets the chosen image instead of the active version", async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn();
    const onPreciseEdit = vi.fn();
    const images = ["first", "second"].map((jobId) => ({ jobId, status: "succeeded" }));
    render(
      <ChatThread messages={[assistant({ status: "completed", images, content: "兩張海報" })]}
        selectedJobId="first" getVersion={(id) => ({ id, imageUrl: `/${id}.png` })}
        onDownload={onDownload} onPreciseEdit={onPreciseEdit} />
    );
    await user.click(screen.getByRole("button", { name: "複製回覆" }));
    expect(await navigator.clipboard.readText()).toBe("兩張海報");
    await user.click(screen.getAllByRole("button", { name: "下載圖片" })[1]);
    expect(onDownload).toHaveBeenCalledWith({ id: "second", imageUrl: "/second.png" });
    await user.click(screen.getAllByRole("button", { name: "更多圖片選項" })[1]);
    await user.click(screen.getByRole("menuitem", { name: "精確編輯" }));
    expect(onPreciseEdit).toHaveBeenCalledWith("second");
  });
});

describe("ChatThread reasoning", () => {
  it("shows a plain thinking placeholder until a summary arrives, then expands it on click", () => {
    const { rerender } = renderThread(assistant());
    expect(screen.getByText("思考中…")).toBeInTheDocument();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();

    rerender(
      <ChatThread
        messages={[assistant({ input: { reasoning: "**確認需求**\n\n資訊足夠，直接畫。" } })]}
        hasOlderMessages={false}
        onLoadOlder={vi.fn()}
        isLoading={false}
        selectedJobId={null}
        onSelectVersion={vi.fn()}
        getVersion={() => null}
      />
    );
    const details = screen.getByText("思考摘要").closest("details");
    expect(details).not.toHaveAttribute("open");
    fireEvent.click(screen.getByText("思考摘要"));
    expect(details).toHaveAttribute("open");
    expect(screen.getByText("資訊足夠，直接畫。")).toBeInTheDocument();
  });

  it("keeps a finished reply's reasoning behind a collapsed 已思考 label", () => {
    renderThread(assistant({ status: "completed", content: "好的。", input: { reasoning: "先確認" } }));

    expect(screen.queryByText("思考中…")).not.toBeInTheDocument();
    expect(screen.getByText("已思考").closest("details")).not.toHaveAttribute("open");
  });

  it("shows nothing for a finished reply without a summary", () => {
    renderThread(assistant({ status: "completed", content: "好的。" }));

    expect(screen.queryByText("已思考")).not.toBeInTheDocument();
  });
});

describe("ChatThread execution history", () => {
  it("shows tools after text starts, then folds only once the image finishes and preserves the summary", () => {
    const steps = [{ kind: "preferences", status: "completed" }, { kind: "analysis", status: "running", preparing: "refine_image" }];
    const { rerender } = renderThread(assistant({ content: "我來修改。", input: { steps } }));
    expect(screen.getByText("正在準備修改圖片…")).toBeVisible();
    expect(screen.getByText("執行中…").closest("details")).toHaveAttribute("open");
    const input = {
      steps: ["preferences", "analysis", "prompt", "refine_image"].map((kind) => ({ kind, status: "completed" })),
      reasoning: "確認修改位置",
    };
    const show = (status, imageStatus) => rerender(<ChatThread messages={[assistant({
      status, input, images: [{ jobId: "one", action: "refine", status: imageStatus }],
    })]} getVersion={() => null} />);
    show("image_pending", "queued");
    expect(screen.getByText("圖片排隊中…")).toBeVisible();
    show("image_pending", "processing");
    expect(screen.getByText("正在修改圖片…")).toBeVisible();
    show("completed", "succeeded");
    const title = screen.getByText("已完成 5 個步驟");
    expect(title.closest("details")).not.toHaveAttribute("open");
    fireEvent.click(title);
    expect(screen.getByText("已呼叫圖片修改工具")).toBeVisible();
    fireEvent.click(screen.getByText("已思考"));
    expect(screen.getByText("確認修改位置")).toBeVisible();
  });

  it("does not announce success for mixed results or a stopped tool", () => {
    const { rerender } = renderThread(assistant({ status: "completed",
      images: [{ jobId: "one", status: "succeeded" }, { jobId: "two", status: "failed" }],
    }));
    expect(screen.getByText("部分步驟失敗")).toBeVisible();
    expect(screen.getByText(/第 2 張/)).toBeVisible();
    rerender(<ChatThread messages={[assistant({ status: "interrupted",
      input: { steps: [{ kind: "analysis", status: "interrupted" }] },
    })]} />);
    expect(screen.getByText("執行已停止")).toBeVisible();
    expect(screen.queryByText(/已完成 .* 個步驟/)).toBeNull();
  });
});

describe("ChatThread pending images", () => {
  it("tags a running image with its phase, progress and elapsed time", () => {
    renderThread(assistant({
      createdAt: new Date(Date.now() - 12_000).toISOString(),
      images: [{ jobId: "j-1", action: "generate", status: "processing" }],
    }));

    const tag = screen.getByText("建立構圖中").closest("[role=status]");
    expect(tag).toHaveTextContent(/\d+%・1[23]s/);
  });
  it("shows a failed image's error once, in its tile", () => {
    const error = { code: "image_failed", message: "生成結果被安全審查擋下" };
    renderThread(assistant({
      status: "failed",
      error,
      images: [{ jobId: "j-1", action: "generate", status: "failed", error }],
    }));

    expect(screen.getAllByText("生成結果被安全審查擋下")).toHaveLength(1);
  });
});

describe("ChatThread web searches", () => {
  it("shows a running search instead of the thinking placeholder", () => {
    renderThread(assistant({ input: {
      steps: [{ kind: "preferences", status: "completed" }, { kind: "analysis", status: "running" }],
      searches: [{ id: "ws_1", status: "searching", query: "", sources: [] }],
    } }));

    expect(screen.getByText("正在搜尋網路…")).toBeInTheDocument();
    expect(screen.queryByText("分析創作需求")).toBeNull();
    expect(screen.queryByText("思考中…")).not.toBeInTheDocument();
  });

  it("lists a finished search's sources as external links", () => {
    renderThread(assistant({
      status: "completed",
      content: "主燈是駿馬。",
      input: {
        searches: [
          {
            id: "ws_1",
            status: "completed",
            query: "台北燈會 主燈",
            sources: [
              { url: "https://lantern.example.com/a", title: "燈會官網" },
              { url: "https://www.news.example.com/b", title: "" },
            ],
          },
          { id: "ws_2", status: "failed", query: "主燈 尺寸", sources: [] },
        ],
      },
    }));

    fireEvent.click(screen.getByText("已搜尋網路：台北燈會 主燈"));
    const official = screen.getByRole("link", { name: "燈會官網" });
    expect(official).toHaveAttribute("href", "https://lantern.example.com/a");
    expect(official).toHaveAttribute("target", "_blank");
    expect(official).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "news.example.com" })).toBeInTheDocument();
    expect(screen.getByText("搜尋網路失敗：主燈 尺寸")).toBeInTheDocument();
  });
});
