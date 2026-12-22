import { ProjectCard } from "@/components/project-card";
import { ProjectLinks } from "@/components/project-links";
import { Badge, ButtonLink, Card, Heading, Section } from "@/components/ui";
import type { Project } from "@/content/types";

export interface ProjectCaseStudyProps {
  project: Project;
  relatedProjects: Project[];
}

const breadcrumbLinkClass =
  "rounded-control text-small text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export function ProjectCaseStudy({ project, relatedProjects }: ProjectCaseStudyProps) {
  const hasDetails = Boolean(
    project.role || project.contributions || project.outcome || project.technologies,
  );
  const hasRelated = relatedProjects.length > 0;

  return (
    <>
      <Section id="overview" className="border-t-0">
        <div className="max-w-narrow">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <a className={breadcrumbLinkClass} href="/">
                  Home
                </a>
              </li>
              <li aria-hidden="true" className="text-small text-muted">
                /
              </li>
              <li>
                <a className={breadcrumbLinkClass} href="/projects">
                  Projects
                </a>
              </li>
              <li aria-hidden="true" className="text-small text-muted">
                /
              </li>
              <li aria-current="page" className="text-small text-foreground">
                {project.title}
              </li>
            </ol>
          </nav>

          {project.category ? <Badge>{project.category}</Badge> : null}
          <Heading as="h1" className="mt-4">
            {project.title}
          </Heading>
          <p className="mt-4 text-lead text-muted">{project.summary}</p>
          <ProjectLinks project={project} className="mt-6" />
        </div>
      </Section>

      {hasDetails ? (
        <Section id="details" title="Case study">
          <div className="grid max-w-narrow gap-8 md:grid-cols-[minmax(0,1fr)_15rem]">
            <div className="space-y-8">
              {project.role ? (
                <div>
                  <Heading as="h3">Role</Heading>
                  <p className="mt-2 text-muted">{project.role}</p>
                </div>
              ) : null}
              {project.contributions ? (
                <div>
                  <Heading as="h3">Contributions</Heading>
                  <p className="mt-2 whitespace-pre-line text-muted">{project.contributions}</p>
                </div>
              ) : null}
              {project.outcome ? (
                <div>
                  <Heading as="h3">Outcome</Heading>
                  <p className="mt-2 whitespace-pre-line text-muted">{project.outcome}</p>
                </div>
              ) : null}
            </div>
            {project.technologies ? (
              <aside aria-label="Technology">
                <Card>
                  <Heading as="h3">Technology</Heading>
                  <p className="mt-2 whitespace-pre-line text-muted">{project.technologies}</p>
                </Card>
              </aside>
            ) : null}
          </div>
        </Section>
      ) : null}

      <Section
        id="next-steps"
        title={hasRelated ? "Related projects" : "Next steps"}
        description={
          hasRelated
            ? "More case studies and ways to explore further."
            : "Explore more work or get in touch."
        }
      >
        {hasRelated ? (
          <div className="grid gap-5 md:grid-cols-2">
            {relatedProjects.map((related) => (
              <ProjectCard key={related.id} project={related} />
            ))}
          </div>
        ) : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/projects" variant="secondary">
            Back to all projects
          </ButtonLink>
          <ButtonLink href="/#contact">Get in touch</ButtonLink>
        </div>
      </Section>
    </>
  );
}
