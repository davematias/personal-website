import { describe, expect, it, vi } from "vitest";

import { ContentModelError, SITE_CONTENT_TYPES } from "./mappers.ts";
import { ProvisionlessApiError, type ProvisionlessContentEntry } from "./provisionless-client.ts";
import {
  createFallbackSiteContent,
  createSiteContentRepository,
  loadSiteContent,
  type SiteContentSource,
} from "./site-content.ts";

const COLLECTIONS: Record<string, ProvisionlessContentEntry[]> = {
  profile: [
    {
      id: "profile-1",
      type: "profile",
      values: {
        name: "David Matias",
        role: "Software Engineer",
        headline: "Portfolio",
      },
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  "social-link": [
    {
      id: "social-1",
      type: "social-link",
      values: { label: "GitHub", url: "https://github.com/davematias" },
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  experience: [],
  skill: [],
  certification: [],
  language: [],
  interest: [],
  education: [],
  project: [],
};

function fakeSource(
  overrides: Partial<Record<string, () => Promise<ProvisionlessContentEntry[]>>> = {},
): SiteContentSource & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async getContentEntries(slug) {
      calls.push(slug);
      const override = overrides[slug];
      if (override) {
        return override();
      }
      return COLLECTIONS[slug] ?? [];
    },
  };
}

describe("loadSiteContent", () => {
  it("fetches every content collection through the source and maps the typed model", async () => {
    const source = fakeSource();
    const content = await loadSiteContent(source);

    expect(source.calls).toEqual(Object.values(SITE_CONTENT_TYPES));
    expect(content.profile).toMatchObject({
      name: "David Matias",
      role: "Software Engineer",
      headline: "Portfolio",
    });
    expect(content.contact.links).toEqual([
      { label: "GitHub", url: "https://github.com/davematias" },
    ]);
    expect(content.experience).toEqual([]);
  });

  it("treats a missing content type (404) as an empty collection", async () => {
    const source = fakeSource({
      certification: async () => {
        throw new ProvisionlessApiError("not found", { code: "http", status: 404 });
      },
    });
    const content = await loadSiteContent(source);
    expect(content.certifications).toEqual([]);
    expect(content.profile.name).toBe("David Matias");
  });

  it("propagates non-404 API and content model errors", async () => {
    const networkSource = fakeSource({
      experience: async () => {
        throw new ProvisionlessApiError("offline", { code: "network" });
      },
    });
    await expect(loadSiteContent(networkSource)).rejects.toMatchObject({ code: "network" });

    const malformedSource = fakeSource({
      profile: async () => [],
    });
    await expect(loadSiteContent(malformedSource)).rejects.toBeInstanceOf(ContentModelError);
  });
});

describe("createSiteContentRepository", () => {
  it("caches successful content until the revalidation window expires", async () => {
    let currentTime = 1_000_000;
    const source = fakeSource();
    const repository = createSiteContentRepository({
      source,
      revalidateSeconds: 300,
      now: () => currentTime,
    });

    const first = await repository.getSiteContent();
    expect(source.calls).toHaveLength(9);

    const second = await repository.getSiteContent();
    expect(second).toBe(first);
    expect(source.calls).toHaveLength(9);

    currentTime += 299_000;
    await repository.getSiteContent();
    expect(source.calls).toHaveLength(9);

    currentTime += 2_000;
    const refreshed = await repository.getSiteContent();
    expect(refreshed).not.toBe(first);
    expect(source.calls).toHaveLength(18);
  });

  it("supports forced refresh and explicit invalidation", async () => {
    const source = fakeSource();
    const repository = createSiteContentRepository({ source, revalidateSeconds: 300 });

    const first = await repository.getSiteContent();
    const fresh = await repository.getSiteContent({ fresh: true });
    expect(fresh).not.toBe(first);
    expect(source.calls).toHaveLength(18);

    repository.invalidate();
    await repository.getSiteContent();
    expect(source.calls).toHaveLength(27);
  });

  it("shares one in-flight load across concurrent callers", async () => {
    let resolveProfile: ((entries: ProvisionlessContentEntry[]) => void) | undefined;
    const source = fakeSource({
      profile: () =>
        new Promise<ProvisionlessContentEntry[]>((resolve) => {
          resolveProfile = resolve;
        }),
    });
    const repository = createSiteContentRepository({ source, revalidateSeconds: 300 });

    const first = repository.getSiteContent();
    const second = repository.getSiteContent();
    await vi.waitFor(() => expect(resolveProfile).toBeDefined());
    resolveProfile?.(COLLECTIONS.profile ?? []);

    const [one, two] = await Promise.all([first, second]);
    expect(two).toBe(one);
    expect(source.calls.filter((slug) => slug === "profile")).toHaveLength(1);
  });

  it("falls back gracefully on API failures without caching the fallback", async () => {
    let shouldFail = true;
    const source = fakeSource({
      profile: async () => {
        if (shouldFail) {
          throw new ProvisionlessApiError("offline", { code: "network" });
        }
        return COLLECTIONS.profile ?? [];
      },
    });
    const repository = createSiteContentRepository({ source, revalidateSeconds: 300 });

    const failed = await repository.getSiteContent();
    expect(failed).toEqual(createFallbackSiteContent());
    expect(failed.profile.name).toBe("David Matias");

    shouldFail = false;
    const recovered = await repository.getSiteContent();
    expect(recovered).not.toEqual(failed);
    expect(recovered.contact.links).toHaveLength(1);
  });

  it("returns fallback content when credentials or API configuration are missing", async () => {
    const originalUrl = process.env.PROVISIONLESS_API_URL;
    const originalUser = process.env.PROVISIONLESS_API_USERNAME;
    const originalPassword = process.env.PROVISIONLESS_API_PASSWORD;
    delete process.env.PROVISIONLESS_API_URL;
    delete process.env.PROVISIONLESS_API_USERNAME;
    delete process.env.PROVISIONLESS_API_PASSWORD;
    try {
      const repository = createSiteContentRepository({ revalidateSeconds: 300 });
      await expect(repository.getSiteContent()).resolves.toEqual(createFallbackSiteContent());
    } finally {
      if (originalUrl !== undefined) process.env.PROVISIONLESS_API_URL = originalUrl;
      if (originalUser !== undefined) process.env.PROVISIONLESS_API_USERNAME = originalUser;
      if (originalPassword !== undefined) process.env.PROVISIONLESS_API_PASSWORD = originalPassword;
    }
  });
});
