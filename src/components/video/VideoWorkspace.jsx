import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  AddPhoto,
  AlertCircle,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  Close,
  DocumentText,
  Download,
  DraftFromDocument,
  DraftFromScript,
  Film,
  GenerateStoryboard,
  GenerateVideo,
  ImportDocument,
  Layers,
  Loading,
  Play,
  Regenerate,
  Retry,
} from "@/components/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SelectField } from "@/components/ui/select-field";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/components/ui/input-group";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent } from "@/components/ui/message";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import CreateWorkspaceShell, { CreateConversationMenu } from "@/components/create/CreateWorkspaceShell";
import CreateAssistant from "@/components/create/CreateAssistant";
import { videoActivity } from "@/components/create/assistantActivity";
import { COMPOSER, COMPOSER_INPUT, COMPOSER_SEND, COMPOSER_SETTING, COMPOSER_TOOLS } from "@/components/create/createComposerStyles";
import useCreateCanvas from "@/hooks/useCreateCanvas";
import useVideoGeneration from "@/hooks/useVideoGeneration";
import useVideoStoryboard from "@/hooks/useVideoStoryboard";
import { createVideoLastFrame, downloadVideoSubtitles, videoDownloadUrl } from "@/services/aiService";
import { imageJobImageUrl } from "@/services/imageChatService";
import { uploadFile, uploadImageUrl } from "@/services/storageService";
import { pastedImageFile, readFileAsDataUrl } from "@/lib/imageFile";
import {
  SCRIPT_DOCUMENT_ACCEPT, SOURCE_DOCUMENT_ACCEPT, durationChoices, narrationExtensions, segmentRange, storyboardHasSoundtrack, storyboardSeconds,
} from "@/lib/videoStoryboard";
import { cn } from "@/lib/utils";
import MessageImage from "@/components/chat/MessageImage";
import VideoHistory from "./VideoHistory";
import ScriptTemplateDialog from "./ScriptTemplateDialog";
import SegmentedPlayer from "./SegmentedPlayer";
import VideoStream from "./VideoStream";
import VideoStartView from "./VideoStartView";
import SegmentEditDialog from "./SegmentEditDialog";
import SegmentGrid, { ViewModeToggle } from "./SegmentGrid";
import { STATUS_LABELS, hasSegmentGrid, isTerminal, playableSources } from "./videoStatus";
import { videoFileName } from "./videoFileName";
import NarrationExtensionDialog from "./storyboard/NarrationExtensionDialog";
import MergeProgress from "./MergeProgress";
import StoryboardBoard from "./storyboard/StoryboardBoard";
import StoryboardProgress from "./storyboard/StoryboardProgress";
import StoryboardSheet from "./storyboard/StoryboardSheet";
import StoryboardSummaryCard from "./storyboard/StoryboardSummaryCard";

const SAVE_STATUS_LABELS = {
  pending: "尚未儲存",
  saving: "儲存中…",
  saved: "已儲存",
  error: "儲存失敗",
};

const CHIP_CLASS = cn(COMPOSER_SETTING,
  "inline-flex min-w-0 touch-manipulation items-center whitespace-nowrap press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring");

