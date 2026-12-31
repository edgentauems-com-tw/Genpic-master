import { useEffect, useRef, useState } from "react";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Button } from "@/components/ui/button";
import { Presentation } from "@/components/icons/lucideContent";
import { Plus, Trash2 } from "@/components/icons/lucideControls";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { MAX_DOCUMENT_FILE_SIZE, isSupportedDocumentFile } from "@/lib/documentFormats";
import { cn } from "@/lib/utils";
import { useMediaQuery, MOBILE_LAYOUT_QUERY } from "@/hooks/useMediaQuery";
import useDeckChat, { isDeckWorkActive } from "@/hooks/useDeckChat";
import usePptMasterDeck from "@/hooks/usePptMasterDeck";
import DeckChatProposal from "./DeckChatProposal";
import DeckChatComposer from "./DeckChatComposer";
import { DeckChatTurn, DeckChatWelcome } from "./DeckChatThread";
import DeckSidebar from "./DeckSidebar";
import DeckProgress from "./DeckProgress";

export default function PptMasterStudio() {
  const { chat, loading, pending, action, error, send, confirm, cancel, restore, startOver, clear } = useDeckChat();
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState(null);
  const [localError, setLocalError] = useState(null);
  const [selection, setSelection] = useState(null);
  const [pausedJob, setPausedJob] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const input = useRef(null);
  const textarea = useRef(null);
  const previewTrigger = useRef(null);
  const previewToggle = useRef(null);
  const sidebarClose = useRef(null);
  const mobile = useMediaQuery(MOBILE_LAYOUT_QUERY);
  const working = chat?.jobs.find(isDeckWorkActive);
  const workingId = working?.id;
  const tracking = Boolean(workingId && pausedJob !== workingId);
  const versions = chat?.jobs.filter(({ status }) => status === "succeeded") || [];
  const version = versions.find(({ id }) => id === chat?.versionId);
  const showPreview = Boolean(version && previewOpen);
  const work = usePptMasterDeck({ jobId: tracking ? workingId : null, tracking, preview: false });
  const current = usePptMasterDeck({ jobId: version?.id, preview: showPreview });
  const jobError = work.error || (!showPreview && current.error);
  const slides = current.job?.slides || [];
  const picked = slides.find((slide) => slide.slideId === selection?.id) ??
    slides.find((slide) => slide.slideNumber === Math.min(selection?.page ?? 0, slides.length));
  const page = picked?.slideNumber ?? 1;
  const selected = slides.find((slide) => slide.slideNumber === page);
  const busy = loading || pending || Boolean(action);
  const proposal = chat?.proposal;
  useEffect(() => {
    if (showPreview && !mobile) sidebarClose.current?.focus();
  }, [showPreview, mobile]);

  const openPreview = (event) => {
    previewTrigger.current = event.currentTarget;
    setPreviewOpen(true);
  };
  const closePreview = () => {
    setPreviewOpen(false);
    (previewTrigger.current?.isConnected ? previewTrigger.current : previewToggle.current)?.focus();
  };

  const clearFile = () => {
    setFile(null);
    if (input.current) input.current.value = "";
  };
  const sendDraft = async (text) => {
    if (busy || (!text.trim() && !file)) return;
    setLocalError(null);
    if (await send({ text, file, selection: selected?.slideId })) {
      setDraft("");
      clearFile();
    }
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
          </div>
          <Button variant="outline" size="sm" aria-expanded={showPreview}
            aria-controls={showPreview && !mobile ? "deck-sidebar" : undefined}
            aria-haspopup={mobile ? "dialog" : undefined}
            onClick={showPreview ? closePreview : openPreview}>{showPreview ? "關閉預覽" : "開啟簡報"}</Button>
        </div>
      )}
      {proposal && <DeckChatProposal key={proposal.id} proposal={proposal} disabled={busy} onConfirm={confirm} onCancel={cancel}
        onAdjust={(settings) => send({ settings })} />}
      {working && tracking && <DeckProgress phase={work.job?.phase} startedAt={work.job?.startedAt}
        current={work.job?.progress?.current} total={work.job?.progress?.total} events={work.job?.events} />}
      {chat?.jobs[0]?.status === "failed" && <p role="alert" className="text-sm text-destructive">{chat.jobs[0].error_message}</p>}
    </>
  );

  return (
    <div className={cn("grid min-h-0 flex-1 gap-4", showPreview && !mobile && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}>
      <section className="mx-auto flex min-h-0 w-full min-w-0 max-w-3xl flex-col" aria-label="簡報對話">
        <div className="flex min-w-0 shrink-0 items-center justify-between gap-2 border-b border-border/70 pb-2 lg:px-4 lg:py-3">
          <h2 className="min-w-0 truncate text-sm font-semibold">簡報助理</h2>
          <div className="flex shrink-0 gap-1">
            {version && <Button ref={previewToggle} variant="outline" size="sm" className="px-2.5"
              aria-expanded={showPreview} aria-controls={showPreview && !mobile ? "deck-sidebar" : undefined}
              aria-haspopup={mobile ? "dialog" : undefined}
              onClick={showPreview ? closePreview : openPreview}>簡報預覽</Button>}
            {chat && <Button variant="ghost" size="sm" className="gap-1.5 px-2.5" disabled={busy} onClick={() => setNewOpen(true)}>
              <Plus aria-hidden="true" />新對話
            </Button>}
            {chat && <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-foreground"
              aria-label="清除對話" disabled={busy} onClick={() => setClearOpen(true)}>
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>}
          </div>
        </div>
        <MessageScrollerProvider key={loading ? "loading" : chat?.id ?? "new"} defaultScrollPosition="last-anchor">
          <MessageScroller className="min-h-0 flex-1">
            <MessageScrollerViewport aria-label="簡報訊息紀錄">
              <MessageScrollerContent className="gap-5 px-1 py-4 lg:px-4">
                {!chat?.turns.length && !loading && <DeckChatWelcome disabled={busy || Boolean(draft.trim())}
                  onSuggest={(text) => { setDraft(text); textarea.current?.focus(); }} />}
                {loading && <p role="status" className="text-sm text-muted-foreground">正在讀取簡報對話…</p>}
                {chat?.turns.map((turn, index, turns) => (
                  <MessageScrollerItem key={turn.id} messageId={turn.id} scrollAnchor className="flex flex-col gap-5">
                    <DeckChatTurn turn={turn} disabled={busy}
                      onRetry={index === turns.length - 1 ? () => send({ retryTurnId: turn.id }) : undefined} />
                    {index === turns.length - 1 && latest}
                  </MessageScrollerItem>
                ))}
                {!chat?.turns.length && <MessageScrollerItem className="flex flex-col gap-5 empty:hidden">{latest}</MessageScrollerItem>}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
        <div className="flex shrink-0 flex-col gap-2 pb-[env(safe-area-inset-bottom)] lg:p-3">
          {working && <Button className="self-end" size="sm" variant="ghost" onClick={() => setPausedJob(tracking ? workingId : null)}>
            {tracking ? "停止追蹤" : "繼續追蹤"}
          </Button>}
          {(localError || error || jobError) && <p role="alert" className="text-sm text-destructive">{localError || error || jobError}</p>}
          <DeckChatComposer draft={draft} setDraft={setDraft} file={file} selected={!working && selected}
            input={input} textarea={textarea} chooseFile={chooseFile} clearFile={clearFile}
            onSend={sendDraft} busy={busy} sending={action === "send"} editing={Boolean(version)} />
        </div>
      </section>
      {showPreview && !mobile && (
        <aside id="deck-sidebar" aria-label="簡報側邊欄" className="flex min-h-0 min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card/35 p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">投影片預覽</h2>
            <Button ref={sidebarClose} variant="ghost" size="sm" onClick={closePreview}>關閉簡報</Button>
          </div>
          {sidebar}
        </aside>
      )}
      <Dialog open={mobile && showPreview} onOpenChange={setPreviewOpen}>
        <DialogContent aria-describedby={undefined} onCloseAutoFocus={(event) => {
          const trigger = previewTrigger.current?.isConnected ? previewTrigger.current : previewToggle.current;
          if (trigger) { event.preventDefault(); trigger.focus(); }
        }} className="grid-rows-[auto_minmax(0,1fr)] overflow-hidden max-lg:h-dvh max-lg:w-screen max-lg:max-w-none max-lg:rounded-none">
          <DialogTitle>投影片預覽</DialogTitle>
          {mobile && showPreview && sidebar}
        </DialogContent>
      </Dialog>
      <AlertDialog open={newOpen} onOpenChange={setNewOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>開始新的簡報對話？</AlertDialogTitle>
            <AlertDialogDescription>目前沒有跨對話清單。開啟新對話後，將無法從這裡回到本串；需要保留時請先下載簡報。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>返回</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (await startOver()) { setDraft(""); clearFile(); setSelection(null); setPreviewOpen(false); }
            }}>開始新對話</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>清除這串簡報對話？</AlertDialogTitle>
            <AlertDialogDescription>訊息、待確認的大綱與所有已生成的簡報版本都會永久刪除，無法復原。需要保留時請先下載簡報。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>返回</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (await clear()) { setDraft(""); clearFile(); setSelection(null); setPreviewOpen(false); }
            }}>清除對話</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
