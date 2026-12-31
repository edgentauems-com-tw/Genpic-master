import { ChevronRight } from "@/components/icons/lucideControls";
import Markdown from "@/components/common/Markdown";

/** The model's reasoning summary: a shimmer while it thinks, then a collapsible block. */
export default function Reasoning({ text, isThinking, label: title = isThinking ? "思考中…" : "已思考" }) {
  const label = <span className={isThinking ? "shimmer truncate" : "truncate"}>{title}</span>;

  if (!text) {
    return isThinking ? (
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
        {label}
      </div>
    ) : null;
  }

  return (
    <details className="group/reasoning border-b border-border/70 pb-1 text-sm text-muted-foreground lg:pb-2">
      <summary className="flex min-h-11 w-fit max-w-full cursor-pointer list-none items-center gap-1.5 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-7 [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronRight
          className="size-3.5 shrink-0 transition-transform duration-150 group-open/reasoning:rotate-90 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>
      <div className="mt-1.5 border-l border-border pl-3">
        <Markdown className="text-xs leading-relaxed" isAnimating={isThinking}>
          {text}
        </Markdown>
      </div>
    </details>
  );
}
