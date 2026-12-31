import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import ChatStartView from "../ChatStartView";

const renderStart = (historyItems, props) => {
  const onContinue = vi.fn();
  render(
    <MemoryRouter>
      <ChatStartView layout={{ mode: "image", active: true, isMobile: false }} historyItems={historyItems} onContinue={onContinue} {...props}>
        <textarea aria-label="訊息" />
      </ChatStartView>
    </MemoryRouter>
  );
  return onContinue;
};

describe("ChatStartView", () => {
  afterEach(cleanup);

  it("lists recent images and continues editing the picked one", () => {
    const items = [
      { id: "h1", imageUrl: "data:image/png;base64,a", userScript: "Q3 營收結構" },
      { id: "h2", imageUrl: "", userScript: "沒有圖片" },
      { id: "h3", imageUrl: "poster.jpg", videoProjectId: "v1", userScript: "影片" },
      { id: "h4", imageUrl: "/api/image-jobs/job-1/image", userScript: " ", fullPrompt: "城市夜景" },
    ];
    const onContinue = renderStart(items);

    expect(screen.getByRole("heading", { name: "我的近期作品" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "提示詞範例" })).toBeNull();
    expect(screen.queryByRole("button", { name: /沒有圖片/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /影片/ })).toBeNull();
    expect(screen.getByRole("button", { name: "接續修改：城市夜景" }).querySelector("img"))
      .toHaveAttribute("src", items[3].imageUrl);
    fireEvent.click(screen.getByRole("button", { name: "接續修改：Q3 營收結構" }));
    expect(onContinue).toHaveBeenCalledWith(items[0]);
    expect(screen.getByRole("link", { name: "在素材中心查看全部" }).getAttribute("href")).toBe("/library?section=images");
  });

  it("keeps examples unavailable while waiting for past work", () => {
    renderStart([], { historyLoading: true });
    expect(screen.queryByRole("heading", { name: "提示詞範例" })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("載入近期作品");
    expect(screen.getByRole("textbox")).toBeEnabled();
  });

  it("reports a history error rather than showing examples", () => {
    renderStart([], { historyError: "無法讀取近期作品" });
    expect(screen.getByRole("alert")).toHaveTextContent("無法讀取近期作品");
    expect(screen.queryByRole("heading", { name: "提示詞範例" })).toBeNull();
  });

  it("offers image prompts without treating examples as earlier work", () => {
    const onSuggest = vi.fn();
    const onContinue = renderStart([{ id: "v", videoProjectId: "v1" }], { onSuggest });

    expect(screen.queryByRole("heading", { name: "我的近期作品" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /山線慢旅/ }));
    expect(onSuggest).toHaveBeenCalledWith(expect.stringContaining("旅行海報"));
    expect(onContinue).not.toHaveBeenCalled();
  });

  it("does not replace an existing draft with an example", () => {
    const onSuggest = vi.fn();
    renderStart([], { hasDraft: true, onSuggest });
    fireEvent.click(screen.getByRole("button", { name: /山線慢旅/ }));
    expect(onSuggest).not.toHaveBeenCalled();
  });
});
