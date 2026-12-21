import { describe, expect, it } from "vitest";

import {
  DEFAULT_SITE_URL,
  provisionlessApiUrl,
  requireProvisionlessApiUrl,
  siteUrl,
} from "./config.ts";

describe("siteUrl", () => {
  it("normalizes a configured site URL and strips trailing slashes", () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://example.com///" })).toBe("https://example.com");
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: " http://localhost:3000/ " })).toBe(
      "http://localhost:3000",
    );
  });

  it("falls back to localhost when unset", () => {
    expect(siteUrl({})).toBe(DEFAULT_SITE_URL);
  });

  it("rejects non-http URLs", () => {
    expect(() => siteUrl({ NEXT_PUBLIC_SITE_URL: "ftp://example.com" })).toThrow(/http or https/);
    expect(() => siteUrl({ NEXT_PUBLIC_SITE_URL: "not-a-url" })).toThrow(/valid absolute URL/);
  });
});

describe("provisionlessApiUrl", () => {
  it("normalizes the configured API base URL", () => {
    expect(provisionlessApiUrl({ PROVISIONLESS_API_URL: "https://api.example.com/" })).toBe(
      "https://api.example.com",
    );
  });

  it("returns undefined when unset or blank", () => {
    expect(provisionlessApiUrl({})).toBeUndefined();
    expect(provisionlessApiUrl({ PROVISIONLESS_API_URL: "   " })).toBeUndefined();
  });

  it("requires a valid URL when configured", () => {
    expect(() => provisionlessApiUrl({ PROVISIONLESS_API_URL: "invalid" })).toThrow(
      /valid absolute URL/,
    );
    expect(() => provisionlessApiUrl({ PROVISIONLESS_API_URL: "file:///etc/passwd" })).toThrow(
      /http or https/,
    );
  });
});

describe("requireProvisionlessApiUrl", () => {
  it("returns the normalized URL or throws a clear configuration error", () => {
    expect(requireProvisionlessApiUrl({ PROVISIONLESS_API_URL: "https://api.example.com/" })).toBe(
      "https://api.example.com",
    );
    expect(() => requireProvisionlessApiUrl({})).toThrow(/PROVISIONLESS_API_URL is not configured/);
  });
});
