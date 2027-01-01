import { useState } from "react";
import { createPortal } from "react-dom";
import CreateAssistant from "./CreateAssistant";
import { CREATE_MODES } from "./createModes";

export default function CreateStartShell({ layout, children, explore, historyLoading, historyError, tools, mobileActions, activity }) {
  const [pulsing, setPulsing] = useState(false);
  if (pulsing && !layout.active) setPulsing(false);
  const modeTone = CREATE_MODES[layout.mode]?.tone;

  function handleExploreClick(event) {
    if (event.detail > 0 && event.target.closest("button[data-prompt-suggestion]:enabled")) {
      setPulsing(true);
    }
  }

  return (
    <section
      className="studio-atmosphere relative flex min-h-0 flex-1 flex-col [--composer-input-height:6rem]"
      style={modeTone ? { "--studio-tone": modeTone } : undefined}
      aria-label="開始創作"
      data-suggestion-pulse={pulsing || undefined}
      onAnimationEnd={(event) => { if (event.animationName === "suggestion-pulse") setPulsing(false); }}>
      {layout.active && layout.isMobile && layout.mobileHeaderActions &&
        createPortal(<>{layout.historyTrigger}{mobileActions}</>, layout.mobileHeaderActions)}
      <div className="pointer-events-none absolute inset-x-0 top-2 z-10 hidden items-center justify-between px-3 lg:flex">
        <div className="pointer-events-auto">{layout.active && layout.historyTrigger}</div>
        <div className="pointer-events-auto">{tools}</div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 lg:px-8 custom-scrollbar">
        <div className="mx-auto flex w-full max-w-3xl flex-col pb-[calc(3rem+env(safe-area-inset-bottom))] pt-[clamp(0.5rem,50svh-24.5rem,11.5rem)]">
          <div className="flex h-26 justify-center">
            {layout.active && <CreateAssistant mode={layout.mode} activity={activity} large />}
          </div>
          <h1 className="text-balance text-center text-[clamp(1.75rem,3.1vw,2.5rem)] font-bold leading-[1.2] tracking-[-0.045em]">
            今天想創作什麼？
          </h1>
          <div className="my-6 flex justify-center">{layout.chips}</div>
          {children}
          {explore && (
            <div className="mt-8" onClick={handleExploreClick}>
              {historyLoading ? (
                <p role="status" className="text-xs text-muted-foreground">正在載入近期作品…</p>
              ) : historyError ? (
                <p role="alert" className="text-sm text-destructive">{historyError}</p>
              ) : explore}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
