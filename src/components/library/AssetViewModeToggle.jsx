import { Button } from "@/components/ui/button";
import { VIEW_MODE_OPTIONS, normalizeViewMode } from "./viewMode";

export default function AssetViewModeToggle({ value, onChange }) {
  const activeValue = normalizeViewMode(value);

  return (
    <div
      role="group"
      aria-label="選擇素材瀏覽模式"
      className="grid shrink-0 grid-cols-3 items-center gap-1 rounded-xl bg-muted p-1 max-lg:grow"
    >
      {VIEW_MODE_OPTIONS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(id)}
            aria-pressed={activeValue === id}
            aria-label={`${label}模式`}
            title={`${label}模式`}
            className="h-11 gap-2 rounded-lg px-2 text-sm text-muted-foreground aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground aria-pressed:shadow-sm lg:h-9 lg:px-3"
          >
            <Icon selected={activeValue === id} className="icon-sm" aria-hidden="true" />
            <span>{label}</span>
          </Button>
      ))}
    </div>
  );
}
