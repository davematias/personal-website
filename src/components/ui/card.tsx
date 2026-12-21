import type { ComponentPropsWithoutRef } from "react";

import { cn } from "./cn";

export type CardProps = ComponentPropsWithoutRef<"div"> & {
  interactive?: boolean;
};

export function Card({ className, interactive = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-card border border-border bg-surface p-6 shadow-card",
        interactive &&
          "transition-shadow duration-200 hover:shadow-card-hover motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}
