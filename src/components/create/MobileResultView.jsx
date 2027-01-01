import React, { useId, useImperativeHandle, useRef } from "react";
import * as M from "motion/react-m";
import { ArrowLeft } from "@/components/icons";
import { useHistoryLayer } from "@/hooks/useHistoryLayer";
import { OVERLAY_ENTER, OVERLAY_EXIT } from "@/lib/motionTokens";

/**
 * Phone result screen: pushed in from the right like a native detail view and
 * left with the back gesture, Esc or the back button.
 */
export default function MobileResultView({ ref, onClose, children, title = "生成結果", backLabel = "編輯" }) {
  const titleId = useId();
  const backButtonRef = useRef(null);
  const nextAction = useRef(null);
  const requestClose = useHistoryLayer(() => {
    const next = nextAction.current;
    nextAction.current = null;
    onClose();
    next?.();
  }, backButtonRef);
  useImperativeHandle(ref, () => ({
    closeThen(action) {
      if (nextAction.current) return;
      nextAction.current = action;
      requestClose();
    },
  }), [requestClose]);

  return (
    <M.div
      className="fixed inset-0 z-50 flex flex-col bg-background"
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%", transition: OVERLAY_EXIT }}
      transition={OVERLAY_ENTER}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-mobile-result
    >
      <header className="flex shrink-0 items-center gap-1 border-b border-border bg-card pl-[max(0.25rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[env(safe-area-inset-top)]">
        <button
          ref={backButtonRef}
          type="button"
          onClick={requestClose}
          className="flex h-12 touch-manipulation items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary press-feedback active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="icon-md" aria-hidden="true" />
          {backLabel}
        </button>
        <h2 id={titleId} className="flex-1 text-center text-sm font-semibold text-foreground">{title}</h2>
        <span className="w-16" aria-hidden="true" />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]">
        {children}
      </div>
    </M.div>
  );
}
