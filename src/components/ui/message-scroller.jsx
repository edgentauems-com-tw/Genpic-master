import { useEffect, useRef } from "react";
import {
  MessageScroller as MessageScrollerPrimitive,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@shadcn/react/message-scroller";
import { ArrowDown } from "@/components/icons/lucideControls";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function MessageScrollerProvider(props) {
  return <MessageScrollerPrimitive.Provider {...props} />;
}

function MessageScroller({ className, ...props }) {
  return (
    <MessageScrollerPrimitive.Root
      data-slot="message-scroller"
      className={cn("group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden", className)}
      {...props}
    />
  );
}

function MessageScrollerViewport({ className, onScroll, ...props }) {
  const hideScrollbar = useRef(null);
  useEffect(() => () => clearTimeout(hideScrollbar.current), []);

  // Restoring a conversation can leave the primitive's data-autoscrolling set.
  function trackInput({ currentTarget }) {
    clearTimeout(hideScrollbar.current);
    hideScrollbar.current = setTimeout(() => {
      currentTarget.removeAttribute("data-scrolling");
      hideScrollbar.current = null;
    }, 600);
  }

  function handleScroll(event) {
    if (hideScrollbar.current !== null) {
      event.currentTarget.toggleAttribute("data-scrolling", true);
      trackInput(event);
    }
    onScroll?.(event);
  }

  return (
    <MessageScrollerPrimitive.Viewport
      data-slot="message-scroller-viewport"
      onWheelCapture={trackInput}
      onTouchMoveCapture={trackInput}
      onPointerDownCapture={trackInput}
      onKeyDownCapture={trackInput}
      onScroll={handleScroll}
      className={cn(
        "size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-pending-scroll:invisible",
        "scrollbar-thumb-transparent scrollbar-track-transparent data-scrolling:scrollbar-thumb-muted-foreground/50 motion-safe:transition-[scrollbar-color] motion-safe:duration-150",
        className
      )}
      {...props}
    />
  );
}

function MessageScrollerContent({ className, ...props }) {
  return (
    <MessageScrollerPrimitive.Content
      data-slot="message-scroller-content"
      className={cn("flex h-max min-h-full flex-col gap-8", className)}
      {...props}
    />
  );
}

/**
 * Without the official `content-visibility: auto`: its placeholder heights are what the
 * scroller measures when it applies `last-anchor`, so a restored turn opened at the top.
 */
function MessageScrollerItem({ className, scrollAnchor = false, ...props }) {
  return (
    <MessageScrollerPrimitive.Item
      data-slot="message-scroller-item"
      scrollAnchor={scrollAnchor}
      className={cn("min-w-0 shrink-0", className)}
      {...props}
    />
  );
}

/** The local Button has no `icon-sm` size, so the official default is applied as classes. */
function MessageScrollerButton({ direction = "end", className, children, render, variant = "secondary", ...props }) {
  return (
    <MessageScrollerPrimitive.Button
      data-slot="message-scroller-button"
      data-direction={direction}
      data-variant={variant}
      direction={direction}
      className={cn(
        "absolute inset-s-1/2 size-8 -translate-x-1/2 rounded-full border-border bg-background text-foreground shadow-sm transition-[translate,scale,opacity] duration-200 hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180",
        className
      )}
      render={render ?? <Button variant={variant} size="icon" />}
      {...props}
    >
      {children ?? (
        <>
          <ArrowDown className="size-4" aria-hidden="true" />
          <span className="sr-only">{direction === "end" ? "捲動到最新訊息" : "捲動到最前面"}</span>
        </>
      )}
    </MessageScrollerPrimitive.Button>
  );
}

export {
  MessageScrollerProvider,
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
};
