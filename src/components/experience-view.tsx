import { Timeline, TimelineItem } from "@/components/timeline";
import { Badge, ButtonLink, Card, Heading, Section } from "@/components/ui";
import type { SiteContent } from "@/content/types";

export interface ExperienceViewProps {
  content: SiteContent;
}

function sortedExperience(experience: SiteContent["experience"]): SiteContent["experience"] {
  return [...experience].sort((left, right) => {
    const startOrder = (right.startDate ?? "").localeCompare(left.startDate ?? "");
    if (startOrder !== 0) {
      return startOrder;
    }
    const endOrder = (right.endDate ?? "9999").localeCompare(left.endDate ?? "9999");
    return endOrder !== 0 ? endOrder : left.title.localeCompare(right.title);
  });
}

const credentialLinkClass =
  "rounded-control text-small font-medium text-accent underline underline-offset-4 transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export function ExperienceView({ content }: ExperienceViewProps) {
  const experience = sortedExperience(content.experience);

  return (
    <>
      <Section id="overview" className="border-t-0">
        <div className="max-w-narrow">
          <Badge>Resume</Badge>
          <Heading as="h1" className="mt-4">
            Experience
          </Heading>
          <p className="mt-4 text-lead text-muted">
            Work history, skills, certifications, languages, and interests.
          </p>
          <div className="mt-8">
            <ButtonLink href="/#contact" variant="secondary">
              Get in touch
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Section
        id="work-history"
        title="Work history"
        description="Roles in reverse chronological order."
      >
        {experience.length === 0 ? (
          <Card className="max-w-narrow">
            <p className="text-muted">Work history is being updated.</p>
          </Card>
        ) : (
          <Timeline>
            {experience.map((item) => (
              <TimelineItem
                key={item.id}
                title={item.title}
                organization={item.company}
                startDate={item.startDate}
                endDate={item.endDate}
                location={item.location}
              >
                {item.summary || item.highlights ? (
                  <div className="space-y-2 text-muted">
                    {item.summary ? <p>{item.summary}</p> : null}
                    {item.highlights ? (
                      <p className="whitespace-pre-line text-small">{item.highlights}</p>
                    ) : null}
                  </div>
                ) : null}
              </TimelineItem>
            ))}
          </Timeline>
        )}
      </Section>

      {content.education.length > 0 ? (
        <Section id="education" title="Education">
          <ul className="max-w-narrow space-y-6">
            {content.education.map((education) => (
              <li key={education.id}>
                <article>
                  <Heading as="h3">{education.degree}</Heading>
                  <p className="mt-1 text-muted">{education.institution}</p>
                  {education.startDate || education.endDate || education.location ? (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-small text-muted">
                      {education.startDate || education.endDate ? (
                        <p>
                          <time dateTime={education.startDate ?? education.endDate}>
                            {[education.startDate, education.endDate].filter(Boolean).join(" – ")}
                          </time>
                        </p>
                      ) : null}
                      {education.location ? <p>{education.location}</p> : null}
                    </div>
                  ) : null}
                  {education.description ? (
                    <p className="mt-2 text-muted">{education.description}</p>
                  ) : null}
                  {education.url ? (
                    <p className="mt-2">
                      <a
                        className={credentialLinkClass}
                        href={education.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Programme page
                        <span className="sr-only">: {education.degree}</span>
                      </a>
                    </p>
                  ) : null}
                </article>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {content.skills.length > 0 ? (
        <Section id="skills" title="Skills">
          <ul className="flex max-w-narrow flex-wrap gap-2">
            {content.skills.map((skill) => (
              <li key={skill.id}>
                <Badge>{skill.name}</Badge>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {content.certifications.length > 0 ? (
        <Section id="certifications" title="Certifications">
          <ul className="grid max-w-narrow gap-4 md:grid-cols-2">
            {content.certifications.map((certification) => (
              <li key={certification.id}>
                <Card className="h-full">
                  <Heading as="h3">{certification.name}</Heading>
                  <div className="mt-2 space-y-1 text-small text-muted">
                    {certification.issuer ? <p>{certification.issuer}</p> : null}
                    {certification.issuedDate ? (
                      <p>
                        <time dateTime={certification.issuedDate}>{certification.issuedDate}</time>
                      </p>
                    ) : null}
                    {certification.credentialUrl ? (
                      <p>
                        <a
                          className={credentialLinkClass}
                          href={certification.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View credential
                          <span className="sr-only">: {certification.name}</span>
                        </a>
                      </p>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {content.languages.length > 0 ? (
        <Section id="languages" title="Languages">
          <ul className="flex max-w-narrow flex-wrap gap-x-8 gap-y-2">
            {content.languages.map((language) => (
              <li key={language.id} className="text-muted">
                <span className="font-medium text-foreground">{language.name}</span>
                {language.proficiency ? ` — ${language.proficiency}` : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {content.interests.length > 0 ? (
        <Section id="interests" title="Interests">
          <ul className="max-w-narrow space-y-2">
            {content.interests.map((interest) => (
              <li key={interest.id} className="text-muted">
                <span className="font-medium text-foreground">{interest.name}</span>
                {interest.description ? ` — ${interest.description}` : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
