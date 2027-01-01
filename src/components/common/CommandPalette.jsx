import { useEffect, useRef, useState } from "react";
import { Moon, Search, Sun } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import useTheme from "@/hooks/useTheme";

const shortcut = /Mac|iPad|iPhone/.test(navigator.platform) ? "⌘ K" : "Ctrl K";

export default function CommandPalette({ groups }) {
  const [open, setOpen] = useState(false);
  const returnFocus = useRef(null);
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
        !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      if (!open && document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]')) return;
      event.preventDefault();
      if (event.repeat) return;
      if (!open) returnFocus.current = document.activeElement;
      setOpen(!open);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const sections = [...groups, {
    heading: "外觀",
    items: [{
      label: dark ? "切換至淺色模式" : "切換至深色模式",
      keywords: ["主題", "theme"],
      icon: dark ? Sun : Moon,
      run: toggleTheme,
    }],
  }];

  return (
    <CommandDialog
      title="指令面板" inputLabel="搜尋指令" open={open} onOpenChange={setOpen}
      onCloseAutoFocus={(event) => {
        const target = returnFocus.current;
        returnFocus.current = null;
        if (target instanceof HTMLElement && target.isConnected && target !== document.body && target.getClientRects().length) {
          event.preventDefault();
          target.focus({ preventScroll: true });
        }
      }}
      trigger={
        <Button type="button" variant="ghost" size="sm" aria-label="開啟指令面板"
          aria-keyshortcuts="Control+k Meta+k" title={`指令面板（${shortcut}）`}
          className="size-11 shrink-0 rounded-xl px-0 text-muted-foreground lg:h-9 lg:w-auto lg:px-2.5">
          <Search className="size-4" aria-hidden="true" />
          <kbd className="hidden rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-xs lg:inline">{shortcut}</kbd>
        </Button>
      }
    >
      <CommandInput placeholder="搜尋指令或前往…" className="h-14 pr-10 text-base" />
      <CommandList className="max-h-[min(34rem,100dvh-6rem)] overscroll-contain p-2 custom-scrollbar lg:max-h-[min(32rem,100dvh-9rem)]">
        <CommandEmpty>找不到指令，試試其他關鍵字。</CommandEmpty>
        {sections.map(({ heading, items }) => (
          <CommandGroup key={heading} heading={heading}>
            {items.map(({ label, icon: Icon, keywords, run, disabled, active, ink }) => (
              <CommandItem key={label} value={label} keywords={keywords} disabled={disabled}
                className="min-h-11 cursor-pointer gap-3 rounded-lg px-3 lg:min-h-10"
                onSelect={() => {
                  setOpen(false);
                  run();
                }}>
                <Icon selected={active} className="size-4" style={{ color: ink }} aria-hidden="true" />
                <span className="min-w-0 truncate">{label}</span>
                {active && <span className="ml-auto text-xs text-muted-foreground">目前</span>}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div aria-hidden="true" className="hidden gap-4 border-t border-border bg-muted/40 px-5 py-2.5 text-xs text-muted-foreground lg:flex">
        <span>↑ ↓ 選擇</span><span>Enter 執行</span><span className="ml-auto">Esc 關閉</span>
      </div>
    </CommandDialog>
  );
}
