import { activeStepIndex, buildTimeline } from "./deckSteps";

export function imageActivity({ messages, sending, error, draft, attachment }) {
  const reply = messages.at(-1);
  if (error) return "failed";
  if (sending && sending.turnId !== reply?.turnId) return "thinking";
  if (reply?.role !== "assistant") return draft.trim() || attachment ? "listening" : "idle";
  if (reply.error || reply.status === "failed") return "failed";
  if (reply.status === "interrupted") return "stopped";
  const step = reply.input?.steps?.at(-1);
  if (step?.status === "failed") return "failed";
  if (step?.status === "interrupted") return "stopped";
  if (step?.status === "running" && (step.preparing || step.kind !== "analysis")) return "working";
  if (reply.images.some(({ status }) => status === "processing" || status === "queued")) return "working";
  if (reply.images.some(({ status }) => status === "failed")) return "failed";
  if (reply.status === "responding") {
    if (reply.input?.searches?.some(({ status }) => status === "searching")) return "exploring";
    return reply.content ? "replying" : "thinking";
  }
  return reply.status === "completed" ? "completed" : "idle";
}

export function videoActivity({ pending, latest, progress, error, brief, source, uploading }) {
  if (error) return "failed";
  if (uploading || pending === "frame") return "exploring";
  const step = pending ? progress?.step : latest?.turn?.status === "drafting" && latest.turn.trace?.step;
  if (step === "writing") return "working";
  if (step === "thinking" || step === "checking") return "thinking";
  if (step === "reading" || step === "researching" || step === "images") return "exploring";
  if (pending) return pending === "draft" || pending === "script" ? "exploring" : "thinking";
  const turn = latest?.turn;
  if (!turn) {
    if (latest?.message?.kind === "error") return "failed";
    if (["storyboard", "question"].includes(latest?.message?.kind)) return "reviewing";
    return brief.trim() || source ? "listening" : "idle";
  }
  if (turn.status === "cancelled") return "stopped";
  if (turn.status === "failed" || turn.mergeStatus === "failed" || turn.error) return "failed";
  if (turn.status === "drafting") return "exploring";
  if (turn.mergeStatus === "merging") return "working";
  if (turn.status === "succeeded") {
    const needsRender = turn.needsRender ?? turn.segments?.length !== 1;
    return needsRender && turn.mergeStatus !== "merged" ? "working" : "completed";
  }
  if (turn.segments?.some(({ status }) => status === "processing")) return "rendering";
  return turn.status === "queued" ? "queued" : "rendering";
}

export function deckActivity({ chat, action, pending, working, tracking, events, error, draft, file }) {
  const turn = chat?.turns.at(-1);
  if (error) return "failed";
  if (working) {
    if (!tracking) return "stopped";
    const steps = buildTimeline(events);
    const step = steps[activeStepIndex(steps)];
    if (step?.status === "failed") return "failed";
    if (step?.id === "source") return "exploring";
    if (step?.id === "outline" || step?.id === "quality") return "thinking";
    if (step?.id === "design") return "designing";
    if (step?.id === "images") return "rendering";
    if (step?.id === "export") return "exporting";
    return !step && working.status === "queued" ? "queued" : "working";
  }
  if (action === "send") return file ? "exploring" : "thinking";
  if (action === "confirm") return "queued";
  if (pending) return ["researching", "reading"].includes(turn?.progress?.step) ? "exploring" : "thinking";
  if (turn?.error_message || turn?.status === "failed") return "failed";
  if (chat?.proposal) return "reviewing";
  if (chat?.jobs[0]?.status === "failed") return "failed";
  if (chat?.versionId || turn?.reply) return "completed";
  return draft.trim() || file ? "listening" : "idle";
}
