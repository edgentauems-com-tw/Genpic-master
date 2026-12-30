import { AlertCircle } from "@/components/icons/lucideStatus";
import { Brain, Globe, Image as ImageIcon, MessageSquare, Palette } from "@/components/icons/lucideContent";
import { ChevronDown } from "@/components/icons/lucideControls";
import { Spinner } from "@/components/ui/spinner";
import Markdown from "@/components/common/Markdown";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent, MessageFooter } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { cn } from "@/lib/utils";
import Reasoning from "./Reasoning";
import useElapsedSeconds from "@/hooks/useElapsedSeconds";
import { getGenerationStatus } from "@/utils/generationProgress";

function UserMessage({ message }) {
  const { style, attachmentUploadId } = message.input || {};
  return (
    <Message align="end">
      <MessageContent>
        <Bubble align="end" variant="secondary" className="max-w-[95%]">
          <BubbleContent className="rounded-lg px-4 py-3 text-foreground">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </BubbleContent>
        </Bubble>
        {(style || attachmentUploadId) && (
          <MessageFooter className="flex-wrap gap-1.5 px-0 text-[11px] font-normal">
            {style && (
              <span className="inline-flex items-center gap-1">
                <Palette className="size-3" aria-hidden="true" />
                {style.name}
              </span>
            )}
            {attachmentUploadId && (
              <span className="inline-flex items-center gap-1">
                <ImageIcon className="size-3" aria-hidden="true" />
                附圖
              </span>
            )}
          </MessageFooter>
        )}
      </MessageContent>
    </Message>
  );
}

function actionLabel(image) {
  return image.action === "generate" ? "產生新圖" : "修改圖片";
}

function PendingTag({ startedAt }) {
  const { shortLabel, progress, elapsedLabel } = getGenerationStatus({
    elapsedSeconds: useElapsedSeconds(startedAt),
  });
  return (
    <div
      className="flex aspect-video flex-col items-center justify-center gap-1.5 rounded-xl bg-muted px-2 text-xs text-muted-foreground"
      role="status"
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <Spinner aria-hidden="true" />
        <span className="truncate">{shortLabel}</span>
      </span>
      <span className="tabular-nums">{progress}%・{elapsedLabel}</span>
    </div>
  );
}

function ImageTile({ image, startedAt, selectedJobId, onSelectVersion, getVersion }) {
  const version = image.status === "succeeded" ? getVersion(image.jobId) : null;
  const isPending = image.status === "queued" || image.status === "processing";

  return (
    <div className="flex w-44 flex-col gap-1.5">
      {isPending && <PendingTag startedAt={startedAt} />}
      {image.status === "failed" && (
        <p className="flex items-start gap-1.5 rounded-xl border border-destructive/40 p-2 text-xs text-destructive" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {image.error?.message || "圖片生成失敗"}
        </p>
      )}
      {version && (
        <button
          type="button"
          onClick={() => onSelectVersion(version.id)}
          aria-label="檢視圖片"
          aria-pressed={selectedJobId === version.id}
          className="group/thumb relative overflow-hidden rounded-xl bg-muted press-feedback focus-visible:outline-none"
        >
          <img src={version.imageUrl} alt="" className="block h-auto w-full object-contain" />
          {/* Drawn inside the tile: an outside ring is clipped by the thread's scroll container */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 rounded-xl opacity-0 ring-2 ring-inset ring-ring transition-opacity duration-(--motion-hover) group-focus-visible/thumb:opacity-100",
              selectedJobId === version.id && "opacity-100 ring-foreground"
            )}
          />
        </button>
      )}
      <span className="text-xs text-muted-foreground">{actionLabel(image)}</span>
    </div>
  );
}

function sourceLabel(source) {
  if (source.title) return source.title;
  try {
    return new URL(source.url).hostname.replace(/^www\./, "");
  } catch {
    return source.url;
  }
}

function searchLabel(search) {
  if (search.status === "searching") return search.query ? `正在搜尋網路：${search.query}` : "正在搜尋網路…";
  if (search.status === "failed") return search.query ? `搜尋網路失敗：${search.query}` : "搜尋網路失敗";
  return search.query ? `已搜尋網路：${search.query}` : "已搜尋網路";
}

