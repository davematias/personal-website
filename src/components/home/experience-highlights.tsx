import { Timeline, TimelineItem } from "@/components/timeline";
import { ButtonLink, Card, Section } from "@/components/ui";
import type { ExperienceItem } from "@/content/types";

export interface ExperienceHighlightsProps {
  experience: ExperienceItem[];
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
        <Timeline>
          {highlights.map((item) => (
            <TimelineItem
              key={item.id}
              title={item.title}
              organization={item.company}
              startDate={item.startDate}
              endDate={item.endDate}
            />
          ))}
        </Timeline>
      )}

      <div className="mt-8">
        <ButtonLink href="/experience" variant="secondary">
          View full experience
        </ButtonLink>
      </div>
    </Section>
  );
}
