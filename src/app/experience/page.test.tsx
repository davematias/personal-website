import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/content/types";

const getSiteContent = vi.hoisted(() => vi.fn());

vi.mock("@/content/site-content", () => ({ getSiteContent }));

import ExperiencePage, { metadata } from "./page";

const content: SiteContent = {
  profile: { name: "David Matias", role: "Software Engineer" },
  contact: { links: [] },
  experience: [{ id: "e1", company: "Current Co", title: "Senior Engineer", startDate: "2023-01" }],
  skills: [],
  certifications: [],
  languages: [],
  interests: [],
  education: [],
  projects: [],
};

describe("ExperiencePage", () => {
  it("server-renders the experience view from the content layer with breadcrumb JSON-LD", async () => {
    getSiteContent.mockResolvedValue(content);
    const { container } = render(await ExperiencePage());

    expect(getSiteContent).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { level: 1, name: "Experience" })).toBeTruthy();
    expect(screen.getByText("Senior Engineer")).toBeTruthy();
    const jsonLd = container.querySelector('script[type="application/ld+json"]')?.textContent;
    expect(JSON.parse(jsonLd ?? "{}")).toMatchObject({ "@type": "BreadcrumbList" });
  });

  it("builds page metadata with a canonical /experience URL", () => {
    expect(metadata.alternates).toMatchObject({
      canonical: expect.stringContaining("/experience"),
    });
    expect(metadata.title).toBe("Experience | David Matias");
  });
});