function WebSearch({ search }) {
  const label = searchLabel(search);
  const icon =
    search.status === "searching" ? (
      <Spinner className="size-3.5 shrink-0" aria-hidden="true" />
    ) : search.status === "failed" ? (
      <AlertCircle className="size-3.5 shrink-0 text-destructive" aria-hidden="true" />
    ) : (
      <Globe className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
    );

  if (search.status !== "completed" || search.sources.length === 0) {
    return (
      <div
        className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
        role={search.status === "searching" ? "status" : undefined}
      >
        {icon}
        <span className="truncate">{label}</span>
      </div>
    );
  }

  return (
    <details className="group/search text-xs text-muted-foreground">
      <summary className="flex min-w-0 cursor-pointer list-none items-center gap-1.5 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {icon}
        <span className="truncate">{label}</span>
        <span className="shrink-0">・{search.sources.length} 個來源</span>
        <ChevronDown
          className="size-3.5 shrink-0 transition-transform duration-150 group-open/search:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>
      <ul className="mt-1.5 flex flex-col gap-1 border-l border-border pl-3">
        {search.sources.map((source) => (
          <li key={source.url} className="min-w-0">
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {sourceLabel(source)}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function AssistantMessage({ message, selectedJobId, onSelectVersion, getVersion }) {
  const isResponding = message.status === "responding";
  const searches = message.input?.searches ?? [];
  const memoryNotes = message.input?.memoryNotes ?? [];
  const hasPendingImage = message.images.some((image) => image.status === "queued" || image.status === "processing");
  const hasFailedImage = message.images.some((image) => image.status === "failed");
  const isSearching = searches.some((search) => search.status === "searching");
  const isThinking = isResponding && !message.content && !isSearching;

  return (
    <Message>
      <MessageContent>
        <Reasoning text={message.input?.reasoning ?? ""} isThinking={isThinking} />

        {searches.length > 0 && (
          <div className="flex flex-col gap-1">
            {searches.map((search) => (
              <WebSearch key={search.id} search={search} />
            ))}
          </div>
        )}

        {message.content && <Markdown isAnimating={isResponding}>{message.content}</Markdown>}

        {memoryNotes.length > 0 && (
          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs">
            <Brain className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium text-muted-foreground">已記住</span>
              {memoryNotes.map((note) => (
                <span key={note} className="break-words">{note}</span>
              ))}
            </div>
          </div>
        )}

        {message.images.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2.5">
              {message.images.map((image) => (
                <ImageTile
                  key={image.jobId}
                  image={image}
                  startedAt={Date.parse(message.createdAt) || null}
                  selectedJobId={selectedJobId}
                  onSelectVersion={onSelectVersion}
                  getVersion={getVersion}
                />
              ))}
            </div>
            {hasPendingImage && (
              <span className="text-xs text-muted-foreground">停止回覆不會取消已開始生成的圖片。</span>
            )}
          </div>
        )}

        {message.status === "interrupted" && !message.error && (
          <span className="text-xs text-muted-foreground">已停止回覆</span>
        )}
        {message.error && !hasFailedImage && (
          <p className="flex items-start gap-1.5 text-xs text-destructive" role="alert">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {message.error.message}
          </p>
        )}
      </MessageContent>
    </Message>
  );
}

/** Scrollable chat log; image results appear as thumbnails that select a version. */
export default function ChatThread({
  messages,
  hasOlderMessages,
  onLoadOlder,
  isLoading,
  selectedJobId,
  onSelectVersion,
  getVersion,
  className,
}) {
  if (isLoading) {
    return (
      <div className={cn("flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground", className)} role="status">
        <Spinner aria-hidden="true" />
        載入對話中…
      </div>
    );
  }

  return (
    <MessageScrollerProvider defaultScrollPosition="last-anchor">
      <MessageScroller className={cn("min-h-0 flex-1", className)}>
        <MessageScrollerViewport aria-label="對話內容">
          <MessageScrollerContent className="gap-6 p-4">
            {messages.length === 0 ? (
              <div className="flex size-full flex-col items-center justify-center gap-3 p-8 text-center">
                <MessageSquare className="size-10 text-muted-foreground" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="text-xl font-medium lg:text-sm">用對話開始創作</h3>
                  <p className="hidden text-sm text-muted-foreground lg:block">
                    描述想要的畫面，AI 會和你確認細節並產生圖片；之後直接說「標題改大一點」就能繼續修改。
                  </p>
                </div>
              </div>
            ) : (
              <>
                {hasOlderMessages && (
                  <button
                    type="button"
                    onClick={onLoadOlder}
                    className="mx-auto rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    載入較早訊息
                  </button>
                )}
                {messages.map((message) => (
                  <MessageScrollerItem
                    key={`${message.turnId}-${message.role}`}
                    messageId={`${message.turnId}-${message.role}`}
                    scrollAnchor={message.role === "user"}
                  >
                    {message.role === "user" ? (
                      <UserMessage message={message} />
                    ) : (
                      <AssistantMessage
                        message={message}
                        selectedJobId={selectedJobId}
                        onSelectVersion={onSelectVersion}
                        getVersion={getVersion}
                      />
                    )}
                  </MessageScrollerItem>
                ))}
              </>
            )}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
