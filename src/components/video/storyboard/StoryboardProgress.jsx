import ExecutionHistory from "@/components/chat/ExecutionHistory";
import Reasoning from "@/components/chat/Reasoning";
import { Spinner } from "@/components/ui/spinner";
import { storyboardSteps } from "./progressSteps";

export default function StoryboardProgress({ progress, waitingLabel, status = "running" }) {
  if (!progress) {
    return waitingLabel && (
      <p className="storyboard-enter flex items-center gap-2 text-xs text-muted-foreground" role="status">
        <Spinner className="size-3.5 text-primary" aria-hidden="true" />
        {waitingLabel}
      </p>
    );
  }
  const steps = storyboardSteps(progress, status);
  const current = steps.find((step) => step.status === "running");
  return (
    <ExecutionHistory steps={steps} active={status === "running"} label="分鏡進度">
      {current && <p className="sr-only" role="status">{current.label}{current.detail && `，${current.detail}`}</p>}
      {progress.reasoning && <Reasoning text={progress.reasoning} isThinking={Boolean(current)} label="思考摘要" />}
    </ExecutionHistory>
  );
}
