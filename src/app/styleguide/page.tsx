import type { Metadata } from "next";

import { JsonLd } from "@/components/json-ld";
import { Badge, Button, ButtonLink, Card, Heading, Prose, Section } from "@/components/ui";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Styleguide | David Matias",
  description: "Internal design-system reference for the personal website.",
  path: "/styleguide",
  noindex: true,
});

const swatches = [
  { name: "background", className: "bg-background" },
  { name: "surface", className: "bg-surface" },
  { name: "foreground", className: "bg-foreground" },
  { name: "muted", className: "bg-muted" },
  { name: "border", className: "bg-border" },
  { name: "accent", className: "bg-accent" },
  { name: "accent-hover", className: "bg-accent-hover" },
  { name: "accent-soft", className: "bg-accent-soft" },
] as const;

export default function StyleguidePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Styleguide", path: "/styleguide" },
        ])}
      />
      <main>
        <Section id="overview">
          <div className="max-w-narrow">
            <Badge>Internal reference</Badge>
            <Heading as="h1" className="mt-4">
              Styleguide
            </Heading>
            <p className="mt-4 text-lead text-muted">
              The light-only design tokens and accessible primitives used across the personal
              website.
            </p>
          </div>
        </Section>

        <Section
          id="typography"
          title="Typography"
          description="One sans-serif family for reading and one monospace family for code, with a responsive type scale."
        >
          <div className="space-y-6">
            <div>
              <p className="font-mono text-small text-muted">text-display</p>
              <p className="text-display font-semibold">Build calm, useful software.</p>
            </div>
            <div className="border-t border-border pt-6">
              <p className="font-mono text-small text-muted">text-heading</p>
              <Heading as="h2">Section heading</Heading>
            </div>
            <div className="border-t border-border pt-6">
              <p className="font-mono text-small text-muted">text-subheading</p>
              <Heading as="h3">Subsection heading</Heading>
            </div>
            <div className="border-t border-border pt-6">
              <p className="font-mono text-small text-muted">text-lead</p>
              <p className="text-lead text-muted">
                A short introduction that sets context before the details.
              </p>
            </div>
            <div className="border-t border-border pt-6">
              <p className="font-mono text-small text-muted">text-body / text-small / text-code</p>
              <p className="mt-2 text-body">
                Body copy uses a comfortable measure and strong contrast against the light
                background.
              </p>
              <p className="mt-2 text-small text-muted">
                Small text for captions, metadata, and labels.
              </p>
              <p className="mt-2 font-mono text-code text-foreground">
                const site = "personal-website";
              </p>
            </div>
          </div>
        </Section>

        <Section
          id="palette"
          title="Palette"
          description="Warm neutrals with a single confident blue accent. All text pairings meet WCAG AA contrast."
        >
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {swatches.map((swatch) => (
              <li key={swatch.name}>
                <div
                  aria-hidden="true"
                  className={`h-16 rounded-card border border-border ${swatch.className}`}
                />
                <p className="mt-2 font-mono text-small text-muted">{swatch.name}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="actions"
          title="Buttons and links"
          description="Primary, secondary, and ghost actions share accessible focus states and reduced-motion behavior."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary button</Button>
            <Button variant="secondary">Secondary button</Button>
            <Button variant="ghost">Ghost button</Button>
            <Button size="sm">Small button</Button>
            <Button disabled>Disabled button</Button>
            <ButtonLink href="#typography" variant="secondary">
              Link to typography
            </ButtonLink>
          </div>
        </Section>

        <Section
          id="cards"
          title="Cards and badges"
          description="Quiet surfaces with generous padding for projects, highlights, and callouts."
        >
          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <Badge>Case study</Badge>
              <Heading as="h3" className="mt-3">
                Static card
              </Heading>
              <p className="mt-2 text-muted">
                Use cards to group related content without competing with the page hierarchy.
              </p>
            </Card>
            <Card interactive>
              <Badge>Featured</Badge>
              <Heading as="h3" className="mt-3">
                Interactive card
              </Heading>
              <p className="mt-2 text-muted">
                Interactive cards add a subtle shadow lift on hover and respect reduced-motion
                preferences.
              </p>
            </Card>
          </div>
        </Section>

        <Section
          id="prose"
          title="Prose"
          description="Long-form content styles for case studies and articles."
        >
          <Prose className="max-w-narrow rounded-card border border-border bg-surface p-6 shadow-card">
            <h2>Writing for the web</h2>
            <p>
              Prose keeps paragraphs, lists, links, and <strong>inline emphasis</strong> readable
              without one-off classes on every element. For example, see the{" "}
              <a href="#overview">overview section</a>.
            </p>
            <ul>
              <li>Clear headings and short paragraphs</li>
              <li>Descriptive links and alt text</li>
              <li>Accessible color contrast</li>
            </ul>
            <pre>
              <code>npm run check</code>
            </pre>
            <blockquote>Simple systems are easier to maintain and evolve.</blockquote>
          </Prose>
        </Section>
      </main>
    </>
  );
}
