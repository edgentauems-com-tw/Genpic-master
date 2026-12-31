import { lazy, memo, Suspense, useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import useTheme from "@/hooks/useTheme";
import { MessageHeader } from "@/components/ui/message";
import { CREATE_MODES } from "./createModes";

const BloubBot = lazy(() => import("@meowsora/bloub-react").then(({ BloubBot }) => ({ default: BloubBot })));

const CHARACTERS = {
  image: { shape: "flower", color: "pink" },
  video: { shape: "circle", color: "orange" },
  deck: { shape: "squircle", color: "blue" },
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
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const wasGenerating = previous.current === "queued" || ACTIVITIES[previous.current].state === "work";
    if (!reduced && activity === "completed" && wasGenerating) {
      bot.current?.play("hop");
    }
    previous.current = activity;
  }, [activity, reduced]);

  if (typeof WebGL2RenderingContext === "undefined" || unavailable) return null;
  return (
    <span aria-hidden="true" className="pointer-events-none block shrink-0" style={{ width: size, height: size }}
      data-slot="assistant-avatar" data-activity={activity}>
      <Suspense fallback={null}>
        <BloubBot ref={bot} {...CHARACTERS[mode]} {...ACTIVITIES[activity]} material="flat"
          theme={theme} size={size} paused={reduced}
          onRenderStatus={(status) => setUnavailable(status === "unavailable" || status === "error")} />
      </Suspense>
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
