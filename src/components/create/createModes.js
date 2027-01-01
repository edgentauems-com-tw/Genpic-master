import { Film, Photo, Presentation } from "@/components/icons";
import { isDeckWorkActive } from "@/hooks/useDeckChat";

export const CREATE_MODES = {
  image: { label: "圖片", icon: Photo, tone: "var(--tone-image)", ink: "var(--tone-image-ink)" },
  deck: { label: "簡報", icon: Presentation, tone: "var(--tone-deck)", ink: "var(--tone-deck-ink)" },
  video: { label: "影片", icon: Film, tone: "var(--tone-video)", ink: "var(--tone-video-ink)" },
};

export const availableCreateModes = (videoEnabled) => videoEnabled ? ["image", "deck", "video"] : ["image", "deck"];

export function getDeckHistoryItem(chat) {
  if (!chat || !(chat.turns.length || chat.jobs.length || chat.proposal)) return null;
  const version = chat.jobs.find(({ id }) => id === chat.versionId);
  const times = [...chat.turns, ...chat.jobs].map(({ created_at }) => Date.parse(created_at) || 0);
  return {
    id: chat.id,
    title: version?.deck_title || chat.proposal?.snapshot?.outline?.title ||
      chat.turns[0]?.text || chat.turns[0]?.file_name || "簡報對話",
    updatedAt: Math.max(0, ...times) || null,
    pending: chat.turns.some(isDeckWorkActive) || chat.jobs.some(isDeckWorkActive),
  };
}
