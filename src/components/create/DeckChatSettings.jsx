import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { listPptTemplates } from "@/services/aiService";
import DeckRecipePicker from "./DeckRecipePicker";
import PptTemplatePicker from "./PptTemplatePicker";
import { describeRecipe } from "./pptRecipeCopy";

export default function DeckChatSettings({ settings, lockedFields = [], onSubmit, disabled }) {
  const [changes, setChanges] = useState({});
  const [explicit, setExplicit] = useState([]);
  const value = { ...settings, ...changes };
  const [templates, setTemplates] = useState({ styles: [], layouts: [] });
  const [error, setError] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    listPptTemplates({ signal: controller.signal }).then(setTemplates)
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, []);
  const patch = (next, manual = true) => {
    setChanges((current) => ({ ...current, ...next }));
    if (manual) setExplicit((current) => [...new Set([...current, ...Object.keys(next)])]);
  };
  const canSuggest = (key) => !lockedFields.includes(key) && !explicit.includes(key);
  return (
    <form className="space-y-3 px-1 py-3" onSubmit={(event) => {
      event.preventDefault();
      if (Object.keys(changes).length) void onSubmit(changes);
    }}>
      <fieldset disabled={disabled} className="space-y-3">
        <DeckRecipePicker value={value.recipeId || "general"} onChange={(recipeId) => {
          const recipe = describeRecipe(recipeId);
          patch({
            recipeId,
            ...(canSuggest("slideCount") && recipe.defaultSlideCount ? { slideCount: recipe.defaultSlideCount } : {}),
            ...(canSuggest("imageDensity") && recipe.defaultImageDensity ? { imageDensity: recipe.defaultImageDensity } : {}),
            ...(canSuggest("styleId") && templates.styles.some(({ id }) => id === recipe.preferredStyleId)
              ? { styleId: recipe.preferredStyleId } : {}),
          }, false);
        }} disabled={disabled} />
        <div className="flex flex-wrap gap-3">
          <label className="grid gap-1 text-sm">頁數
            <input className="w-24 rounded-md border bg-background p-2" type="number" min={4} max={20}
              required value={value.slideCount ?? 8}
              onChange={(event) => patch({ slideCount: Number(event.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">AI 配圖
            <select className="rounded-md border bg-background p-2" value={value.imageDensity ?? "key"}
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
        <PptTemplatePicker templates={templates} disabled={disabled}
          styleId={value.styleId} layoutId={value.layoutId}
          onStyleChange={(styleId) => patch({ styleId })} onLayoutChange={(layoutId) => patch({ layoutId })} />
        <Button type="submit" variant="outline" disabled={disabled || !Object.keys(changes).length}>依設定更新大綱</Button>
      </fieldset>
    </form>
  );
}
