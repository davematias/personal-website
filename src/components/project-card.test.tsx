import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Project } from "@/content/types";

import { ProjectCard } from "./project-card";

const project: Project = {
  id: "p1",
  slug: "provisionless",
  title: "Provisionless",
  summary: "A serverless, headless CMS.",
  category: "Work",
  url: "https://provisionless.dev",
  repoUrl: "https://github.com/davematias/provisionless",
  featured: true,
};

describe("ProjectCard", () => {
  it("renders title, category, summary, case-study links, and safe external links", () => {
    const { container } = render(<ProjectCard project={project} />);

    expect(screen.getByText("Work")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Provisionless" })).toBeTruthy();
    expect(screen.getByText("A serverless, headless CMS.")).toBeTruthy();

    const titleLink = screen.getByRole("link", { name: "Provisionless" });
    expect(titleLink.getAttribute("href")).toBe("/projects/provisionless");
    const cta = screen.getByRole("link", { name: "Read case study: Provisionless" });
    expect(cta.getAttribute("href")).toBe("/projects/provisionless");

    const externalList = screen.getByRole("list", { name: "Provisionless external links" });
    const live = within(externalList).getByRole("link", { name: "Provisionless live site" });
    expect(live.getAttribute("href")).toBe("https://provisionless.dev");
    expect(live.getAttribute("target")).toBe("_blank");
    expect(live.getAttribute("rel")).toBe("noopener noreferrer");

    const source = within(externalList).getByRole("link", {
      name: "Provisionless source code",
    });
    expect(source.getAttribute("href")).toBe("https://github.com/davematias/provisionless");
    expect(source.getAttribute("target")).toBe("_blank");
    expect(source.getAttribute("rel")).toBe("noopener noreferrer");
    expect(container.querySelector("img")).toBeNull();
  });

  it("omits optional category and external links when absent", () => {
    render(
      <ProjectCard
        project={{
          id: "p2",
          slug: "minimal",
          title: "Minimal Project",
          summary: "No links yet.",
          featured: false,
        }}
      />,
    );

    expect(screen.getByRole("heading", { level: 3, name: "Minimal Project" })).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Minimal Project external links" })).toBeNull();
    expect(screen.getByRole("link", { name: "Read case study: Minimal Project" })).toBeTruthy();
  });
});
