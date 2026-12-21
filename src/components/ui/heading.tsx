import type { ReactNode } from "react";

import { cn } from "./cn";

export type HeadingLevel = "h1" | "h2" | "h3";

export type HeadingProps = {
  as?: HeadingLevel;
  id?: string;
  className?: string;
  children: ReactNode;
};

const levelStyles: Record<HeadingLevel, string> = {
  h1: "text-display font-semibold",
  h2: "text-heading font-semibold",
  h3: "text-subheading font-semibold",
};

export function Heading({ as = "h2", id, className, children }: HeadingProps) {
  const Tag = as;

  return (
    <Tag id={id} className={cn("text-balance", levelStyles[Tag], className)}>
      {children}
    </Tag>
  );
}
