import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import AssetCenter from "../AssetCenter";

const center = (props) => (
  <MemoryRouter>
    <AssetCenter {...props} />
  </MemoryRouter>
);

describe("AssetCenter", () => {
  afterEach(cleanup);

  it.each([
    ["images", "historyLoading", "historyError", "還沒有生成過的圖片"],
    ["templates", "templatesLoading", "templatesError", "尚未儲存任何範本"],
  ])("only shows an empty %s collection after a successful load", (initialSection, loading, error, title) => {
    const props = { initialSection, onGoCreate: vi.fn() };
    const { rerender } = render(center({ ...props, [loading]: true }));
    expect(screen.getByRole("status")).toHaveTextContent("正在載入素材");
    expect(screen.queryByText(title)).not.toBeInTheDocument();

    rerender(center({ ...props, [error]: "無法取得素材" }));
    expect(screen.getByRole("alert")).toHaveTextContent("無法取得素材");
    expect(screen.queryByText(title)).not.toBeInTheDocument();

    rerender(center(props));
    expect(screen.getByRole("heading", { name: title })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /開始創作|前往快速創作/ }));
    expect(props.onGoCreate).toHaveBeenCalledWith();
  });

  it("clears the shared search instead of offering creation when no image matches", () => {
    const onHistorySearchChange = vi.fn();
    render(center({
      historyItems: [{ id: "1", userScript: "海報" }],
      historySearchQuery: "插畫",
      onHistorySearchChange,
      onGoCreate: vi.fn(),
    }));
    expect(screen.queryByRole("button", { name: "開始創作" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "清除搜尋" }));
    expect(onHistorySearchChange).toHaveBeenCalledWith("");
  });

  it("offers video creation only when the video workspace is available", () => {
    const props = { initialSection: "videos", onGoCreate: vi.fn() };
    const { rerender } = render(center({ ...props, videoSessions: null }));
    expect(screen.getByText("還沒有生成過的影片")).toBeVisible();
    expect(screen.queryByRole("button", { name: "開始影片創作" })).not.toBeInTheDocument();

    rerender(center({ ...props, videoSessions: { items: [] } }));
    fireEvent.click(screen.getByRole("button", { name: "開始影片創作" }));
    expect(props.onGoCreate).toHaveBeenCalledWith("video");
  });
});
