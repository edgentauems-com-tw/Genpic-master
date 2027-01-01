import { ChevronDown } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { availableCreateModes, CREATE_MODES } from "./createModes";

export default function CreateModeSwitch({ mode, onChange, videoEnabled, chips = false }) {
  const modes = availableCreateModes(videoEnabled);
  const activeMode = CREATE_MODES[mode];
  const { label, icon: Icon } = activeMode;
  const activeIndex = modes.indexOf(mode);

  if (chips) return (
    <div
      className="glass-chrome relative grid max-w-full grid-flow-col auto-cols-fr rounded-2xl p-1"
      role="group"
      aria-label="創作模式"
    >
      {activeIndex >= 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 left-1 rounded-xl shadow-xs transition-[transform,background-color] duration-(--motion-enter) ease-emphasized motion-reduce:transition-none"
          style={{
            width: `calc((100% - 8px) / ${modes.length})`,
            transform: `translateX(${activeIndex * 100}%)`,
            background: `color-mix(in oklch, ${activeMode.tone} 34%, hsl(var(--card)))`,
            boxShadow: "0 1px 4px rgb(18 22 44 / 0.08), inset 0 1px 0 var(--glass-highlight)",
          }}
        />
      )}
      {modes.map((id) => {
        const { label: modeLabel, icon: ModeIcon, ink } = CREATE_MODES[id];
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={cn(
              "relative z-10 flex h-11 min-w-[84px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-medium press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-9",
              active ? "font-semibold" : "text-muted-foreground hover:text-foreground",
            )}
            style={active ? { color: ink } : undefined}
          >
            <ModeIcon selected={active} className="size-4" aria-hidden="true" />
            {modeLabel}
          </button>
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
