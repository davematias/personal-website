import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET as getIndexMarkdown } from "./index.md/route";
import { GET as getFullText } from "./llms-full.txt/route";
import { GET as getIndex } from "./llms.txt/route";

describe("LLM route handlers", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
  });

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
  });

  it("serves /llms.txt as text/plain with site links", async () => {
    const response = getIndex();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const body = await response.text();
    expect(body).toContain("# David Matias");
    expect(body).toContain("https://example.com/index.md");
  });

  it("serves /llms-full.txt as text/plain with the complete corpus", async () => {
    const response = getFullText();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const body = await response.text();
    expect(body).toContain("Canonical site: https://example.com");
    expect(body).toContain("## Home");
  });

  it("serves /index.md as text/markdown with a canonical HTML reference", async () => {
    const response = getIndexMarkdown();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    const body = await response.text();
    expect(body).toContain("Canonical: https://example.com");
  });
});
