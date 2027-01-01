import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AssetViewModeToggle from "../AssetViewModeToggle";
import { normalizeViewMode } from "../viewMode";

describe("AssetViewModeToggle", () => {
  afterEach(cleanup);

  it("marks the current mode and changes mode on selection", () => {
    const onChange = vi.fn();

    const { rerender } = render(
      <AssetViewModeToggle value="grid" onChange={onChange} />
    );

    expect(screen.getByRole("button", { name: "網格模式" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "網格模式" }).querySelector("svg")).toHaveAttribute("data-weight", "fill");
    expect(screen.getByRole("button", { name: "條列模式" })).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "表格模式" }));

    expect(onChange).toHaveBeenCalledWith("table");

    rerender(<AssetViewModeToggle value="table" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "表格模式" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "表格模式" }).querySelector("svg")).toHaveAttribute("data-weight", "fill");
    expect(screen.getByRole("button", { name: "網格模式" }).querySelector("svg")).toHaveAttribute("data-weight", "regular");
  });

  it("falls back to table for an absent or invalid view", () => {
    expect(normalizeViewMode()).toBe("table");
    expect(normalizeViewMode("kanban")).toBe("table");
  });
});
