import type { ComponentPropsWithoutRef } from "react";

import { cn } from "./cn";

export type ContainerProps = ComponentPropsWithoutRef<"div">;

export function Container({ className, ...props }: ContainerProps) {
  return <div className={cn("mx-auto w-full max-w-content px-gutter", className)} {...props} />;
}
