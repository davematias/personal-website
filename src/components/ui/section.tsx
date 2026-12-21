import type { ReactNode } from "react";

import { cn } from "./cn";
import { Container } from "./container";
import { Heading } from "./heading";

export type SectionProps = {
  id?: string;
  title?: string;
  description?: string;
  className?: string;
  children: ReactNode;
};

export function Section({ id, title, description, className, children }: SectionProps) {
  const headingId = id && title ? `${id}-title` : undefined;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("scroll-mt-24 border-t border-border py-section first:border-t-0", className)}
    >
      <Container>
        {title ? (
          <header className="max-w-narrow">
            <Heading as="h2" id={headingId}>
              {title}
            </Heading>
            {description ? <p className="mt-3 text-lead text-muted">{description}</p> : null}
          </header>
        ) : null}
        <div className={title ? "mt-10" : undefined}>{children}</div>
      </Container>
    </section>
  );
}
