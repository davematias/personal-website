import { homeContent } from "@/content/home";
import { siteUrl } from "./config";
import { canonicalUrlFor, SOCIAL_PREVIEW_PATH } from "./seo";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "./site";

type SiteEnv = Record<string, string | undefined>;

const GITHUB_URL = "https://github.com/davematias/personal-website";
const PROVISIONLESS_URL = "https://provisionless.dev";

export interface MarkdownPage {
  path: string;
  title: string;
  description: string;
  markdown: string;
}

/** Markdown representation of the indexable home page, with a canonical HTML reference. */
export function homeMarkdown(env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, "/");
  return [
    `# ${homeContent.heading}`,
    "",
    `> ${homeContent.intro}`,
    "",
    `Canonical: ${canonical}`,
    "",
    "## About",
    "",
    SITE_DESCRIPTION,
    "",
    `## ${homeContent.designSystemTitle}`,
    "",
    homeContent.designSystemDescription,
    "",
    homeContent.designSystemNote,
    "",
  ].join("\n");
}

/** Concise llms.txt index following the llmstxt.org H1 / blockquote / H2 link-list structure. */
export function llmsIndex(env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, "/");
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Pages",
    "",
    `- [${homeContent.heading}](${baseUrl}/): ${homeContent.intro}`,
    `- [Markdown version](${baseUrl}/index.md): Machine-readable Markdown of the home page.`,
    "",
    "## Full content",
    "",
    `- [llms-full.txt](${baseUrl}/llms-full.txt): Complete Markdown corpus of the site content.`,
    "",
    "## Project links",
    "",
    `- [Personal website source](${GITHUB_URL}): Public GitHub repository for this site.`,
    `- [Provisionless](${PROVISIONLESS_URL}): The serverless, headless CMS behind the content API.`,
    "",
    "## Metadata",
    "",
    `- [Sitemap](${baseUrl}/sitemap.xml)`,
    `- [Social preview image](${canonical}${SOCIAL_PREVIEW_PATH})`,
    "",
  ].join("\n");
}

/** Complete deterministic Markdown corpus for /llms-full.txt. */
export function llmsFullText(env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  return [
    `# ${SITE_TITLE}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Canonical site: ${baseUrl}`,
    `Source repository: ${GITHUB_URL}`,
    "",
    "## Home",
    "",
    homeMarkdown(env),
    "## Links",
    "",
    `- [Provisionless](${PROVISIONLESS_URL}): The serverless, headless CMS behind the content API.`,
    `- [GitHub repository](${GITHUB_URL}): Source code for this website.`,
    "",
  ].join("\n");
}

/** Markdown representation for an indexable page path, or undefined when unavailable. */
export function markdownForPath(
  path: string,
  env: SiteEnv = process.env,
): MarkdownPage | undefined {
  if (path === "/") {
    return {
      path,
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      markdown: homeMarkdown(env),
    };
  }
  return undefined;
}

/** Exported for tests: the canonical home URL used by the LLM outputs. */
export function llmsCanonicalFor(env: SiteEnv = process.env): string {
  return canonicalUrlFor(siteUrl(env), "/");
}
