import { ProjectLinks } from "@/components/project-links";
import { Badge, Card, Heading } from "@/components/ui";
import type { Project } from "@/content/types";

export interface ProjectCardProps {
  project: Project;
}

const linkClass =
  "rounded-control text-small font-medium text-accent underline-offset-4 transition-colors hover:text-accent-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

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

      <ProjectLinks project={project} className="mt-4" />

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
