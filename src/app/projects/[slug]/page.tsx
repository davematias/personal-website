import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/json-ld";
import { ProjectCaseStudy } from "@/components/project-case-study";
import { getSiteContent } from "@/content/site-content";
import type { Project } from "@/content/types";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const dynamicParams = true;

export interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

function findProject(projects: Project[], slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

function relatedProjectsFor(projects: Project[], current: Project): Project[] {
  return projects
    .filter((project) => project.slug !== current.slug)
    .sort((left, right) => {
      const sameCategoryLeft = left.category && left.category === current.category ? 1 : 0;
      const sameCategoryRight = right.category && right.category === current.category ? 1 : 0;
      if (sameCategoryLeft !== sameCategoryRight) {
        return sameCategoryRight - sameCategoryLeft;
      }
      if (left.featured !== right.featured) {
        return left.featured ? -1 : 1;
      }
      return left.title.localeCompare(right.title);
    })
    .slice(0, 2);
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const content = await getSiteContent();
  return content.projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const content = await getSiteContent();
  const project = findProject(content.projects, slug);
  if (!project) {
    return {
      title: "Project not found | David Matias",
      robots: { index: false, follow: false },
    };
  }
  return pageMetadata({
    title: `${project.title} | David Matias`,
    description: project.summary,
    path: `/projects/${project.slug}`,
  });
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const content = await getSiteContent();
  const project = findProject(content.projects, slug);
  if (!project) {
    notFound();
  }

  const relatedProjects = relatedProjectsFor(content.projects, project);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
          { name: project.title, path: `/projects/${project.slug}` },
        ])}
      />
      <ProjectCaseStudy project={project} relatedProjects={relatedProjects} />
    </>
  );
}
