import { Badge, ButtonLink, Card, Heading, Section } from "@/components/ui";
import type { Project } from "@/content/types";

export interface FeaturedProjectsProps {
  projects: Project[];
}

const cardLinkClass =
  "rounded-control text-small font-medium text-accent underline-offset-4 transition-colors hover:text-accent-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export function FeaturedProjects({ projects }: FeaturedProjectsProps) {
  const featured = [
    ...projects.filter((project) => project.featured),
    ...projects.filter((project) => !project.featured),
  ].slice(0, 3);

  return (
    <Section
      id="projects"
      title="Featured projects"
      description="Selected work and case studies. More on the projects page."
    >
      {featured.length === 0 ? (
        <Card className="max-w-narrow">
          <p className="text-muted">Project case studies are being prepared.</p>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((project) => (
            <Card key={project.id} interactive className="flex h-full flex-col">
              {project.category ? <Badge>{project.category}</Badge> : null}
              <Heading as="h3" className="mt-3">
                <a href={`/projects/${project.slug}`} className={cardLinkClass}>
                  {project.title}
                </a>
              </Heading>
              <p className="mt-2 text-muted">{project.summary}</p>
              <div className="mt-auto pt-5">
                <a
                  href={`/projects/${project.slug}`}
                  className={cardLinkClass}
                  aria-label={`Read case study: ${project.title}`}
                >
                  Read case study <span aria-hidden="true">→</span>
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-8">
        <ButtonLink href="/projects" variant="secondary">
          View all projects
        </ButtonLink>
      </div>
    </Section>
  );
}
