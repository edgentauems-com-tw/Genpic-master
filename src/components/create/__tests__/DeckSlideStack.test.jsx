import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DeckSlideStack from "../DeckSlideStack";

const slides = [
  { slideId: "cover", slideNumber: 1, title: "封面" },
  { slideId: "results", slideNumber: 2, title: "成果" },
];
const previews = { 1: { url: "blob:cover" }, 2: { url: "blob:results" } };

describe("DeckSlideStack", () => {
  afterEach(cleanup);

  it("renders all previews in page order without selecting a page to see it", () => {
    render(<DeckSlideStack slides={slides} previews={previews} selectedPage={1} onSelect={vi.fn()} />);
    const pages = within(screen.getByRole("list", { name: "投影片頁面" })).getAllByRole("listitem");
    expect(pages.map((page) => within(page).getByRole("img").getAttribute("src")))
      .toEqual(["blob:cover", "blob:results"]);
  });

  it("keeps the selected page and allows choosing another once its preview arrives", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<DeckSlideStack slides={slides} previews={{ 1: previews[1] }} selectedPage={1} onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: "第 2 頁：成果" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "第 1 頁：封面", pressed: true }));
    expect(onSelect).not.toHaveBeenCalled();

    rerender(<DeckSlideStack slides={slides} previews={previews} selectedPage={1} onSelect={onSelect} />);
    await user.click(screen.getByRole("button", { name: "第 2 頁：成果" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("renders historical slides without edit selection controls", () => {
    render(<DeckSlideStack slides={slides} previews={previews} />);
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
