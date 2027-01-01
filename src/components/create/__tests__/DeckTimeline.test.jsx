import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import DeckTimeline from "../DeckTimeline";

const events = [
  { id: 1, step: "source", status: "skipped", detail: "直接依主題生成，未使用參考文件" },
  { id: 2, step: "outline", status: "succeeded", detail: "《AI 導入》共 6 頁" },
  { id: 3, step: "slides", status: "running", detail: "逐頁設計版面，共 6 頁" },
  { id: 4, step: "slides", status: "succeeded", slideNumber: 1, detail: "第 1 頁完成" },
  { id: 5, step: "slides", status: "running", slideNumber: 2, detail: "設計第 2 頁：現況" },
];
const turn = { status: "succeeded", searches: [] };
const job = { status: "processing" };

describe("DeckTimeline", () => {
  afterEach(() => cleanup());

  it("shows reported stages with the running step expanded, not unstarted stages", () => {
    render(<DeckTimeline turn={turn} job={job} events={events} />);

    expect(screen.getByText("解析素材")).toBeInTheDocument();
    expect(screen.queryByText("匯出 PowerPoint")).toBeNull();
    expect(screen.getByText("第 1 頁完成")).toBeInTheDocument();
    expect(screen.getByText("設計第 2 頁：現況")).toBeInTheDocument();
    expect(screen.getByRole("button", { expanded: true })).toBeInTheDocument();
  });

  it("collapses the slide details on demand", async () => {
    const user = userEvent.setup();
    render(<DeckTimeline turn={turn} job={job} events={events} />);

    await user.click(screen.getByRole("button", { expanded: true }));

    expect(screen.queryByText("第 1 頁完成")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { expanded: false })).toBeInTheDocument();
  });

  it("lists the planning steps, searches and reasoning as the turn reports them", () => {
    const planning = {
      status: "processing",
      searches: [{ id: "ws_1", status: "completed", query: "AI 導入", sources: [] }],
      progress: { steps: ["researching", "settings", "outline"], step: "settings", reasoning: "先看公開案例" },
    };
    const { rerender } = render(<DeckTimeline turn={planning} />);
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps[0]).toHaveTextContent("確認所需資料");
    expect(steps[1]).toHaveTextContent("AI 導入");
    expect(steps[2]).toHaveAttribute("aria-current", "step");
    expect(steps[3]).toHaveTextContent("撰寫簡報大綱");
    expect(screen.getByText("思考摘要")).toBeInTheDocument();

    rerender(<DeckTimeline turn={{ ...planning, status: "failed" }} />);
    expect(screen.queryByText("撰寫簡報大綱")).toBeNull();
    expect(screen.getByText("部分步驟失敗")).toBeVisible();
  });

  it("covers planning, queueing, and completion without counting skipped steps or individual slides", async () => {
    const { rerender } = render(<DeckTimeline turn={{ status: "processing" }} />);
    expect(screen.getByText("正在規劃簡報…")).toBeVisible();
    rerender(<DeckTimeline turn={turn} job={{ status: "queued" }} />);
    expect(screen.getByText("簡報生成排隊中…")).toBeVisible();
    rerender(<DeckTimeline turn={turn} job={{ status: "succeeded", events: [
      ...events, { id: 6, step: "slides", status: "succeeded" },
    ] }} />);
    const title = screen.getByText("已完成 3 個步驟");
    expect(title.closest("details")).not.toHaveAttribute("open");
    await userEvent.click(title);
    expect(screen.getByText("逐頁設計版面")).toBeVisible();
  });
});
