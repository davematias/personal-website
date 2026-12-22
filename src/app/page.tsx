import type { Metadata } from "next";

import { JsonLd } from "@/components/json-ld";
import { Badge, ButtonLink, Card, Heading, Section } from "@/components/ui";
import { homeJsonLd, homeMetadata } from "@/lib/seo";

export const metadata: Metadata = homeMetadata();

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <main>
        <Section id="intro">
          <div className="max-w-narrow">
            <Badge>Portfolio</Badge>
            <Heading as="h1" className="mt-4">
              Personal Website
            </Heading>
            <p className="mt-4 text-lead text-muted">
              The portfolio of David Matias is being rebuilt here.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="#design-system">View the design system</ButtonLink>
            </div>
          </div>
        </Section>

        <Section
          id="design-system"
          title="Design system"
          description="Light-first tokens, typography, and accessible primitives ready for the portfolio pages."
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
