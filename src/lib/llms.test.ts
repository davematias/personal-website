import { describe, expect, it } from "vitest";

import { homeContent } from "@/content/home";
import { homeMarkdown, llmsCanonicalFor, llmsFullText, llmsIndex, markdownForPath } from "./llms";
import { buildSitemap, markdownPathFor } from "./seo";

const ENV = {
  NODE_ENV: "production",
  NEXT_PUBLIC_SITE_URL: "https://example.com",
};

describe("llmsIndex", () => {
  it("follows the llmstxt.org structure with H1, blockquote summary, H2 sections, and links", () => {
    const text = llmsIndex(ENV);
    expect(text.startsWith("# David Matias\n")).toBe(true);
    expect(text).toContain(
      "\n> Personal portfolio website for David Matias, a software engineer.\n",
    );
    expect(text).toMatch(/^## Pages$/m);
    expect(text).toMatch(/^## Full content$/m);
    expect(text).toContain(`[Personal Website](https://example.com/): ${homeContent.intro}`);
    expect(text).toContain("[Markdown version](https://example.com/index.md)");
    expect(text).toContain("[llms-full.txt](https://example.com/llms-full.txt)");
    expect(text).toContain("[Sitemap](https://example.com/sitemap.xml)");
    expect(text).toContain("https://github.com/davematias/personal-website");
    expect(text).toContain("https://provisionless.dev");
  });

  it("stays in sync with the sitemap home URL", () => {
    const sitemap = buildSitemap(ENV);
    expect(llmsIndex(ENV)).toContain(`[Personal Website](${sitemap[0]?.url})`);
    expect(llmsCanonicalFor(ENV)).toBe("https://example.com");
  });
});

describe("llmsFullText", () => {
  it("renders deterministic complete Markdown with canonical and source references", () => {
    const first = llmsFullText(ENV);
    const second = llmsFullText(ENV);
    expect(first).toBe(second);
    expect(first.startsWith("# David Matias — Software Engineer\n")).toBe(true);
    expect(first).toContain("Canonical site: https://example.com");
    expect(first).toContain("Source repository: https://github.com/davematias/personal-website");
    expect(first).toContain(`## ${homeContent.designSystemTitle}`);
    expect(first).toContain(homeContent.intro);
  });
});

describe("Markdown page outputs", () => {
  it("renders the home Markdown with a canonical HTML reference and shared content", () => {
    const markdown = homeMarkdown(ENV);
    expect(markdown).toContain(`# ${homeContent.heading}`);
    expect(markdown).toContain(homeContent.intro);
    expect(markdown).toContain("Canonical: https://example.com");
  });

  it("resolves Markdown only for indexable pages that have an alternative", () => {
    expect(markdownForPath("/", ENV)).toMatchObject({
      path: "/",
      markdown: homeMarkdown(ENV),
    });
    expect(markdownForPath("/styleguide", ENV)).toBeUndefined();
    expect(markdownPathFor("/")).toBe("/index.md");
    expect(markdownPathFor("/styleguide")).toBeUndefined();
  });
});
