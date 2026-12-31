import { useLayoutEffect, useState } from "react";

export default function useCreateCanvas({ layout, hasContent, sessionKey, generationKey, autoOpen = true, busy = false }) {
  const { mode, isMobile, reportWorkspace } = layout;
  const [preference, setPreference] = useState({ sessionKey, generationKey, closed: !autoOpen, animate: false });
  const changedSession = preference.sessionKey !== sessionKey;
  if (changedSession || (generationKey != null && preference.generationKey !== generationKey)
    || (!autoOpen && !hasContent && !preference.closed)) {
    setPreference({ sessionKey, generationKey, closed: !autoOpen, animate: !changedSession });
  }
  const open = hasContent && !isMobile && !preference.closed;
  useLayoutEffect(() => {
    reportWorkspace(mode, { canvasOpen: open, busy });
    return () => reportWorkspace(mode, null);
  }, [busy, mode, open, reportWorkspace]);
  return {
    open,
    animate: preference.animate,
    show: (animate = true) => setPreference((current) => ({ ...current, closed: false, animate })),
    hide: () => setPreference((current) => ({ ...current, closed: true })),
  };
}
