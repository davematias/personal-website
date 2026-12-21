export const DEFAULT_SITE_URL = "http://localhost:3000";

function normalizeHttpUrl(value: string, name: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(`${name} must be a valid absolute URL`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${name} must use http or https`);
  }
  return url.toString().replace(/\/+$/, "");
}

/** Canonical public site URL, used for metadata and absolute links. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  return raw ? normalizeHttpUrl(raw, "NEXT_PUBLIC_SITE_URL") : DEFAULT_SITE_URL;
}

/** Public base URL of the existing Provisionless content API, or undefined when not configured. */
export function provisionlessApiUrl(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const raw = env.PROVISIONLESS_API_URL?.trim();
  return raw ? normalizeHttpUrl(raw, "PROVISIONLESS_API_URL") : undefined;
}

/** Base URL of the Provisionless content API; throws when the server is misconfigured. */
export function requireProvisionlessApiUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const url = provisionlessApiUrl(env);
  if (!url) {
    throw new Error("PROVISIONLESS_API_URL is not configured");
  }
  return url;
}
