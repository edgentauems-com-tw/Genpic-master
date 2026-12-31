import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
    const details = screen.getByText("思考中…").closest("details");
    expect(details).not.toHaveAttribute("open");
    fireEvent.click(screen.getByText("思考中…"));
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
    renderThread(assistant({ input: { searches: [{ id: "ws_1", status: "searching", query: "", sources: [] }] } }));

    expect(screen.getByText("正在搜尋網路…")).toBeInTheDocument();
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
