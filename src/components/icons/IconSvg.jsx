import { cn } from "@/lib/utils";

export default function IconSvg({
  children,
  className,
  title,
  "aria-hidden": ariaHidden,
  ...props
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : ariaHidden ?? true}
      {...props}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}
