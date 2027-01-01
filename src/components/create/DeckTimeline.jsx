import { useState } from "react";
import { AlertTriangle, Check, ChevronDown, Close, Loading, MinusCircle, Pending } from "@/components/icons";
import { cn } from "@/lib/utils";
import ExecutionHistory from "@/components/chat/ExecutionHistory";
import { jobSteps, searchSteps } from "@/components/chat/executionSteps";
import Reasoning from "@/components/chat/Reasoning";
import { isDeckWorkActive } from "@/hooks/useDeckChat";
import { buildTimeline } from "./deckSteps";

// Labels for the steps a deck chat turn reports (api/_shared/deckChats.js).
const PLANNING_STEP_LABELS = {
  researching: "確認所需資料",
  reading: "讀取文件",
  settings: "決定簡報設定",
  outline: "撰寫簡報大綱",
  changes: "規劃修改內容",
};

const STATUS_ICON = {
  running: { Icon: Loading, className: "animate-spin text-primary" },
  succeeded: { Icon: Check, className: "text-primary" },
  failed: { Icon: Close, className: "text-destructive" },
  skipped: { Icon: MinusCircle, className: "text-muted-foreground" },
  pending: { Icon: Pending, className: "text-muted-foreground/50" },
};

function StatusIcon({ status, className }) {
  const { Icon, className: statusClass } = STATUS_ICON[status] || STATUS_ICON.pending;
  return <Icon className={cn("h-3.5 w-3.5 shrink-0", statusClass, className)} aria-hidden="true" />;
}

function StepItems({ items }) {
  return (
    <ul className="mt-1 space-y-1 border-l border-border pl-4 ml-1.5">
      {items.map((item) => (
        <li key={item.slideNumber} className="flex min-w-0 items-center gap-1.5">
          {item.status === "failed" ? (
            <AlertTriangle className="icon-xs shrink-0 text-warning" aria-hidden="true" />
          ) : (
            <StatusIcon status={item.status} className="h-3 w-3" />
          )}
          <span
            className={cn(
              "min-w-0 truncate text-xs",
              item.status === "failed" ? "text-warning" : "text-muted-foreground"
            )}
          >
            {item.detail || `第 ${item.slideNumber} 頁`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * 逐步展開的生成歷程。等待 5–15 分鐘時，「現在做到第幾頁、上一頁過了沒」
 * 比單一百分比更能說明進度，失敗時也能直接看出斷在哪一步。
 */
export default function DeckTimeline({ turn, job, events }) {
  const [overrides, setOverrides] = useState({});
  const planning = isDeckWorkActive(turn);
  const working = isDeckWorkActive(job);
  const planningStatus = planning ? "running" : turn.status === "failed" ? "failed" : "completed";
  // A turn reports its steps once a worker starts it.
  const steps = turn.progress
    ? jobSteps({ progress: { ...turn.progress, searches: turn.searches }, labels: PLANNING_STEP_LABELS, status: planningStatus })
    : [
      ...searchSteps(turn.searches),
      {
        id: "planning",
        label: turn.status === "queued" ? "簡報規劃排隊中…" : planning ? "正在規劃簡報…" : "規劃簡報",
        status: planningStatus,
      },
    ];
  const toggle = (stepId, isOpen) =>
    setOverrides((current) => ({ ...current, [stepId]: !isOpen }));

  if (job) {
    const timeline = buildTimeline(events ?? job.events ?? [])
      .filter(({ status }) => status !== "pending" && (working || status !== "running"));
    if (!timeline.length) {
      steps.push({
        id: "job",
        label: job.status === "queued" ? "簡報生成排隊中…" : "製作簡報",
        status: working ? "running" : job.status === "succeeded" ? "completed" : "failed",
      });
    }
    for (const step of timeline) {
      const isOpen = overrides[step.id] ?? step.status === "running";
      steps.push({
        id: step.id,
        status: step.status === "succeeded" ? "completed" : step.status,
        label: step.label,
        detail: step.items.length > 0 && (
          <button type="button" onClick={() => toggle(step.id, isOpen)} aria-expanded={isOpen}
            className="flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {step.items.length} 項
            <ChevronDown className={cn("size-3 transition-transform motion-reduce:transition-none", isOpen && "rotate-180")} aria-hidden="true" />
          </button>
        ),
        extra: <>
          {step.detail && step.detail !== step.label && <p className="line-clamp-2 pl-5.5">{step.detail}</p>}
          {step.items.length > 0 && isOpen && <StepItems items={step.items} />}
        </>,
      });
    }
  }
  return (
    <ExecutionHistory steps={steps} active={planning || working} failed={job?.status === "failed"}>
      {turn.progress?.reasoning && <Reasoning text={turn.progress.reasoning} isThinking={planning} label="思考摘要" />}
    </ExecutionHistory>
  );
}
