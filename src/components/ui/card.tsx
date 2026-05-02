import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>): React.JSX.Element {
  return (
    <div
      className={cn(
        "rounded-3xl border border-[var(--border)] bg-[var(--panel)]",
        className
      )}
      {...props}
    />
  );
}
