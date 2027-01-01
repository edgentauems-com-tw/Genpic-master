import { useImperativeHandle } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import CreateAssistant from "../CreateAssistant";

const play = vi.fn();
const renderer = vi.fn();
vi.mock("@/hooks/useMediaQuery", async (importOriginal) => ({ ...await importOriginal(), useMediaQuery: vi.fn() }));
vi.mock("@meowsora/bloub-react", () => ({
  defineColor: (palette) => palette,
  BloubBot({ ref, color, expression, paused, onRenderStatus, view }) {
    renderer(onRenderStatus, view);
    useImperativeHandle(ref, () => ({ play }));
    return <canvas data-testid="bot" data-expression={expression} data-paused={paused}
      data-body={color.body} data-eyes={color.eyes} />;
  },
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  useMediaQuery.mockReset();
  vi.clearAllMocks();
});

it("looks toward the desktop mouse outside the avatar, then releases the gaze on exit", async () => {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  useMediaQuery.mockImplementation((query) => query.includes("pointer: fine"));
  const { container } = render(<CreateAssistant mode="image" large />);
  await screen.findByTestId("bot");
  const avatar = container.querySelector('[data-slot="assistant-avatar"]');
  avatar.getBoundingClientRect = () => ({ left: 300, top: 200, width: 100, height: 100 });
  vi.useFakeTimers();
  function move(pointerType, clientX, clientY) {
    fireEvent.pointerMove(window, { pointerType, clientX, clientY });
    act(() => vi.advanceTimersToNextFrame());
    return renderer.mock.lastCall[1];
  }
  expect(move("touch", 600, 300)).toBeUndefined();
  const left = move("mouse", 50, 100);
  expect(left.yaw).toBeLessThan(0);
  expect(left.pitch).toBeGreaterThan(0);
  const right = move("mouse", 800, 450);
  expect(right.yaw).toBeGreaterThan(0);
  expect(right.pitch).toBeLessThan(0);
  fireEvent.pointerLeave(document);
  expect(renderer.mock.lastCall[1]).toBeUndefined();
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
  expect(bot).toHaveAttribute("data-body", portrait().querySelector("path").getAttribute("fill"));
  expect(bot).toHaveAttribute("data-eyes", portrait().querySelector("g path").getAttribute("stroke"));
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
