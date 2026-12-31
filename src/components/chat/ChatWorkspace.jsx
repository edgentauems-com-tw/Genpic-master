import { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { X } from "@/components/icons/lucideControls";
import { AlertCircle } from "@/components/icons/lucideStatus";
import { Brain } from "@/components/icons/lucideContent";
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
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import ImagePreview from "@/components/create/ImagePreview";
import MobileResultView from "@/components/create/MobileResultView";
import { imageActivity } from "@/components/create/assistantActivity";
import CreateWorkspaceShell, { CREATE_ICON_BUTTON, CreateConversationMenu } from "@/components/create/CreateWorkspaceShell";
import PreciseEditor from "@/components/edit/PreciseEditor";
import VersionStrip from "@/components/create/VersionStrip";
import { getImageQualityError } from "@/lib/imageModel";
import { cn } from "@/lib/utils";
import useElapsedSeconds from "@/hooks/useElapsedSeconds";
import useCreateCanvas from "@/hooks/useCreateCanvas";
import { apiGetBlob } from "@/services/apiClient";
import { getGenerationStatus } from "@/utils/generationProgress";
import ChatComposer from "./ChatComposer";
import ChatMemoryDialog from "./ChatMemoryDialog";
import ChatStartView from "./ChatStartView";
import ChatThread from "./ChatThread";

const SAVE_STATUS_LABELS = {
  pending: "尚未儲存",
  saving: "儲存中…",
  saved: "已儲存",
  error: "儲存失敗",
};

export default function ChatWorkspace({
  chat,
  savedStyles,
  templates,
  historyItems,
  historyLoading,
  historyError,
  imageModelConfig,
  modelSetupError,
  user,
  layout,
}) {
  const { isMobile } = layout;
  const composerRef = useRef(null);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isPreciseEditOpen, setIsPreciseEditOpen] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const { settings, selectedVersion, pendingImage } = chat;

  const quality = settings.quality ?? imageModelConfig?.defaultQuality ?? null;
  const configurationError =
    modelSetupError || (settings.quality ? getImageQualityError(imageModelConfig, settings.quality) : "");

  const pendingStartedAt = pendingImage ? Date.parse(pendingImage.createdAt) || null : null;
  const elapsedSeconds = useElapsedSeconds(pendingStartedAt);
  const isRefining =
    Boolean(selectedVersion) &&
    Boolean(pendingImage?.images.some((image) => image.action === "refine" && image.status !== "succeeded" && image.status !== "failed"));
  const generatedImage = selectedVersion?.imageUrl || null;
  const isBusy = Boolean(chat.sending);
  const hasImage = Boolean(generatedImage || pendingImage);
  const isStart = !chat.chat && chat.messages.length === 0 && !chat.isLoadingChat;
  const activity = layout.active && imageActivity(chat);
  const canvas = useCreateCanvas({
    layout, hasContent: hasImage && !chat.isLoadingChat, sessionKey: chat.chat?.id,
    autoOpen: false, busy: isBusy,
  });
  const openPreview = () => {
    if (isMobile) setShowMobilePreview(true);
    else canvas.show();
  };

  const handleSelectVersion = (jobId) => {
    chat.selectVersion(jobId);
    openPreview();
  };

  const handleDownload = async (version) => {
    if (!version) return;
    setDownloadError("");
    try {
      const blob = await apiGetBlob(version.imageUrl);
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = `chat-image-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(href);
    } catch (err) {
      setDownloadError(err.message || "下載圖片失敗，請稍後再試。");
    }
  };

  const errorMessage = chat.error || downloadError;
  const clearError = () => {
    chat.clearError();
    setDownloadError("");
  };

  const preview = (
    <ImagePreview
      generatedImage={generatedImage}
      isGenerating={Boolean(pendingImage)}
      isRefining={isRefining}
      aspectRatio={settings.aspectRatio}
      generationStatus={getGenerationStatus({ elapsedSeconds })}
      promptSummary={pendingImage?.content || ""}
      onDownload={() => handleDownload(selectedVersion)}
      user={user}
      versionRows={chat.versionRows}
      activeVersionId={chat.selectedJobId}
      onSelectVersion={chat.selectVersion}
      getVersion={chat.getVersion}
      floatingVersions
      onPreciseEdit={selectedVersion && !chat.sending ? () => setIsPreciseEditOpen(true) : undefined}
    />
  );

  const handleContinue = (item) => {
    void composerRef.current?.attachImageUrl(item.imageUrl, `history-${item.id}`);
  };

  const moreActions = (
    <CreateConversationMenu label="更多對話選項" busy={isBusy || chat.isLoadingChat}
      onNew={chat.chat && (() => void chat.startNewChat())}
      onDelete={chat.chat && (() => setIsDeleteOpen(true))}>
      <DropdownMenuItem onSelect={() => setIsMemoryOpen(true)}>
        <Brain className="size-4" aria-hidden="true" />偏好記憶
      </DropdownMenuItem>
    </CreateConversationMenu>
  );

  const memoryAction = (
    <Button variant="ghost" size="icon" className={CREATE_ICON_BUTTON} aria-label="偏好記憶" onClick={() => setIsMemoryOpen(true)}>
      <Brain className="size-4" aria-hidden="true" />
    </Button>
  );

  const errorBanner = errorMessage && (
    <div
      role="alert"
      className="flex shrink-0 items-start gap-2 rounded-xl border border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{errorMessage}</span>
      <button
        type="button"
        onClick={clearError}
        aria-label="關閉錯誤訊息"
        className="relative flex size-6 shrink-0 items-center justify-center rounded text-destructive/80 after:absolute after:-inset-2.5 hover:bg-destructive/10 active:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );

  const composer = (
    <ChatComposer
      ref={composerRef}
      compact={!isStart}
      className={isStart ? undefined : "shrink-0 pt-1"}
      placeholder={isStart ? "寫下主題、風格或要放進畫面裡的文字。" : selectedVersion ? "想怎麼修改？" : "想畫什麼？"}
      draft={chat.draft}
      onDraftChange={chat.setDraft}
      onSend={chat.send}
      sending={chat.sending}
      onStop={chat.stopReply}
      attachment={chat.attachment}
      onAttachmentChange={chat.setAttachment}
      style={chat.style}
      onStyleChange={chat.setStyle}
      selectedVersion={selectedVersion}
      onClearSelectedVersion={() => chat.selectVersion(null)}
      settings={settings}
      onSettingsChange={chat.updateSettings}
      quality={quality}
      supportedQualities={imageModelConfig?.supportedQualities || []}
      savedStyles={savedStyles}
      templates={templates}
      configurationError={configurationError}
      disabled={chat.isLoadingChat}
    />
  );

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <ChatMemoryDialog open={layout.active && isMemoryOpen} onOpenChange={setIsMemoryOpen} />
      <AlertDialog open={layout.active && isDeleteOpen && Boolean(chat.chat)} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>刪除這段對話？</AlertDialogTitle>
            <AlertDialogDescription>
              對話內容會永久刪除；已產生的圖片仍保留在素材中心的歷史紀錄。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={() => void chat.removeChat(chat.chat.id)}>刪除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isStart ? (
        <ChatStartView layout={layout} activity={activity} historyItems={historyItems} historyLoading={historyLoading} historyError={historyError}
          onContinue={handleContinue} tools={memoryAction} mobileActions={moreActions}
          hasDraft={Boolean(chat.draft.trim())} onSuggest={(text) => { chat.setDraft(text); composerRef.current?.focus(); }}>
          {errorBanner && <div className="mb-3">{errorBanner}</div>}
          {composer}
        </ChatStartView>
      ) : (
        <CreateWorkspaceShell layout={layout} label="圖片對話" title={chat.chat?.title || "新對話"}
          status={chat.chat && (
            <p className={cn("text-[11px]", chat.saveStatus === "error" ? "text-destructive" : "text-muted-foreground")} aria-live="polite">
              {SAVE_STATUS_LABELS[chat.saveStatus]}
            </p>
          )}
          canvas={preview} canvasLabel="圖片預覽" canvasOpen={canvas.open} canvasAnimate={canvas.animate} onCloseCanvas={canvas.hide}
          actions={moreActions} previewLabel="查看圖片" onOpenCanvas={hasImage && !chat.isLoadingChat && openPreview}>
          {isMobile && chat.saveStatus === "error" && (
            <p role="alert" className="px-1 pt-2 text-xs text-destructive">{SAVE_STATUS_LABELS.error}</p>
          )}

          {errorBanner && <div className="mx-3 mt-2 lg:mx-1">{errorBanner}</div>}

          <ChatThread
            className="flex-1"
            activity={activity}
            messages={chat.messages}
            hasOlderMessages={chat.hasOlderMessages}
            onLoadOlder={chat.loadOlderMessages}
            isLoading={chat.isLoadingChat}
            selectedJobId={chat.selectedJobId}
            onSelectVersion={handleSelectVersion}
            getVersion={chat.getVersion}
            onDownload={handleDownload}
            onContinue={(id) => {
              chat.selectVersion(id);
              composerRef.current?.focus();
            }}
            onPreciseEdit={!isBusy && !pendingImage ? (id) => {
              chat.selectVersion(id);
              setIsPreciseEditOpen(true);
            } : undefined}
          />

          {composer}
        </CreateWorkspaceShell>
      )}

      <AnimatePresence>
        {layout.active && isMobile && showMobilePreview && hasImage && (
          <MobileResultView key="chat-mobile-result" onClose={() => setShowMobilePreview(false)}>
            <div className="p-3">{preview}</div>
          </MobileResultView>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {layout.active && isPreciseEditOpen && selectedVersion && (
          <PreciseEditor
            key="chat-precise-editor"
            imageUrl={selectedVersion.imageUrl}
            title="精確編輯"
            subtitle="會在對話中送出一則修改訊息"
            isGenerating={Boolean(chat.sending || pendingImage)}
            error={chat.error}
            versionStrip={
              <VersionStrip
                rail
                rows={chat.versionRows}
                activeVersionId={chat.selectedJobId}
                onSelectVersion={chat.selectVersion}
              />
            }
            onApply={({ instruction, mask }) => void chat.send(instruction, { mask })}
            onClose={() => setIsPreciseEditOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
