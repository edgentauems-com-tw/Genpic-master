import { useImperativeHandle } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import CreateAssistant from "../CreateAssistant";

const play = vi.fn();
vi.mock("@/hooks/useMediaQuery", () => ({ useMediaQuery: vi.fn() }));
vi.mock("@meowsora/bloub-react", () => ({
  BloubBot({ ref, expression, paused }) {
    useImperativeHandle(ref, () => ({ play }));
    return <canvas data-testid="bot" data-expression={expression} data-paused={paused} />;
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("celebrates a newly finished job once, not a restored reply or a change to motion preferences", async () => {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  useMediaQuery.mockReturnValue(false);
  const view = (activity) => <CreateAssistant mode="video" activity={activity} />;
  const { rerender } = render(view("completed"));
  const bot = await screen.findByTestId("bot");
  expect(play).not.toHaveBeenCalled();
  rerender(view("working"));
  rerender(view("completed"));
  expect(play).toHaveBeenCalledExactlyOnceWith("hop");

  useMediaQuery.mockReturnValue(true);
  rerender(view("working"));
  expect(bot).toHaveAttribute("data-paused", "true");
  rerender(view("completed"));
  expect(bot).toHaveAttribute("data-expression", "smile");
  expect(play).toHaveBeenCalledTimes(1);
});
