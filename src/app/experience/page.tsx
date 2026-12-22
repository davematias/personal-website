import type { Metadata } from "next";

import { ExperienceView } from "@/components/experience-view";
import { JsonLd } from "@/components/json-ld";
import { getSiteContent } from "@/content/site-content";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Experience | David Matias",
  description: "Work history, skills, certifications, languages, and interests of David Matias.",
  path: "/experience",
});

export default async function ExperiencePage() {
  const content = await getSiteContent();

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Experience", path: "/experience" },
        ])}
      />
      <ExperienceView content={content} />
    </>
  );
}
