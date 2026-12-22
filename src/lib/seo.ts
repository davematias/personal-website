import type { Metadata, MetadataRoute } from "next";

import { siteUrl } from "./config";
import {
  SITE_BACKGROUND_COLOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_THEME_COLOR,
  SITE_TITLE,
} from "./site";

type SiteEnv = Record<string, string | undefined>;

export const SOCIAL_PREVIEW_PATH = "/social-preview.png";

/** A site is publicly indexable only for production HTTPS builds. */
export function isProductionSite(env: SiteEnv = process.env): boolean {
  return env.NODE_ENV === "production" && siteUrl(env).startsWith("https://");
}

export function canonicalUrlFor(baseUrl: string, path: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  if (path === "/") {
    return normalizedBase;
  }
  return `${normalizedBase}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Markdown alternative for an indexable page path, when one exists. */
export function markdownPathFor(path: string): string | undefined {
  if (path === "/") {
    return "/index.md";
  }
  if (path === "/experience") {
    return "/experience.md";
  }
  if (path === "/projects") {
    return "/projects.md";
  }
  if (/^\/projects\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)) {
    return `${path}.md`;
  }
  return undefined;
}

export interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  env?: SiteEnv;
  noindex?: boolean;
}

/** Search Console / Bing Webmaster HTML-tag verification metadata from public env vars. */
export function verificationMetadata(
  env: SiteEnv = process.env,
): NonNullable<Metadata["verification"]> | undefined {
  const google = env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  const bing = env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();
  if (!google && !bing) {
    return undefined;
  }
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}

export function pageMetadata({
  title,
  description,
  path,
  env = process.env,
  noindex = false,
}: PageMetadataOptions): Metadata {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, path);
  const image = `${baseUrl}${SOCIAL_PREVIEW_PATH}`;
  const production = isProductionSite(env);
  const indexable = production && !noindex;
  const markdownPath = noindex ? undefined : markdownPathFor(path);
  const verification = verificationMetadata(env);

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    applicationName: SITE_NAME,
    manifest: "/manifest.webmanifest",
    ...(verification ? { verification } : {}),
    alternates: {
      canonical,
      ...(markdownPath ? { types: { "text/markdown": `${baseUrl}${markdownPath}` } } : {}),
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: SITE_NAME,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} portfolio preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export function homeMetadata(env: SiteEnv = process.env): Metadata {
  return pageMetadata({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    path: "/",
    env,
  });
}

export function homeJsonLd(env: SiteEnv = process.env): Record<string, unknown> {
  const baseUrl = siteUrl(env);
  const personId = `${baseUrl}/#person`;
  const websiteId = `${baseUrl}/#website`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: SITE_NAME,
        url: baseUrl,
        jobTitle: "Software Engineer",
        image: `${baseUrl}/icons/icon-512.png`,
        sameAs: ["https://github.com/davematias"],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_NAME,
        url: baseUrl,
        description: SITE_DESCRIPTION,
        author: { "@id": personId },
      },
      {
        "@type": "ProfilePage",
        "@id": `${baseUrl}/#profile`,
        url: baseUrl,
        name: SITE_TITLE,
        isPartOf: { "@id": websiteId },
        about: { "@id": personId },
        mainEntity: { "@id": personId },
      },
    ],
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(
  items: BreadcrumbItem[],
  env: SiteEnv = process.env,
): Record<string, unknown> {
  const baseUrl = siteUrl(env);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalUrlFor(baseUrl, item.path),
    })),
  };
}

export function buildSitemap(
  env: SiteEnv = process.env,
  projects: ReadonlyArray<{ slug: string }> = [],
): MetadataRoute.Sitemap {
  const baseUrl = siteUrl(env);
  const lastModified = new Date();
  return [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${baseUrl}/experience`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/projects`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...projects.map((project) => ({
      url: `${baseUrl}/projects/${project.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

export function buildRobots(env: SiteEnv = process.env): MetadataRoute.Robots {
  const baseUrl = siteUrl(env);
  if (!isProductionSite(env)) {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}

export { SITE_BACKGROUND_COLOR, SITE_SHORT_NAME, SITE_THEME_COLOR };
