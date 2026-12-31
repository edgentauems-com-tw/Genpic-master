import { ChevronRight } from "@/components/icons/lucideControls";
import { AlertCircle, Check, Circle, MinusCircle } from "@/components/icons/lucideStatus";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import WebSearch from "./WebSearch";

const icons = {
  completed: Check, running: Spinner, failed: AlertCircle,
  interrupted: MinusCircle, skipped: MinusCircle, pending: Circle,
};

function Step({ step }) {
  if (step.search) return <WebSearch search={step.search} />;
  const Icon = icons[step.status];
  return (
    <>
      <div className={cn("flex min-w-0 items-center gap-2",
        step.status === "running" && "font-medium text-foreground",
        step.status === "failed" && "text-destructive")}>
        <Icon aria-hidden="true" className={cn("size-3.5 shrink-0",
          (step.status === "completed" || step.status === "running") && "text-primary")} />
        <span className="min-w-0 break-words">{step.label}</span>
        {step.status === "failed" && <span className="shrink-0">失敗</span>}
        {step.status === "interrupted" && <span className="shrink-0">已停止</span>}
        {step.detail && <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">{step.detail}</span>}
      </div>
      {step.extra}
    </>
  );
}

export default function ExecutionHistory({ steps, active, failed, interrupted, label = "執行步驟", children }) {
  if (!steps.length) return children ?? null;
  const completed = steps.filter((step) => step.status === "completed").length;
  const hasFailure = failed || steps.some((step) => step.status === "failed");
  const stopped = interrupted || steps.some((step) => step.status === "interrupted");
  const title = active ? "執行中…" : stopped ? "執行已停止" : hasFailure ? "部分步驟失敗" : `已完成 ${completed} 個步驟`;
  return (
    <details open={active || stopped || hasFailure} className="group/history min-w-0 text-xs text-muted-foreground">
      <summary className="flex min-h-11 w-fit max-w-full cursor-pointer list-none items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-7 [&::-webkit-details-marker]:hidden">
        <span aria-live="polite">{title}</span>
        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 transition-transform duration-150 group-open/history:rotate-90 motion-reduce:transition-none" />
      </summary>
      <div className="space-y-2 border-l border-border pl-3 py-1">
        <ol className="space-y-2" aria-label={label}>
          {steps.map((step) => (
            <li key={step.id} className="min-w-0" aria-current={step.status === "running" ? "step" : undefined}>
              <Step step={step} />
            </li>
          ))}
        </ol>
        {children}
      </div>
    </details>
  );
}