function SettingRow({ label, children }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

const imageSource = (source) => {
  if (!source) return null;
  return {
    sourceImageJobId: source.sourceImageJobId || null,
    sourceUploadId: source.sourceUploadId || null,
    previewUrl: source.previewUrl || "",
    name: source.name || "目前圖片",
  };
};

// Saved sessions keep image previews small: generated images reload from their
// job and uploaded images from their owned upload instead of a data URL.
const savedPreviewUrl = (item) => {
  if (item.sourceImageJobId) return imageJobImageUrl(item.sourceImageJobId);
  if (item.sourceUploadId) return uploadImageUrl(item.sourceUploadId);
  return /^https?:/.test(item.previewUrl || "") ? item.previewUrl : "";
};

const savedSource = (source) => source && { ...source, previewUrl: savedPreviewUrl(source) };

const sessionSnapshot = ({ messages, board, pendingJob, turns, settings, brief }) => {
  const firstUser = messages.find((message) => message.role === "user");
  const title = board?.storyboard?.title
    || turns[0]?.storyboard?.title
    || turns[0]?.brief
    || firstUser?.text
    || "";
  return {
    title: title.trim().slice(0, 40),
    state: {
      messages,
      board: board && {
        storyboard: board.storyboard,
        shotNotes: board.shotNotes,
        changedShotIds: board.changedShotIds,
        reopened: board.reopened,
        baseProjectId: board.baseProjectId || null,
      },
      pendingAgent: pendingJob,
      turns,
      settings: { ...settings, source: savedSource(settings.source), endSource: savedSource(settings.endSource) },
      brief,
    },
  };
};

function FramePreview({ previewUrl, className }) {
  if (previewUrl) return <img src={previewUrl} alt="" className={className} />;
  return (
    <span className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
      <AddPhoto className="size-4" aria-hidden="true" />
    </span>
  );
}

const DEFAULT_VIDEO_MODEL_FAMILY = "minimax-h3-max";

const defaultVideoModel = (models) =>
  models.find((item) => item.family === DEFAULT_VIDEO_MODEL_FAMILY) || models[0] || null;

const initialResolution = (model) => {
  const supported = model?.capabilities?.resolutions || [];
  const maxIndex = supported.indexOf(model?.maxResolution);
  const allowed = maxIndex >= 0 ? supported.slice(0, maxIndex + 1) : supported;
  return allowed.includes("768P") ? "768P" : allowed[0] || "";
};

const statusLabel = (turn) => {
  const segments = turn.segments || [];
  const current = segments.find((segment) => !isTerminal(segment.status))
    || segments.find((segment) => segment.status !== "succeeded");
  const label = STATUS_LABELS[current?.phase] || STATUS_LABELS[current?.status] || STATUS_LABELS[turn.status] || "準備中";
  return segments.length > 1 && current ? `第 ${current.index + 1}/${segments.length} 段 · ${label}` : label;
};

const retryLabel = (segments) => {
  const failed = segments.filter((segment) => segment.status === "failed");
  if (segments.length === 1) return "重試";
  return failed.length === 1 ? `重試第 ${failed[0].index + 1} 段` : `重試失敗的 ${failed.length} 段`;
};

const SEGMENT_TONES = {
  succeeded: "bg-primary",
  processing: "bg-primary/45",
  failed: "bg-destructive",
  queued: "bg-foreground/15",
};

function SegmentProgress({ segments }) {
  return (
    <div className="flex gap-1" aria-hidden="true">
      {segments.map((segment) => (
        <span
          key={segment.index}
          style={{ flexGrow: segment.durationSeconds }}
          className={cn(
            "h-1 basis-0 rounded-full transition-colors duration-(--motion-enter) ease-emphasized",
            SEGMENT_TONES[segment.status] || SEGMENT_TONES.queued
          )}
        />
      ))}
    </div>
  );
}

const turnTitle = (turn) => turn.storyboard?.title || turn.brief;

const summaryOf = (storyboard) => ({
  title: storyboard.title,
  seconds: storyboardSeconds(storyboard),
  shots: storyboard.shots.map((shot) => ({ id: shot.id, warned: false })),
});

function ElapsedTime() {
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const seconds = Math.floor((now - startedAt) / 1000);
  return (
    <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground" aria-hidden="true">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}

function MessageFrames({ start, end }) {
  if (!start && !end) return null;
  return (
    <div className="flex min-w-0 justify-end gap-2">
      {start && <MessageImage src={start} alt="首影格" />}
      {end && <MessageImage src={end} alt="尾影格" />}
    </div>
  );
}

function VideoUserMessage({ text, attachment }) {
  return (
    <Message align="end">
      <MessageContent>
        <MessageFrames start={attachment?.previewUrl} end={attachment?.endSource?.previewUrl} />
        <Bubble align="end" variant="muted" className="max-w-[92%]">
          <BubbleContent className="px-4">
            {attachment && <p className="mb-2 truncate text-[11px] text-muted-foreground">{attachment.name}</p>}
            <p className="line-clamp-6 whitespace-pre-wrap">{text}</p>
          </BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

function AgentMessage({ message, isLatest, onOpen }) {
  if (message.kind === "error") {
    return (
      <p className="storyboard-enter flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive" role="alert">
        <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        {message.text}
      </p>
    );
  }
  if (message.kind === "question") {
    return <p className="storyboard-enter whitespace-pre-wrap text-sm leading-relaxed text-foreground">{message.text}</p>;
  }
  const changed = message.changedShotIds.length
    ? `已修改 ${message.changedShotIds.length} 幕 · 點擊查看`
    : isLatest ? "點擊查看與編輯" : "點擊開啟這個版本";
  return (
    <div className="storyboard-enter flex flex-col gap-2">
      {message.text && <p className="text-sm leading-relaxed text-foreground">{message.text}</p>}
      <StoryboardSummaryCard summary={message.summary} subtitle={changed} onOpen={() => onOpen(message, isLatest)} />
    </div>
  );
}

const saveSubtitleBlob = (blob, title) => {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = videoFileName(title, "srt");
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 0);
};

function MergeBar({ turn, onMerge }) {
  const segmentCount = turn.segments?.length || 0;
  if (turn.mergeStatus === "merged") {
    return (
      <p className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground animate-in fade-in duration-(--motion-enter) ease-emphasized" role="status">
        <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        已合成成片並保存到素材中心
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 rounded-xl bg-muted/50 py-2 pl-3 pr-2">
        {turn.mergeStatus === "failed" ? (
          <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-muted-foreground">
            {segmentCount > 0 ? "分段仍可播放或下載。" : "成片合成失敗，請重試。"}
          </p>
        ) : (
          <MergeProgress phase={turn.mergePhase} startedAt={turn.mergeStartedAt} segmentCount={segmentCount} />
        )}
        {turn.mergeStatus === "failed" && <Button
          type="button"
          size="sm"
          className="press-feedback shrink-0 gap-1.5 text-xs"
          onClick={() => onMerge(turn)}
        >
          <Layers className="size-3.5" aria-hidden="true" />重新合成
        </Button>}
      </div>
      {turn.mergeStatus === "failed" && (
        <p className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {turn.mergeError}
        </p>
      )}
    </div>
  );
}

function VideoTurn({ turn, isActive, onOpen, onRegenerate, onRetry, onCancel, onContinue, onDownloadSubtitles, preparingFrame, onEditStoryboard, onMerge }) {
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const busy = !isTerminal(turn.status);
  const segmentCount = turn.segments?.length || 0;
  const needsRender = Boolean(turn.needsRender ?? segmentCount !== 1);
  const retryable = turn.status === "failed" && turn.projectId && turn.segments?.some((segment) => segment.status === "failed");
  const playable = playableSources(turn);
  const partial = turn.status !== "succeeded" && playable.length > 0;
  const queued = turn.projectId && turn.segments?.some((segment) => segment.status === "queued");
  const cancelled = turn.segments?.filter((segment) => segment.status === "cancelled").length;
  const cancelQueued = async () => {
    setCancelling(true);
    setCancelError("");
    try {
      await onCancel(turn);
    } catch (error) {
      setCancelError(error.message || "分段取消失敗");
    } finally {
      setCancelling(false);
    }
  };
  return (
    <article
      className={cn(
        "storyboard-enter space-y-3 rounded-2xl border border-border bg-card p-3",
        isActive && "ring-1 ring-primary/35"
      )}
    >
      {turn.options && (
        <MessageFrames start={savedPreviewUrl(turn.options)} end={savedPreviewUrl({
          sourceUploadId: turn.options.endSourceUploadId, sourceImageJobId: turn.options.endSourceImageJobId,
        })} />
      )}
      {turn.storyboard ? (
        <StoryboardSummaryCard
          summary={summaryOf(turn.storyboard)}
          subtitle={turn.brief ? "直接生成" : "已確認的分鏡"}
          onOpen={() => onEditStoryboard(turn)}
          className="border-0 bg-muted/50"
        />
      ) : (
        <p className="line-clamp-3 whitespace-pre-wrap px-1 text-sm leading-relaxed">{turn.brief}</p>
      )}

      {busy && (
        <div
          className="relative aspect-video w-full overflow-hidden rounded-xl border border-border/70 bg-muted/50 shadow-inner ring-1 ring-border/20"
          role="status"
          aria-busy="true"
          aria-live="polite"
          data-video-generation-placeholder
        >
          <div className="image-generation-dots pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="image-generation-glow pointer-events-none absolute -inset-[18%]" aria-hidden="true" />
          <div
            className="image-generation-glow image-generation-glow-secondary pointer-events-none absolute -inset-[18%]"
            aria-hidden="true"
          />
          {partial && (
            <VideoStream
              key={playable.at(-1).jobId}
              {...playable.at(-1)}
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 size-full bg-black object-contain animate-in fade-in duration-(--motion-enter) ease-emphasized"
              aria-hidden="true"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-gradient-to-t from-background/90 via-background/65 to-transparent px-3 pb-2.5 pt-10">
            {segmentCount > 1 && <SegmentProgress segments={turn.segments} />}
            <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-foreground">
              <span
                className="image-generation-status-dot size-1.5 shrink-0 rounded-full bg-foreground/70"
                aria-hidden="true"
              />
              <span className="truncate">{statusLabel(turn)}</span>
              <ElapsedTime />
            </span>
            <span className="flex shrink-0 items-center gap-3">
              {partial && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => onOpen(turn)}
                >
                  <Play className="size-3" aria-hidden="true" />預覽 {playable.length} 段
                </button>
              )}
              {(queued || turn.status === "drafting") && <button
                type="button"
                disabled={cancelling}
                className="rounded text-xs text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                onClick={cancelQueued}
              >
                {cancelling ? "取消中…" : turn.status === "drafting" ? "停止擬稿" : "取消排隊分段"}
              </button>}
            </span>
            </div>
          </div>
        </div>
      )}

      {Boolean(cancelled) && <p role="status" className="text-xs text-muted-foreground">已取消 {cancelled} 段；已送出的分段不受影響。</p>}
      {turn.status === "cancelled" && !turn.projectId && <p role="status" className="text-xs text-muted-foreground">已停止擬稿，未送出影片生成。</p>}
      {cancelError && <p role="alert" className="text-xs text-destructive">{cancelError}</p>}
      {turn.error && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1">{turn.error}</p>
          {retryable && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="-my-1 h-7 shrink-0 gap-1.5 whitespace-nowrap border-destructive/30 bg-card text-xs text-foreground press-feedback"
              onClick={() => onRetry(turn)}
            >
              <Retry className="size-3.5" aria-hidden="true" />{retryLabel(turn.segments)}
            </Button>
          )}
        </div>
      )}

      {!busy && playable.length > 0 && (
        <button
          type="button"
          className="group relative block w-full overflow-hidden rounded-xl bg-black text-left animate-in fade-in duration-(--motion-enter) ease-emphasized focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => onOpen(turn)}
          aria-label={playable.length > 1 ? `依序播放 ${playable.length} 段影片` : "播放生成影片"}
        >
          <VideoStream key={playable[0].jobId || playable[0].projectId} {...playable[0]} muted playsInline preload="metadata" className="aspect-video w-full object-contain" />
          {(playable.length > 1 || partial) && (
            <span className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
              {partial ? `已完成 ${playable.length}/${segmentCount} 段` : `${playable.length} 段`}
            </span>
          )}
        </button>
      )}
      {turn.status === "succeeded" && needsRender && <MergeBar turn={turn} onMerge={onMerge} />}

      <div className="flex flex-wrap items-center justify-end gap-1">
        {turn.storyboard && (
          <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => onEditStoryboard(turn)}>
            <Film className="size-3.5" aria-hidden="true" />修改分鏡
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => onRegenerate(turn)} disabled={busy}>
          <Regenerate className="size-3.5" aria-hidden="true" />重新生成
        </Button>
        {turn.status === "succeeded" && segmentCount > 0 && (
          <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-xs" disabled={preparingFrame} onClick={() => onContinue(turn)}>
            <GenerateVideo className="size-3.5" aria-hidden="true" />接著生成
          </Button>
        )}
        {turn.status === "succeeded" && turn.hasSubtitles && turn.projectId && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => onDownloadSubtitles(turn)}
          >
            <DocumentText className="size-3.5" aria-hidden="true" />下載字幕 (.srt)
          </Button>
        )}
        {turn.status === "succeeded" && playable.length === 1 && (
          <a
            href={videoDownloadUrl(playable[0])}
            download={videoFileName(turnTitle(turn), "mp4")}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download className="size-3.5" aria-hidden="true" />下載
          </a>
        )}
      </div>
    </article>
  );
}

function VideoPlayer({ video, turn, onEditSegment, onClose }) {
  const [mode, setMode] = useState("grid");
  if (!video || (video.clientId && !turn)) return null;
  const sources = turn ? playableSources(turn) : [{ projectId: video.projectId }];
  const grid = hasSegmentGrid(turn);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label="影片播放">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
        {grid ? <ViewModeToggle mode={mode} onChange={setMode} dark /> : <span />}
        <Button type="button" variant="ghost" size="icon" onClick={onClose} className="text-white hover:bg-white/10 hover:text-white" aria-label="關閉影片">
          <Close aria-hidden="true" />
        </Button>
      </div>
      {grid && mode === "grid" ? (
        <SegmentGrid
          turn={turn}
          title={turnTitle(turn)}
          dark
          onEdit={onEditSegment}
          className="mx-auto mt-3 min-h-0 w-full max-w-5xl flex-1 pb-[env(safe-area-inset-bottom)] animate-in fade-in duration-(--motion-enter) ease-emphasized"
        />
      ) : sources.length > 0 ? (
        <SegmentedPlayer
          key={sources[0].jobId || sources[0].projectId}
          sources={sources}
          title={turn ? turnTitle(turn) : ""}
          autoPlay
          dark
          className="mx-auto my-auto max-h-[calc(100dvh-5rem)] w-full max-w-5xl"
        />
      ) : (
        <p className="m-auto text-sm text-white/70">第 1 段完成後即可依序播放</p>
      )}
    </div>
  );
}

