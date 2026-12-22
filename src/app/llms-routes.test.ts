import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/content/types";

const getSiteContent = vi.hoisted(() => vi.fn());

vi.mock("@/content/site-content", () => ({ getSiteContent }));

import { GET as getExperienceMarkdown } from "./experience.md/route";
import { GET as getIndexMarkdown } from "./index.md/route";
import { GET as getFullText } from "./llms-full.txt/route";
import { GET as getIndex } from "./llms.txt/route";
import { GET as getProjectMarkdown } from "./projects/[slug]/markdown/route";
import { GET as getProjectsMarkdown } from "./projects.md/route";

const CONTENT: SiteContent = {
  profile: { name: "David Matias", role: "Software Engineer", summary: "Short bio." },
  contact: { email: "hello@example.com", links: [] },
  experience: [{ id: "e1", company: "Current Co", title: "Senior Engineer", startDate: "2023-01" }],
  skills: [{ id: "s1", name: "TypeScript", featured: true }],
  certifications: [],
  languages: [],
  interests: [],
  education: [],
  projects: [
    {
      id: "p1",
      slug: "provisionless",
      title: "Provisionless",
      summary: "A serverless, headless CMS.",
      role: "Creator",
      featured: true,
    },
  ],
};

describe("LLM route handlers", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    getSiteContent.mockReset();
    getSiteContent.mockResolvedValue(CONTENT);
  });

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
  });

  it("serves /llms.txt as text/plain with site content links", async () => {
    const response = await getIndex();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const body = await response.text();
    expect(body).toContain("# David Matias");
    expect(body).toContain("https://example.com/experience");
    expect(body).toContain("https://example.com/projects/provisionless");
    expect(body).toContain("https://example.com/index.md");
  });

  it("serves /llms-full.txt as text/plain with the complete corpus", async () => {
    const response = await getFullText();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const body = await response.text();
    expect(body).toContain("Canonical site: https://example.com");
    expect(body).toContain("### Senior Engineer — Current Co");
    expect(body).toContain("### Provisionless");
  });

  it("serves Markdown alternatives for home, experience, projects, and project pages", async () => {
    const index = await getIndexMarkdown();
    expect(index.status).toBe(200);
    expect(index.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await index.text()).toContain("Canonical: https://example.com");

    const experience = await getExperienceMarkdown();
    expect(experience.status).toBe(200);
    expect(experience.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await experience.text()).toContain("Canonical: https://example.com/experience");

    const projects = await getProjectsMarkdown();
    expect(projects.status).toBe(200);
    expect(projects.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await projects.text()).toContain("Canonical: https://example.com/projects");

    const project = await getProjectMarkdown(
      new Request("https://example.com/projects/provisionless.md"),
      {
        params: Promise.resolve({ slug: "provisionless" }),
      },
    );
    expect(project.status).toBe(200);
    expect(project.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await project.text()).toContain("Canonical: https://example.com/projects/provisionless");
  });

  it("returns 404 Markdown for unknown project slugs", async () => {
    const response = await getProjectMarkdown(
      new Request("https://example.com/projects/missing.md"),
      {
        params: Promise.resolve({ slug: "missing" }),
      },
    );
    expect(response.status).toBe(404);
  });
});
