import { describe, expect, it } from "vitest";

import { securityHeaders } from "./security-headers.ts";

function headerMap(options: Parameters<typeof securityHeaders>[0] = {}): Map<string, string> {
  return new Map(
    securityHeaders(options).map((header) => [header.key.toLowerCase(), header.value]),
  );
}

function policy(options: Parameters<typeof securityHeaders>[0] = {}): string {
  return headerMap(options).get("content-security-policy") ?? "";
}

describe("securityHeaders", () => {
  it("returns the baseline browser hardening headers for production", () => {
    const headers = headerMap();

    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("x-frame-options")).toBe("DENY");
    expect(headers.get("strict-transport-security")).toBe("max-age=63072000; includeSubDomains");
    expect(headers.get("permissions-policy")).toContain("camera=()");
    expect(headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(headers.get("content-security-policy")).not.toContain("'unsafe-eval'");
  });

  it("allows the extra Next.js development sources without weakening production", () => {
    const development = policy({ isDevelopment: true });
    expect(development).toContain("'unsafe-eval'");
    expect(development).toContain("ws://localhost:*");
    expect(policy()).not.toContain("ws://localhost:*");
  });

  it("keeps Google Tag Manager and Analytics origins out when analytics is disabled", () => {
    const value = policy();
    expect(value).not.toContain("googletagmanager.com");
    expect(value).not.toContain("google-analytics.com");
    expect(value).not.toContain("analytics.google.com");
  });

  it("allows only the GA4 origins needed when analytics is enabled", () => {
    const value = policy({ analytics: true });
    const directives = new Map(
      value.split("; ").map((directive) => {
        const [name, ...sources] = directive.split(" ");
        return [name ?? "", sources];
      }),
    );

    expect(directives.get("script-src")).toEqual([
      "'self'",
      "'unsafe-inline'",
      "https://*.googletagmanager.com",
    ]);
    expect(directives.get("img-src")).toEqual([
      "'self'",
      "data:",
      "blob:",
      "https://*.google-analytics.com",
      "https://*.googletagmanager.com",
    ]);
    expect(directives.get("connect-src")).toEqual([
      "'self'",
      "https://*.google-analytics.com",
      "https://*.analytics.google.com",
      "https://*.googletagmanager.com",
    ]);
    expect(value).not.toContain("doubleclick");
    expect(value).not.toContain("'unsafe-eval'");
  });

  it("combines development and analytics sources without loosening other directives", () => {
    const value = policy({ isDevelopment: true, analytics: true });

    expect(value).toContain(
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googletagmanager.com",
    );
    expect(value).toContain("ws://localhost:* http://localhost:* https://*.google-analytics.com");
    expect(value).toContain("frame-ancestors 'none'");
  });
});
