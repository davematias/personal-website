import type { ComponentPropsWithoutRef } from "react";

import { cn } from "./cn";

export type ProseProps = ComponentPropsWithoutRef<"div">;

const proseStyles = cn(
  "text-body text-foreground",
  "[&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-accent-hover",
  "[&_h2]:mt-8 [&_h2]:text-heading [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:text-subheading [&_h3]:font-semibold",
  "[&_p]:mt-4 [&_p]:text-muted [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:text-muted",
  "[&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ol]:text-muted",
  "[&_strong]:font-semibold [&_strong]:text-foreground",
  "[&_code]:rounded-control [&_code]:bg-background [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-code",
  "[&_pre]:mt-4 [&_pre]:overflow-x-auto [&_pre]:rounded-card [&_pre]:border [&_pre]:border-border [&_pre]:bg-surface [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-code",
  "[&_blockquote]:mt-4 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted",
  "[&>*:first-child]:mt-0",
);

export function Prose({ className, ...props }: ProseProps) {
  return <div className={cn(proseStyles, className)} {...props} />;
}
