import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Project } from "@/content/types";

import { ProjectCaseStudy } from "./project-case-study";

const project: Project = {
  id: "p1",
  slug: "provisionless",
  title: "Provisionless",
  summary: "A serverless, headless CMS.",
  category: "Work",
  role: "Creator and maintainer",
  contributions: "Designed the content model.\nBuilt the API and CLI.",
  technologies: "TypeScript, AWS, Next.js",
  outcome: "Shipped a self-hosted CMS.",
  url: "https://provisionless.dev",
  repoUrl: "https://github.com/davematias/provisionless",
  featured: true,
};

const related: Project[] = [
  {
    id: "p2",
    slug: "personal-website",
    title: "Personal Website",
    summary: "This portfolio site.",
    featured: false,
  },
];

describe("ProjectCaseStudy", () => {
  it("renders the full case study with breadcrumb, links, details, related projects, and next steps", () => {
    render(<ProjectCaseStudy project={project} relatedProjects={related} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Provisionless" })).toBeTruthy();
    expect(screen.getByText("A serverless, headless CMS.")).toBeTruthy();
    expect(screen.getByText("Work")).toBeTruthy();

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    const crumbLinks = within(breadcrumb).getAllByRole("link");
    expect(crumbLinks.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Home", "/"],
      ["Projects", "/projects"],
    ]);
    expect(within(breadcrumb).getByText("Provisionless").getAttribute("aria-current")).toBe("page");

    const externalList = screen.getByRole("list", { name: "Provisionless external links" });
    const live = within(externalList).getByRole("link", { name: "Provisionless live site" });
    expect(live.getAttribute("target")).toBe("_blank");
    expect(live.getAttribute("rel")).toBe("noopener noreferrer");
    expect(
      within(externalList)
        .getByRole("link", { name: "Provisionless source code" })
        .getAttribute("href"),
    ).toBe("https://github.com/davematias/provisionless");

    expect(screen.getByRole("heading", { level: 2, name: "Case study" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Role" })).toBeTruthy();
    expect(screen.getByText("Creator and maintainer")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Contributions" })).toBeTruthy();
    expect(screen.getByText(/Designed the content model/)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Outcome" })).toBeTruthy();
    expect(screen.getByText("Shipped a self-hosted CMS.")).toBeTruthy();
    const tech = screen.getByRole("complementary", { name: "Technology" });
    expect(within(tech).getByRole("heading", { level: 3, name: "Technology" })).toBeTruthy();
    expect(within(tech).getByText("TypeScript, AWS, Next.js")).toBeTruthy();

    expect(screen.getByRole("heading", { level: 2, name: "Related projects" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Read case study: Personal Website" }).getAttribute("href"),
    ).toBe("/projects/personal-website");
    expect(screen.getByRole("link", { name: "Back to all projects" }).getAttribute("href")).toBe(
      "/projects",
    );
    expect(screen.getByRole("link", { name: "Get in touch" }).getAttribute("href")).toBe(
      "/#contact",
    );
  });

  it("renders a project missing optional fields without empty sections", () => {
    render(
      <ProjectCaseStudy
        project={{
          id: "p3",
          slug: "minimal",
          title: "Minimal Project",
          summary: "Just a summary.",
          featured: false,
        }}
        relatedProjects={[]}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Minimal Project" })).toBeTruthy();
    expect(screen.getByText("Just a summary.")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 2, name: "Case study" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "Role" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "Contributions" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "Outcome" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "Technology" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Minimal Project external links" })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Next steps" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to all projects" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Get in touch" })).toBeTruthy();
  });
});
