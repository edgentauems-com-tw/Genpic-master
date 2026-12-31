import ExecutionHistory from "@/components/chat/ExecutionHistory";
import Reasoning from "@/components/chat/Reasoning";
import { storyboardSteps } from "./storyboard/progressSteps";
import { isTerminal } from "./videoStatus";

export default function VideoHistory({ turn }) {
  const { status, trace, segments = [], mergeStatus } = turn;
  const failed = status === "failed" || mergeStatus === "failed" || Boolean(turn.error);
  const interrupted = status === "cancelled";
  const outcome = failed ? "failed" : interrupted ? "interrupted" : "running";
  const steps = storyboardSteps(trace, turn.storyboard ? "completed" : outcome);
  if (!steps.length && !turn.storyboard && !turn.projectId) {
    steps.push({ id: "draft", label: "擬定分鏡", status: outcome });
  }
  if (turn.storyboard || turn.projectId) {
    steps.push({ id: "project", label: "建立影片工作", status: turn.projectId ? "completed" : outcome });
  }
  if (segments.length) {
    const done = segments.filter((segment) => segment.status === "succeeded").length;
    steps.push({
      id: "segments",
      label: status === "queued" ? "影片排隊中…" : "生成影片片段",
      status: status === "succeeded" ? "completed" : outcome,
      detail: `${done}／${segments.length} 段`,
    });
  }
  const render = status === "succeeded" && (turn.needsRender ?? segments.length !== 1);
  if (render) {
    steps.push({
      id: "merge", label: "合成影片",
      status: mergeStatus === "merged" ? "completed" : mergeStatus === "failed" ? "failed" : "running",
    });
  }
  const active = !isTerminal(status) || (render && mergeStatus !== "merged" && mergeStatus !== "failed");
  return (
    <ExecutionHistory steps={steps} active={active} failed={failed} interrupted={interrupted}>
      {trace?.reasoning && <Reasoning text={trace.reasoning} isThinking={status === "drafting"} label="思考摘要" />}
    </ExecutionHistory>
  );
}
