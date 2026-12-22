import { cn } from "@/components/ui";
import type { Project } from "@/content/types";

export interface ProjectLinksProps {
  project: Project;
  className?: string;
}

const externalLinkClass =
  "rounded-control text-small font-medium text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

/** Safe external live/source links for a project, shared by cards and case-study pages. */
export function ProjectLinks({ project, className }: ProjectLinksProps) {
  if (!project.url && !project.repoUrl) {
    return null;
  }

  return (
    <ul
      aria-label={`${project.title} external links`}
      className={cn("flex flex-wrap gap-x-4 gap-y-1", className)}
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
  );
}
