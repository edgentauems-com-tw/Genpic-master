import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import StyleCard from "../StyleCard";
import StyleLibrary from "../StyleLibrary";

const style = {
  id: "style-1",
  name: "水彩手作感",
  description: "柔和的紙張與筆觸",
  previewUrl: "https://example.com/style.jpg",
  tags: ["插畫"],
  visibility: "private",
};

describe("StyleCard", () => {
  afterEach(() => cleanup());

  it("emits a preview action when a card image is clicked", () => {
    const onPreview = vi.fn();

    render(<StyleCard style={style} onApply={vi.fn()} onPreview={onPreview} />);

    fireEvent.click(screen.getByRole("button", { name: `放大查看風格圖片 ${style.name}` }));

    expect(onPreview).toHaveBeenCalledWith(style);
  });

  it("renders origin-local confirmation on the card when feedback is active", () => {
    render(
      <StyleCard
        style={style}
        onApply={vi.fn()}
        feedback={{ action: "apply", label: "已套用風格" }}
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent("已套用風格");
    expect(screen.getByRole("button", { name: "已套用" })).toBeInTheDocument();
  });
});

describe("StyleLibrary origin-local feedback", () => {
  afterEach(() => cleanup());

  it("shows local confirmation only when copy succeeds and suppresses it on failure", async () => {
    const sharedStyle = { ...style, id: "shared-1", visibility: "shared" };
    const onCopyStyle = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    render(
      <StyleLibrary
        savedStyles={[sharedStyle]}
        viewMode="grid"
        scope="shared"
        sort="updated"
        searchQuery=""
        onSearchChange={vi.fn()}
        onScopeChange={vi.fn()}
        onSortChange={vi.fn()}
        onApplyStyle={vi.fn()}
        onCopyStyle={onCopyStyle}
      />
    );

    const copyBtn = screen.getByRole("button", { name: "複製" });
    fireEvent.click(copyBtn);
    await Promise.resolve();
    expect(screen.queryByRole("status")).toBeNull();

    fireEvent.click(copyBtn);
    expect(await screen.findByRole("status")).toHaveTextContent("已複製到我的風格");
  });
});
