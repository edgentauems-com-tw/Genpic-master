import EmptyArtwork from "@/components/common/EmptyArtwork";
import { Search } from "@/components/icons";
import { Button } from "@/components/ui/button";

export default function AssetEmptyState({ icon, tone, title, description, actionLabel, onAction, filtered }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
      {filtered
        ? <Search className="size-8 text-muted-foreground" aria-hidden="true" />
        : <EmptyArtwork icon={icon} tone={tone} className="mb-2 h-20 w-28" />}
      <div className="max-w-sm space-y-1">
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="text-balance text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {onAction && (
        <Button type="button" variant={filtered ? "outline" : "default"}
          className="h-11 rounded-xl lg:h-10" onClick={() => onAction()}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
