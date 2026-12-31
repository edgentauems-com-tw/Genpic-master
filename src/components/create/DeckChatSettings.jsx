import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { listPptTemplates } from "@/services/aiService";
import DeckRecipePicker from "./DeckRecipePicker";
import PptTemplatePicker from "./PptTemplatePicker";

export default function DeckChatSettings({ settings, onSubmit, disabled, templateName }) {
  const [changes, setChanges] = useState({});
  const value = { ...settings, ...changes };
  const [templates, setTemplates] = useState({ styles: [], layouts: [] });
  const [error, setError] = useState(null);
  useEffect(() => {
    if (templateName) return;
    const controller = new AbortController();
    listPptTemplates({ signal: controller.signal }).then(setTemplates)
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [templateName]);
  const patch = (next) => setChanges((current) => ({ ...current, ...next }));
  return (
    <form className="space-y-3 px-1 py-3" onSubmit={(event) => {
      event.preventDefault();
      if (Object.keys(changes).length) void onSubmit(changes);
    }}>
      <fieldset disabled={disabled} className="space-y-3">
        <DeckRecipePicker value={value.recipeId || "general"} onChange={(recipeId) => patch({ recipeId })} disabled={disabled} />
        <div className="flex flex-wrap gap-3">
          <label className="grid gap-1 text-sm">頁數
            <input className="w-24 rounded-md border bg-background p-2" type="number" min={4} max={20}
              required value={value.slideCount ?? ""}
              onChange={(event) => patch({ slideCount: Number(event.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">AI 配圖
            <select className="rounded-md border bg-background p-2" value={value.imageDensity ?? ""}
              onChange={(event) => patch({ imageDensity: event.target.value })}>
              <option value="none">不配圖</option><option value="key">重點頁配圖</option><option value="every">每頁配圖</option>
            </select>
          </label>
        </div>
        {[["purpose", "簡報目的"], ["audience", "聽眾"], ["outcome", "期望結果"]].map(([key, label]) => (
          <label key={key} className="grid gap-1 text-sm">{label}
            <input className="rounded-md border bg-background p-2" value={value[key] ?? ""} maxLength={200}
              onChange={(event) => patch({ [key]: event.target.value })} />
          </label>
        ))}
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        {!templateName && <PptTemplatePicker templates={templates} disabled={disabled}
          styleId={value.styleId} layoutId={value.layoutId}
          onStyleChange={(styleId) => patch({ styleId })} onLayoutChange={(layoutId) => patch({ layoutId })} />}
        <Button type="submit" variant="outline" disabled={disabled || !Object.keys(changes).length}>依設定更新大綱</Button>
      </fieldset>
    </form>
  );
}
