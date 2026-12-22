import { describe, expect, it } from "vitest";

import {
  DEFAULT_REGION,
  apiCredentialEnvironment,
  buildEnvironment,
  deriveAlternateHost,
  normalizeHostname,
  parseDeployArgs,
  siteEnvironment,
} from "./config.ts";

describe("normalizeHostname", () => {
  it("lowercases and removes a trailing dot", () => {
    expect(normalizeHostname("Example.COM.")).toBe("example.com");
  });

  it("rejects URLs, paths, ports, and invalid labels", () => {
    expect(() => normalizeHostname("https://example.com")).toThrow(/without protocol/);
    expect(() => normalizeHostname("example.com/path")).toThrow(/without protocol/);
    expect(() => normalizeHostname("example.com:443")).toThrow(/without protocol/);
    expect(() => normalizeHostname("bad_label.dev")).toThrow(/Invalid host name/);
    expect(() => normalizeHostname("localhost")).toThrow(/Invalid host name/);
    expect(() => normalizeHostname("")).toThrow(/required/);
  });
});

describe("deriveAlternateHost", () => {
  it("derives www for an apex canonical host and the apex for www", () => {
    expect(deriveAlternateHost("example.com", "example.com")).toBe("www.example.com");
    expect(deriveAlternateHost("example.com", "www.example.com")).toBe("example.com");
  });

  it("rejects canonical hosts that are not the apex or www", () => {
    expect(() => deriveAlternateHost("example.com", "docs.example.com")).toThrow(
      /Canonical host must be/,
    );
  });
});

describe("siteEnvironment", () => {
  it("passes trimmed API URL and verification tokens, omitting blank values", () => {
    expect(
      siteEnvironment({
        PROVISIONLESS_API_URL: " https://api.example.com ",
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: " google-token ",
        NEXT_PUBLIC_BING_SITE_VERIFICATION: "bing-token",
        NEXT_PUBLIC_GA_MEASUREMENT_ID: " G-TEST123456 ",
      }),
    ).toEqual({
      PROVISIONLESS_API_URL: "https://api.example.com",
      NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "google-token",
      NEXT_PUBLIC_BING_SITE_VERIFICATION: "bing-token",
      NEXT_PUBLIC_GA_MEASUREMENT_ID: "G-TEST123456",
    });
    expect(
      siteEnvironment({
        PROVISIONLESS_API_URL: " ",
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: undefined,
        NEXT_PUBLIC_GA_MEASUREMENT_ID: "   ",
      }),
    ).toEqual({});
  });

  it("includes the canonical site URL in the build environment", () => {
    expect(
      buildEnvironment(
        { siteUrl: "https://example.com" },
        { PROVISIONLESS_API_URL: "https://api.example.com" },
      ),
    ).toEqual({
      NEXT_PUBLIC_SITE_URL: "https://example.com",
      PROVISIONLESS_API_URL: "https://api.example.com",
    });
  });

  it("never forwards server-only API credentials to the build environment", () => {
    expect(
      buildEnvironment(
        { siteUrl: "https://example.com" },
        {
          PROVISIONLESS_API_USERNAME: "reader",
          PROVISIONLESS_API_PASSWORD: "secret",
          NEXT_PUBLIC_GA_MEASUREMENT_ID: "G-TEST123456",
        },
      ),
    ).toEqual({
      NEXT_PUBLIC_SITE_URL: "https://example.com",
      NEXT_PUBLIC_GA_MEASUREMENT_ID: "G-TEST123456",
    });
  });
});

describe("apiCredentialEnvironment", () => {
  it("returns trimmed username and raw password only when both are configured", () => {
    expect(
      apiCredentialEnvironment({
        PROVISIONLESS_API_USERNAME: " reader ",
        PROVISIONLESS_API_PASSWORD: " secret ",
      }),
    ).toEqual({ PROVISIONLESS_API_USERNAME: "reader", PROVISIONLESS_API_PASSWORD: " secret " });
    expect(apiCredentialEnvironment({})).toEqual({});
  });

  it("rejects partially configured credentials", () => {
    expect(() => apiCredentialEnvironment({ PROVISIONLESS_API_USERNAME: "reader" })).toThrow(
      /PROVISIONLESS_API_USERNAME and PROVISIONLESS_API_PASSWORD/,
    );
    expect(() =>
      apiCredentialEnvironment({
        PROVISIONLESS_API_USERNAME: "reader",
        PROVISIONLESS_API_PASSWORD: " ",
      }),
    ).toThrow(/must both be set/);
  });
});

describe("parseDeployArgs", () => {
  const baseEnv = { CLOUDFLARE_API_TOKEN: "cf-token" };

  it("uses environment defaults and derives the alternate host and site URL", () => {
    const config = parseDeployArgs([], {
      env: {
        ...baseEnv,
        WEBSITE_DOMAIN: "example.com",
        WEBSITE_CANONICAL_HOST: "www.example.com",
        WEBSITE_AWS_REGION: "us-west-2",
        CLOUDFLARE_ZONE_ID: "zone-123",
      },
      packageRoot: "/repo/personal-website",
    });

    expect(config).toMatchObject({
      domain: "example.com",
      canonicalHost: "www.example.com",
      alternateHost: "example.com",
      siteUrl: "https://www.example.com",
      region: "us-west-2",
      cloudflareToken: "cf-token",
      cloudflareZoneId: "zone-123",
      dryRun: false,
      skipBuild: false,
      openNextDir: "/repo/personal-website/.open-next",
    });
  });

  it("prefers flags over environment values and defaults canonical host to domain", () => {
    const config = parseDeployArgs(
      [
        "--domain",
        "example.com",
        "--region",
        "eu-west-1",
        "--account-id",
        "123456789012",
        "--skip-build",
      ],
      { env: { ...baseEnv, WEBSITE_DOMAIN: "ignored.example" } },
    );

    expect(config).toMatchObject({
      domain: "example.com",
      canonicalHost: "example.com",
      alternateHost: "www.example.com",
      siteUrl: "https://example.com",
      region: "eu-west-1",
      accountId: "123456789012",
      skipBuild: true,
    });
    expect(config.dryRun).toBe(false);
  });

  it("accepts dry-run without a Cloudflare token and defaults the region", () => {
    const config = parseDeployArgs(["--domain", "example.com", "--dry-run"], { env: {} });
    expect(config.dryRun).toBe(true);
    expect(config.region).toBe(DEFAULT_REGION);
    expect(config.cloudflareToken).toBeUndefined();
  });

  it("rejects real deploys without a Cloudflare token", () => {
    expect(() => parseDeployArgs(["--domain", "example.com"], { env: {} })).toThrow(
      /CLOUDFLARE_API_TOKEN is required/,
    );
  });

  it("rejects missing domains, unknown flags, and invalid values", () => {
    expect(() => parseDeployArgs([], { env: baseEnv })).toThrow(/Missing domain/);
    expect(() => parseDeployArgs(["--domain"], { env: baseEnv })).toThrow(/Missing value/);
    expect(() => parseDeployArgs(["--domain", "example.com", "--nope"], { env: baseEnv })).toThrow(
      /Unknown option/,
    );
    expect(() =>
      parseDeployArgs(["--domain", "example.com", "--region", "mars"], { env: baseEnv }),
    ).toThrow(/Invalid AWS region/);
    expect(() =>
      parseDeployArgs(["--domain", "example.com", "--account-id", "123"], { env: baseEnv }),
    ).toThrow(/Invalid AWS account id/);
  });
});
