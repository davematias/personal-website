import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Project } from "@/content/types";

import { ProjectsExplorer } from "./projects-explorer";

const projects: Project[] = [
  {
    id: "p1",
    slug: "alpha",
    title: "Alpha Project",
    summary: "Work project alpha.",
    category: "Work",
    featured: true,
  },
  {
    id: "p2",
    slug: "beta",
    title: "Beta Project",
    summary: "Hobby project beta.",
    category: "Hobby",
    featured: false,
  },
  {
    id: "p3",
    slug: "gamma",
    title: "Gamma Project",
    summary: "Uncategorized project.",
    featured: false,
  },
];

describe("ProjectsExplorer", () => {
  it("renders All plus sorted categories with accessible pressed state and status", () => {
    render(<ProjectsExplorer projects={projects} />);

    const group = screen.getByRole("group", { name: "Filter projects by category" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["All", "Hobby", "Work"]);
    expect(buttons.every((button) => button.getAttribute("type") === "button")).toBe(true);
    expect(buttons[0]?.getAttribute("aria-pressed")).toBe("true");
    expect(buttons[1]?.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("status").textContent).toBe("Showing all 3 projects.");

    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(["Alpha Project", "Beta Project", "Gamma Project"]);
  });

  it("filters projects by category and updates status and pressed state", () => {
    render(<ProjectsExplorer projects={projects} />);

    fireEvent.click(screen.getByRole("button", { name: "Hobby" }));

    expect(screen.getByRole("button", { name: "Hobby" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("status").textContent).toBe("Showing 1 project in Hobby.");
    expect(screen.getByRole("heading", { level: 3, name: "Beta Project" })).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 3, name: "Alpha Project" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "Gamma Project" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getByRole("status").textContent).toBe("Showing all 3 projects.");
    expect(screen.getByRole("heading", { level: 3, name: "Alpha Project" })).toBeTruthy();
  });

  it("renders a graceful empty state without filters when there are no projects", () => {
    render(<ProjectsExplorer projects={[]} />);

    expect(screen.getByText("Project case studies are being prepared.")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Filter projects by category" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
