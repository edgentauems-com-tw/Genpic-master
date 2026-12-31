import { lazy, memo, Suspense, useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import useTheme from "@/hooks/useTheme";
import { MessageHeader } from "@/components/ui/message";
import { CREATE_MODES } from "./createModes";

const BloubBot = lazy(() => import("@meowsora/bloub-react").then(({ BloubBot }) => ({ default: BloubBot })));

const CHARACTERS = {
  image: {
    shape: "flower", color: "pink",
    body: <path fill="#f93498" d="M50 14C63 14 58 31 72 31C88 30 92 44 80 53C69 61 84 72 72 81C62 89 57 76 50 76C43 76 38 89 28 81C16 72 31 61 20 53C8 44 12 30 28 31C42 31 37 14 50 14Z" />,
  },
  video: {
    shape: "circle", color: "orange",
    body: <circle fill="#fe6a10" cx="50" cy="50" r="33" />,
  },
  deck: {
    shape: "squircle", color: "blue",
    body: <path fill="#1e86fc" d="M50 20C75 20 80 25 80 50S75 80 50 80S20 75 20 50S25 20 50 20Z" />,
  },
};

const PORTRAIT_EYES = {
  natural: "M41 45v9M59 45v9",
  curious: "M40 45v11M60 45v3",
  focus: "M41 51h3M56 51h3",
  unsure: "M35 49l9-4M60 48v7",
  firm: "M33 48l10 6M57 54l10-6",
  concern: "M33 54l10-6M57 48l10 6",
  smile: "M33 52q6-10 12 0M55 52q6-10 12 0",
};

const ACTIVITIES = {
  idle: { state: "idle", expression: "natural" },
  listening: { state: "listen", expression: "curious" },
  thinking: { state: "think", expression: "focus" },
  exploring: { state: "think", expression: "curious" },
  replying: { state: "speak", expression: "natural" },
  reviewing: { state: "listen", expression: "unsure" },
  queued: { state: "idle", expression: "natural" },
  designing: { state: "work", expression: "curious" },
  rendering: { state: "work", expression: "focus" },
  working: { state: "work", expression: "firm" },
  exporting: { state: "work", expression: "natural" },
  stopped: { state: "idle", expression: "unsure" },
  failed: { state: "idle", expression: "concern" },
  completed: { state: "idle", expression: "smile" },
};

function Avatar({ mode, activity, size }) {
  const bot = useRef(null);
  const previous = useRef(activity);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { theme } = useTheme();
  const [status, setStatus] = useState(null);
  const { shape, color, body } = CHARACTERS[mode];
  const { state, expression } = ACTIVITIES[activity];
  const canRender = typeof WebGL2RenderingContext !== "undefined" && status !== "unavailable" && status !== "error";

  useEffect(() => {
    const wasGenerating = previous.current === "queued" || ACTIVITIES[previous.current].state === "work";
    if (!reduced && activity === "completed" && wasGenerating) {
      bot.current?.play("hop");
    }
    previous.current = activity;
  }, [activity, reduced]);

  return (
    <span aria-hidden="true" className="pointer-events-none relative block shrink-0" style={{ width: size, height: size }}
      data-slot="assistant-avatar" data-activity={activity}>
      {status !== "ready" && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
          {body}
          <path d={PORTRAIT_EYES[expression]} fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" />
        </svg>
      )}
      {canRender && (
        <Suspense fallback={null}>
          <BloubBot ref={bot} shape={shape} color={color} state={state} expression={expression} material="flat"
            theme={theme} size={size} paused={reduced} className={status === "ready" ? undefined : "opacity-0"}
            onRenderStatus={(next) => setStatus(next)} />
        </Suspense>
      )}
    </span>
  );
}

export default memo(function CreateAssistant({ mode, activity = "idle", large = false }) {
  if (large) return <Avatar mode={mode} activity={activity} size={104} />;
  return (
    <MessageHeader className="gap-1 px-0 has-[[data-slot=assistant-avatar]]:-my-1">
      <Avatar mode={mode} activity={activity} size={56} />
      {CREATE_MODES[mode].label}助理
    </MessageHeader>
  );
});
