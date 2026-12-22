import { SITE_DESCRIPTION, SITE_NAME } from "../lib/site.ts";
import { SITE_CONTENT_TYPES, mapSiteContent, type RawSiteContent } from "./mappers.ts";
import {
  createProvisionlessClient,
  ProvisionlessApiError,
  type ProvisionlessContentEntry,
} from "./provisionless-client.ts";
import type { SiteContent } from "./types.ts";

const DEFAULT_REVALIDATE_SECONDS = 300;

export interface SiteContentSource {
  getContentEntries(slug: string): Promise<ProvisionlessContentEntry[]>;
}

export type SiteContentSourceFactory = () => SiteContentSource;

export interface SiteContentRepositoryOptions {
  /** Injected source for tests; defaults to a lazily created Provisionless API client. */
  source?: SiteContentSource;
  sourceFactory?: SiteContentSourceFactory;
  /** How long successfully loaded content stays cached, in seconds. Defaults to 300. */
  revalidateSeconds?: number;
  /** Injectable clock for deterministic cache tests. */
  now?: () => number;
}

export interface SiteContentRepository {
  getSiteContent(options?: { fresh?: boolean }): Promise<SiteContent>;
  invalidate(): void;
}

export function createFallbackSiteContent(): SiteContent {
  return {
    profile: {
      name: SITE_NAME,
      role: "Software Engineer",
      headline: SITE_DESCRIPTION,
    },
    contact: { links: [] },
    experience: [],
    skills: [],
    certifications: [],
    languages: [],
    interests: [],
    education: [],
    projects: [],
  };
}

async function fetchCollection(
  source: SiteContentSource,
  slug: string,
): Promise<ProvisionlessContentEntry[]> {
  try {
    return await source.getContentEntries(slug);
  } catch (error) {
    if (error instanceof ProvisionlessApiError && error.code === "http" && error.status === 404) {
      // A content type that has not been created yet is treated as an empty collection.
      return [];
    }
    throw error;
  }
}

/** Fetches and validates all site content collections through the authenticated API client. */
export async function loadSiteContent(source: SiteContentSource): Promise<SiteContent> {
  const collections = Object.entries(SITE_CONTENT_TYPES) as Array<
    [keyof typeof SITE_CONTENT_TYPES, string]
  >;
  const fetched = await Promise.all(
    collections.map(async ([collection, slug]) => {
      const entries = await fetchCollection(source, slug);
      return [collection, entries] as const;
    }),
  );
  const raw = Object.fromEntries(fetched) as RawSiteContent;
  return mapSiteContent(raw);
}

export function createSiteContentRepository(
  options: SiteContentRepositoryOptions = {},
): SiteContentRepository {
  const revalidateSeconds = options.revalidateSeconds ?? DEFAULT_REVALIDATE_SECONDS;
  const now = options.now ?? (() => Date.now());
  const lazyDefaultSource = (): SiteContentSource => createProvisionlessClient();

  let cached: { content: SiteContent; expiresAt: number } | undefined;
  let inFlight: Promise<SiteContent> | undefined;

  const invalidate = (): void => {
    cached = undefined;
  };

  const getSource = (): SiteContentSource => {
    if (options.source) {
      return options.source;
    }
    if (options.sourceFactory) {
      return options.sourceFactory();
    }
    return lazyDefaultSource();
  };

  const getSiteContent = (requestOptions: { fresh?: boolean } = {}): Promise<SiteContent> => {
    if (!requestOptions.fresh && cached && now() < cached.expiresAt) {
      return Promise.resolve(cached.content);
    }
    if (inFlight) {
      return inFlight;
    }

    const request = Promise.resolve()
      .then(() => loadSiteContent(getSource()))
      .then((content) => {
        cached = { content, expiresAt: now() + Math.max(0, revalidateSeconds) * 1000 };
        return content;
      })
      .catch(() => cached?.content ?? createFallbackSiteContent())
      .finally(() => {
        if (inFlight === request) {
          inFlight = undefined;
        }
      });
    inFlight = request;
    return request;
  };

  return { getSiteContent, invalidate };
}

const defaultRepository = createSiteContentRepository();

/** Server-side entry point for pages: cached content with graceful fallback on failure. */
export function getSiteContent(options?: { fresh?: boolean }): Promise<SiteContent> {
  return defaultRepository.getSiteContent(options);
}

export function invalidateSiteContentCache(): void {
  defaultRepository.invalidate();
}
