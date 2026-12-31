import Markdown from "@/components/common/Markdown";
import DeckTimeline from "./DeckTimeline";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Message, MessageContent, MessageHeader } from "@/components/ui/message";
import { FileText } from "@/components/icons/lucideContent";
import { ArrowRight } from "@/components/icons/lucideControls";
import { isDeckWorkActive } from "@/hooks/useDeckChat";

const starters = [
  { label: "專案進度", prompt: "幫我規劃一份給主管的專案進度簡報，聚焦里程碑、風險與下一步。" },
  { label: "提案簡報", prompt: "幫我規劃一份提案簡報，依序說明問題、解法與預期效益。" },
  { label: "教學簡報", prompt: "幫我規劃一份給初學者的教學簡報，包含範例和練習。" },
];

export function DeckChatSuggestions({ onSuggest, disabled }) {
  return (
    <div className="space-y-2">
      <h2 className="text-xs font-semibold text-muted-foreground">建議起點</h2>
      <div role="group" aria-label="簡報起始建議" className="grid gap-2">
        {starters.map(({ label, prompt }) => (
          <Button key={label} type="button" data-prompt-suggestion variant="outline" size="sm" disabled={disabled}
            className="h-11 justify-between rounded-xl bg-card px-3 text-[13px]" onClick={() => onSuggest(prompt)}>
            {label}
            <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">可上傳 16:9 的 PPTX 或 POTX 套用樣式，確認大綱後再生成。</p>
    </div>
  );
}

export function DeckChatTurn({ turn, job, events, onRetry, disabled, assistant }) {
  const active = isDeckWorkActive(turn);
  return (
    <div className="space-y-4">
      <Message align="end">
        <MessageContent>
          <Bubble align="end" variant="muted" className="max-w-[92%]">
            <BubbleContent className="px-4">
              <p className="whitespace-pre-wrap">{turn.text || (turn.file_name ? "使用參考文件" : turn.template_name ? "套用簡報範本" : "更新簡報規劃")}</p>
              {turn.template_name && <p className="mt-2 break-all text-xs text-muted-foreground">範本：{turn.template_name}</p>}
              {turn.file_name && (
                <p className="mt-2 flex items-center gap-2 break-all border-t border-primary/15 pt-2 text-xs text-muted-foreground">
                  <FileText className="size-3.5 shrink-0" aria-hidden="true" />{turn.file_name}
                </p>
              )}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      {(assistant || turn.reply || active || turn.error_message || job) && (
        <Message>
          <MessageContent className="gap-1.5">
            {assistant || <MessageHeader className="px-0">簡報助理</MessageHeader>}
            <DeckTimeline turn={turn} job={job} events={events} />
            {turn.reply && <Markdown mode="static" className="leading-relaxed">{turn.reply}</Markdown>}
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
