import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, More, Paintbrush, Pencil } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MessageFooter } from "@/components/ui/message";

const ACTION = "size-11 rounded-full text-muted-foreground hover:text-foreground lg:size-8";

function CopyReply({ text }) {
  const [result, setResult] = useState("");
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(""), 2500);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult("已複製");
    } catch {
      setResult("複製失敗，請手動複製。");
    }
  };
  const isCopied = result === "已複製";
  const Icon = isCopied ? Check : Copy;
  return (
    <span className="inline-flex items-center gap-1">
      <Button type="button" variant="ghost" size="icon" className={ACTION} aria-label="複製回覆" title="複製回覆" onClick={copy}>
        <Icon className={isCopied ? "size-3.5 text-success" : "size-3.5"} aria-hidden="true" />
      </Button>
      {result && (
        <span
          role="status"
          className={
            isCopied
              ? "rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground animate-in fade-in duration-(--motion-exit) ease-emphasized motion-reduce:animate-none"
              : "text-xs text-destructive"
          }
        >
          {result}
        </span>
      )}
    </span>
  );
}

export default function ReplyActions({ text, version, onDownload, onContinue, onPreciseEdit }) {
  const continueAfterClose = useRef(false);
  if (!text && !version) return null;
  return (
    <MessageFooter className="-ml-1.5 flex-wrap px-0">
      {text && <CopyReply text={text} />}
      {version && (
        <>
          <Button type="button" variant="ghost" size="icon" className={ACTION} aria-label="下載圖片" title="下載圖片"
            onClick={() => void onDownload(version)}>
            <Download className="size-3.5" aria-hidden="true" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className={ACTION} aria-label="更多圖片選項" title="更多圖片選項">
                <More className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="rounded-xl" onCloseAutoFocus={(event) => {
              if (!continueAfterClose.current) return;
              event.preventDefault();
              continueAfterClose.current = false;
              onContinue(version.id);
            }}>
              <DropdownMenuItem className="max-lg:min-h-11" onSelect={() => { continueAfterClose.current = true; }}>
                <Pencil className="size-4" aria-hidden="true" />以這張圖繼續
              </DropdownMenuItem>
              <DropdownMenuItem className="max-lg:min-h-11" disabled={!onPreciseEdit} onSelect={() => onPreciseEdit(version.id)}>
                <Paintbrush className="size-4" aria-hidden="true" />精確編輯
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </MessageFooter>
  );
}
