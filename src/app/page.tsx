import type { Metadata } from "next";

import { AboutSummary } from "@/components/home/about-summary";
import { ContactSection } from "@/components/home/contact-section";
import { ExperienceHighlights } from "@/components/home/experience-highlights";
import { FeaturedProjects } from "@/components/home/featured-projects";
import { HomeHero } from "@/components/home/home-hero";
import { JsonLd } from "@/components/json-ld";
import { getSiteContent } from "@/content/site-content";
import { homeJsonLd, homeMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = homeMetadata();

export default async function HomePage() {
  const content = await getSiteContent();

  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <HomeHero profile={content.profile} socialLinks={content.contact.links} />
      <AboutSummary profile={content.profile} />
      <ExperienceHighlights experience={content.experience} />
      <FeaturedProjects projects={content.projects} />
      <ContactSection contact={content.contact} />
    </>
  );
}
