import { useCallback, useRef } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";

/**
 * Textarea handlers for a chat form: Enter submits, Shift+Enter breaks the
 * line, and IME composition never submits. Touch keyboards have no
 * Shift+Enter, so there Enter breaks the line and the send button submits.
 */
export default function useEnterToSubmit() {
  const composing = useRef(false);
  const isTouch = useMediaQuery("(pointer: coarse)");

  const onKeyDown = useCallback(
    (event) => {
      if (isTouch || event.defaultPrevented || event.key !== "Enter" || event.shiftKey) return;
      if (composing.current || event.nativeEvent.isComposing) return;
      event.preventDefault();
      const { form } = event.currentTarget;
      if (form?.querySelector('button[type="submit"]')?.disabled) return;
      form?.requestSubmit();
    },
    [isTouch]
  );

  return {
    onKeyDown,
    onCompositionStart: () => { composing.current = true; },
    onCompositionEnd: () => { composing.current = false; },
  };
}
