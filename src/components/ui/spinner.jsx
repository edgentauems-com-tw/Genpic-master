import { Loading } from "@/components/icons"

import { cn } from "@/lib/utils"

function Spinner({
  className,
  ...props
}) {
  return (
    <Loading
      role="status"
      aria-label="載入中"
      className={cn("size-4 animate-spin motion-reduce:animate-none", className)}
      {...props} />
  );
}

export { Spinner }
