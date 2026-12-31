import Markdown from "@/components/common/Markdown";
import WebSearches from "@/components/chat/WebSearches";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Message, MessageContent, MessageHeader } from "@/components/ui/message";
import { FileText, Presentation } from "@/components/icons/lucideContent";
import { isDeckWorkActive } from "@/hooks/useDeckChat";

const starters = [
  { label: "專案進度", prompt: "幫我規劃一份給主管的專案進度簡報，聚焦里程碑、風險與下一步。" },
  { label: "提案簡報", prompt: "幫我規劃一份提案簡報，依序說明問題、解法與預期效益。" },
  { label: "教學簡報", prompt: "幫我規劃一份給初學者的教學簡報，包含範例和練習。" },
];

export function DeckChatWelcome({ onSuggest, disabled }) {
  return (
    <div className="flex flex-col items-start justify-center gap-3 px-1 py-5 text-left lg:py-8">
      <div className="grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
        <Presentation className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold leading-tight tracking-tight">想做什麼簡報？</h2>
        <p className="max-w-[28ch] text-sm leading-relaxed text-muted-foreground">
          描述主題與聽眾，或附上參考文件。頁數、用途與風格由 AI 依內容決定，確認大綱後再生成 PowerPoint。
        </p>
      </div>
      <div role="group" aria-label="簡報起始建議"
        className="mt-2 flex max-w-full scroll-fade-x scrollbar-none gap-2 overflow-x-auto overscroll-x-contain">
        {starters.map(({ label, prompt }) => (
          <Button key={label} type="button" variant="outline" size="sm" disabled={disabled}
            className="h-10 shrink-0 rounded-full bg-card px-3" onClick={() => onSuggest(prompt)}>
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function DeckChatTurn({ turn, onRetry, disabled }) {
  const active = isDeckWorkActive(turn);
  return (
    <div className="space-y-4">
      <Message align="end">
        <MessageContent>
          <Bubble align="end" variant="tinted" className="max-w-[92%]">
            <BubbleContent className="rounded-2xl rounded-br-md px-4 py-3">
              <p className="whitespace-pre-wrap">{turn.text || (turn.file_name ? "使用參考文件" : "更新簡報規劃")}</p>
              {turn.file_name && (
                <p className="mt-2 flex items-center gap-2 break-all border-t border-primary/15 pt-2 text-xs text-muted-foreground">
                  <FileText className="size-3.5 shrink-0" aria-hidden="true" />{turn.file_name}
                </p>
              )}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      {(turn.reply || active || turn.error_message) && (
        <Message>
          <MessageContent className="gap-1.5">
            <MessageHeader className="px-0">簡報助理</MessageHeader>
            <WebSearches searches={turn.searches} />
            {turn.reply && <Markdown mode="static" className="leading-relaxed">{turn.reply}</Markdown>}
            {active && <p role="status" className="shimmer text-muted-foreground">正在規劃簡報…</p>}
            {turn.error_message && <p role="alert" className="text-destructive">{turn.error_message}</p>}
            {turn.error_message && onRetry && (
              <Button type="button" size="sm" variant="outline" className="self-start" disabled={disabled} onClick={onRetry}>
                重試這則訊息
              </Button>
            )}
          </MessageContent>
        </Message>
      )}
    </div>
  );
}
