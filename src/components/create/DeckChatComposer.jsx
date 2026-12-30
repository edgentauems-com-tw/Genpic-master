import { FileText, Presentation } from "@/components/icons/lucideContent";
import { ArrowUp, Plus, X } from "@/components/icons/lucideControls";
import {
  Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentGroup, AttachmentMedia, AttachmentTitle,
} from "@/components/ui/attachment";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import useEnterToSubmit from "@/hooks/useEnterToSubmit";
import { DOCUMENT_ACCEPT } from "@/lib/documentFormats";

export default function DeckChatComposer({
  draft, setDraft, file, selected, input, textarea, chooseFile, clearFile, onSend, busy, sending, editing,
}) {
  const submitKeys = useEnterToSubmit();
  return (
    <form onSubmit={(event) => { event.preventDefault(); void onSend(draft); }}>
      <InputGroup className="overflow-hidden rounded-2xl border-border bg-card shadow-sm has-[[data-slot=input-group-control]:focus-visible]:border-primary/50">
        {(file || selected) && (
          <InputGroupAddon align="block-start" className="px-3 pb-0 pt-2">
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
          </InputGroupAddon>
        )}
        <InputGroupTextarea ref={textarea} aria-label="簡報訊息" autoComplete="off"
          className="field-sizing-content max-h-48 min-h-16 px-3.5 py-3 text-[16px] leading-relaxed lg:text-sm"
          placeholder={editing ? "想怎麼調整這份簡報？" : "說說你要做的簡報，或加入參考文件"}
          value={draft} maxLength={2000} onChange={(event) => setDraft(event.target.value)} disabled={busy} {...submitKeys} />
        <InputGroupAddon align="block-end" className="justify-between gap-2 px-2.5 pb-2.5 pt-0">
          <input type="file" ref={input} accept={DOCUMENT_ACCEPT} className="hidden" onChange={chooseFile} />
          <InputGroupButton size="sm" className="h-10 gap-1.5 rounded-lg px-2 text-muted-foreground"
            onClick={() => input.current?.click()} disabled={busy}>
            <Plus aria-hidden="true" />加入文件
          </InputGroupButton>
          <InputGroupButton type="submit" size="icon-sm" variant="default" aria-label="送出"
            className="size-10 shrink-0 rounded-full disabled:opacity-25"
            disabled={busy || (!draft.trim() && !file)}>
            {sending ? <Spinner /> : <ArrowUp className="size-4" aria-hidden="true" />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
