import { ButtonLink, Card, Heading, Section } from "@/components/ui";
import type { ExperienceItem } from "@/content/types";

export interface ExperienceHighlightsProps {
  experience: ExperienceItem[];
}

function dateRange(item: ExperienceItem): string | undefined {
  if (!item.startDate) {
    return undefined;
  }
  return `${item.startDate} – ${item.endDate ?? "Present"}`;
}

export function ExperienceHighlights({ experience }: ExperienceHighlightsProps) {
  const highlights = experience.slice(0, 3);

  return (
    <Section
      id="experience"
      title="Experience"
      description="A snapshot of recent roles. The full history lives on the experience page."
    >
      {highlights.length === 0 ? (
        <Card className="max-w-narrow">
          <p className="text-muted">Experience details are being updated.</p>
        </Card>
      ) : (
        <ol className="max-w-narrow space-y-5 border-l border-border pl-5">
          {highlights.map((item) => (
            <li key={item.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[1.6rem] top-1.5 size-2.5 rounded-pill bg-accent"
              />
              <article>
                <Heading as="h3">{item.title}</Heading>
                <p className="mt-1 text-muted">{item.company}</p>
                {dateRange(item) ? (
                  <p className="mt-1 text-small text-muted">
                    <time dateTime={item.startDate}>{dateRange(item)}</time>
                  </p>
                ) : null}
              </article>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8">
        <ButtonLink href="/experience" variant="secondary">
          View full experience
        </ButtonLink>
      </div>
    </Section>
  );
}
