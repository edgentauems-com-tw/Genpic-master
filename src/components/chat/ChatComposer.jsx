import { useImperativeHandle, useRef, useState } from "react";
import { ArrowUp, Plus, Upload, X } from "@/components/icons/lucideControls";
import { LayoutTemplate, Palette, ScanSearch, Square } from "@/components/icons/lucideContent";
import { AlertCircle } from "@/components/icons/lucideStatus";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroupButton } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import CreateComposerField from "@/components/create/CreateComposerField";
import { COMPOSER_ADD, COMPOSER_SEND, COMPOSER_SETTING } from "@/components/create/createComposerStyles";
import useEnterToSubmit from "@/hooks/useEnterToSubmit";
import { analyzeStyle } from "@/services/aiService";
import { uploadFile } from "@/services/storageService";
import { imageUrlToFile, pastedImageFile, readFileAsDataUrl } from "@/lib/imageFile";
import { cn } from "@/lib/utils";
import ChatPickerDialog from "./ChatPickerDialog";
import ChatSettingsBar from "./ChatSettingsBar";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_STYLE_TAGS = 20;

const toChatStyle = ({ id, name, prompt, tags }) => ({
  ...(id ? { id } : {}),
  name: String(name || "未命名風格").slice(0, 100),
  prompt: String(prompt).slice(0, 4000),
  tags: (Array.isArray(tags) ? tags : [])
    .map((tag) => String(tag).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, MAX_STYLE_TAGS),
});

function Chip({ media, label, onRemove, removeLabel, busy }) {
  return (
    <Attachment size="xs" state={busy ? "uploading" : "done"} className="min-w-0 rounded-full pr-1">
      <AttachmentMedia variant={media?.type === "img" ? "image" : "icon"} className="rounded-full bg-transparent">
        {busy ? <Spinner className="size-3.5" aria-hidden="true" /> : media}
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle className="font-normal">{label}</AttachmentTitle>
      </AttachmentContent>
      {onRemove && (
        <AttachmentActions>
          <AttachmentAction onClick={onRemove} aria-label={removeLabel} className="after:absolute after:-inset-2">
            <X aria-hidden="true" />
          </AttachmentAction>
        </AttachmentActions>
      )}
    </Attachment>
  );
}

/**
 * `ref` exposes `attachImageUrl(url, name)` and `focus()`.
 */
