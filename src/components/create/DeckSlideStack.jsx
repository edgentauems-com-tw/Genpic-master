import { useLayoutEffect, useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function DeckSlideStack({ slides, previews, selectedPage, onSelect }) {
  const list = useRef(null);
  const initialPage = useRef(selectedPage);

  useLayoutEffect(() => {
    const viewport = list.current;
    const page = viewport.children[initialPage.current - 1];
    if (page && initialPage.current > 1) {
      viewport.scrollTop += page.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
    }
  }, []);

  return (
    <ol ref={list} aria-label="投影片頁面" tabIndex={0}
      className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain rounded-lg px-1 py-1 focus-visible:outline-2 focus-visible:outline-ring">
      {slides.map(({ slideId, slideNumber, title }) => {
        const preview = previews[slideNumber];
        const selected = selectedPage === slideNumber;
        const label = `第 ${slideNumber} 頁${title ? `：${title}` : ""}`;
        const content = (
          <>
            <span className="block aspect-video overflow-hidden bg-muted/40">
              {preview
                ? <img src={preview.url} alt={`第 ${slideNumber} 頁預覽`} loading="lazy" className="h-full w-full object-contain" />
                : <Skeleton className="h-full w-full rounded-none" />}
            </span>
            <span className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-sm">
              <span className="min-w-0 break-words">{label}</span>
              {selected && <span className="shrink-0 text-xs font-medium text-primary">已選取</span>}
            </span>
          </>
        );
        const className = cn("block w-full overflow-hidden rounded-lg border bg-card text-left",
          selected ? "border-primary" : "border-border");

        return (
          <li key={slideId || slideNumber}>
            {onSelect
              ? <button type="button" onClick={() => { if (!selected) onSelect(slideNumber); }}
                aria-label={label} aria-pressed={selected} disabled={!preview}
                className={cn(className, "enabled:hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring")}>{content}</button>
              : <div className={className}>{content}</div>}
          </li>
        );
      })}
    </ol>
  );
}
