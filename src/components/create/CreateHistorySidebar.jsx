import { useEffect, useRef, useState } from "react";
import * as M from "motion/react-m";
import { useReducedMotion } from "motion/react";
import { Close, Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useHistoryLayer } from "@/hooks/useHistoryLayer";
import { OVERLAY_ENTER, OVERLAY_EXIT } from "@/lib/motionTokens";
import { cn } from "@/lib/utils";
import { CREATE_MODES } from "./createModes";

const panelClass = "flex min-h-0 shrink-0 flex-col border-r border-border bg-[color-mix(in_srgb,hsl(var(--background)),hsl(var(--primary))_3%)] p-2.5";
const dateFormat = new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium", timeStyle: "short" });
const shortDate = new Intl.DateTimeFormat("zh-TW", { month: "long", day: "numeric" });

function historyTime(date, now) {
  if (date.toDateString() === now.toDateString()) {
    const minutes = Math.floor((now - date) / 60000);
    if (minutes < 1) return "剛剛";
    return minutes < 60 ? `${minutes} 分鐘前` : `${Math.floor(minutes / 60)} 小時前`;
  }
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "昨天";
  return date.getFullYear() === now.getFullYear() ? shortDate.format(date) : date.toLocaleDateString("zh-TW");
}

function HistoryContent({ sources, filter, onFilter, onNew, newDisabled, onSelect, onClose, closeRef }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const visible = filter === "all" ? sources : sources.filter((source) => source.mode === filter);
  const rows = visible.flatMap(({ items, mode, activeId }) => items.map((item) => ({
    ...item, mode, activeId, date: new Date(item.updatedAt ?? NaN),
  }))).sort((a, b) => (b.date.getTime() || 0) - (a.date.getTime() || 0));

  const filterOptions = [{ mode: "all" }, ...sources];
  const activeFilterIndex = filterOptions.findIndex(({ mode }) => mode === filter);

  return (
    <>
      <div className="flex shrink-0 items-center justify-between pl-2 text-muted-foreground">
        <h2 className="text-[13px] font-semibold">創作紀錄</h2>
        <Button ref={closeRef} variant="ghost" size="icon" className="size-11 rounded-full lg:size-9" aria-label="收合創作紀錄" onClick={onClose}>
          <Close className="size-4" aria-hidden="true" />
        </Button>
      </div>
      <Button variant="default" className="h-11 w-full shrink-0 rounded-xl font-medium shadow-xs" onClick={onNew} disabled={newDisabled}>
        <Plus className="size-4" aria-hidden="true" />新創作
      </Button>
      <div className="relative mb-2 mt-3 grid shrink-0 auto-cols-fr grid-flow-col rounded-xl bg-muted/80 p-1" role="group" aria-label="篩選創作紀錄">
        {activeFilterIndex >= 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 left-1 rounded-lg bg-card shadow-xs ring-1 ring-black/[0.04] transition-transform duration-(--motion-enter) ease-emphasized motion-reduce:transition-none dark:ring-white/[0.08]"
            style={{
              width: `calc((100% - 8px) / ${filterOptions.length})`,
              transform: `translateX(${activeFilterIndex * 100}%)`,
            }}
          />
        )}
        {filterOptions.map(({ mode }) => {
          const active = filter === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              onClick={() => onFilter(mode)}
              className={cn(
                "relative z-10 h-10 rounded-lg px-0 text-xs font-medium press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-7",
                active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {CREATE_MODES[mode]?.label || "全部"}
            </button>
          );
        })}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-[3px] custom-scrollbar">
        <ul className="space-y-1">
          {rows.map(({ id, title, date, mode, activeId, pending }) => {
            const { icon: Icon, label, tone, ink } = CREATE_MODES[mode];
            const hasDate = Number.isFinite(date.getTime());
            const isSelected = id === activeId;
            return (
              <li key={`${mode}:${id}`}>
                <button
                  type="button"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => onSelect(mode, id)}
                  className={cn(
                    "flex min-h-[52px] w-full touch-manipulation items-center gap-2.5 rounded-xl p-2 text-left press-feedback hover:bg-muted/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    isSelected && "shadow-xs inset-ring-1 inset-ring-border/80",
                  )}
                  style={
                    isSelected && tone
                      ? { background: `color-mix(in oklch, ${tone} 14%, hsl(var(--card)))` }
                      : undefined
                  }
                >
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-lg"
                    style={
                      tone
                        ? {
                            background: `color-mix(in oklch, ${tone} 24%, transparent)`,
                            color: ink,
                          }
                        : undefined
                    }
                  >
                    <Icon selected={isSelected} className="size-4" aria-hidden="true" />
                    <span className="sr-only">{label}：</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium" title={title}>{title || "未命名創作"}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground" title={hasDate ? dateFormat.format(date) : undefined}>
                      {pending ? (
                        <><span className="size-1.5 rounded-full" style={{ background: ink || "hsl(var(--primary))" }} aria-hidden="true" />處理中</>
                      ) : mode === "deck" ? "目前簡報" : hasDate && (
                        <time dateTime={date.toISOString()}>{historyTime(date, now)}</time>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!rows.length && !visible.some(({ loading, error }) => loading || error) && (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">還沒有{CREATE_MODES[filter]?.label || "創作"}紀錄</p>
        )}
        {visible.map(({ mode, loading, hasMore, loadMore, error }) => (
          <div key={mode}>
            {error && <p className="p-2 text-xs text-destructive" role="alert">{error}</p>}
            {loading && <p className="p-2 text-xs text-muted-foreground" role="status">正在載入{CREATE_MODES[mode].label}紀錄…</p>}
            {hasMore && (
              <Button variant="ghost" size="sm" className="mt-1 h-11 w-full rounded-lg text-xs text-muted-foreground lg:h-9" disabled={loading} onClick={loadMore}>
                載入更多{CREATE_MODES[mode].label}紀錄
              </Button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function MobileHistoryDrawer({ onClose, ...content }) {
  const closeRef = useRef(null);
  const action = useRef(null);
  const reduced = useReducedMotion();
  const close = useHistoryLayer(() => {
    const next = action.current;
    action.current = null;
    onClose();
    next?.();
  }, closeRef);
  const select = (next) => {
    action.current = next;
    close();
  };

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="創作紀錄">
      <M.button type="button" tabIndex={-1} className="absolute inset-0 cursor-default bg-black/35" onClick={close} aria-label="關閉創作紀錄抽屜"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: OVERLAY_EXIT }} transition={OVERLAY_ENTER} />
      <M.aside className={cn(panelClass, "absolute inset-y-0 left-0 w-[min(82vw,17rem)] pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] shadow-xl")}
        initial={{ x: reduced ? 0 : "-100%" }} animate={{ x: 0 }}
        exit={{ x: reduced ? 0 : "-100%", transition: OVERLAY_EXIT }} transition={OVERLAY_ENTER}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const buttons = [...event.currentTarget.querySelectorAll("button:not([disabled])")];
          if (event.shiftKey ? event.target === buttons[0] : event.target === buttons.at(-1)) {
            event.preventDefault();
            (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
          }
        }}>
        <HistoryContent {...content} closeRef={closeRef} onClose={close}
          onNew={() => select(content.onNew)} onSelect={(...args) => select(() => content.onSelect(...args))} />
      </M.aside>
    </div>
  );
}

function FloatingHistory({ onClose, triggerRef, ...content }) {
  const panel = useRef(null);
  const closeRef = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    closeRef.current?.focus();
    const click = (event) => {
      if (!panel.current?.contains(event.target) && !triggerRef.current?.contains(event.target)) onClose();
    };
    const escape = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      onClose();
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", click);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", click);
      document.removeEventListener("keydown", escape);
    };
  }, [onClose, triggerRef]);
  return (
    <M.aside ref={panel} aria-label="創作紀錄" className="glass-chrome absolute bottom-3 left-2 top-14 z-30 flex w-[252px] flex-col rounded-2xl p-3 shadow-lg"
      initial={{ x: reduced ? 0 : "-105%" }} animate={{ x: 0 }}
      exit={{ x: reduced ? 0 : "-105%", transition: OVERLAY_EXIT }} transition={OVERLAY_ENTER}>
      <HistoryContent {...content} closeRef={closeRef} onClose={() => { onClose(); triggerRef.current?.focus(); }} />
    </M.aside>
  );
}

export default function CreateHistorySidebar({ presentation, ...props }) {
  if (presentation === "mobile") return <MobileHistoryDrawer {...props} />;
  if (presentation === "floating") return <FloatingHistory {...props} />;
  const { triggerRef, ...content } = props;
  return (
    <aside aria-label="創作紀錄" className={cn(panelClass, "w-[252px]")}>
      <HistoryContent {...content} onClose={() => { content.onClose(); requestAnimationFrame(() => triggerRef.current?.focus()); }} />
    </aside>
  );
}
