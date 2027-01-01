import { useId, useState } from "react";
import * as M from "motion/react-m";
import { AnimatePresence, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  DocumentText,
  GenerateDeck,
  Globe,
  Layers,
  Lightbulb,
  Photo,
  Presentation,
  Table,
} from "@/components/icons";
import { OVERLAY_ENTER, OVERLAY_EXIT } from "@/lib/motionTokens";
import { describeRecipe } from "./pptRecipeCopy";
import { describeImageDensity, describeLayout, describeStyle } from "./pptTemplateCopy";
import {
  describeFrame,
  describeSlideAsset,
  summarizeSlideChart,
  summarizeSlideTable,
} from "./pptFrameCopy";
import DeckChatSettings from "./DeckChatSettings";

const labels = { revise: "修改", redo: "重做", repaint: "重畫配圖", insert: "新增", delete: "刪除", move: "移動", reference: "連帶更新" };

function AssetIcon({ kind }) {
  if (kind === "source") return <DocumentText className="size-3 shrink-0" aria-hidden="true" />;
  if (kind === "web-original") return <Globe className="size-3 shrink-0" aria-hidden="true" />;
  return <Photo className="size-3 shrink-0" aria-hidden="true" />;
}

function DeckOutlinePages({ slides, editing }) {
  return (
    <ol aria-label={editing ? "套用後頁序" : "逐頁大綱"} className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card text-sm">
      {slides.map((slide, index) => {
        const frameLabel = !editing ? describeFrame(slide.frame) : "";
        const asset = !editing ? describeSlideAsset(slide) : null;
        const chartSummary = !editing ? summarizeSlideChart(slide.chart) : "";
        const tableSummary = !editing ? summarizeSlideTable(slide.table) : "";
        const hasGuidance = !editing && Boolean(slide.visual_plan || slide.speaker_notes);

        return (
          <li key={slide.slideId || index} className="flex items-start gap-3 p-3 lg:p-4">
            <span aria-hidden="true" className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-semibold tabular-nums text-primary">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="break-words font-semibold leading-snug text-foreground">{slide.title}</span>
                  {frameLabel && (
                    <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted-foreground">
                      {frameLabel}
                    </span>
                  )}
                  {asset && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium leading-none text-primary">
                      <AssetIcon kind={asset.kind} />
                      {asset.label}
                    </span>
                  )}
                </div>
                {!editing && slide.subtitle && (
                  <p className="break-words text-xs leading-relaxed text-muted-foreground">{slide.subtitle}</p>
                )}
              </div>

              {!editing && slide.key_points?.length > 0 && (
                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground/85 marker:text-primary/50">
                  {slide.key_points.map((point, pointIndex) => (
                    <li key={pointIndex} className="break-words">{point}</li>
                  ))}
                </ul>
              )}

              {!editing && (chartSummary || tableSummary) && (
                <div className="space-y-1">
                  {chartSummary && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-muted/45 px-2.5 py-1.5 text-xs leading-relaxed text-foreground/85">
                      <Table className="mt-0.5 size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                      <span className="break-words">{chartSummary}</span>
                    </p>
                  )}
                  {tableSummary && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-muted/45 px-2.5 py-1.5 text-xs leading-relaxed text-foreground/85">
                      <Table className="mt-0.5 size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                      <span className="break-words">{tableSummary}</span>
                    </p>
                  )}
                </div>
              )}

              {hasGuidance && (
                <div className="space-y-1.5 border-l-2 border-border/80 pl-2.5 text-xs leading-relaxed text-muted-foreground">
                  {slide.visual_plan && (
                    <p className="flex items-start gap-1.5 break-words">
                      <Photo className="mt-0.5 size-3.5 shrink-0 text-primary/75" aria-hidden="true" />
                      <span>
                        <span className="font-medium text-foreground/80">視覺建議：</span>
                        {slide.visual_plan}
                      </span>
                    </p>
                  )}
                  {slide.speaker_notes && (
                    <p className="flex items-start gap-1.5 break-words">
                      <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-primary/75" aria-hidden="true" />
                      <span>
                        <span className="font-medium text-foreground/80">講者重點：</span>
                        {slide.speaker_notes}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function DeckChatProposal({ proposal, disabled, onConfirm, onCancel, onAdjust, onRemoveTemplate }) {
  const { kind, outline, settings, reason, templateName, changes = [], before = [] } = proposal.snapshot;
  const [adjusting, setAdjusting] = useState(false);
  const reducedMotion = useReducedMotion();
  const formId = useId();
  const editing = kind === "edit";
  const restyling = kind === "restyle";
  const from = new Map(before.map((slide, index) => [slide.slideId, { ...slide, index }]));
  const to = new Map(outline.slides.map((slide, index) => [slide.slideId, { ...slide, index }]));
  const count = changes.filter(({ type }) => type === "repaint").length;

  const recipeName = settings?.recipeId && settings.recipeId !== "general"
    ? describeRecipe(settings.recipeId).name
    : "";
  const styleName = settings?.styleId ? describeStyle(settings.styleId).name : "";
  const layoutName = settings?.layoutId ? describeLayout(settings.layoutId).name : "";
  const settingsMeta = [
    `${outline.slides.length} 頁`,
    recipeName,
    describeImageDensity(settings?.imageDensity).name,
    styleName,
    layoutName,
  ].filter((item, index, list) => Boolean(item) && list.indexOf(item) === index);

  const briefDetails = kind === "generate"
    ? [
      proposal.snapshot.fileName && { label: "參考文件", value: proposal.snapshot.fileName, breakAll: true },
      settings?.purpose && { label: "目的", value: settings.purpose },
      settings?.audience && { label: "對象", value: settings.audience },
      settings?.outcome && { label: "期望結果", value: settings.outcome },
    ].filter(Boolean)
    : [];

  return (
    <M.section
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={OVERLAY_ENTER}
      className="overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-sm"
      aria-label={restyling ? "套用簡報範本" : editing ? "變更摘要" : "簡報大綱"}
    >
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
        {templateName && (
          <div className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs">
            <span className="min-w-0 flex-1 break-all">範本：{templateName}</span>
            {kind === "generate" && (
              <Button type="button" variant="ghost" size="xs" disabled={disabled} onClick={onRemoveTemplate}>
                移除範本
              </Button>
            )}
          </div>
        )}
        {restyling ? (
          <p className="text-sm text-muted-foreground">套用至全部 {outline.slides.length} 頁，保留原版與頁序。</p>
        ) : editing ? (
          <p className="text-xs font-medium leading-relaxed text-muted-foreground">
            {`${before.length} → ${outline.slides.length} 頁${count ? ` · 重畫 ${count} 張配圖` : ""}`}
          </p>
        ) : (
          <div className="space-y-1.5">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <p className="min-w-0 text-xs font-medium leading-relaxed text-muted-foreground">
                {settingsMeta.join(" · ")}
              </p>
              <Button type="button" variant="ghost" size="sm" className="shrink-0" aria-expanded={adjusting} aria-controls={adjusting ? formId : undefined}
                disabled={disabled} onClick={() => setAdjusting((open) => !open)}>
                {adjusting ? "收起" : "調整"}
              </Button>
            </div>
            {reason && <p className="text-xs leading-relaxed text-muted-foreground">{reason}</p>}
            <AnimatePresence initial={false}>
              {adjusting && (
                <M.div
                  key="settings-disclosure"
                  id={formId}
                  initial={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={reducedMotion ? { opacity: 1, transition: { duration: 0.12 } } : { height: "auto", opacity: 1, transition: OVERLAY_ENTER }}
                  exit={reducedMotion ? { opacity: 0, transition: { duration: 0.1 } } : { height: 0, opacity: 0, transition: OVERLAY_EXIT }}
                  className="overflow-hidden"
                >
                  <div className="mt-1 rounded-xl border border-border bg-muted/30 px-3">
                    <DeckChatSettings settings={settings} disabled={disabled} onSubmit={onAdjust} templateName={templateName} />
                  </div>
                </M.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {kind === "generate" && (outline.summary || briefDetails.length > 0) && (
          <div className="space-y-2">
            {outline.summary && (
              <p className="rounded-xl bg-muted/40 px-3.5 py-2.5 text-sm leading-relaxed text-foreground/90">
                {outline.summary}
              </p>
            )}
            {briefDetails.length > 0 && (
              <dl className="space-y-1 text-xs leading-relaxed text-muted-foreground">
                {briefDetails.map(({ label, value, breakAll }) => (
                  <div key={label} className="flex flex-wrap gap-x-1.5">
                    <dt className="shrink-0 font-medium text-foreground/75">{label}：</dt>
                    <dd className={breakAll ? "min-w-0 break-all" : "min-w-0 break-words"}>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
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
    </M.section>
  );
}
