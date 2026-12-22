import { ProjectCard } from "@/components/project-card";
import { ButtonLink, Card, Section } from "@/components/ui";
import type { Project } from "@/content/types";

export interface FeaturedProjectsProps {
  projects: Project[];
}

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
            <ProjectCard key={project.id} project={project} />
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
