import { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Button } from "@/components/ui/button";
import { Presentation } from "@/components/icons/lucideContent";
import { Trash2 } from "@/components/icons/lucideControls";
import { AlertCircle } from "@/components/icons/lucideStatus";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { MAX_DOCUMENT_FILE_SIZE, isSupportedDocumentFile } from "@/lib/documentFormats";
import { isDeckWorkActive } from "@/hooks/useDeckChat";
import useCreateCanvas from "@/hooks/useCreateCanvas";
import usePptMasterDeck from "@/hooks/usePptMasterDeck";
import DeckChatProposal from "./DeckChatProposal";
import DeckChatComposer from "./DeckChatComposer";
import { DeckChatTurn, DeckChatSuggestions } from "./DeckChatThread";
import DeckSidebar from "./DeckSidebar";
import DeckProgress from "./DeckProgress";
import CreateAssistant from "./CreateAssistant";
import { deckActivity } from "./assistantActivity";
import CreateStartShell from "./CreateStartShell";
import CreateWorkspaceShell, { CREATE_ICON_BUTTON, CreateConversationMenu } from "./CreateWorkspaceShell";
import MobileResultView from "./MobileResultView";

export default function PptMasterStudio({ deckChat, layout }) {
  const { chat, loading, pending, action, error, send, confirm, cancel, restore, startOver, clear } = deckChat;
  const { isMobile } = layout;
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState(null);
  const [template, setTemplate] = useState(null);
  const [localError, setLocalError] = useState(null);
  const [selection, setSelection] = useState(null);
  const [pausedJob, setPausedJob] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const input = useRef(null);
  const textarea = useRef(null);
  const working = chat?.jobs.find(isDeckWorkActive);
  const workingId = working?.id;
  const tracking = Boolean(workingId && pausedJob !== workingId);
  const versions = chat?.jobs.filter(({ status }) => status === "succeeded") || [];
  const version = versions.find(({ id }) => id === chat?.versionId);
  const busy = loading || pending || Boolean(action);
  const proposal = chat?.proposal;
  const isStart = !loading && !pending && !chat?.turns.length && !chat?.jobs.length && !proposal;
  const canvas = useCreateCanvas({
    layout, hasContent: Boolean(working || version), sessionKey: chat?.id, generationKey: workingId, busy,
  });
  const showPreview = isMobile ? Boolean(version && previewOpen) : canvas.open;
  const work = usePptMasterDeck({ jobId: tracking ? workingId : null, tracking, preview: false });
  const current = usePptMasterDeck({ jobId: version?.id, preview: layout.active && showPreview });
  const jobError = work.error || (!showPreview && current.error);
  const slides = current.job?.slides || [];
  const picked = slides.find((slide) => slide.slideId === selection?.id) ??
    slides.find((slide) => slide.slideNumber === Math.min(selection?.page ?? 0, slides.length));
  const page = picked?.slideNumber ?? 1;
  const selected = slides.find((slide) => slide.slideNumber === page);
  const openPreview = () => {
    if (isMobile) setPreviewOpen(true);
    else canvas.show();
  };

  const clearFile = () => {
    setFile(null);
    if (input.current) input.current.value = "";
  };
  const clearAttachments = () => {
    clearFile();
    setTemplate(null);
    setLocalError(null);
  };
  const restyling = Boolean(version && proposal?.snapshot.kind !== "generate" && template && !file);
  const canSend = Boolean((draft.trim() || file || (template && (version || proposal))) && !(restyling && draft.trim()));
  const sendDraft = async (text) => {
    if (busy || !canSend) return;
    setLocalError(null);
    if (await send({ text, file, template, selection: template ? undefined : selected?.slideId })) {
      setDraft("");
      clearAttachments();
    }
  };
  const chooseTemplate = (next) => {
    if (next && (!/\.(pptx|potx)$/i.test(next.name) || !next.size || next.size > MAX_DOCUMENT_FILE_SIZE)) {
      setTemplate(null);
      setLocalError("請選擇 50 MB 以內的 16:9 PowerPoint 範本（.pptx 或 .potx）");
      return;
    }
    setLocalError(null);
    setTemplate(next);
  };
  const chooseFile = (event) => {
    const next = event.target.files?.[0];
    if (!next) return;
    if (!isSupportedDocumentFile(next) || next.size > MAX_DOCUMENT_FILE_SIZE) {
      clearFile();
      setLocalError("請選擇 50 MB 以內的支援文件");
      return;
    }
    setLocalError(null);
    setFile(next);
  };
  const sidebar = version && (
    <DeckSidebar versions={versions} versionId={version.id} current={current} page={page}
      busy={busy} restore={restore} regenerate={() => send({ regenerate: true, text: "重新規劃整份簡報" })}
      onSelect={(number) => setSelection(number ? {
        page: number, id: slides.find((slide) => slide.slideNumber === number)?.slideId,
      } : null)}
    />
  );
  const progress = working && (tracking ? (
    <DeckProgress phase={work.job?.phase} startedAt={work.job?.startedAt}
      current={work.job?.progress?.current} total={work.job?.progress?.total} events={work.job?.events} />
  ) : <p className="text-sm text-muted-foreground">簡報仍在生成，已暫停追蹤。</p>);

  // Outcomes of the newest turn share its scroll item so a new turn stays the last anchor.
  const latest = (
    <>
      {version && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Presentation className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-primary">簡報已完成</p>
            <p className="break-words text-sm font-semibold">{version.deck_title}</p>
            {version.template_name && <p className="truncate text-xs text-muted-foreground">範本：{version.template_name}</p>}
          </div>
          <Button variant="outline" size="sm" aria-expanded={showPreview}
            aria-haspopup={isMobile ? "dialog" : undefined} onClick={openPreview}>開啟簡報</Button>
        </div>
      )}
      {proposal && <DeckChatProposal key={proposal.id} proposal={proposal} disabled={busy || Boolean(template)} onConfirm={confirm} onCancel={cancel}
        onRemoveTemplate={() => send({ templateUploadId: null })}
        onAdjust={(settings) => send({ settings })} />}
      {(!canvas.open || version) && progress}
      {chat?.jobs[0]?.status === "failed" && <p role="alert" className="text-sm text-destructive">{chat.jobs[0].error_message}</p>}
    </>
  );

  const errorMessage = localError || error || jobError;
  const activity = layout.active && !loading && deckActivity({
    chat, action, pending, working, tracking, events: work.job?.events, error: errorMessage, draft, file,
  });
  const assistant = activity && <CreateAssistant mode="deck" activity={activity} />;
  const composer = (
    <div className="flex shrink-0 flex-col gap-2">
      {working && <Button className="self-end" size="sm" variant="ghost" onClick={() => setPausedJob(tracking ? workingId : null)}>
        {tracking ? "停止追蹤" : "繼續追蹤"}
      </Button>}
      {errorMessage && <p role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/50 bg-destructive/5 p-2.5 text-sm text-destructive">
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{errorMessage}
      </p>}
      {template && <p role="status" className="px-2 text-xs text-muted-foreground">
        {restyling && draft.trim() ? "更換範本請單獨送出，請先清空文字或移除範本。"
          : restyling ? "套用至整份簡報，確認後另存新版本。"
          : proposal ? "請先送出新範本，再確認大綱。"
          : "範本只套用樣式，請輸入簡報主題或加入參考文件。"}
      </p>}
      <DeckChatComposer compact={!isStart} draft={draft} setDraft={setDraft} file={file} selected={!working && !template && selected}
        template={template} chooseTemplate={chooseTemplate} canSend={canSend} allowTemplate={proposal?.snapshot.kind !== "edit"}
        input={input} textarea={textarea} chooseFile={chooseFile} clearFile={clearFile}
        onSend={sendDraft} busy={busy} sending={action === "send"} editing={Boolean(version)} />
    </div>
  );
  const clearAction = chat && (
    <Button variant="ghost" size="icon" className={CREATE_ICON_BUTTON} aria-label="清除對話" disabled={busy} onClick={() => setClearOpen(true)}>
      <Trash2 className="size-4" aria-hidden="true" />
    </Button>
  );
  const moreActions = chat && (
    <CreateConversationMenu label="更多簡報選項" busy={busy} onNew={!isStart && (() => setNewOpen(true))}
      deleteLabel="清除對話" onDelete={() => setClearOpen(true)} />
  );

  return (
    <>
      {isStart ? (
        <CreateStartShell layout={layout} activity={activity} tools={clearAction} mobileActions={moreActions}
          explore={<DeckChatSuggestions disabled={busy || Boolean(draft.trim())}
            onSuggest={(text) => { setDraft(text); textarea.current?.focus(); }} />}>
          {composer}
        </CreateStartShell>
      ) : (
        <CreateWorkspaceShell layout={layout} label="簡報對話" title={version?.deck_title || "簡報助理"}
          canvasLabel="投影片預覽" canvasOpen={canvas.open} canvasAnimate={canvas.animate} onCloseCanvas={canvas.hide}
          canvas={<div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">{sidebar || <div className="m-auto w-full max-w-lg">{progress}</div>}</div>}
          actions={moreActions} previewLabel="簡報預覽" onOpenCanvas={(version || (!isMobile && working)) && openPreview}>
        <MessageScrollerProvider key={loading ? "loading" : chat?.id ?? "new"} defaultScrollPosition="last-anchor">
          <MessageScroller className="min-h-0 flex-1">
            <MessageScrollerViewport aria-label="簡報訊息紀錄">
              <MessageScrollerContent className="gap-5 px-1 py-4 lg:px-4">
                {loading && <p role="status" className="text-sm text-muted-foreground">正在讀取簡報對話…</p>}
                {chat?.turns.map((turn, index, turns) => (
                  <MessageScrollerItem key={turn.id} messageId={turn.id} scrollAnchor className="flex flex-col gap-5">
                    <DeckChatTurn turn={turn} disabled={busy}
                      job={chat.jobs.find(({ id }) => id === turn.job_id)}
                      events={turn.job_id === workingId ? work.job?.events : undefined}
                      assistant={index === turns.length - 1 && assistant}
                      onRetry={index === turns.length - 1 ? () => send({ retryTurnId: turn.id }) : undefined} />
                    {index === turns.length - 1 && latest}
                  </MessageScrollerItem>
                ))}
                {!chat?.turns.length && <MessageScrollerItem className="flex flex-col gap-5 empty:hidden">{assistant}{latest}</MessageScrollerItem>}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
          {composer}
        </CreateWorkspaceShell>
      )}
      <AnimatePresence>
        {layout.active && isMobile && showPreview && (
          <MobileResultView key="deck-result" title="投影片預覽" backLabel="返回" onClose={() => setPreviewOpen(false)}>
            <div className="flex h-full min-h-0 flex-col p-3">{sidebar}</div>
          </MobileResultView>
        )}
      </AnimatePresence>
      <AlertDialog open={layout.active && newOpen} onOpenChange={setNewOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>開始新的簡報對話？</AlertDialogTitle>
            <AlertDialogDescription>目前沒有跨對話清單。開啟新對話後，將無法從這裡回到本串；需要保留時請先下載簡報。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>返回</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (await startOver()) { setDraft(""); clearAttachments(); setSelection(null); setPreviewOpen(false); }
            }}>開始新對話</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={layout.active && clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>清除這串簡報對話？</AlertDialogTitle>
            <AlertDialogDescription>訊息、待確認的大綱與所有已生成的簡報版本都會永久刪除，無法復原。需要保留時請先下載簡報。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>返回</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (await clear()) { setDraft(""); clearAttachments(); setSelection(null); setPreviewOpen(false); }
            }}>清除對話</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
