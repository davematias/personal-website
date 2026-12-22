import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/content/types";

const getSiteContent = vi.hoisted(() => vi.fn());

vi.mock("@/content/site-content", () => ({ getSiteContent }));

import HomePage from "./page";

const content: SiteContent = {
  profile: {
    name: "David Matias",
    role: "Software Engineer",
    summary: "Short bio.",
    about: "Longer about copy.",
  },
  contact: {
    email: "hello@example.com",
    links: [{ label: "GitHub", url: "https://github.com/davematias" }],
  },
  experience: [
    { id: "e1", company: "Current Co", title: "Senior Engineer", startDate: "2023-01" },
    { id: "e2", company: "Older Co", title: "Engineer", startDate: "2020-01", endDate: "2022-12" },
  ],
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
      summary: "A serverless headless CMS.",
      featured: true,
    },
  ],
};

const fallbackContent: SiteContent = {
  profile: { name: "David Matias", role: "Software Engineer", headline: "Portfolio" },
  contact: { links: [] },
  experience: [],
  skills: [],
  certifications: [],
  languages: [],
  interests: [],
  education: [],
  projects: [],
};

beforeEach(() => {
  getSiteContent.mockReset();
});

describe("HomePage", () => {
  it("server-renders hero, about, experience highlights, projects, and contact from the content layer", async () => {
    getSiteContent.mockResolvedValue(content);
    render(await HomePage());

    expect(getSiteContent).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "David Matias" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "About" })).toBeTruthy();
    expect(screen.getByText("Longer about copy.")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Experience" })).toBeTruthy();
    expect(screen.getByText("Senior Engineer")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Featured projects" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Provisionless" }).getAttribute("href")).toBe(
      "/projects/provisionless",
    );
    expect(screen.getByRole("heading", { level: 2, name: "Contact" })).toBeTruthy();
    const contact = screen.getByRole("heading", { level: 2, name: "Contact" }).closest("section");
    expect(contact).toBeTruthy();
    expect(
      within(contact as HTMLElement).getByRole("link", { name: "hello@example.com" }),
    ).toBeTruthy();
    expect(screen.queryByText(/loading/i)).toBeNull();
  });

  it("renders the home page with graceful fallbacks when content is empty", async () => {
    getSiteContent.mockResolvedValue(fallbackContent);
    render(await HomePage());

    expect(screen.getByRole("heading", { level: 1, name: "David Matias" })).toBeTruthy();
    expect(screen.getByText("Experience details are being updated.")).toBeTruthy();
    expect(screen.getByText("Project case studies are being prepared.")).toBeTruthy();
    expect(screen.getByText("Contact details are being updated.")).toBeTruthy();
  });
});
