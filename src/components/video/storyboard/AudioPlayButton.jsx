import React from "react";
import { Loading, Pause, Play } from "@/components/icons";
import { cn } from "@/lib/utils";

const ACTION = { idle: "試聽", loading: "正在準備", playing: "停止試聽" };

const glyphClass = (shown) =>
  cn(
    "col-start-1 row-start-1 size-3.5 transition-[opacity,scale,filter] duration-(--motion-enter) ease-emphasized",
    shown ? "scale-100 opacity-100 blur-[0px]" : "scale-75 opacity-0 blur-[2px]"
  );

/** Round play/stop toggle; while playing, a ring traces the clip's length. */
export default function AudioPlayButton({ status = "idle", seconds = 0, label, disabled = false, onClick, className }) {
  return (
    <button
      type="button"
      className={cn(
        "relative grid size-7 shrink-0 place-items-center rounded-full text-foreground press-feedback hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
        status !== "idle" && "text-primary",
        className
      )}
      onClick={onClick}
      disabled={disabled}
      aria-label={`${ACTION[status]}${label}`}
    >
      <svg viewBox="0 0 28 28" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="14" cy="14" r="12.5" fill="none" strokeWidth="1.5" className="stroke-border" />
        {status === "playing" && (
          <circle
            key={seconds}
            cx="14"
            cy="14"
            r="12.5"
            fill="none"
            strokeWidth="1.5"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray="1"
            className="audio-preview-progress stroke-primary"
            style={{ "--preview-seconds": `${seconds}s` }}
          />
        )}
      </svg>
      <span className="grid" aria-hidden="true">
        <Play className={cn(glyphClass(status === "idle"), "translate-x-px")} />
        <Pause className={glyphClass(status === "playing")} />
        <Loading className={cn(glyphClass(status === "loading"), "animate-spin motion-reduce:animate-none")} />
      </span>
    </button>
  );
}
