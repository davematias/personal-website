import { describe, expect, it } from "vitest";

import {
  breadcrumbJsonLd,
  buildRobots,
  buildSitemap,
  canonicalUrlFor,
  homeJsonLd,
  homeMetadata,
  isProductionSite,
  markdownPathFor,
  pageMetadata,
  verificationMetadata,
} from "./seo.ts";

const PROD_ENV = {
  NODE_ENV: "production",
  NEXT_PUBLIC_SITE_URL: "https://example.com",
};

describe("isProductionSite", () => {
  it("requires production mode and an https site URL", () => {
    expect(isProductionSite(PROD_ENV)).toBe(true);
    expect(isProductionSite({ NODE_ENV: "production" })).toBe(false);
    expect(
      isProductionSite({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }),
    ).toBe(false);
    expect(
      isProductionSite({ NODE_ENV: "development", NEXT_PUBLIC_SITE_URL: "https://example.com" }),
    ).toBe(false);
  });
});

describe("canonicalUrlFor", () => {
  it("keeps the home URL without a trailing slash and prefixes other paths once", () => {
    expect(canonicalUrlFor("https://example.com/", "/")).toBe("https://example.com");
    expect(canonicalUrlFor("https://example.com", "/projects")).toBe(
      "https://example.com/projects",
    );
    expect(canonicalUrlFor("https://example.com/", "styleguide")).toBe(
      "https://example.com/styleguide",
    );
  });
});

describe("pageMetadata", () => {
  it("builds canonical, Open Graph, Twitter, and indexable robots for production pages", () => {
    const metadata = homeMetadata(PROD_ENV);

    expect(metadata).toMatchObject({
      title: "David Matias — Software Engineer",
      description: "Personal portfolio website for David Matias, a software engineer.",
      alternates: { canonical: "https://example.com" },
      openGraph: {
        title: "David Matias — Software Engineer",
        description: "Personal portfolio website for David Matias, a software engineer.",
        url: "https://example.com",
        type: "website",
        siteName: "David Matias",
        images: [
          {
            url: "https://example.com/social-preview.png",
            width: 1200,
            height: 630,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: "David Matias — Software Engineer",
        description: "Personal portfolio website for David Matias, a software engineer.",
        images: ["https://example.com/social-preview.png"],
      },
      robots: { index: true, follow: true },
    });
  });

  it("renders Google and Bing verification meta tags when the public env vars are configured", () => {
    expect(
      verificationMetadata({
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: " google-token ",
        NEXT_PUBLIC_BING_SITE_VERIFICATION: "bing-token",
      }),
    ).toEqual({
      google: "google-token",
      other: { "msvalidate.01": "bing-token" },
    });
    expect(verificationMetadata({})).toBeUndefined();
    expect(
      verificationMetadata({
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "  ",
        NEXT_PUBLIC_BING_SITE_VERIFICATION: "",
      }),
    ).toBeUndefined();
    expect(
      homeMetadata({
        ...PROD_ENV,
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "google-token",
        NEXT_PUBLIC_BING_SITE_VERIFICATION: "bing-token",
      }),
    ).toMatchObject({
      verification: {
        google: "google-token",
        other: { "msvalidate.01": "bing-token" },
      },
    });
    expect(homeMetadata(PROD_ENV).verification).toBeUndefined();
  });

  it("marks non-production and noindex pages as not indexable", () => {
    expect(homeMetadata({ NODE_ENV: "development" }).robots).toEqual({
      index: false,
      follow: false,
    });
    expect(
      homeMetadata({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })
        .robots,
    ).toEqual({ index: false, follow: false });
    expect(
      pageMetadata({
        title: "Styleguide | David Matias",
        description: "Internal reference.",
        path: "/styleguide",
        env: PROD_ENV,
        noindex: true,
      }),
    ).toMatchObject({
      alternates: { canonical: "https://example.com/styleguide" },
      robots: { index: false, follow: false },
    });
  });
});

describe("structured data", () => {
  it("renders Person, WebSite, and ProfilePage JSON-LD with public sameAs links", () => {
    const data = homeJsonLd(PROD_ENV) as {
      "@context": string;
      "@graph": Array<Record<string, unknown>>;
    };

    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@graph"].map((node) => node["@type"])).toEqual([
      "Person",
      "WebSite",
      "ProfilePage",
    ]);
    expect(data["@graph"][0]).toMatchObject({
      "@type": "Person",
      name: "David Matias",
      url: "https://example.com",
      sameAs: ["https://github.com/davematias"],
    });
    expect(data["@graph"][2]).toMatchObject({
      "@type": "ProfilePage",
      url: "https://example.com",
    });
  });

  it("renders BreadcrumbList JSON-LD with ordered absolute URLs", () => {
    const data = breadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Projects", path: "/projects" },
      ],
      PROD_ENV,
    );

    expect(data).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://example.com",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Projects",
          item: "https://example.com/projects",
        },
      ],
    });
  });
});

describe("sitemap and robots", () => {
  it("lists the canonical home, experience, and projects URLs with lastmod", () => {
    const entries = buildSitemap(PROD_ENV);
    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://example.com/",
      "https://example.com/experience",
      "https://example.com/projects",
    ]);
    expect(entries[0]).toMatchObject({
      url: "https://example.com/",
      changeFrequency: "monthly",
      priority: 1,
    });
    expect(entries[0]?.lastModified).toBeInstanceOf(Date);
    expect(entries[1]).toMatchObject({ priority: 0.8 });
    expect(entries[2]).toMatchObject({ priority: 0.8 });
  });

  it("includes project case-study URLs when projects are provided", () => {
    const entries = buildSitemap(PROD_ENV, [{ slug: "alpha" }, { slug: "beta" }]);
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://example.com/",
      "https://example.com/experience",
      "https://example.com/projects",
      "https://example.com/projects/alpha",
      "https://example.com/projects/beta",
    ]);
  });

  it("maps indexable pages to their Markdown alternatives", () => {
    expect(markdownPathFor("/")).toBe("/index.md");
    expect(markdownPathFor("/experience")).toBe("/experience.md");
    expect(markdownPathFor("/projects")).toBe("/projects.md");
    expect(markdownPathFor("/projects/alpha")).toBe("/projects/alpha.md");
    expect(markdownPathFor("/styleguide")).toBeUndefined();
  });

  it("advertises Markdown alternates through page metadata", () => {
    const experience = pageMetadata({
      title: "Experience",
      description: "Experience page",
      path: "/experience",
      env: PROD_ENV,
    });
    expect(experience.alternates).toMatchObject({
      canonical: "https://example.com/experience",
      types: { "text/markdown": "https://example.com/experience.md" },
    });
    const project = pageMetadata({
      title: "Project",
      description: "Project page",
      path: "/projects/alpha",
      env: PROD_ENV,
    });
    expect(project.alternates).toMatchObject({
      types: { "text/markdown": "https://example.com/projects/alpha.md" },
    });
  });

  it("allows crawling and references the sitemap only in production", () => {
    expect(buildRobots(PROD_ENV)).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://example.com/sitemap.xml",
      host: "https://example.com",
    });
    expect(buildRobots({ NODE_ENV: "development" })).toEqual({
      rules: { userAgent: "*", disallow: "/" },
    });
  });
});
