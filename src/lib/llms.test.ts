import { describe, expect, it } from "vitest";

import type { SiteContent } from "../content/types.ts";
import {
  experienceMarkdown,
  homeMarkdown,
  llmsCanonicalFor,
  llmsFullText,
  llmsIndex,
  markdownForPath,
  projectMarkdown,
  projectsMarkdown,
} from "./llms";
import { buildSitemap, markdownPathFor } from "./seo";

const ENV = {
  NODE_ENV: "production",
  NEXT_PUBLIC_SITE_URL: "https://example.com",
};

const CONTENT: SiteContent = {
  profile: {
    name: "David Matias",
    role: "Software Engineer",
    headline: "Building calm, useful software.",
    summary: "A short bio.",
    about: "A longer about section.",
    location: "Lisbon, Portugal",
  },
  contact: {
    email: "hello@example.com",
    note: "Email is best.",
    links: [
      { label: "GitHub", url: "https://github.com/davematias" },
      { label: "LinkedIn", url: "https://linkedin.com/in/davematias" },
    ],
  },
  experience: [
    {
      id: "e1",
      title: "Senior Engineer",
      company: "Current Co",
      startDate: "2023-01",
      location: "Remote",
      summary: "Leading platform work.",
      highlights: "- Shipped things",
    },
    {
      id: "e2",
      title: "Engineer",
      company: "Older Co",
      startDate: "2020-01",
      endDate: "2022-12",
    },
  ],
  skills: [
    { id: "s1", name: "TypeScript", category: "Languages", featured: true },
    { id: "s2", name: "AWS", featured: false },
  ],
  certifications: [
    {
      id: "c1",
      name: "AWS Solutions Architect",
      issuer: "AWS",
      issuedDate: "2024-05",
      credentialUrl: "https://aws.amazon.com/verification",
    },
  ],
  languages: [{ id: "l1", name: "Portuguese", proficiency: "Native" }],
  interests: [{ id: "i1", name: "Running", description: "Half marathons" }],
  education: [
    {
      id: "edu-1",
      institution: "Instituto Superior Técnico, Lisbon",
      degree: "MSc, Information Systems & Computer Engineering",
      startDate: "2010",
      endDate: "2012",
      location: "Lisbon, Portugal",
    },
  ],
  projects: [
    {
      id: "p1",
      slug: "provisionless",
      title: "Provisionless",
      summary: "A serverless, headless CMS.",
      category: "Work",
      role: "Creator",
      contributions: "Designed the content model.",
      technologies: "TypeScript, AWS",
      outcome: "Shipped a self-hosted CMS.",
      url: "https://provisionless.dev",
      repoUrl: "https://github.com/davematias/provisionless",
      featured: true,
    },
    {
      id: "p2",
      slug: "personal-website",
      title: "Personal Website",
      summary: "This portfolio site.",
      featured: false,
    },
  ],
};

const EMPTY_CONTENT: SiteContent = {
  profile: { name: "David Matias", role: "Software Engineer" },
  contact: { links: [] },
  experience: [],
  skills: [],
  certifications: [],
  languages: [],
  interests: [],
  education: [],
  projects: [],
};

describe("llmsIndex", () => {
  it("follows the llmstxt.org structure with sections from shared content", () => {
    const text = llmsIndex(CONTENT, ENV);
    expect(text.startsWith("# David Matias\n")).toBe(true);
    expect(text).toContain(
      "\n> Personal portfolio website for David Matias, a software engineer.\n",
    );
    for (const heading of [
      "Pages",
      "Profile",
      "Experience",
      "Education",
      "Projects",
      "Contact",
      "Full content",
    ]) {
      expect(text).toMatch(new RegExp(`^## ${heading}$`, "m"));
    }
    expect(text).toContain("[Home](https://example.com/): Building calm, useful software.");
    expect(text).toContain("[Experience](https://example.com/experience)");
    expect(text).toContain("[Projects](https://example.com/projects)");
    expect(text).toContain("[About](https://example.com/#about)");
    expect(text).toContain(
      "[Senior Engineer at Current Co](https://example.com/experience) (2023-01 – Present)",
    );
    expect(text).toContain(
      "[Provisionless](https://example.com/projects/provisionless): A serverless, headless CMS.",
    );
    expect(text).toContain("- Email: [hello@example.com](mailto:hello@example.com)");
    expect(text).toContain("- [GitHub](https://github.com/davematias)");
    expect(text).toContain("[llms-full.txt](https://example.com/llms-full.txt)");
    expect(text).toContain("[Sitemap](https://example.com/sitemap.xml)");
  });

  it("stays in sync with the sitemap URLs including project pages", () => {
    const sitemap = buildSitemap(ENV, CONTENT.projects);
    const text = llmsIndex(CONTENT, ENV);
    for (const entry of sitemap) {
      if (entry.url.endsWith("/")) {
        expect(text).toContain(`[Home](${entry.url})`);
      } else {
        expect(text).toContain(entry.url);
      }
    }
    expect(llmsCanonicalFor(ENV)).toBe("https://example.com");
  });

  it("renders graceful fallbacks for empty content", () => {
    const text = llmsIndex(EMPTY_CONTENT, ENV);
    expect(text).toContain("- [Work history](https://example.com/experience)");
    expect(text).toContain("- [Projects](https://example.com/projects)");
    expect(text).toContain("- [Contact](https://example.com/#contact)");
  });
});

