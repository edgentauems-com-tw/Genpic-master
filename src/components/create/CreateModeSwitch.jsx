import { ChevronDown } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { availableCreateModes, CREATE_MODES } from "./createModes";

export default function CreateModeSwitch({ mode, onChange, videoEnabled, chips = false }) {
  const modes = availableCreateModes(videoEnabled);
  const { label, icon: Icon } = CREATE_MODES[mode];

  if (chips) return (
    <div className="inline-flex max-w-full items-center gap-1 rounded-xl border border-border bg-card p-1" role="group" aria-label="創作模式">
      {modes.map((id) => {
        const { label, icon: ModeIcon } = CREATE_MODES[id];
        return (
          <Button key={id} variant="ghost" size="sm" aria-pressed={mode === id}
            className="h-11 gap-2 rounded-lg px-3 text-muted-foreground aria-pressed:bg-primary/10 aria-pressed:font-semibold aria-pressed:text-primary aria-pressed:inset-ring-1 aria-pressed:inset-ring-primary/40 lg:h-9"
            onClick={() => onChange(id)}>
            <ModeIcon selected={mode === id} className="size-4" aria-hidden="true" />{label}
          </Button>
        );
      })}
    </div>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="size-11 shrink-0 gap-2 rounded-lg px-2 lg:h-9 lg:w-auto"
          aria-label={`創作模式：${label}`}>
          <Icon selected className="size-4" aria-hidden="true" />
          <span className="hidden lg:inline">{label}</span>
          <ChevronDown className="hidden size-3 text-muted-foreground lg:block" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {modes.map((id) => {
          const { label, icon: ModeIcon } = CREATE_MODES[id];
          return (
            <DropdownMenuItem key={id} onSelect={() => onChange(id)}>
              <ModeIcon selected={mode === id} className="size-4" aria-hidden="true" />
              {label}{id === mode && <span className="ml-auto text-xs text-muted-foreground">目前</span>}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