/**
 * Video creation workspace. `sessions` (useVideoSessions) persists every change
 * as a snapshot; the parent remounts this component with a new key when another
 * creation is opened, and it hydrates from `sessions.getInitialState()`.
 */
export default function VideoWorkspace({
  models = [],
  settings,
  historyItems = [],
  historyLoading,
  historyError,
  initialSource = null,
  onSaveHistory,
  onRefreshHistory,
  sessions,
  layout,
  onNew,
}) {
  const { isMobile } = layout;
  const [restored] = useState(() => sessions.getInitialState());
  const defaultModel = defaultVideoModel(models);
  const restoredModel = models.find((item) => item.modelKey === restored?.settings.modelKey) || null;
  const initialModel = restoredModel || defaultModel;
  const [brief, setBrief] = useState(() => restored?.brief || "");
  const [modelKey, setModelKey] = useState(() => initialModel?.modelKey || "");
  const [durationSeconds, setDurationSeconds] = useState(() => restored?.settings.durationSeconds ?? 5);
  const [resolution, setResolution] = useState(() =>
    restoredModel ? restored.settings.resolution : initialResolution(initialModel)
  );
  const [aspectRatio, setAspectRatio] = useState(() => restored?.settings.aspectRatio || "16:9");
  const [generateAudio, setGenerateAudio] = useState(() => Boolean(restored?.settings.generateAudio));
  const [source, setSource] = useState(() => (restored ? restored.settings.source : imageSource(initialSource)));
  const [endSource, setEndSource] = useState(() => restored?.settings.endSource || null);
  const [isUploading, setIsUploading] = useState(false);
  const [canvasMode, setCanvasMode] = useState("grid");
  const [submitError, setSubmitError] = useState("");
  const [playerVideo, setPlayerVideo] = useState(null);
  const [boardVisible, setBoardVisible] = useState(() => Boolean(restored?.board || restored?.pendingAgent));
  const [templateOpen, setTemplateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [segmentEdit, setSegmentEdit] = useState(null);
  const [extensionReview, setExtensionReview] = useState(null);
  const fileRef = useRef(null);
  const endFileRef = useRef(null);
  const scriptFileRef = useRef(null);
  const sourceFileRef = useRef(null);
  const briefRef = useRef(null);
  const videos = useVideoGeneration({ onSaved: onSaveHistory, onMerged: onRefreshHistory, initialTurns: restored?.turns });

  const model = models.find((item) => item.modelKey === modelKey) || defaultModel;
  const effectiveResolution = resolution || initialResolution(model);
  const storyboard = useVideoStoryboard({
    modelKey: model?.modelKey || "",
    hasStartFrame: Boolean(source),
    turns: videos.turns,
    initial: restored,
  });
  const { board, pending, question } = storyboard;
  // On a phone the storyboard sheet covers the conversation, so a new question closes it.
  const [seenQuestionId, setSeenQuestionId] = useState(null);
  if (question && question.id !== seenQuestionId) {
    setSeenQuestionId(question.id);
    if (isMobile) setBoardVisible(false);
  }
  const unlimited = settings?.remainingQuota === null;
  const remainingQuota = Number(settings?.remainingQuota ?? 0);
  const hasQuota = unlimited || remainingQuota > 0;
  const drafting = pending === "draft" || pending === "script";
  const revising = Boolean(board) && (boardVisible || Boolean(question));
  const replying = revising || Boolean(question);
  const soundtrackReplacesAudio = storyboardHasSoundtrack(board?.storyboard);
  const nativeAudio = generateAudio && !soundtrackReplacesAudio;
  const canStart = Boolean(model && !isUploading && !pending);
  const canSend = Boolean(brief.trim() && canStart);
  const recentVideos = useMemo(() => historyItems.filter((item) => item.videoProjectId), [historyItems]);
  const imageHistory = useMemo(() => historyItems.filter((item) => !item.videoProjectId && item.jobId), [historyItems]);

  const thread = useMemo(
    () => [
      ...storyboard.messages.map((message) => ({ type: "message", key: message.id, createdAt: message.createdAt, message })),
      ...videos.turns.map((turn) => ({ type: "turn", key: turn.clientId, createdAt: turn.createdAt, turn })),
    ].sort((a, b) => a.createdAt - b.createdAt),
    [storyboard.messages, videos.turns]
  );
  const latestStoryboardId = [...storyboard.messages].reverse().find((message) => message.kind === "storyboard")?.id;

  const { record } = sessions;
  const activeModelKey = model?.modelKey || "";
  useEffect(() => {
    record(sessionSnapshot({
      messages: storyboard.messages,
      board,
      pendingJob: storyboard.pendingJob,
      turns: videos.turns,
      settings: { modelKey: activeModelKey, durationSeconds, resolution: effectiveResolution, aspectRatio, generateAudio, source, endSource },
      brief,
    }));
  }, [
    activeModelKey, aspectRatio, board, brief, durationSeconds, effectiveResolution, endSource, generateAudio, record, source,
    storyboard.messages, storyboard.pendingJob, videos.turns,
  ]);

  // Deleting or leaving mid-run would drop a video that is not in history yet.
  const isBusy = Boolean(pending) || videos.turns.some((turn) =>
    !isTerminal(turn.status)
  );
  const isStart = !sessions.activeId && !thread.length && !board && !pending;
  const latest = thread.at(-1);
  const showProgress = pending && pending !== "frame";
  const activity = layout.active && videoActivity({
    pending, latest, progress: storyboard.progress, error: submitError, brief, source, uploading: isUploading,
  });
  const assistant = activity && <CreateAssistant mode="video" activity={activity} />;
  const hasCanvasContent = Boolean(drafting || board || videos.turns.length);
  const canvas = useCreateCanvas({
    layout, hasContent: hasCanvasContent, generationKey: videos.turns.at(-1)?.clientId,
    busy: isBusy,
  });

  const isStaticOnlyBoard = board?.segments?.length === 0;
  const generateBlocker = !hasQuota && !isStaticOnlyBoard
    ? "今日額度已用完"
    : isUploading
      ? "影格上傳中…"
      : storyboard.inspection.status === "loading"
        ? "檢查分鏡中…"
        : "";
  const canGenerate = Boolean(
    board?.segments && model && (hasQuota || isStaticOnlyBoard) && !isUploading && !pending && storyboard.inspection.status === "ready"
  );

  const mediaOptions = (nextSource = source) => ({
    mode: nextSource ? "i2v" : "t2v",
    resolution: model.family === "minimax-h3-max" ? effectiveResolution : undefined,
    aspectRatio,
    generateAudio: nativeAudio,
    sourceUploadId: nextSource?.sourceUploadId,
    sourceImageJobId: nextSource?.sourceImageJobId,
    endSourceUploadId: nextSource ? endSource?.sourceUploadId : undefined,
    endSourceImageJobId: nextSource ? endSource?.sourceImageJobId : undefined,
  });

  const runVideo = async (request) => {
    canvas.show();
    setSubmitError("");
    try {
      await videos.submit(request);
    } catch (error) {
      if (error?.name !== "AbortError") setSubmitError(error.message || "影片送出失敗");
    }
  };

  const retryTurn = (turn) => {
    setSubmitError("");
    canvas.show();
    void videos.retryFailed(turn);
  };

  const attachment = source && { ...savedSource(source), endSource: savedSource(endSource) };

  const directGenerate = () => {
    if (!canSend || !hasQuota) return;
    const text = brief.trim();
    setBrief("");
    void runVideo({ brief: text, durationSeconds, shotCount: Math.ceil(durationSeconds / segmentRange(model).max), modelKey: model.modelKey, history: storyboard.history, ...mediaOptions() });
  };

  const startDraft = (kind) => {
    if (!canSend) return;
    const text = brief.trim();
    setBrief("");
    setBoardVisible(true);
    canvas.show();
    if (kind === "script") void storyboard.fromScript({ script: text, attachment });
    else void storyboard.draft({ brief: text, durationSeconds, attachment });
  };

  const importScript = (file) => {
    if (!file || !canStart) return;
    setBoardVisible(true);
    canvas.show();
    void storyboard.importScript({ file, attachment });
  };

  // The composer text, if any, becomes extra instructions for the document.
  const draftFromDocument = (file) => {
    if (!file || !canStart) return;
    const text = brief.trim();
    setBrief("");
    setBoardVisible(true);
    canvas.show();
    void storyboard.draftFromDocument({ file, brief: text, durationSeconds, attachment });
  };

  const sendReply = () => {
    if (!canSend) return;
    const text = brief.trim();
    setBrief("");
    setBoardVisible(true);
    if (question) {
      canvas.show();
      void storyboard.answer({ text, durationSeconds, attachment: revising ? undefined : attachment });
    } else void storyboard.revise({ instruction: text });
  };

  // The backend lengthens shots to fit their synthesized narration; ask before that happens.
  const reviewExtensions = (proceed) => {
    const extensions = narrationExtensions(board.storyboard);
    if (!extensions.length) {
      proceed();
      return;
    }
    setExtensionReview({ extensions, totalSeconds: storyboardSeconds(board.storyboard), proceed });
  };

  const startGenerate = () => {
    const confirmed = board.storyboard;
    const { baseProjectId } = board;
    storyboard.close();
    setBoardVisible(false);
    void runVideo({ storyboard: confirmed, modelKey: model.modelKey, ...mediaOptions(), ...(baseProjectId && { baseProjectId }) });
  };

  const confirmGenerate = () => {
    if (canGenerate) reviewExtensions(startGenerate);
  };

  const openMessage = (message, isLatest) => {
    if (!(isLatest && board)) storyboard.open(message.storyboard, { reopened: false });
    setBoardVisible(true);
    canvas.show();
  };

  const editFromTurn = (turn) => {
    storyboard.open(turn.storyboard, { baseProjectId: turn.projectId || null });
    setBoardVisible(true);
    canvas.show();
  };

  const canEditSegments = (turn) => Boolean(
    turn?.storyboard && turn.projectId && ["succeeded", "failed"].includes(turn.status)
    && turn.mergeStatus !== "merging" && !pending
  );

  // Regenerates the edited segment (and any reuse it breaks) in place of the turn.
  const editSegment = (turn, segment) => {
    if (!canEditSegments(turn)) return;
    if (turn.modelKey !== modelKey) changeModel(turn.modelKey);
    storyboard.open(turn.storyboard, { baseProjectId: turn.projectId });
    setBoardVisible(false);
    setSegmentEdit({ clientId: turn.clientId, index: segment.index });
  };

  const closeSegmentEdit = () => {
    storyboard.close();
    setSegmentEdit(null);
  };

  const submitSegmentEdit = (turn) => {
    if (!canGenerate) return;
    reviewExtensions(() => {
      const edited = board.storyboard;
      closeSegmentEdit();
      void runVideo({
        storyboard: edited,
        modelKey: turn.modelKey,
        ...turn.options,
        baseProjectId: turn.projectId,
        replace: turn,
      });
    });
  };

  const changeModel = (nextKey) => {
    const next = models.find((item) => item.modelKey === nextKey);
    setModelKey(nextKey);
    if (!next) return;
    const choices = durationChoices(next);
    setDurationSeconds((value) => choices.includes(value) ? value : choices.findLast((choice) => choice <= value) ?? choices[0]);
    setResolution(initialResolution(next));
    if (!next.capabilities?.aspectRatios?.includes(aspectRatio)) {
      setAspectRatio(next.capabilities?.aspectRatios?.[0] || "16:9");
    }
    if (!next.capabilities?.supportsAudioToggle || !next.allowAudio) setGenerateAudio(false);
  };

  const handleFile = async (file, asEndFrame = false) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setSubmitError("影格圖片必須小於 10MB");
      return;
    }
    setIsUploading(true);
    setSubmitError("");
    try {
      const { uploadId } = await uploadFile(file, "image");
      if (!uploadId) throw new Error("影格上傳失敗");
      const nextSource = {
        sourceUploadId: uploadId,
        sourceImageJobId: null,
        previewUrl: await readFileAsDataUrl(file),
        name: file.name,
      };
      if (asEndFrame) setEndSource(nextSource);
      else {
        setSource(nextSource);
        setEndSource(null);
      }
    } catch (error) {
      setSubmitError(error.message || "影格上傳失敗");
    } finally {
      setIsUploading(false);
    }
  };

  const regenerate = (turn) => {
    if (!hasQuota) return;
    if (turn.storyboard) void runVideo({ storyboard: turn.storyboard, modelKey: turn.modelKey, ...turn.options });
    else void runVideo({ brief: turn.brief, durationSeconds: turn.durationSeconds, shotCount: turn.shotCount, modelKey: turn.modelKey, ...turn.options });
  };

  const openHistory = (item) => setPlayerVideo({ projectId: item.videoProjectId });

  const handleDownloadSubtitles = async (turn) => {
    setSubmitError("");
    try {
      saveSubtitleBlob(await downloadVideoSubtitles({ projectId: turn.projectId }), turnTitle(turn));
    } catch (error) {
      setSubmitError(error.message || "字幕下載失敗");
    }
  };

  const continueFromVideo = async (turn) => {
    setSubmitError("");
    setIsUploading(true);
    try {
      const { uploadId, previewUrl } = await createVideoLastFrame({ jobId: turn.segments.at(-1).jobId });
      setSource({
        sourceUploadId: uploadId,
        sourceImageJobId: null,
        previewUrl,
        name: "上一支影片最後一格",
      });
      setEndSource(null);
      setBrief(`延續前一個鏡頭：${turnTitle(turn)}`);
    } catch (error) {
      setSubmitError(error.message || "無法接續這支影片");
    } finally {
      setIsUploading(false);
    }
  };

  const closePlayer = () => {
    setPlayerVideo(null);
  };

  const activeTurn = videos.turns.find((turn) => turn.clientId === videos.activeTurnId)
    || [...videos.turns].reverse().find((turn) => playableSources(turn).length > 0 || hasSegmentGrid(turn))
    || null;
  const activeSources = activeTurn ? playableSources(activeTurn) : [];
  const activeGrid = hasSegmentGrid(activeTurn);
  const playerTurn = playerVideo?.clientId ? videos.turns.find((turn) => turn.clientId === playerVideo.clientId) : null;
  const editTurn = segmentEdit ? videos.turns.find((turn) => turn.clientId === segmentEdit.clientId) : null;
  const editedSegment = editTurn?.segments?.find((segment) => segment.index === segmentEdit.index) || null;
  const segmentEditor = (turn) => canEditSegments(turn) ? (segment) => editSegment(turn, segment) : undefined;
  const showBoard = boardVisible && Boolean(board || drafting);
  const durationOptions = durationChoices(model).map((value) => ({ value: String(value), label: `${value} 秒` }));
  const settingsLabel = [
    !revising && `${durationSeconds} 秒`,
    !source && aspectRatio,
    model?.family === "minimax-h3-max" && effectiveResolution,
    nativeAudio && "含音訊",
  ].filter(Boolean).join(" · ") || "設定";

  const boardProps = {
    storyboard,
    model,
    speech: settings
      ? {
          configured: Boolean(settings.speechEnabled),
          defaultVoice: settings.speechDefaultVoice,
          voices: settings.speechVoices,
        }
      : null,
    bgmTracks: settings?.bgmTracks || [],
    imageHistory,
    canGenerate,
    generateBlocker,
    onGenerate: confirmGenerate,
  };

  const conversation = (
    <MessageScrollerProvider defaultScrollPosition="last-anchor">
      <MessageScroller className="min-h-0 flex-1">
        <MessageScrollerViewport aria-label="影片訊息紀錄">
          <MessageScrollerContent className="gap-3 px-1 py-2">
            {thread.map((item) => {
              const message = item.message;
              return (
                <MessageScrollerItem key={item.key} messageId={item.key} scrollAnchor>
                  {item === latest && !showProgress && message?.role !== "user" && assistant}
                  {item.turn && <VideoHistory turn={item.turn} />}
                  {message?.trace && <StoryboardProgress progress={message.trace}
                    status={message.kind === "error" ? "failed" : "completed"} />}
                  {item.type === "turn" ? (
                  <VideoTurn
                    turn={item.turn}
                    isActive={item.turn.clientId === videos.activeTurnId}
                    onOpen={(turn) => {
                      if (isMobile) setPlayerVideo({ clientId: turn.clientId });
                      else {
                        videos.setActiveTurnId(turn.clientId);
                        setBoardVisible(false);
                        canvas.show();
                      }
                    }}
                    onRegenerate={regenerate}
                    onRetry={retryTurn}
                    onCancel={videos.cancel}
                    preparingFrame={isUploading}
                    onContinue={(turn) => void continueFromVideo(turn)}
                    onDownloadSubtitles={(projectId) => void handleDownloadSubtitles(projectId)}
                    onEditStoryboard={editFromTurn}
                    onMerge={videos.retryMerge}
                  />
                  ) : message.role === "user" ? <VideoUserMessage text={message.text} attachment={message.attachment} /> : (
                <AgentMessage
                  message={message}
                  isLatest={message.id === latestStoryboardId}
                  onOpen={openMessage}
                />
                  )}
                </MessageScrollerItem>
              );
            })}
            {showProgress && (
              <MessageScrollerItem>
                {assistant}
                <StoryboardProgress progress={storyboard.progress}
                  waitingLabel={drafting ? "AI 正在擬分鏡…" : "AI 正在修改分鏡…"} />
              </MessageScrollerItem>
            )}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );

  const composer = (
    <div className="flex shrink-0 flex-col gap-2">
        {[sessions.error, submitError].filter(Boolean).map((error) => (
          <p key={error} role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/50 bg-destructive/5 p-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{error}
          </p>
        ))}
        <InputGroup className={COMPOSER}>
          <div className="flex w-full items-start">
            {source && <div className="relative ml-3 mt-3 shrink-0">
              <button
                type="button"
                className="flex size-14 items-center justify-center overflow-hidden rounded-xl text-muted-foreground ring-1 ring-border press-feedback hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
                onClick={() => fileRef.current?.click()}
                disabled={isUploading}
                aria-label={`更換首影格（${source.name}）`}
              >
                {isUploading ? (
                  <Loading className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <FramePreview previewUrl={source.previewUrl} className="size-full object-cover animate-in fade-in duration-(--motion-enter) ease-emphasized" />
                )}
              </button>
              {!isUploading && (
                <button
                  type="button"
                  className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-foreground text-background shadow-sm after:absolute after:-inset-2 press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => {
                    setSource(null);
                    setEndSource(null);
                  }}
                  aria-label="移除首影格"
                >
                  <Close className="size-3" aria-hidden="true" />
                </button>
              )}
            </div>}
            <InputGroupTextarea
              ref={briefRef}
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              onPaste={(event) => {
                const file = pastedImageFile(event);
                if (!file || source || replying || isUploading) return;
                event.preventDefault();
                void handleFile(file);
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || !replying) return;
                event.preventDefault();
                sendReply();
              }}
              placeholder={question ? "回答 AI 的問題，不確定可以請它決定" : revising ? "告訴 AI 怎麼調整，例如「第 2 幕改成夜景」" : "描述場景、鏡頭或節奏，也可以從一張首影格開始。"}
              maxLength={replying ? 4000 : 50000}
              className={cn(COMPOSER_INPUT, "min-w-0", source && "pl-3")}
              aria-label={question ? "回答 AI 的問題" : revising ? "告訴 AI 要怎麼調整" : "影片概述"}
            />
          </div>
          <InputGroupAddon align="block-end" className={cn(COMPOSER_TOOLS, "gap-y-2")}>
            {!source && (
              <Button type="button" variant="ghost" size="sm" className={cn(COMPOSER_SETTING, "@max-[20rem]:size-10 @max-[20rem]:px-0")} aria-label="上傳首影格"
                disabled={isUploading} onClick={() => fileRef.current?.click()}>
                {isUploading ? <Loading className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <AddPhoto aria-hidden="true" />}
                <span className="@max-[20rem]:hidden">首影格</span>
              </Button>
            )}
            <Popover>
              <PopoverTrigger asChild>
                <button type="button" className={CHIP_CLASS} aria-label={`影片模型：${model?.label || "未設定"}`}>
                  <span className="truncate">{model?.label || "未設定模型"}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" className="w-56 p-1">
                <div role="group" aria-label="影片模型">
                  {models.map((item) => (
                    <button
                      key={item.modelKey}
                      type="button"
                      aria-pressed={item.modelKey === model?.modelKey}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => changeModel(item.modelKey)}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.modelKey === model?.modelKey && <Check className="size-4 text-primary" aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            <Popover>
              <PopoverTrigger asChild>
                <button type="button" className={CHIP_CLASS} aria-label={`影片設定：${settingsLabel}`}>
                  <span className="truncate">{settingsLabel}</span>
                  <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" className="grid w-64 gap-3 p-3">
                {!revising && (
                  <SettingRow label="秒數">
                    <SelectField aria-label="影片秒數" value={String(durationSeconds)} onValueChange={(value) => setDurationSeconds(Number(value))} options={durationOptions} className="h-8 w-28 text-xs" />
                  </SettingRow>
                )}
                <SettingRow label="比例">
                  {source ? (
                    <span className="text-xs text-muted-foreground">依首影格</span>
                  ) : (
                    <SelectField
                      aria-label="影片比例"
                      value={aspectRatio}
                      onValueChange={setAspectRatio}
                      options={(model?.capabilities?.aspectRatios || ["16:9"]).map((value) => ({ value, label: value }))}
                      className="h-8 w-28 text-xs"
                    />
                  )}
                </SettingRow>
                {model?.family === "minimax-h3-max" && (
                  <SettingRow label="畫質">
                    <SelectField
                      aria-label="影片畫質"
                      value={effectiveResolution}
                      onValueChange={setResolution}
                      options={(model.capabilities?.resolutions || [])
                        .slice(0, (model.capabilities?.resolutions || []).indexOf(model.maxResolution) + 1)
                        .map((value) => ({ value, label: value }))}
                      className="h-8 w-28 text-xs"
                    />
                  </SettingRow>
                )}
                {model?.capabilities?.supportsAudioToggle && model.allowAudio && (
                  <SettingRow label="含音訊">
                    <input type="checkbox" aria-label="含音訊" aria-describedby={soundtrackReplacesAudio ? "video-native-audio-note" : undefined} checked={nativeAudio} disabled={soundtrackReplacesAudio} onChange={(event) => setGenerateAudio(event.target.checked)} className="size-4 accent-primary disabled:opacity-50" />
                  </SettingRow>
                )}
                {model?.capabilities?.supportsAudioToggle && model.allowAudio && soundtrackReplacesAudio && (
                  <p id="video-native-audio-note" className="-mt-1 text-xs text-muted-foreground">已加入旁白或配樂，影片不使用模型原生音訊。</p>
                )}
                {source && (
                  <SettingRow label="尾影格">
                    {endSource ? (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <FramePreview previewUrl={endSource.previewUrl} className="size-8 rounded-md object-cover" />
                        <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => setEndSource(null)} aria-label="移除尾影格">
                          <Close className="size-4" aria-hidden="true" />
                        </Button>
                      </span>
                    ) : (
                      <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => endFileRef.current?.click()} disabled={isUploading}>
                        上傳尾影格
                      </Button>
                    )}
                  </SettingRow>
                )}
                <p className="border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                  {unlimited ? "不限額" : `今日剩餘 ${remainingQuota} 次`}
                </p>
              </PopoverContent>
            </Popover>
            <div className="ml-auto flex shrink-0 gap-1">
              {replying ? (
                <Button type="button" size="icon" className={COMPOSER_SEND} aria-label="送出" disabled={!canSend} onClick={sendReply}>
                  <ArrowUp className="size-4" aria-hidden="true" />
                </Button>
              ) : (
                <>
                  <Button type="button" variant="outline" size="sm" className="h-11 rounded-lg bg-card px-2 text-xs lg:h-9" disabled={!canSend || !hasQuota} onClick={directGenerate}>
                    <GenerateVideo className="size-3.5" aria-hidden="true" />直接生成
                  </Button>
                  <div className="flex">
                    <Button type="button" size="sm" className="h-11 gap-1 rounded-l-lg rounded-r-none px-2 text-xs lg:h-9" disabled={!canSend} onClick={() => startDraft("draft")}>
                      <GenerateStoryboard className="size-3.5" aria-hidden="true" />生成分鏡
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" size="sm" className="size-11 rounded-l-none rounded-r-lg border-l border-primary-foreground/20 px-0 lg:size-9" disabled={!canStart} aria-label="更多分鏡方式">
                          <ChevronDown className="size-4" aria-hidden="true" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => sourceFileRef.current?.click()}>
                          <DraftFromDocument className="size-4" aria-hidden="true" />依文件發想分鏡
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!canSend} onSelect={() => startDraft("script")}>
                          <DraftFromScript className="size-4" aria-hidden="true" />依腳本整理分鏡
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => scriptFileRef.current?.click()}>
                          <ImportDocument className="size-4" aria-hidden="true" />匯入腳本文件
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setTemplateOpen(true)}>
                          <BookOpen className="size-4" aria-hidden="true" />腳本範本與說明
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </>
              )}
            </div>
          </InputGroupAddon>
        </InputGroup>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void handleFile(file);
          }}
        />
        <input
          ref={endFileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void handleFile(file, true);
          }}
        />
        <input
          ref={scriptFileRef}
          type="file"
          accept={SCRIPT_DOCUMENT_ACCEPT}
          className="hidden"
          aria-label="匯入腳本文件"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            importScript(file);
          }}
        />
        <input
          ref={sourceFileRef}
          type="file"
          accept={SOURCE_DOCUMENT_ACCEPT}
          className="hidden"
          aria-label="依文件發想分鏡"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            draftFromDocument(file);
          }}
        />
    </div>
  );

  const canvasContent = showBoard ? (
          <StoryboardBoard {...boardProps} onReturnToVideo={videos.turns.length ? () => setBoardVisible(false) : undefined} />
        ) : activeSources.length > 0 || activeGrid ? (
          <div className="flex min-h-0 w-full flex-col animate-in fade-in duration-(--motion-enter) ease-emphasized">
            <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-card/90 px-4 backdrop-blur-md">
              <p className="min-w-0 flex-1 truncate text-sm font-semibold">{turnTitle(activeTurn)}</p>
              {activeTurn.status !== "succeeded" && activeTurn.segments && (
                <span className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-muted-foreground" role="status">
                  {!isTerminal(activeTurn.status) && (
                    <Loading className="size-3.5 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
                  )}
                  已完成 {activeTurn.segments.filter((segment) => segment.status === "succeeded").length}/{activeTurn.segments.length} 段
                  {activeTurn.segments.some((segment) => segment.reused) && `（沿用 ${activeTurn.segments.filter((segment) => segment.reused).length} 段）`}
                </span>
              )}
              {activeGrid && <ViewModeToggle mode={canvasMode} onChange={setCanvasMode} />}
              {board && !boardVisible && (
                <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={() => setBoardVisible(true)}>
                  查看分鏡
                </Button>
              )}
              {activeTurn.storyboard && (
                <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => editFromTurn(activeTurn)}>
                  <Film className="size-3.5" aria-hidden="true" />修改分鏡
                </Button>
              )}
              {activeTurn.status === "succeeded" && activeTurn.hasSubtitles && activeTurn.projectId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => void handleDownloadSubtitles(activeTurn)}
                >
                  <DocumentText className="size-3.5" aria-hidden="true" />下載字幕
                </Button>
              )}
              {activeTurn.status === "succeeded" && activeSources.length === 1 && (
                <a href={videoDownloadUrl(activeSources[0])} download={videoFileName(turnTitle(activeTurn), "mp4")} className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" aria-label="下載影片">
                  <Download className="size-4" aria-hidden="true" />
                </a>
              )}
            </div>
            {activeGrid && canvasMode === "grid" ? (
              <SegmentGrid
                key={activeTurn.clientId}
                turn={activeTurn}
                title={turnTitle(activeTurn)}
                onEdit={segmentEditor(activeTurn)}
                className="min-h-0 flex-1 p-4 animate-in fade-in duration-(--motion-enter) ease-emphasized"
              />
            ) : activeSources.length > 0 ? (
              <SegmentedPlayer key={activeSources[0].jobId || activeSources[0].projectId} sources={activeSources} title={turnTitle(activeTurn)} className="min-h-0 flex-1" />
            ) : (
              <p className="m-auto text-sm text-muted-foreground">第 1 段完成後即可依序播放</p>
            )}
          </div>
        ) : ["failed", "cancelled"].includes(videos.turns.at(-1)?.status) ? (
          <div className="m-auto flex max-w-sm flex-col items-center gap-2 px-6 text-center">
            <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">{statusLabel(videos.turns.at(-1))}</p>
            <p className="text-balance text-[13px] leading-relaxed text-muted-foreground">{videos.turns.at(-1).error}</p>
          </div>
        ) : videos.turns.length ? (
          <div className="m-auto flex flex-col items-center gap-3 text-center text-muted-foreground">
            <Loading className="size-8 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
            <p className="text-sm">{statusLabel(videos.turns.at(-1))}</p>
          </div>
        ) : board && (
          <Button variant="outline" className="m-auto" onClick={() => setBoardVisible(true)}>查看分鏡</Button>
        );
  const canPreview = hasCanvasContent && (!isMobile || board || activeSources.length > 0);
  const openPreview = () => {
    if (board || drafting) setBoardVisible(true);
    else if (isMobile) setPlayerVideo({ clientId: activeTurn.clientId });
    canvas.show();
  };

  return (
    <>
      {isStart ? (
        <VideoStartView layout={layout} activity={activity} recentVideos={recentVideos} historyLoading={historyLoading} historyError={historyError} onOpen={openHistory}
          hasDraft={Boolean(brief.trim())} onSuggest={(text) => { setBrief(text); briefRef.current?.focus(); }}>
          {composer}
        </VideoStartView>
      ) : (
        <CreateWorkspaceShell layout={layout} label="影片工作串流" title={sessions.title || "新的影片創作"}
          status={(sessions.activeId || sessions.saveStatus !== "saved") && (
            <p className={cn("text-[11px]", sessions.saveStatus === "error" ? "text-destructive" : "text-muted-foreground")} aria-live="polite">
              {SAVE_STATUS_LABELS[sessions.saveStatus]}
            </p>
          )}
          canvas={layout.active ? canvasContent : null} canvasLabel="影片畫布" canvasOpen={canvas.open} canvasAnimate={canvas.animate} onCloseCanvas={canvas.hide}
          previewLabel="查看分鏡或影片" onOpenCanvas={canPreview && openPreview}
          actions={<CreateConversationMenu label="更多影片選項" busy={isBusy} newLabel="新的影片創作" onNew={onNew}
            deleteLabel="刪除這段創作" onDelete={sessions.activeId && (() => setDeleteOpen(true))} />}>
          {conversation}
          {composer}
        </CreateWorkspaceShell>
      )}

      <AnimatePresence>
        {layout.active && showBoard && isMobile && <StoryboardSheet {...boardProps} onClose={() => setBoardVisible(false)} />}
      </AnimatePresence>
      {layout.active && <VideoPlayer
        key={playerVideo?.clientId || "history"}
        video={playerVideo}
        turn={playerTurn}
        onEditSegment={segmentEditor(playerTurn)}
        onClose={closePlayer}
      />}
      {layout.active && editTurn && editedSegment && board && (
        <SegmentEditDialog
          turn={editTurn}
          segment={editedSegment}
          storyboard={storyboard}
          canGenerate={canGenerate}
          generateBlocker={generateBlocker}
          remainingQuota={unlimited ? null : remainingQuota}
          onSubmit={() => submitSegmentEdit(editTurn)}
          onClose={closeSegmentEdit}
        />
      )}
      <ScriptTemplateDialog open={layout.active && templateOpen} onOpenChange={setTemplateOpen} />
      <NarrationExtensionDialog
        review={layout.active ? extensionReview : null}
        onConfirm={() => {
          extensionReview.proceed();
          setExtensionReview(null);
        }}
        onCancel={() => setExtensionReview(null)}
      />
      <AlertDialog open={layout.active && deleteOpen && Boolean(sessions.activeId)} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>刪除這段創作？</AlertDialogTitle>
            <AlertDialogDescription>
              分鏡與對話紀錄會永久刪除；已生成的影片仍保留在素材中心。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={() => void sessions.remove(sessions.activeId)}>刪除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
