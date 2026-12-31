import { AnimatePresence } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { History } from "@/components/icons/lucideContent";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CreateHistorySidebar from "./CreateHistorySidebar";
import CreateModeSwitch from "./CreateModeSwitch";
import { CREATE_ICON_BUTTON } from "./CreateWorkspaceShell";
import { getDeckHistoryItem } from "./createModes";

const DOCK_KEY = "genpic_create_history_docked";

export default function UnifiedCreate({
  active, mode, onModeChange, videoEnabled, imageChat, deckChat, videoSessions,
  onNewVideo, onOpenVideo, isMobile, mobileHeaderActions, renderMode,
}) {
  const [docked, setDocked] = useState(() => localStorage.getItem(DOCK_KEY) !== "false");
  const [overlay, setOverlay] = useState(null);
  const [filter, setFilter] = useState("all");
  const [visited, setVisited] = useState([]);
  const [workspaces, setWorkspaces] = useState({});
  const [lastNonDeck, setLastNonDeck] = useState("image");
  const trigger = useRef(null);

  if (active && !visited.includes(mode)) setVisited([...visited, mode]);
  if (active && mode !== "deck" && mode !== lastNonDeck) setLastNonDeck(mode);
  const reportWorkspace = useCallback((id, state) => {
    setWorkspaces((current) => ({ ...current, [id]: state }));
  }, []);
  const closeOverlay = useCallback(() => setOverlay(null), []);
  const canvasOpen = Boolean(workspaces[mode]?.canvasOpen);
  const imageConversation = mode === "image" && (imageChat.chat || imageChat.isLoadingChat || imageChat.messages?.length);
  const overlayType = isMobile ? "mobile" : canvasOpen || imageConversation ? "floating" : null;
  const showDock = docked && !overlayType;
  const showOverlay = active && overlayType && overlay === overlayType;
  const setDockPreference = (value) => {
    setDocked(value);
    localStorage.setItem(DOCK_KEY, String(value));
  };
  const deck = getDeckHistoryItem(deckChat.chat);
  const imageId = imageChat.chat?.id;
  const videoId = videoSessions.activeId;
  const sources = [
    { mode: "image", items: (imageChat.chats || []).map((item) => ({
      ...item, pending: item.id === imageId && Boolean(imageChat.sending || imageChat.pendingImage),
    })), activeId: mode === "image" ? imageId : null, hasMore: imageChat.hasMoreChats, loadMore: imageChat.loadMoreChats,
    loading: imageChat.isLoadingChats, error: imageChat.chatsError },
    { mode: "deck", items: deck ? [deck] : [], activeId: mode === "deck" ? deck?.id : null, loading: deckChat.loading, error: deckChat.error },
    ...(videoEnabled ? [{
      mode: "video", items: (videoSessions.items || []).map((item) => ({
        ...item, pending: item.id === videoId && workspaces.video?.busy,
      })), activeId: mode === "video" ? videoId : null, hasMore: videoSessions.hasMore, loadMore: videoSessions.loadMore,
      loading: videoSessions.isLoading, error: videoSessions.listError,
    }] : []),
  ];
  const newMode = mode === "deck" && deck
    ? (videoEnabled ? lastNonDeck : "image")
    : mode;
  const newDisabled = newMode === "image" ? Boolean(imageChat.sending || imageChat.isLoadingChat)
    : newMode === "video" ? Boolean(workspaces.video?.busy || videoSessions.isOpening)
      : Boolean(deckChat.loading || deckChat.action);
  const historyProps = {
    sources, filter: !videoEnabled && filter === "video" ? "all" : filter, onFilter: setFilter, triggerRef: trigger,
    newDisabled,
    onNew: () => {
      closeOverlay();
      onModeChange(newMode);
      if (newMode === "image") void imageChat.startNewChat();
      if (newMode === "video") onNewVideo();
    },
    onSelect: (id, sessionId) => {
      closeOverlay();
      onModeChange(id);
      if (id === "image" && sessionId !== imageId) void imageChat.openChat(sessionId);
      if (id === "video") onOpenVideo(sessionId);
    },
  };
  const historyTrigger = !showDock && (
    <Button ref={trigger} variant="ghost" size="icon" className={cn(CREATE_ICON_BUTTON, "size-11 aria-expanded:bg-muted lg:size-9")}
      aria-expanded={Boolean(showOverlay)} aria-label="開啟創作紀錄" onClick={() => {
        if (overlayType) setOverlay(showOverlay ? null : overlayType);
        else setDockPreference(true);
      }}>
      <History className="size-4" aria-hidden="true" />
    </Button>
  );

  return (
    <div hidden={!active} className={cn("relative min-h-0 flex-1 overflow-hidden", active ? "flex" : "hidden")}>
      {active && showDock && <CreateHistorySidebar presentation="docked" {...historyProps} onClose={() => setDockPreference(false)} />}
      <AnimatePresence>
        {showOverlay && <CreateHistorySidebar key={overlayType} presentation={overlayType} {...historyProps} onClose={closeOverlay} />}
      </AnimatePresence>
      {visited.filter((id) => id !== "video" || videoEnabled).map((id) => {
        const current = active && mode === id;
        const layout = {
          mode: id, active: current, isMobile, mobileHeaderActions, reportWorkspace,
          historyTrigger: current ? historyTrigger : null,
          chips: <CreateModeSwitch mode={id} chips videoEnabled={videoEnabled} onChange={onModeChange} />,
          menu: <CreateModeSwitch mode={id} videoEnabled={videoEnabled} onChange={onModeChange} />,
        };
        return (
          <div key={id} hidden={!current} className={cn("relative min-h-0 min-w-0 flex-1 flex-col", current ? "flex" : "hidden")}>
            {renderMode(id, layout)}
          </div>
        );
      })}
    </div>
  );
}
