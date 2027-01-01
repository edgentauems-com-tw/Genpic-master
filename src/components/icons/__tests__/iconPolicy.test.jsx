import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import * as icons from "../index";
import { Spinner } from "@/components/ui/spinner";

afterEach(cleanup);

describe("icon policy", () => {
  it("renders every UI icon as a decorative Phosphor glyph sized by its caller", () => {
    const { container } = render(
      Object.entries(icons).map(([name, Icon]) => (
        <Icon key={name} data-name={name} className="icon-sm" />
      ))
    );
    for (const name of Object.keys(icons)) {
      const svg = container.querySelector(`svg[data-name="${name}"]`);
      expect(svg, name).toHaveAttribute("viewBox", "0 0 256 256");
      expect(svg, name).toHaveAttribute("fill", "currentColor");
      expect(svg, name).not.toHaveAttribute("stroke-width");
      expect(svg.querySelector("path"), name).not.toBeNull();
      expect(svg, name).toHaveClass("icon-sm");
      expect(svg, name).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("changes the actual mode glyph when selected and reserves the second tone for AI actions", () => {
    const { container } = render(
      <>
        <icons.Photo />
        <icons.Photo selected />
        <icons.GenerateImage />
        <icons.GenerateDeck />
        <icons.GenerateVideo />
        <icons.OptimizeText />
        <icons.AutoSelect />
      </>
    );
    const [regular, selected, ...assisted] = container.querySelectorAll("svg");
    expect(regular).toHaveAttribute("data-weight", "regular");
    expect(selected).toHaveAttribute("data-weight", "fill");
    expect(selected.innerHTML).not.toBe(regular.innerHTML);
    expect(regular.querySelector("[opacity]")).toBeNull();
    for (const svg of assisted) {
      expect(svg).toHaveAttribute("data-weight", "duotone");
      expect(svg.querySelector("[opacity]")).not.toBeNull();
    }
  });

  it("keeps named loading status accessible", () => {
    render(<Spinner />);
    expect(screen.getByRole("status", { name: "載入中" })).not.toHaveAttribute("aria-hidden", "true");
  });
});
