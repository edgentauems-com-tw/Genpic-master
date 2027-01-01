import React from "react";
import { AlertCircle, Download, Edit, Grid, Play } from "@/components/icons";
import { cn } from "@/lib/utils";
import { segmentStatusLabel } from "./videoStatus";
import VideoStream from "./VideoStream";
import { videoDownloadUrl } from "@/services/aiService";
import { videoFileName } from "./videoFileName";

const MODES = [
  { value: "grid", label: "網格", Icon: Grid },
  { value: "player", label: "播放", Icon: Play },
];

/** Switches the segment view between the card grid and the sequential player. */
export function ViewModeToggle({ mode, onChange, dark = false }) {
  return (
    <div
      role="group"
      aria-label="分段檢視方式"
      className={cn("flex shrink-0 rounded-lg p-0.5", dark ? "bg-white/10" : "bg-muted")}
    >
      {MODES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => onChange(value)}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs press-feedback transition-colors duration-(--motion-hover) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            mode === value
              ? dark ? "bg-white/20 font-semibold text-white" : "bg-card font-semibold text-foreground shadow-sm"
              : dark ? "text-white/70 hover:text-white" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon selected={mode === value} className="size-3.5" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

// Only one segment plays at a time.
const pauseOthers = (event) => {
  event.currentTarget
    .closest("[data-segment-grid]")
    ?.querySelectorAll("video")
    .forEach((video) => {
      if (video !== event.currentTarget) video.pause();
    });
};

function SegmentCard({ segment, title, dark, onEdit }) {
  const failed = segment.status === "failed";
  const ready = segment.status === "succeeded";
  return (
    <li className="flex min-w-0 flex-col gap-1.5">
      <div
        className={cn(
          "relative aspect-video overflow-hidden rounded-xl",
          ready ? "bg-black" : failed
            ? "border border-destructive/30 bg-destructive/5"
            : dark ? "bg-white/5" : "border border-border/70 bg-muted/50"
        )}
      >
        {ready ? (
          <VideoStream
            jobId={segment.jobId}
            controls
            playsInline
            preload="metadata"
            onPlay={pauseOthers}
            aria-label={`第 ${segment.index + 1} 段影片`}
            className="size-full object-contain animate-in fade-in duration-(--motion-enter) ease-emphasized"
          />
        ) : failed ? (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 p-3 text-center text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <p className="line-clamp-3" role="alert">{segment.error?.message || "生成失敗"}</p>
            {onEdit && (
              <button
                type="button"
                className="mt-1 inline-flex h-7 items-center gap-1 rounded-md border border-destructive/30 bg-card px-2.5 font-medium text-foreground press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => onEdit(segment)}
              >
                <Edit className="size-3.5" aria-hidden="true" />修改這段分鏡
              </button>
            )}
          </div>
        ) : segment.status === "cancelled" ? (
          <p className="flex size-full items-center justify-center text-xs text-muted-foreground">已取消</p>
        ) : (
          <>
            <div className="image-generation-dots pointer-events-none absolute inset-0" aria-hidden="true" />
            <p className={cn("absolute inset-0 flex items-center justify-center gap-2 text-xs font-medium", dark ? "text-white/80" : "text-foreground")}>
              <span className="image-generation-status-dot size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
              {segmentStatusLabel(segment)}
            </p>
          </>
        )}
      </div>
      <div className={cn("flex min-w-0 items-center justify-between gap-2 px-0.5 text-xs", dark ? "text-white/80" : "text-muted-foreground")}>
        <span className="truncate tabular-nums">
          第 {segment.index + 1} 段{segment.durationSeconds ? ` · ${segment.durationSeconds} 秒` : ""}
          {segment.reused && " · 沿用"}
        </span>
        <span className="flex shrink-0 items-center">
          {onEdit && (
            <button
              type="button"
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-md px-2 press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                dark ? "hover:bg-white/10 hover:text-white" : "hover:bg-muted hover:text-foreground"
              )}
              onClick={() => onEdit(segment)}
              aria-label={`修改第 ${segment.index + 1} 段`}
            >
              <Edit className="size-3.5" aria-hidden="true" />修改
            </button>
          )}
          {ready && (
            <a
              href={videoDownloadUrl({ jobId: segment.jobId })}
              download={videoFileName(title, "mp4", segment.index + 1)}
              className={cn(
                "inline-flex size-7 shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                dark ? "hover:bg-white/10 hover:text-white" : "hover:bg-muted hover:text-foreground"
              )}
              aria-label={`下載第 ${segment.index + 1} 段`}
            >
              <Download className="size-3.5" aria-hidden="true" />
            </a>
          )}
        </span>
      </div>
    </li>
  );
}

/**
 * Every segment of a turn as a card: finished segments play inline, the rest
 * show their queue, generation or failure state as they progress. `title`
 * names downloaded segment files; `onEdit`, when given, opens a segment's
 * shots for editing.
 */
export default function SegmentGrid({ turn, title, dark = false, onEdit, className }) {
  return (
    <ul
      data-segment-grid
      aria-label="影片分段"
      className={cn("grid content-start gap-3 overflow-y-auto grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))]", className)}
    >
      {turn.segments.map((segment) => (
        <SegmentCard
          key={segment.jobId}
          segment={segment}
          title={title}
          dark={dark}
          onEdit={onEdit && segment.shotIds?.length ? onEdit : undefined}
        />
      ))}
    </ul>
  );
}
