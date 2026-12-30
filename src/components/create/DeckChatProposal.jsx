import { Button } from "@/components/ui/button";
import { Layers, Presentation } from "@/components/icons/lucideContent";
import { describeRecipe } from "./pptRecipeCopy";
import { describeImageDensity, describeLayout, describeStyle } from "./pptTemplateCopy";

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

export default function DeckChatProposal({ proposal, disabled, onConfirm, onCancel }) {
  const { kind, outline, settings, changes = [], before = [] } = proposal.snapshot;
  const editing = kind === "edit";
  const from = new Map(before.map((slide, index) => [slide.slideId, { ...slide, index }]));
  const to = new Map(outline.slides.map((slide, index) => [slide.slideId, { ...slide, index }]));
  const count = changes.filter(({ type }) => type === "repaint").length;

  return (
    <section className="overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-sm" aria-label={editing ? "變更摘要" : "簡報大綱"}>
      <div className="flex min-w-0 items-start gap-3 border-b border-primary/10 bg-primary/5 p-3.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          {editing ? <Layers className="size-4" aria-hidden="true" /> : <Presentation className="size-4" aria-hidden="true" />}
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-primary">{editing ? "待確認的變更" : "待確認的大綱"}</p>
          <h2 className="break-words text-sm font-semibold leading-snug">{outline.title}</h2>
        </div>
      </div>
      <div className="space-y-3 p-3.5">
        <p className="text-xs font-medium leading-relaxed text-muted-foreground">
          {editing
            ? `${before.length} → ${outline.slides.length} 頁${count ? ` · 重畫 ${count} 張配圖` : ""}`
            : `${outline.slides.length} 頁 · ${describeRecipe(settings.recipeId).name} · ${describeImageDensity(settings.imageDensity).name}`}
        </p>
        {!editing && (
          <div className="space-y-1 text-sm leading-relaxed text-muted-foreground">
            {outline.summary && <p>{outline.summary}</p>}
            {proposal.snapshot.fileName && <p className="break-all">參考文件：{proposal.snapshot.fileName}</p>}
            {settings.purpose && <p>目的：{settings.purpose}</p>}
            {settings.audience && <p>對象：{settings.audience}</p>}
            {settings.outcome && <p>期望結果：{settings.outcome}</p>}
            {settings.styleId && <p>設計風格：{describeStyle(settings.styleId).name}</p>}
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
        <DeckOutlinePages slides={outline.slides} editing={editing} />
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          <Button type="button" className="rounded-lg" onClick={onConfirm} disabled={disabled}>{editing ? "確認套用" : "一鍵生成"}</Button>
          <Button type="button" variant="ghost" onClick={onCancel} disabled={disabled}>取消提案</Button>
        </div>
      </div>
    </section>
  );
}
