import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/content/types";

const getSiteContent = vi.hoisted(() => vi.fn());
const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
);

vi.mock("@/content/site-content", () => ({ getSiteContent }));
vi.mock("next/navigation", () => ({ notFound }));

import ProjectPage, { generateMetadata, generateStaticParams } from "./page";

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
      slug: "alpha",
      title: "Alpha Project",
      summary: "Alpha summary.",
      category: "Work",
      featured: true,
    },
    {
      id: "p2",
      slug: "beta",
      title: "Beta Project",
      summary: "Beta summary.",
      category: "Hobby",
      featured: false,
    },
  ],
};

beforeEach(() => {
  getSiteContent.mockReset();
  notFound.mockClear();
});

describe("ProjectPage route", () => {
  it("generates static params for every project slug", async () => {
    getSiteContent.mockResolvedValue(content);
    await expect(generateStaticParams()).resolves.toEqual([{ slug: "alpha" }, { slug: "beta" }]);
  });

  it("builds unique metadata per project and noindex metadata for unknown slugs", async () => {
    getSiteContent.mockResolvedValue(content);

    const alpha = await generateMetadata({ params: Promise.resolve({ slug: "alpha" }) });
    expect(alpha.title).toBe("Alpha Project | David Matias");
    expect(alpha.description).toBe("Alpha summary.");
    expect(alpha.alternates).toMatchObject({
      canonical: expect.stringContaining("/projects/alpha"),
    });

    const beta = await generateMetadata({ params: Promise.resolve({ slug: "beta" }) });
    expect(beta.title).toBe("Beta Project | David Matias");
    expect(beta.alternates).toMatchObject({
      canonical: expect.stringContaining("/projects/beta"),
    });

    const missing = await generateMetadata({ params: Promise.resolve({ slug: "missing" }) });
    expect(missing).toMatchObject({
      title: "Project not found | David Matias",
      robots: { index: false, follow: false },
    });
  });

  it("renders the case study with breadcrumb JSON-LD and related projects", async () => {
    getSiteContent.mockResolvedValue(content);
    const { container } = render(await ProjectPage({ params: Promise.resolve({ slug: "alpha" }) }));

    expect(screen.getByRole("heading", { level: 1, name: "Alpha Project" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Related projects" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Read case study: Beta Project" }).getAttribute("href"),
    ).toBe("/projects/beta");

    const jsonLd = container.querySelector('script[type="application/ld+json"]')?.textContent;
    const parsed = JSON.parse(jsonLd ?? "{}") as {
      "@type"?: string;
      itemListElement?: Array<{ name?: string }>;
    };
    expect(parsed["@type"]).toBe("BreadcrumbList");
    expect(parsed.itemListElement?.map((item) => item.name)).toEqual([
      "Home",
      "Projects",
      "Alpha Project",
    ]);
  });

  it("calls notFound for unknown slugs", async () => {
    getSiteContent.mockResolvedValue(content);
    await expect(ProjectPage({ params: Promise.resolve({ slug: "missing" }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(notFound).toHaveBeenCalledTimes(1);
  });
});
