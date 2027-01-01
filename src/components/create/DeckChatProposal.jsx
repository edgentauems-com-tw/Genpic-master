import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { GenerateDeck, Layers, Presentation } from "@/components/icons";
import { describeRecipe } from "./pptRecipeCopy";
import { describeImageDensity, describeLayout, describeStyle } from "./pptTemplateCopy";
import DeckChatSettings from "./DeckChatSettings";

const labels = { revise: "修改", redo: "重做", repaint: "重畫配圖", insert: "新增", delete: "刪除", move: "移動", reference: "連帶更新" };

function DeckOutlinePages({ slides, editing }) {
  return (
    <ol aria-label={editing ? "套用後頁序" : "逐頁大綱"} className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card text-sm">
      {slides.map((slide, index) => (
        <li key={slide.slideId} className="flex items-start gap-3 p-3 lg:p-4">
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-semibold tabular-nums text-primary">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0 space-y-1">
            <span className="break-words font-medium leading-relaxed">{slide.title}</span>
            {!editing && slide.key_points?.length > 0 && (
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                {slide.key_points.map((point, index) => <li key={index}>{point}</li>)}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function DeckChatProposal({ proposal, disabled, onConfirm, onCancel, onAdjust, onRemoveTemplate }) {
  const { kind, outline, settings, reason, templateName, changes = [], before = [] } = proposal.snapshot;
  const [adjusting, setAdjusting] = useState(false);
  const formId = useId();
  const editing = kind === "edit";
  const restyling = kind === "restyle";
  const from = new Map(before.map((slide, index) => [slide.slideId, { ...slide, index }]));
  const to = new Map(outline.slides.map((slide, index) => [slide.slideId, { ...slide, index }]));
  const count = changes.filter(({ type }) => type === "repaint").length;

  return (
    <section className="overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-sm" aria-label={restyling ? "套用簡報範本" : editing ? "變更摘要" : "簡報大綱"}>
      <div className="flex min-w-0 items-start gap-3 border-b border-primary/10 bg-primary/5 p-3.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          {editing ? <Layers className="size-4" aria-hidden="true" /> : <Presentation className="size-4" aria-hidden="true" />}
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-primary">{restyling ? "套用簡報範本" : editing ? "待確認的變更" : "待確認的大綱"}</p>
          <h2 className="break-words text-sm font-semibold leading-snug">{outline.title}</h2>
        </div>
      </div>
      <div className="space-y-3 p-3.5">
        {templateName && <div className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs">
          <span className="min-w-0 flex-1 break-all">範本：{templateName}</span>
          {kind === "generate" && <Button type="button" variant="ghost" size="xs" disabled={disabled}
            onClick={onRemoveTemplate}>移除範本</Button>}
        </div>}
        {restyling ? (
          <p className="text-sm text-muted-foreground">套用至全部 {outline.slides.length} 頁，保留原版與頁序。</p>
        ) : editing ? (
          <p className="text-xs font-medium leading-relaxed text-muted-foreground">
            {`${before.length} → ${outline.slides.length} 頁${count ? ` · 重畫 ${count} 張配圖` : ""}`}
          </p>
        ) : (
          <div className="space-y-1">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <p className="min-w-0 text-xs font-medium leading-relaxed text-muted-foreground">
                {[`${outline.slides.length} 頁`, describeRecipe(settings.recipeId).name, describeImageDensity(settings.imageDensity).name,
                  settings.styleId && describeStyle(settings.styleId).name].filter(Boolean).join(" · ")}
              </p>
              <Button type="button" variant="ghost" size="sm" className="shrink-0" aria-expanded={adjusting} aria-controls={adjusting ? formId : undefined}
                disabled={disabled} onClick={() => setAdjusting((open) => !open)}>
                {adjusting ? "收起" : "調整"}
              </Button>
            </div>
            {reason && <p className="text-xs leading-relaxed text-muted-foreground">{reason}</p>}
            {adjusting && (
              <div id={formId} className="rounded-lg border border-border bg-muted/30 px-3">
                <DeckChatSettings settings={settings} disabled={disabled} onSubmit={onAdjust} templateName={templateName} />
              </div>
            )}
          </div>
        )}
        {kind === "generate" && (
          <div className="space-y-1 text-sm leading-relaxed text-muted-foreground">
            {outline.summary && <p>{outline.summary}</p>}
            {proposal.snapshot.fileName && <p className="break-all">參考文件：{proposal.snapshot.fileName}</p>}
            {settings.purpose && <p>目的：{settings.purpose}</p>}
            {settings.audience && <p>對象：{settings.audience}</p>}
            {settings.outcome && <p>期望結果：{settings.outcome}</p>}

            {settings.layoutId && <p>版面：{describeLayout(settings.layoutId).name}</p>}
          </div>
        )}
        {editing && (
          <ul className="space-y-2 rounded-lg bg-muted/40 p-3 text-sm leading-relaxed">
            {changes.map(({ slideId, type, instruction }) => {
              const old = from.get(slideId);
              const next = to.get(slideId);
              const pages = old && next && old.index !== next.index
                ? `第 ${old.index + 1} → ${next.index + 1} 頁`
                : `第 ${(next || old).index + 1} 頁`;
              return <li key={`${slideId}:${type}`}>{labels[type]}・{pages} {next?.title || old?.title}{instruction ? `：${instruction}` : ""}</li>;
            })}
          </ul>
        )}
        {!restyling && <DeckOutlinePages slides={outline.slides} editing={editing} />}
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          <Button type="button" className="rounded-lg" onClick={onConfirm} disabled={disabled}>
            {kind === "generate" && <GenerateDeck aria-hidden="true" />}
            {restyling ? "套用並另存新版" : editing ? "確認套用" : "一鍵生成"}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel} disabled={disabled}>取消提案</Button>
        </div>
      </div>
    </section>
  );
}
