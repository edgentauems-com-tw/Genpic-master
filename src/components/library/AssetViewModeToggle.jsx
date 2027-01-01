import { cn } from "@/lib/utils";
import { VIEW_MODE_OPTIONS, normalizeViewMode } from "./viewMode";

export default function AssetViewModeToggle({ value, onChange }) {
  const activeValue = normalizeViewMode(value);
  const activeIndex = VIEW_MODE_OPTIONS.findIndex(({ id }) => id === activeValue);

  return (
    <div
      role="group"
      aria-label="選擇素材瀏覽模式"
      className="relative grid shrink-0 grid-cols-3 items-center rounded-xl bg-muted p-1 max-lg:grow"
    >
      {activeIndex >= 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 left-1 rounded-lg bg-card shadow-xs ring-1 ring-black/[0.04] transition-transform duration-(--motion-enter) ease-emphasized motion-reduce:transition-none dark:ring-white/[0.08]"
          style={{
            width: `calc((100% - 8px) / ${VIEW_MODE_OPTIONS.length})`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
      )}
      {VIEW_MODE_OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = activeValue === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={active}
            aria-label={`${label}模式`}
            title={`${label}模式`}
            className={cn(
              "relative z-10 inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 text-sm font-medium press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-9 lg:px-3",
              active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon selected={active} className="icon-sm" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
