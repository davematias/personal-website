import { describe, expect, it } from "vitest";

import { securityHeaders } from "../src/lib/security-headers.ts";
import { extractMetaTags, verifyWebsite } from "./verify.ts";

const CANONICAL = "https://example.com";

function successHeaders(analytics = false): Headers {
  const headers = new Headers();
  for (const header of securityHeaders({ isDevelopment: false, analytics })) {
    headers.set(header.key, header.value);
  }
  return headers;
}

function responseWithHeaders(body: string, status = 200, headers = successHeaders()): Response {
  return new Response(body, { status, headers });
}

function homeHtml(canonicalUrl: string, options: { verification?: boolean } = {}): string {
  const title = "David Matias — Software Engineer";
  const description = "Personal portfolio website for David Matias.";
  const image = `${canonicalUrl}/social-preview.png`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [{ "@type": "Person" }, { "@type": "WebSite" }, { "@type": "ProfilePage" }],
  };
  return `<!doctype html><html><head>
<title>${title}</title>
<meta name="description" content="${description}"/>
<link rel="canonical" href="${canonicalUrl}"/>
<meta property="og:title" content="${title}"/>
<meta property="og:description" content="${description}"/>
<meta property="og:url" content="${canonicalUrl}"/>
<meta property="og:type" content="website"/>
<meta property="og:image" content="${image}"/>
<meta property="og:site_name" content="David Matias"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${title}"/>
<meta name="twitter:description" content="${description}"/>
<meta name="twitter:image" content="${image}"/>
${options.verification ? '<meta name="google-site-verification" content="google-token"/><meta name="msvalidate.01" content="bing-token"/>' : ""}
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head><body><h1>${title}</h1></body></html>`;
}

function styleguideHtml(): string {
  return '<!doctype html><html><head><meta name="robots" content="noindex, nofollow"/><title>Styleguide</title></head><body><h1>Styleguide</h1></body></html>';
}

function sitemapXml(canonicalUrl: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset>
<url><loc>${canonicalUrl}/</loc></url>
</urlset>`;
}

function robotsTxt(canonicalUrl: string): string {
  return `User-Agent: *\nAllow: /\nSitemap: ${canonicalUrl}/sitemap.xml\nHost: ${canonicalUrl}\n`;
}

function notFoundHtml(): string {
  return '<!doctype html><html><head><meta name="robots" content="noindex"/><title>404</title></head><body><h1>404</h1></body></html>';
}

function successfulFetch(
  options: {
    canonicalUrl?: string;
    verification?: boolean;
    analytics?: boolean;
    overrides?: (url: URL) => Response | undefined;
  } = {},
): (input: string, init?: RequestInit) => Promise<Response> {
  const canonicalUrl = options.canonicalUrl ?? CANONICAL;
  const headersFor = () => successHeaders(options.analytics);
  return async (input) => {
    const url = new URL(input);
    const overridden = options.overrides?.(url);
    if (overridden) {
      return overridden;
    }
    if (url.hostname === "www.example.com") {
      return new Response(null, {
        status: 301,
        headers: { location: `${canonicalUrl}${url.pathname}${url.search}` },
      });
    }
    if (url.pathname === "/styleguide") {
      return responseWithHeaders(styleguideHtml(), 200, headersFor());
    }
    if (url.pathname === "/experience" || url.pathname === "/projects") {
      return responseWithHeaders(
        `<!doctype html><html><head><title>${url.pathname}</title></head><body><h1>${url.pathname}</h1></body></html>`,
        200,
        headersFor(),
      );
    }
    if (url.pathname === "/sitemap.xml") {
      const headers = headersFor();
      headers.set("content-type", "application/xml");
      return new Response(sitemapXml(canonicalUrl), { status: 200, headers });
    }
    if (url.pathname === "/robots.txt") {
      const headers = headersFor();
      headers.set("content-type", "text/plain");
      return new Response(robotsTxt(canonicalUrl), { status: 200, headers });
    }
    if (url.pathname === "/__seo-not-found-check__") {
      return responseWithHeaders(notFoundHtml(), 404, headersFor());
    }
    if (url.pathname === "/llms.txt") {
      const headers = headersFor();
      headers.set("content-type", "text/plain; charset=utf-8");
      return new Response(
        `# David Matias\n\n> Summary\n\n## Pages\n\n- [Home](${canonicalUrl}/)\n- [llms-full.txt](${canonicalUrl}/llms-full.txt)\n`,
        { status: 200, headers },
      );
    }
    if (url.pathname === "/llms-full.txt") {
      const headers = headersFor();
      headers.set("content-type", "text/plain; charset=utf-8");
      return new Response(`# David Matias\n\nCanonical site: ${canonicalUrl}\n`, {
        status: 200,
        headers,
      });
    }
    if (url.pathname === "/") {
      return responseWithHeaders(
        homeHtml(canonicalUrl, { verification: options.verification }),
        200,
        headersFor(),
      );
    }
    return responseWithHeaders(notFoundHtml(), 404, headersFor());
  };
}

