import { AlertCircle } from "@/components/icons/lucideStatus";
import { Brain, MessageSquare, Palette } from "@/components/icons/lucideContent";
import { Spinner } from "@/components/ui/spinner";
import Markdown from "@/components/common/Markdown";
import CreateAssistant from "@/components/create/CreateAssistant";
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
import { uploadImageUrl } from "@/services/storageService";
import MessageImage from "./MessageImage";
import Reasoning from "./Reasoning";
import ReplyActions from "./ReplyActions";
import ExecutionHistory from "./ExecutionHistory";
import { imageSteps } from "./executionSteps";
import useElapsedSeconds from "@/hooks/useElapsedSeconds";
import { getGenerationStatus } from "@/utils/generationProgress";

function UserMessage({ message }) {
  const { style, attachmentUploadId } = message.input || {};
  return (
    <Message align="end">
      <MessageContent>
        {attachmentUploadId && <MessageImage src={uploadImageUrl(attachmentUploadId)} alt="附圖" />}
        <Bubble align="end" variant="muted" className="max-w-[92%]">
          <BubbleContent className="px-4">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </BubbleContent>
        </Bubble>
        {style && (
          <MessageFooter className="gap-1 px-0 text-[11px] font-normal">
            <Palette className="size-3" aria-hidden="true" />
            {style.name}
          </MessageFooter>
        )}
      </MessageContent>
    </Message>
  );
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

function ImageTile({ image, startedAt, selectedJobId, onSelectVersion, version, children }) {
  const isPending = image.status === "queued" || image.status === "processing";

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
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
          className="group/thumb relative w-fit max-w-full overflow-hidden rounded-xl bg-muted press-feedback focus-visible:outline-none"
        >
          <img src={version.imageUrl} alt={version.instruction || "生成圖片"}
            className="block h-auto max-h-[min(56dvh,30rem)] w-auto max-w-full object-contain" />
          {/* Drawn inside the tile: an outside ring is clipped by the thread's scroll container */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-foreground/10 group-focus-visible/thumb:ring-2 group-focus-visible/thumb:ring-ring",
              selectedJobId === version.id && "ring-foreground/30"
            )}
          />
        </button>
      )}
      {children}
    </div>
  );
}

function AssistantMessage({ message, selectedJobId, onSelectVersion, getVersion, actions, activity }) {
  const isResponding = message.status === "responding";
  const memoryNotes = message.input?.memoryNotes ?? [];
  const hasPendingImage = message.images.some((image) => image.status === "queued" || image.status === "processing");
  const hasFailedImage = message.images.some((image) => image.status === "failed");
  const steps = imageSteps(message);
  const reasoning = message.input?.reasoning;
  const isThinking = isResponding && (Boolean(reasoning) || !steps.length);
  const multiple = message.images.length > 1;
  const versions = message.images.map((image) => image.status === "succeeded" ? getVersion(image.jobId) : null);

  return (
    <Message>
      <MessageContent>
        {activity && <CreateAssistant mode="image" activity={activity} />}
        <ExecutionHistory steps={steps} active={isResponding || hasPendingImage}
          failed={message.status === "failed" || Boolean(message.error)} interrupted={message.status === "interrupted"}>
          <Reasoning text={reasoning} isThinking={isThinking} label={isThinking && reasoning ? "思考摘要" : undefined} />
        </ExecutionHistory>

        {message.images.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className={cn("grid gap-3", multiple ? "grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]" : "max-w-[30rem]")}>
              {message.images.map((image, index) => (
                <ImageTile
                  key={image.jobId}
                  image={image}
                  startedAt={Date.parse(message.createdAt) || null}
                  selectedJobId={selectedJobId}
                  onSelectVersion={onSelectVersion}
                  version={versions[index]}
                >
                  {multiple && <ReplyActions version={versions[index]} {...actions} />}
                </ImageTile>
              ))}
            </div>
            {hasPendingImage && (
              <span className="text-xs text-muted-foreground">停止回覆不會取消已開始生成的圖片。</span>
            )}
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
        <ReplyActions text={!isResponding && message.content} version={!multiple && versions[0]} {...actions} />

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

export default function ChatThread({
  messages,
  activity,
  hasOlderMessages,
  onLoadOlder,
  isLoading,
  selectedJobId,
  onSelectVersion,
  getVersion,
  onDownload,
  onContinue,
  onPreciseEdit,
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
          <MessageScrollerContent className="gap-5 px-2 py-4 lg:px-4">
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
                        activity={message === messages.at(-1) && activity}
                        selectedJobId={selectedJobId}
                        onSelectVersion={onSelectVersion}
                        getVersion={getVersion}
                        actions={{ onDownload, onContinue, onPreciseEdit }}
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
