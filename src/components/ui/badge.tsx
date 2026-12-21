import type { ComponentPropsWithoutRef } from "react";

import { cn } from "./cn";

export type BadgeProps = ComponentPropsWithoutRef<"span">;

export function Badge({ className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill bg-accent-soft px-2.5 py-1 text-small font-medium text-accent",
        className,
      )}
      {...props}
    />
  );
}
