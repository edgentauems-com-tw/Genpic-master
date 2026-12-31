import React, { useCallback, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
} from "@/components/icons/lucideControls";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STYLE_DIMENSIONS } from "./styleDimensions";

/**
 * StylePalette — 8 維度風格屬性調色盤（受控元件）
 * selected: { dimensionId: string[] }  由父元件管理
 * onSelectedChange(newSelected): 通知父元件更新
 */
export default function StylePalette({
  selected = {},
  onSelectedChange,
  collapsible = true,
  defaultCollapsed = true,
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  const activeCount = useMemo(
    () => STYLE_DIMENSIONS.reduce((sum, d) => sum + (selected[d.id]?.length ?? 0), 0),
    [selected]
  );

  const toggleTag = useCallback(
    (dimensionId, tag) => {
      const dimTags = selected[dimensionId] || [];
      const isActive = dimTags.includes(tag);
      const next = isActive
        ? { ...selected, [dimensionId]: dimTags.filter((t) => t !== tag) }
        : { ...selected, [dimensionId]: [...dimTags, tag] };
      onSelectedChange?.(next);
    },
    [selected, onSelectedChange]
  );

  const handleClear = useCallback(() => {
    onSelectedChange?.({});
  }, [onSelectedChange]);

  const paletteContent = (
    <CardContent className={cn("space-y-4", collapsible ? "border-t border-border p-4" : "p-1")}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-6">
        {STYLE_DIMENSIONS.map(({ id, label, tags, swatches }) => (
          <div key={id} className="space-y-2">
            <p className="text-sm font-semibold text-foreground">{label}</p>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => {
                const isActive = (selected[id] || []).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => toggleTag(id, tag)}
                    className={cn(
                      "inline-flex min-h-11 touch-manipulation items-center gap-2 rounded-lg border px-3 py-2 text-sm leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 lg:min-h-9",
                      isActive
                        ? "border-primary bg-primary/10 font-semibold text-primary inset-ring-1 inset-ring-primary hover:bg-primary/15"
                        : "border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    {swatches?.[tag] && (
                      <span
                        className="size-3.5 shrink-0 rounded-full ring-1 ring-foreground/15"
                        style={{ background: swatches[tag] }}
                        aria-hidden="true"
                      />
                    )}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-border/60 pt-3">
        <button
          type="button"
          onClick={handleClear}
          className="min-h-11 touch-manipulation rounded-lg border border-border bg-background px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-border/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        >
          清空風格
        </button>
      </div>
    </CardContent>
  );

  if (!collapsible) {
    return paletteContent;
  }

  return (
    <Card className="rounded-2xl border-border bg-card">
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="flex min-h-11 w-full touch-manipulation items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-expanded={!collapsed}
      >
        <span className="min-w-0 space-y-0.5">
          <span className="block text-sm font-semibold text-foreground">風格調色盤</span>
          <span className="block truncate text-xs text-muted-foreground">
            選擇畫風、情緒、光線等維度，精確引導生圖風格。
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {activeCount > 0 && (
            <Badge
              variant="outline"
              className="border-primary/20 bg-primary/5 px-2 py-0 text-primary"
            >
              已套用 {activeCount}
            </Badge>
          )}
          {collapsed ? (
            <ChevronDown className="icon-sm text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronUp className="icon-sm text-muted-foreground" aria-hidden="true" />
          )}
        </span>
      </button>

      <div
        aria-hidden={collapsed}
        inert={collapsed}
        className={cn(
          "grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
          collapsed
            ? "pointer-events-none grid-rows-[0fr] opacity-0"
            : "grid-rows-[1fr] opacity-100"
        )}
      >
        <div className="min-h-0 overflow-hidden">{paletteContent}</div>
      </div>
    </Card>
  );
}
