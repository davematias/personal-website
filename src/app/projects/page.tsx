import type { Metadata } from "next";

import { JsonLd } from "@/components/json-ld";
import { ProjectsExplorer } from "@/components/projects-explorer";
import { Badge, Heading, Section } from "@/components/ui";
import { getSiteContent } from "@/content/site-content";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Projects | David Matias",
  description: "Case studies and selected projects by David Matias.",
  path: "/projects",
});

export default async function ProjectsPage() {
  const content = await getSiteContent();

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
        ])}
      />
      <Section id="overview" className="border-t-0">
        <div className="max-w-narrow">
          <Badge>Portfolio</Badge>
          <Heading as="h1" className="mt-4">
            Projects
          </Heading>
          <p className="mt-4 text-lead text-muted">
            Selected work and case studies, browseable by category.
          </p>
        </div>
      </Section>

      <Section id="projects" title="All projects" description="Browse case studies by category.">
        <ProjectsExplorer projects={content.projects} />
      </Section>
    </>
  );
}
