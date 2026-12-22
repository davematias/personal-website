import { Badge, Card, Heading } from "@/components/ui";
import type { Project } from "@/content/types";

export interface ProjectCardProps {
  project: Project;
}

const linkClass =
  "rounded-control text-small font-medium text-accent underline-offset-4 transition-colors hover:text-accent-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

const externalLinkClass =
  "rounded-control text-small font-medium text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export function ProjectCard({ project }: ProjectCardProps) {
  const caseStudyHref = `/projects/${project.slug}`;

  return (
    <Card interactive className="flex h-full flex-col">
      {project.category ? <Badge>{project.category}</Badge> : null}
      <Heading as="h3" className="mt-3">
        <a href={caseStudyHref} className={linkClass}>
          {project.title}
        </a>
      </Heading>
      <p className="mt-2 text-muted">{project.summary}</p>

      {project.url || project.repoUrl ? (
        <ul
          aria-label={`${project.title} external links`}
          className="mt-4 flex flex-wrap gap-x-4 gap-y-1"
        >
          {project.url ? (
            <li>
              <a
                className={externalLinkClass}
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} live site`}
              >
                Live site <span aria-hidden="true">↗</span>
              </a>
            </li>
          ) : null}
          {project.repoUrl ? (
            <li>
              <a
                className={externalLinkClass}
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} source code`}
              >
                Source code <span aria-hidden="true">↗</span>
              </a>
            </li>
          ) : null}
        </ul>
      ) : null}

      <div className="mt-auto pt-5">
        <a
          href={caseStudyHref}
          className={linkClass}
          aria-label={`Read case study: ${project.title}`}
        >
          Read case study <span aria-hidden="true">→</span>
        </a>
      </div>
    </Card>
  );
}
