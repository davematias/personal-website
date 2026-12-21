import { describe, expect, it } from "vitest";

import { securityHeaders } from "./security-headers.ts";

function headerMap(isDevelopment: boolean): Map<string, string> {
  return new Map(
    securityHeaders({ isDevelopment }).map((header) => [header.key.toLowerCase(), header.value]),
  );
}

describe("securityHeaders", () => {
  it("returns the baseline browser hardening headers for production", () => {
    const headers = headerMap(false);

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
    const development = headerMap(true).get("content-security-policy") ?? "";
    expect(development).toContain("'unsafe-eval'");
    expect(development).toContain("ws://localhost:*");
    expect(headerMap(false).get("content-security-policy")).not.toContain("ws://localhost:*");
  });
});
