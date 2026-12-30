import { cjk } from "@streamdown/cjk";
import { memo } from "react";
import { Streamdown } from "streamdown";
import { cn } from "@/lib/utils";

const plugins = { cjk };

/** Renders assistant markdown; `isAnimating` keeps incomplete streamed syntax tidy. */
const Markdown = memo(
  ({ className, ...props }) => (
    <Streamdown
      className={cn("size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", className)}
      plugins={plugins}
      {...props}
    />
  ),
  (prev, next) => prev.children === next.children && prev.isAnimating === next.isAnimating
);

Markdown.displayName = "Markdown";

export default Markdown;