export default function ChatComposer({
  ref,
  compact = false,
  draft,
  onDraftChange,
  onSend,
  sending,
  onStop,
  attachment,
  onAttachmentChange,
  style,
  onStyleChange,
  selectedVersion,
  onClearSelectedVersion,
  settings,
  onSettingsChange,
  quality,
  supportedQualities,
  savedStyles,
  templates,
  configurationError,
  disabled,
  placeholder = "描述想要的畫面，或告訴 AI 要怎麼修改…",
  className,
}) {
  const attachmentInputRef = useRef(null);
  const styleInputRef = useRef(null);
  const textareaRef = useRef(null);
  const [picker, setPicker] = useState(null);
  const [busy, setBusy] = useState(null);
  const [localError, setLocalError] = useState("");

  const submitKeys = useEnterToSubmit();
  const isReplying = Boolean(sending);
  const canStop = isReplying && Boolean(sending.chatId);
  const canSend = Boolean(draft.trim()) && !configurationError && !busy && !disabled;

  const uploadImage = async (file) => {
    if (file.size > MAX_IMAGE_BYTES) throw new Error("圖片過大，請上傳小於 10MB 的圖片。");
    const { uploadId } = await uploadFile(file, "image");
    if (!uploadId) throw new Error("無法完成圖片上傳，請確認已登入");
    return uploadId;
  };

  const runBusy = async (kind, task) => {
    setBusy(kind);
    setLocalError("");
    try {
      await task();
    } catch (err) {
      setLocalError(err.message || "處理圖片失敗，請稍後再試。");
    } finally {
      setBusy(null);
    }
  };

  const handleAttachmentFile = (file) =>
    runBusy("attachment", async () => {
      const uploadId = await uploadImage(file);
      onAttachmentChange({ uploadId, name: file.name, previewUrl: await readFileAsDataUrl(file) });
    });

  useImperativeHandle(ref, () => ({
    focus: () => textareaRef.current?.focus(),
    attachImageUrl: (url, name) => {
      textareaRef.current?.focus();
      return runBusy("attachment", async () => {
        const file = await imageUrlToFile(url, name);
        const uploadId = await uploadImage(file);
        onAttachmentChange({ uploadId, name: file.name, previewUrl: url });
      });
    },
  }));

  const handleStyleFile = (file) =>
    runBusy("style", async () => {
      const result = await analyzeStyle({ referenceUploadId: await uploadImage(file) });
      const tags = Array.isArray(result.suggested_tags) ? result.suggested_tags : [];
      onStyleChange(toChatStyle({ name: result.style_name || tags[0], prompt: result.style_prompt, tags }));
    });

  const handleFileInput = (handler) => (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void handler(file);
  };

  const handlePaste = (event) => {
    const file = pastedImageFile(event);
    if (!file) return;
    event.preventDefault();
    if (!busy) void handleAttachmentFile(file);
  };

  const applyTemplate = (template) => {
    onDraftChange(template.userScript || "");
    if (template.stylePrompt) {
      onStyleChange(toChatStyle({ id: template.styleId, name: template.name, prompt: template.stylePrompt, tags: [] }));
    }
  };

  const shownError = configurationError || localError;
  const hasChips = attachment || style || selectedVersion || busy;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) void onSend(draft);
        }}
      >
        <CreateComposerField
          compact={compact}
          ref={textareaRef}
          aria-label="訊息"
          placeholder={placeholder}
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onPaste={handlePaste}
          maxLength={4000}
          disabled={disabled}
          {...submitKeys}
          attachments={hasChips && (
            <AttachmentGroup className="gap-1.5 py-0">
              {busy === "attachment" && <Chip busy label="上傳附圖中…" />}
              {attachment && (
                <Chip
                  media={<img src={attachment.previewUrl} alt="" />}
                  label={attachment.name}
                  onRemove={() => onAttachmentChange(null)}
                  removeLabel="移除附圖"
                />
              )}
              {busy === "style" && <Chip busy label="分析圖片風格中…" />}
              {style && (
                <Chip
                  media={<Palette className="text-primary" aria-hidden="true" />}
                  label={style.name}
                  onRemove={() => onStyleChange(null)}
                  removeLabel="移除風格"
                />
              )}
              {selectedVersion && (
                <Chip
                  media={<img src={selectedVersion.imageUrl} alt="" />}
                  label="以所選圖片為基礎"
                  onRemove={onClearSelectedVersion}
                  removeLabel="不以目前版本為基礎"
                />
              )}
            </AttachmentGroup>
          )}
          add={
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <InputGroupButton size={compact ? "icon-sm" : "sm"}
                  className={compact ? COMPOSER_ADD : cn(COMPOSER_SETTING, "shrink-0 @max-md:has-[>svg]:px-2")}
                  aria-label="加入附圖、風格或範本" disabled={disabled || Boolean(busy)}>
                  <Plus className="size-4" aria-hidden="true" />
                  {!compact && <span className="hidden @md:inline">附圖與風格</span>}
                </InputGroupButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 rounded-2xl p-1.5 max-lg:[&_[role=menuitem]]:min-h-11">
                <DropdownMenuItem onSelect={() => attachmentInputRef.current?.click()}>
                  <Upload className="size-4" aria-hidden="true" />
                  上傳附圖
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setPicker("style")}>
                  <Palette className="size-4" aria-hidden="true" />
                  套用已存風格
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => styleInputRef.current?.click()}>
                  <ScanSearch className="size-4" aria-hidden="true" />
                  從圖片分析風格
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setPicker("template")}>
                  <LayoutTemplate className="size-4" aria-hidden="true" />
                  套用範本
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        >
          <ChatSettingsBar
            compact={compact}
            settings={settings}
            quality={quality}
            supportedQualities={supportedQualities}
            onChange={onSettingsChange}
            disabled={disabled}
          />
          <InputGroupButton
            size="icon-sm"
            variant="default"
            type={canStop ? "button" : "submit"}
            aria-label={canStop ? "停止回覆" : "送出訊息"}
            onClick={canStop ? onStop : undefined}
            disabled={isReplying ? !canStop : !canSend}
            className={COMPOSER_SEND}
          >
            {canStop ? (
              <Square className="size-3.5 fill-current" aria-hidden="true" />
            ) : isReplying ? (
              <Spinner />
            ) : (
              <ArrowUp className="size-4" aria-hidden="true" />
            )}
          </InputGroupButton>
        </CreateComposerField>
      </form>

      {shownError && (
        <p className="flex items-start gap-1.5 text-xs text-destructive" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {shownError}
        </p>
      )}

      <input
        ref={attachmentInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="選擇附圖"
        onChange={handleFileInput(handleAttachmentFile)}
      />
      <input
        ref={styleInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="選擇風格參考圖"
        onChange={handleFileInput(handleStyleFile)}
      />

      <ChatPickerDialog
        open={picker === "style"}
        onOpenChange={(open) => setPicker(open ? "style" : null)}
        title="套用已存風格"
        description="選擇的風格會套用到接下來的圖片。"
        placeholder="搜尋風格…"
        emptyText="沒有符合的風格"
        items={savedStyles.filter((item) => item.prompt).map((item) => ({
          id: item.id,
          label: item.name,
          description: item.description || item.prompt,
          value: item,
        }))}
        onSelect={(item) => onStyleChange(toChatStyle(item))}
      />
      <ChatPickerDialog
        open={picker === "template"}
        onOpenChange={(open) => setPicker(open ? "template" : null)}
        title="套用範本"
        description="範本內容會填入訊息框，並套用範本的風格。"
        placeholder="搜尋範本…"
        emptyText="沒有符合的範本"
        items={templates.map((item) => ({
          id: item.id,
          label: item.name,
          description: item.userScript,
          value: item,
        }))}
        onSelect={applyTemplate}
      />
    </div>
  );
}
