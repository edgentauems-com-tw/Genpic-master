import { useRef } from "react";
import { createPortal } from "react-dom";
import * as M from "motion/react-m";
import { useReducedMotion } from "motion/react";
import { MoreHorizontal, PanelRight, SquarePen, Trash2, X } from "@/components/icons/lucideControls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { OVERLAY_ENTER } from "@/lib/motionTokens";
import { CREATE_MODES } from "./createModes";

export const CREATE_ICON_BUTTON = "size-9 shrink-0 rounded-full text-muted-foreground hover:text-foreground";
const TOOL_BUTTON = cn(CREATE_ICON_BUTTON, "size-11 aria-expanded:bg-muted lg:size-9");

export function CreateConversationMenu({ label, onNew, newLabel = "新對話", onDelete, deleteLabel = "刪除對話", busy, children }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={TOOL_BUTTON} aria-label={label} title={label}>
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-2xl p-1.5 shadow-lg [&_[role=menuitem]]:rounded-xl max-lg:[&_[role=menuitem]]:min-h-11">
        {onNew && (
          <DropdownMenuItem disabled={busy} onSelect={() => onNew()}>
            <SquarePen className="size-4" aria-hidden="true" />{newLabel}
          </DropdownMenuItem>
        )}
        {children}
        {onDelete && (
          <>
            {(onNew || children) && <DropdownMenuSeparator className="mx-1" />}
            <DropdownMenuItem variant="destructive" disabled={busy} onSelect={onDelete}>
              <Trash2 className="size-4" aria-hidden="true" />{deleteLabel}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function CreateWorkspaceShell({
  layout, label, title, status, actions, children,
  canvas, canvasLabel, canvasOpen, canvasAnimate, onCloseCanvas, onOpenCanvas, previewLabel,
}) {
  const header = useRef(null);
  const reduced = useReducedMotion();
  const CanvasIcon = CREATE_MODES[layout.mode].icon;
  const tools = (
    <>
      {actions}
      {!canvasOpen && onOpenCanvas && (
        <Button variant="ghost" size="icon" className={TOOL_BUTTON} data-open-canvas
          aria-label={previewLabel} title={previewLabel} aria-haspopup={layout.isMobile ? "dialog" : undefined} onClick={onOpenCanvas}>
          <PanelRight className="size-4" aria-hidden="true" />
        </Button>
      )}
    </>
  );
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-4 px-3 pb-3 pt-1 lg:px-4 lg:pb-4 lg:pt-2",
      canvasOpen && "lg:grid lg:grid-cols-[clamp(28rem,46%,var(--container-4xl))_minmax(0,1fr)]")}>
      {layout.active && layout.isMobile && layout.mobileHeaderActions &&
        createPortal(<>{layout.historyTrigger}{layout.menu}{tools}</>, layout.mobileHeaderActions)}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label={label}>
        {!layout.isMobile && (
          <header ref={header} tabIndex={-1} className="flex h-12 shrink-0 items-center gap-1 focus:outline-none">
            <div className="flex min-w-32 flex-1 items-center">
              {layout.active && layout.historyTrigger}
              {layout.menu}
            </div>
            <div className="flex min-w-0 max-w-md flex-col items-center rounded-2xl border border-border/70 px-3 py-1">
              <h2 className="max-w-full truncate text-sm font-medium" title={title}>{title}</h2>
              {status}
            </div>
            <div className="flex min-w-32 flex-1 items-center justify-end">{tools}</div>
          </header>
        )}
        <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col lg:max-w-4xl">{children}</div>
      </section>
      {canvasOpen && (
        <M.aside aria-label={canvasLabel} className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card bg-dot-grid bg-size-[20px_20px]"
          initial={canvasAnimate && { opacity: 0, x: reduced ? 0 : 16 }}
          animate={{ opacity: 1, x: 0 }} transition={reduced ? { duration: 0.2 } : OVERLAY_ENTER}>
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/90 px-3">
            <CanvasIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{canvasLabel}</h2>
            <Button variant="ghost" size="icon" className={CREATE_ICON_BUTTON} aria-label="收合畫布" onClick={() => {
              onCloseCanvas();
              requestAnimationFrame(() => (header.current?.querySelector("[data-open-canvas]") || header.current)?.focus());
            }}>
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>
          {canvas}
        </M.aside>
      )}
    </div>
  );
}
