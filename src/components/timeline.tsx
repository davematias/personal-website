import type { ReactNode } from "react";

import { Heading, cn } from "@/components/ui";

export function experienceDateRange(startDate?: string, endDate?: string): string | undefined {
  if (!startDate) {
    return undefined;
  }
  if (endDate === startDate) {
    return startDate;
  }
  return `${startDate} – ${endDate ?? "Present"}`;
}

export interface TimelineProps {
  children: ReactNode;
  className?: string;
}

/** Ordered vertical timeline used for work history on the home and experience pages. */
export function Timeline({ children, className }: TimelineProps) {
  return (
    <ol className={cn("relative max-w-narrow space-y-6 border-l border-border pl-6", className)}>
      {children}
    </ol>
  );
}

export interface TimelineItemProps {
  title: string;
  organization: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  children?: ReactNode;
}

export function TimelineItem({
  title,
  organization,
  startDate,
  endDate,
  location,
  children,
}: TimelineItemProps) {
  const range = experienceDateRange(startDate, endDate);

  return (
    <li className="relative">
      <span
        aria-hidden="true"
        className="absolute -left-[1.85rem] top-1.5 size-2.5 rounded-pill bg-accent"
      />
      <article>
        <Heading as="h3">{title}</Heading>
        <p className="mt-1 text-muted">{organization}</p>
        {range || location ? (
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-small text-muted">
            {range && startDate ? (
              <p>
                <time dateTime={startDate}>{range}</time>
              </p>
            ) : null}
            {location ? <p>{location}</p> : null}
          </div>
        ) : null}
        {children ? <div className="mt-3">{children}</div> : null}
      </article>
    </li>
  );
}