describe("extractMetaTags", () => {
  it("decodes HTML entities in one pass without double-unescaping", () => {
    const meta = extractMetaTags(
      '<meta name="description" content="a &amp; &quot;quoted&quot; &amp;quot; literal &amp;lt;"/>',
    );
    expect(meta.get("description")).toBe('a & "quoted" &quot; literal &lt;');
  });
});

describe("verifyWebsite", () => {
  it("passes when pages, metadata, JSON-LD, sitemap, robots, 404, headers, and redirects work", async () => {
    const requested: string[] = [];
    const fetchImpl = successfulFetch({
      verification: true,
      overrides: (url) => {
        requested.push(`${url.hostname}${url.pathname}${url.search}`);
        return undefined;
      },
    });
    const result = await verifyWebsite({
      canonicalUrl: "https://example.com/",
      alternateUrl: "https://www.example.com",
      verification: { google: "google-token", bing: "bing-token" },
      fetchImpl,
    });

    expect(result.ok).toBe(true);
    expect(result.checks.every((check) => check.ok)).toBe(true);
    expect(result.checks.map((check) => check.name)).toEqual(
      expect.arrayContaining([
        "GET /",
        "GET /experience",
        "GET /projects",
        "GET /styleguide",
        "security headers on /",
        "security headers on /experience",
        "security headers on /projects",
        "security headers on /styleguide",
        "SEO metadata on /",
        "JSON-LD on /",
        "heading hierarchy on /",
        "styleguide is noindex",
        "sitemap.xml",
        "robots.txt",
        "llms.txt",
        "llms-full.txt",
        "404 responses are not indexed",
        "search console verification meta tags",
        "redirect /?from=alternate from alternate host",
      ]),
    );
    expect(requested).toContain("example.com/sitemap.xml");
    expect(requested).toContain("example.com/robots.txt");
  });

  it("reports missing security headers, bad statuses, wrong redirects, and SEO problems", async () => {
    const headersWithoutCsp = successHeaders();
    headersWithoutCsp.delete("Content-Security-Policy");
    const result = await verifyWebsite({
      canonicalUrl: CANONICAL,
      alternateUrl: "https://www.example.com",
      fetchImpl: successfulFetch({
        overrides: (url) => {
          if (url.hostname === "www.example.com") {
            return new Response(null, {
              status: 302,
              headers: { location: "https://elsewhere.example/" },
            });
          }
          if (url.pathname === "/") {
            return responseWithHeaders(
              homeHtml(CANONICAL)
                .replace(`<link rel="canonical" href="${CANONICAL}"/>`, "")
                .replace("</head>", '<meta property="og:title" content="Wrong"/></head>'),
              200,
              headersWithoutCsp,
            );
          }
          if (url.pathname === "/styleguide") {
            return responseWithHeaders(
              '<!doctype html><html><head><meta name="robots" content="index"/></head><body><h1>Styleguide</h1></body></html>',
            );
          }
          if (url.pathname === "/sitemap.xml") {
            return responseWithHeaders(
              "<urlset><url><loc>https://wrong.example/</loc></url></urlset>",
            );
          }
          if (url.pathname === "/robots.txt") {
            return responseWithHeaders("User-Agent: *\nDisallow: /\n");
          }
          if (url.pathname === "/__seo-not-found-check__") {
            return responseWithHeaders(
              '<html><head><meta name="robots" content="index"/></head><body>404</body></html>',
              404,
            );
          }
          return undefined;
        },
      }),
    });

    expect(result.ok).toBe(false);
    const find = (name: string) => result.checks.find((check) => check.name === name);
    expect(find("security headers on /")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("Content-Security-Policy: missing"),
    });
    expect(find("SEO metadata on /")).toMatchObject({
      ok: false,
      detail: expect.stringContaining(`canonical: expected ${CANONICAL}`),
    });
    expect(find("styleguide is noindex")).toMatchObject({ ok: false });
    expect(find("sitemap.xml")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("missing <loc>"),
    });
    expect(find("robots.txt")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("missing Allow"),
    });
    expect(find("404 responses are not indexed")).toMatchObject({ ok: false });
    expect(find("redirect /?from=alternate from alternate host")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("expected 301"),
    });
  });

  it("reports invalid or missing structured data and duplicate h1 headings", async () => {
    const result = await verifyWebsite({
      canonicalUrl: CANONICAL,
      fetchImpl: successfulFetch({
        overrides: (url) => {
          if (url.pathname === "/") {
            const html = homeHtml(CANONICAL)
              .replace('"@type":"Person"', '"@type":"Thing"')
              .replace("<h1>", "<h1>One</h1><h1>");
            return responseWithHeaders(html);
          }
          return undefined;
        },
      }),
    });
    expect(result.ok).toBe(false);
    expect(result.checks.find((check) => check.name === "JSON-LD on /")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("missing @type: Person"),
    });
    expect(result.checks.find((check) => check.name === "heading hierarchy on /")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("expected exactly one <h1>"),
    });
  });

  it("reports missing or malformed llms.txt and llms-full.txt", async () => {
    const result = await verifyWebsite({
      canonicalUrl: CANONICAL,
      fetchImpl: successfulFetch({
        overrides: (url) => {
          if (url.pathname === "/llms.txt") {
            return responseWithHeaders("plain text without structure", 200);
          }
          if (url.pathname === "/llms-full.txt") {
            return new Response("not here", { status: 404 });
          }
          return undefined;
        },
      }),
    });
    expect(result.ok).toBe(false);
    expect(result.checks.find((check) => check.name === "llms.txt")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("missing H1 title"),
    });
    expect(result.checks.find((check) => check.name === "llms-full.txt")).toMatchObject({
      ok: false,
      detail: expect.stringContaining("expected 200"),
    });
  });

  it("expects the GA4 CSP origins when analytics verification is enabled", async () => {
    const withAnalytics = await verifyWebsite({
      canonicalUrl: CANONICAL,
      analytics: true,
      fetchImpl: successfulFetch({ analytics: true }),
    });
    expect(withAnalytics.ok).toBe(true);

    const withoutAnalytics = await verifyWebsite({
      canonicalUrl: CANONICAL,
      analytics: true,
      fetchImpl: successfulFetch({ analytics: false }),
    });
    expect(withoutAnalytics.ok).toBe(false);
    expect(
      withoutAnalytics.checks.find((check) => check.name === "security headers on /"),
    ).toMatchObject({ ok: false, detail: expect.stringContaining("Content-Security-Policy") });
  });

  it("captures network errors per check", async () => {
    const result = await verifyWebsite({
      canonicalUrl: CANONICAL,
      fetchImpl: async () => {
        throw new Error("connect ECONNREFUSED");
      },
    });
    expect(result.ok).toBe(false);
    expect(result.checks[0]).toMatchObject({ ok: false, detail: "connect ECONNREFUSED" });
  });
});
