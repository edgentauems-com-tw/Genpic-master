import { cn } from "@/lib/utils";

export default function EmptyArtwork({ icon: Icon, tone, className }) {
  return (
    <div aria-hidden="true" className={cn("relative isolate shrink-0", className)}
      style={{ "--paper": `var(--tone-${tone})`, color: `var(--tone-${tone}-ink)` }}>
      <div className="absolute inset-1 -z-10 -translate-x-2 -rotate-12 rounded-xl bg-(--paper)" />
      <div className="absolute inset-1 -z-10 translate-x-2 rotate-12 rounded-xl border border-border bg-card shadow-xs" />
      <div className="relative grid size-full place-items-center overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="absolute inset-0 bg-linear-to-tr from-(--paper) to-transparent opacity-50" />
        <div className="absolute right-[12%] top-[14%] size-2 rounded-full bg-(--paper)" />
        <div className="absolute -bottom-1/3 -left-1/4 h-2/3 w-full -rotate-12 rounded-[50%] bg-(--paper) opacity-60" />
        <Icon className="relative size-8" />
      </div>
    </div>
  );
}
