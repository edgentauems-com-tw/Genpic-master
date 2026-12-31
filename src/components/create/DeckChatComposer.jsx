import { FileText, Presentation } from "@/components/icons/lucideContent";
import { ArrowUp, Plus, Upload, X } from "@/components/icons/lucideControls";
import {
  Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentGroup, AttachmentMedia, AttachmentTitle,
} from "@/components/ui/attachment";
import { InputGroupButton } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import useEnterToSubmit from "@/hooks/useEnterToSubmit";
import { DOCUMENT_ACCEPT } from "@/lib/documentFormats";
import CreateComposerField from "./CreateComposerField";
import { COMPOSER_ADD, COMPOSER_SEND, COMPOSER_SETTING } from "./createComposerStyles";

export default function DeckChatComposer({
  compact, draft, setDraft, file, selected, input, textarea, chooseFile, clearFile, onSend, busy, sending, editing,
}) {
  const submitKeys = useEnterToSubmit();
  return (
    <form onSubmit={(event) => { event.preventDefault(); void onSend(draft); }}>
      <input type="file" ref={input} accept={DOCUMENT_ACCEPT} className="hidden" onChange={chooseFile} />
      <CreateComposerField compact={compact} ref={textarea} aria-label="簡報訊息" autoComplete="off"
        placeholder={editing ? "想怎麼調整這份簡報？" : compact ? "補充簡報需求…" : "說明簡報目的、聽眾和希望對方記住的重點。"}
        value={draft} maxLength={2000} onChange={(event) => setDraft(event.target.value)} disabled={busy} {...submitKeys}
        attachments={(file || selected) && (
          <AttachmentGroup className="gap-1.5 py-0">
            {selected && (
              <Attachment size="xs" className="min-w-0 border-transparent bg-primary/10">
                <AttachmentMedia className="bg-transparent text-primary"><Presentation aria-hidden="true" /></AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle className="font-normal text-foreground">第 {selected.slideNumber} 頁 · {selected.title}</AttachmentTitle>
                </AttachmentContent>
              </Attachment>
            )}
            {file && (
              <Attachment size="xs" className="min-w-0 pr-1">
                <AttachmentMedia className="bg-transparent text-muted-foreground"><FileText aria-hidden="true" /></AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle className="font-normal text-foreground" title={file.name}>{file.name}</AttachmentTitle>
                </AttachmentContent>
                <AttachmentActions>
                  <AttachmentAction aria-label="移除參考文件" disabled={busy} onClick={clearFile}
                    className="after:absolute after:-inset-2">
                    <X aria-hidden="true" />
                  </AttachmentAction>
                </AttachmentActions>
              </Attachment>
            )}
          </AttachmentGroup>
        )}
        add={
          <InputGroupButton size={compact ? "icon-sm" : "sm"} className={compact ? COMPOSER_ADD : COMPOSER_SETTING}
            aria-label="加入文件" onClick={() => input.current?.click()} disabled={busy}>
            {compact ? <Plus className="size-4" aria-hidden="true" /> : <><Upload aria-hidden="true" />加入文件</>}
          </InputGroupButton>
        }
      >
        <InputGroupButton type="submit" size="icon-sm" variant="default" aria-label="送出"
          className={COMPOSER_SEND}
          disabled={busy || (!draft.trim() && !file)}>
          {sending ? <Spinner /> : <ArrowUp className="size-4" aria-hidden="true" />}
        </InputGroupButton>
      </CreateComposerField>
    </form>
  );
}
