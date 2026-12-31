import { useImperativeHandle } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import CreateAssistant from "../CreateAssistant";

const play = vi.fn();
const renderer = vi.fn();
vi.mock("@/hooks/useMediaQuery", () => ({ useMediaQuery: vi.fn() }));
vi.mock("@meowsora/bloub-react", () => ({
  BloubBot({ ref, expression, paused, onRenderStatus }) {
    renderer(onRenderStatus);
    useImperativeHandle(ref, () => ({ play }));
    return <canvas data-testid="bot" data-expression={expression} data-paused={paused} />;
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("keeps the image assistant visible from the start screen through generation without WebGL 2", () => {
  vi.stubGlobal("WebGL2RenderingContext", undefined);
  const { container, rerender } = render(<CreateAssistant mode="image" large />);
  const character = () => container.querySelector('[data-slot="assistant-avatar"] svg');
  expect(character()).toBeInTheDocument();
  const idle = character().innerHTML;
  rerender(<CreateAssistant mode="image" activity="working" />);
  expect(character()).toBeInTheDocument();
  expect(character().innerHTML).not.toBe(idle);
  expect(screen.getByText("圖片助理")).toBeVisible();
});

it("shows a portrait until the first frame and restores it when the renderer loses its context", async () => {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  const { container } = render(<CreateAssistant mode="image" activity="working" />);
  const portrait = () => container.querySelector('[data-slot="assistant-avatar"] svg');
  const report = (status) => act(() => renderer.mock.lastCall[0](status));
  const bot = await screen.findByTestId("bot");
  expect(portrait()).toBeVisible();
  report("ready");
  expect(portrait()).toBeNull();
  report("lost");
  expect(portrait()).toBeVisible();
  expect(bot).toBeInTheDocument();
  report("ready");
  expect(portrait()).toBeNull();
  report("error");
  expect(portrait()).toBeVisible();
  expect(bot).not.toBeInTheDocument();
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