describe("llmsFullText", () => {
  it("renders deterministic complete Markdown with all site content", () => {
    const first = llmsFullText(CONTENT, ENV);
    const second = llmsFullText(CONTENT, ENV);
    expect(first).toBe(second);
    expect(first.startsWith("# David Matias — Software Engineer\n")).toBe(true);
    expect(first).toContain("Canonical site: https://example.com");
    expect(first).toContain("Source repository: https://github.com/davematias/personal-website");
    for (const expected of [
      "## Profile",
      "- Name: David Matias",
      "## About",
      "A longer about section.",
      "## Experience",
      "### Senior Engineer — Current Co",
      "## Skills",
      "- TypeScript (Languages)",
      "## Certifications",
      "- AWS Solutions Architect — AWS",
      "## Education",
      "- MSc, Information Systems & Computer Engineering — Instituto Superior Técnico, Lisbon (2010 – 2012, Lisbon, Portugal)",
      "## Languages",
      "- Portuguese — Native",
      "## Interests",
      "- Running — Half marathons",
      "## Projects",
      "### Provisionless",
      "Designed the content model.",
      "- Case study: https://example.com/projects/provisionless",
      "## Contact",
      "- Email: [hello@example.com](mailto:hello@example.com)",
    ]) {
      expect(first).toContain(expected);
    }
  });
});

describe("Markdown page outputs", () => {
  it("renders content-driven Markdown for home, experience, projects, and project pages", () => {
    const home = homeMarkdown(CONTENT, ENV);
    expect(home).toContain("# David Matias");
    expect(home).toContain("Canonical: https://example.com");
    expect(home).toContain("## About");
    expect(home).toContain("- Senior Engineer at Current Co (2023-01 – Present)");
    expect(home).toContain("## Contact");

    const experience = experienceMarkdown(CONTENT, ENV);
    expect(experience).toContain("Canonical: https://example.com/experience");
    expect(experience).toContain("### Senior Engineer — Current Co");
    expect(experience).toContain("## Education");
    expect(experience).toContain(
      "- MSc, Information Systems & Computer Engineering — Instituto Superior Técnico, Lisbon (2010 – 2012, Lisbon, Portugal)",
    );
    expect(experience).toContain("## Skills");
    expect(experience).toContain("## Certifications");
    expect(experience).toContain("## Languages");
    expect(experience).toContain("## Interests");

    const projects = projectsMarkdown(CONTENT, ENV);
    expect(projects).toContain("Canonical: https://example.com/projects");
    expect(projects).toContain(
      "- [Provisionless](https://example.com/projects/provisionless) (Work): A serverless, headless CMS.",
    );

    const project = projectMarkdown(CONTENT.projects[0] as SiteContent["projects"][number], ENV);
    expect(project).toContain("Canonical: https://example.com/projects/provisionless");
    expect(project).toContain("## Role");
    expect(project).toContain("## Contributions");
    expect(project).toContain("## Technology");
    expect(project).toContain("## Outcome");
    expect(project).toContain("- Live site: https://provisionless.dev");
  });

  it("omits empty optional sections on experience and minimal projects", () => {
    const experience = experienceMarkdown(EMPTY_CONTENT, ENV);
    expect(experience).toContain("Work history is being updated.");
    expect(experience).not.toContain("## Education");
    expect(experience).not.toContain("## Skills");
    expect(experience).not.toContain("## Certifications");
    expect(experience).not.toContain("## Languages");
    expect(experience).not.toContain("## Interests");

    const project = projectMarkdown(
      {
        id: "p3",
        slug: "minimal",
        title: "Minimal Project",
        summary: "Just a summary.",
        featured: false,
      },
      ENV,
    );
    expect(project).toContain("# Minimal Project");
    expect(project).not.toContain("## Role");
    expect(project).not.toContain("## Links");
    expect(project).toContain("Back to all projects: https://example.com/projects");
  });

  it("resolves Markdown only for indexable pages that have an alternative", () => {
    expect(markdownForPath("/", CONTENT, ENV)).toMatchObject({
      path: "/",
      markdown: homeMarkdown(CONTENT, ENV),
    });
    expect(markdownForPath("/experience", CONTENT, ENV)?.markdown).toBe(
      experienceMarkdown(CONTENT, ENV),
    );
    expect(markdownForPath("/projects", CONTENT, ENV)?.markdown).toBe(
      projectsMarkdown(CONTENT, ENV),
    );
    expect(markdownForPath("/projects/provisionless", CONTENT, ENV)).toMatchObject({
      title: "Provisionless | David Matias",
      description: "A serverless, headless CMS.",
    });
    expect(markdownForPath("/projects/missing", CONTENT, ENV)).toBeUndefined();
    expect(markdownForPath("/styleguide", CONTENT, ENV)).toBeUndefined();

    expect(markdownPathFor("/")).toBe("/index.md");
    expect(markdownPathFor("/experience")).toBe("/experience.md");
    expect(markdownPathFor("/projects")).toBe("/projects.md");
    expect(markdownPathFor("/projects/provisionless")).toBe("/projects/provisionless.md");
    expect(markdownPathFor("/styleguide")).toBeUndefined();
  });
});
