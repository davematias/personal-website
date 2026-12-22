import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/content/types";

const getSiteContent = vi.hoisted(() => vi.fn());

vi.mock("@/content/site-content", () => ({ getSiteContent }));

import ProjectsPage, { metadata } from "./page";

const content: SiteContent = {
  profile: { name: "David Matias", role: "Software Engineer" },
  contact: { links: [] },
  experience: [],
  skills: [],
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
      category: "Work",
      featured: true,
    },
  ],
};

describe("ProjectsPage", () => {
  it("server-renders the projects explorer from the content layer with breadcrumb JSON-LD", async () => {
    getSiteContent.mockResolvedValue(content);
    const { container } = render(await ProjectsPage());

    expect(getSiteContent).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Projects" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Provisionless" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Work" })).toBeTruthy();
    const jsonLd = container.querySelector('script[type="application/ld+json"]')?.textContent;
    expect(JSON.parse(jsonLd ?? "{}")).toMatchObject({ "@type": "BreadcrumbList" });
  });

  it("renders an empty state when no projects exist", async () => {
    getSiteContent.mockResolvedValue({ ...content, projects: [] });
    render(await ProjectsPage());

    expect(screen.getByText("Project case studies are being prepared.")).toBeTruthy();
  });

  it("builds page metadata with a canonical /projects URL", () => {
    expect(metadata.alternates).toMatchObject({ canonical: expect.stringContaining("/projects") });
    expect(metadata.title).toBe("Projects | David Matias");
  });
});
