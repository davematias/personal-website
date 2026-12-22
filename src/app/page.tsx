import type { Metadata } from "next";

import { JsonLd } from "@/components/json-ld";
import { Badge, ButtonLink, Card, Heading, Section } from "@/components/ui";
import { homeContent } from "@/content/home";
import { homeJsonLd, homeMetadata } from "@/lib/seo";

export const metadata: Metadata = homeMetadata();

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <main>
        <Section id="intro">
          <div className="max-w-narrow">
            <Badge>{homeContent.eyebrow}</Badge>
            <Heading as="h1" className="mt-4">
              {homeContent.heading}
            </Heading>
            <p className="mt-4 text-lead text-muted">{homeContent.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="#design-system">View the design system</ButtonLink>
            </div>
          </div>
        </Section>

        <Section
          id="design-system"
          title={homeContent.designSystemTitle}
          description={homeContent.designSystemDescription}
        >
          <Card className="max-w-narrow">
            <p className="text-muted">
              Shared primitives live in{" "}
              <code className="font-mono text-code">src/components/ui</code> and are documented on
              the{" "}
              <a
                className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
                href="/styleguide"
              >
                styleguide page
              </a>
              .
            </p>
          </Card>
        </Section>
      </main>
    </>
  );
}
