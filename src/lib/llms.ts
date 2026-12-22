import { siteUrl } from "./config";
import { canonicalUrlFor, markdownPathFor, SOCIAL_PREVIEW_PATH } from "./seo";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "./site";
import type { ExperienceItem, Project, SiteContent } from "../content/types.ts";

type SiteEnv = Record<string, string | undefined>;

const GITHUB_URL = "https://github.com/davematias/personal-website";
const PROVISIONLESS_URL = "https://provisionless.dev";

export interface MarkdownPage {
  path: string;
  title: string;
  description: string;
  markdown: string;
}

function dateRange(item: Pick<ExperienceItem, "startDate" | "endDate">): string | undefined {
  if (!item.startDate) {
    return undefined;
  }
  if (item.endDate === item.startDate) {
    return item.startDate;
  }
  return `${item.startDate} – ${item.endDate ?? "Present"}`;
}

function profileSummary(content: SiteContent): string {
  return content.profile.headline ?? content.profile.summary ?? SITE_DESCRIPTION;
}

function highlightProjects(projects: Project[]): Project[] {
  return [
    ...projects.filter((project) => project.featured),
    ...projects.filter((project) => !project.featured),
  ].slice(0, 3);
}

function projectLinks(project: Project): string[] {
  const links: string[] = [];
  if (project.url) {
    links.push(`Live site: ${project.url}`);
  }
  if (project.repoUrl) {
    links.push(`Source code: ${project.repoUrl}`);
  }
  return links;
}

function contactLines(content: SiteContent, env: SiteEnv): string[] {
  const baseUrl = siteUrl(env);
  const lines: string[] = [];
  if (content.contact.email) {
    lines.push(`- Email: [${content.contact.email}](mailto:${content.contact.email})`);
  }
  for (const link of content.contact.links) {
    lines.push(`- [${link.label}](${link.url})`);
  }
  if (lines.length === 0) {
    lines.push(`- [Contact](${baseUrl}/#contact): Contact details are being updated.`);
  }
  if (content.contact.note) {
    lines.push(`- Note: ${content.contact.note}`);
  }
  return lines;
}

/** Markdown representation of the indexable home page, with a canonical HTML reference. */
export function homeMarkdown(content: SiteContent, env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, "/");
  const lines = [
    `# ${content.profile.name}`,
    "",
    `> ${profileSummary(content)}`,
    "",
    `Canonical: ${canonical}`,
    "",
    "## About",
    "",
    content.profile.about ??
      content.profile.summary ??
      content.profile.headline ??
      SITE_DESCRIPTION,
    "",
  ];

  if (content.profile.location) {
    lines.push(`Location: ${content.profile.location}`, "");
  }
  if (content.experience.length > 0) {
    lines.push("## Experience highlights", "");
    for (const item of content.experience.slice(0, 3)) {
      const dates = dateRange(item);
      lines.push(`- ${item.title} at ${item.company}${dates ? ` (${dates})` : ""}`);
    }
    lines.push("", `Full history: ${baseUrl}/experience`, "");
  }
  if (content.projects.length > 0) {
    lines.push("## Featured projects", "");
    for (const project of highlightProjects(content.projects)) {
      lines.push(`- [${project.title}](${baseUrl}/projects/${project.slug}): ${project.summary}`);
    }
    lines.push("", `All projects: ${baseUrl}/projects`, "");
  }
  lines.push("## Contact", "", ...contactLines(content, env), "");
  return lines.join("\n");
}

/** Markdown representation of the /experience page. */
export function experienceMarkdown(content: SiteContent, env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, "/experience");
  const lines = [
    "# Experience",
    "",
    "> Work history, skills, certifications, languages, and interests.",
    "",
    `Canonical: ${canonical}`,
    "",
    "## Work history",
    "",
  ];

  if (content.experience.length === 0) {
    lines.push("Work history is being updated.", "");
  } else {
    for (const item of content.experience) {
      lines.push(`### ${item.title} — ${item.company}`, "");
      const dates = dateRange(item);
      if (dates) {
        lines.push(`- Dates: ${dates}`);
      }
      if (item.location) {
        lines.push(`- Location: ${item.location}`);
      }
      lines.push("");
      if (item.summary) {
        lines.push(item.summary, "");
      }
      if (item.highlights) {
        lines.push(item.highlights, "");
      }
    }
  }

  if (content.education.length > 0) {
    lines.push("## Education", "");
    for (const education of content.education) {
      const dates = [education.startDate, education.endDate].filter(Boolean).join(" – ");
      const details = [dates, education.location].filter(Boolean);
      lines.push(
        `- ${education.degree} — ${education.institution}${details.length > 0 ? ` (${details.join(", ")})` : ""}`,
      );
    }
    lines.push("");
  }
  if (content.skills.length > 0) {
    lines.push("## Skills", "");
    for (const skill of content.skills) {
      lines.push(`- ${skill.name}${skill.category ? ` (${skill.category})` : ""}`);
    }
    lines.push("");
  }
  if (content.certifications.length > 0) {
    lines.push("## Certifications", "");
    for (const certification of content.certifications) {
      const details = [
        certification.issuer,
        certification.issuedDate ? `issued ${certification.issuedDate}` : undefined,
      ].filter(Boolean);
      lines.push(
        `- ${certification.name}${details.length > 0 ? ` — ${details.join(", ")}` : ""}${certification.credentialUrl ? ` ([Credential](${certification.credentialUrl}))` : ""}`,
      );
    }
    lines.push("");
  }
  if (content.languages.length > 0) {
    lines.push("## Languages", "");
    for (const language of content.languages) {
      lines.push(`- ${language.name}${language.proficiency ? ` — ${language.proficiency}` : ""}`);
    }
    lines.push("");
  }
  if (content.interests.length > 0) {
    lines.push("## Interests", "");
    for (const interest of content.interests) {
      lines.push(`- ${interest.name}${interest.description ? ` — ${interest.description}` : ""}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

/** Markdown representation of the /projects index page. */
export function projectsMarkdown(content: SiteContent, env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, "/projects");
  const lines = [
    "# Projects",
    "",
    "> Selected work and case studies, browseable by category.",
    "",
    `Canonical: ${canonical}`,
    "",
    "## All projects",
    "",
  ];

  if (content.projects.length === 0) {
    lines.push("Project case studies are being prepared.", "");
  } else {
    for (const project of content.projects) {
      lines.push(
        `- [${project.title}](${baseUrl}/projects/${project.slug})${project.category ? ` (${project.category})` : ""}: ${project.summary}`,
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}

/** Markdown representation of one project case-study page. */
export function projectMarkdown(project: Project, env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, `/projects/${project.slug}`);
  const lines = [
    `# ${project.title}`,
    "",
    `> ${project.summary}`,
    "",
    `Canonical: ${canonical}`,
    "",
  ];
  if (project.category) {
    lines.push(`Category: ${project.category}`, "");
  }
  const links = projectLinks(project);
  if (links.length > 0) {
    lines.push("## Links", "", ...links.map((link) => `- ${link}`), "");
  }
  if (project.role) {
    lines.push("## Role", "", project.role, "");
  }
  if (project.contributions) {
    lines.push("## Contributions", "", project.contributions, "");
  }
  if (project.technologies) {
    lines.push("## Technology", "", project.technologies, "");
  }
  if (project.outcome) {
    lines.push("## Outcome", "", project.outcome, "");
  }
  lines.push(`Back to all projects: ${baseUrl}/projects`, "");
  return lines.join("\n");
}

/** Markdown representation for an indexable page path, or undefined when unavailable. */
export function markdownForPath(
  path: string,
  content: SiteContent,
  env: SiteEnv = process.env,
): MarkdownPage | undefined {
  if (path === "/") {
    return {
      path,
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      markdown: homeMarkdown(content, env),
    };
  }
  if (path === "/experience") {
    return {
      path,
      title: "Experience | David Matias",
      description: "Work history, skills, certifications, languages, and interests.",
      markdown: experienceMarkdown(content, env),
    };
  }
  if (path === "/projects") {
    return {
      path,
      title: "Projects | David Matias",
      description: "Case studies and selected projects by David Matias.",
      markdown: projectsMarkdown(content, env),
    };
  }
  const projectMatch = /^\/projects\/([^/]+)$/.exec(path);
  if (projectMatch?.[1]) {
    const project = content.projects.find((candidate) => candidate.slug === projectMatch[1]);
    if (!project) {
      return undefined;
    }
    return {
      path,
      title: `${project.title} | David Matias`,
      description: project.summary,
      markdown: projectMarkdown(project, env),
    };
  }
  return undefined;
}

/** Concise llms.txt index following the llmstxt.org H1 / blockquote / H2 link-list structure. */
export function llmsIndex(content: SiteContent, env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const canonical = canonicalUrlFor(baseUrl, "/");
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Pages",
    "",
    `- [Home](${baseUrl}/): ${profileSummary(content)}`,
    `- [Experience](${baseUrl}/experience): Work history, skills, certifications, languages, and interests.`,
    `- [Projects](${baseUrl}/projects): Selected projects and case studies.`,
    `- [Markdown index](${baseUrl}/index.md): Machine-readable Markdown of the home page.`,
    "",
    "## Profile",
    "",
    `- ${content.profile.name} — ${content.profile.role}`,
    `- [About](${baseUrl}/#about): ${profileSummary(content)}`,
  ];
  if (content.profile.location) {
    lines.push(`- Location: ${content.profile.location}`);
  }
  lines.push("", "## Experience", "");
  if (content.experience.length > 0) {
    for (const item of content.experience) {
      const dates = dateRange(item);
      lines.push(
        `- [${item.title} at ${item.company}](${baseUrl}/experience)${dates ? ` (${dates})` : ""}`,
      );
    }
  } else {
    lines.push(`- [Work history](${baseUrl}/experience): Experience details are being updated.`);
  }
  if (content.education.length > 0) {
    lines.push("", "## Education", "");
    for (const education of content.education) {
      const dates = [education.startDate, education.endDate].filter(Boolean).join(" – ");
      lines.push(
        `- [${education.degree}](${baseUrl}/experience#education), ${education.institution}${dates ? ` (${dates})` : ""}`,
      );
    }
  }
  lines.push("", "## Projects", "");
  if (content.projects.length > 0) {
    for (const project of content.projects) {
      lines.push(`- [${project.title}](${baseUrl}/projects/${project.slug}): ${project.summary}`);
    }
  } else {
    lines.push(`- [Projects](${baseUrl}/projects): Project case studies are being prepared.`);
  }
  lines.push("", "## Contact", "", ...contactLines(content, env));
  lines.push(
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
  );
  return lines.join("\n");
}

/** Complete deterministic Markdown corpus for /llms-full.txt. */
export function llmsFullText(content: SiteContent, env: SiteEnv = process.env): string {
  const baseUrl = siteUrl(env);
  const lines = [
    `# ${SITE_TITLE}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Canonical site: ${baseUrl}`,
    `Source repository: ${GITHUB_URL}`,
    "",
    "## Profile",
    "",
    `- Name: ${content.profile.name}`,
    `- Role: ${content.profile.role}`,
  ];
  if (content.profile.headline) {
    lines.push(`- Headline: ${content.profile.headline}`);
  }
  if (content.profile.summary) {
    lines.push(`- Summary: ${content.profile.summary}`);
  }
  if (content.profile.location) {
    lines.push(`- Location: ${content.profile.location}`);
  }
  if (content.contact.email) {
    lines.push(`- Email: ${content.contact.email}`);
  }
  lines.push(
    "",
    "## About",
    "",
    content.profile.about ??
      content.profile.summary ??
      content.profile.headline ??
      SITE_DESCRIPTION,
    "",
    "## Experience",
    "",
  );
  if (content.experience.length === 0) {
    lines.push("Experience details are being updated.", "");
  } else {
    for (const item of content.experience) {
      lines.push(`### ${item.title} — ${item.company}`, "");
      const dates = dateRange(item);
      if (dates) {
        lines.push(`- Dates: ${dates}`);
      }
      if (item.location) {
        lines.push(`- Location: ${item.location}`);
      }
      lines.push("");
      if (item.summary) {
        lines.push(item.summary, "");
      }
      if (item.highlights) {
        lines.push(item.highlights, "");
      }
    }
  }
  if (content.education.length > 0) {
    lines.push("## Education", "");
    for (const education of content.education) {
      const dates = [education.startDate, education.endDate].filter(Boolean).join(" – ");
      const details = [dates, education.location].filter(Boolean);
      lines.push(
        `- ${education.degree} — ${education.institution}${details.length > 0 ? ` (${details.join(", ")})` : ""}`,
      );
    }
    lines.push("");
  }
  if (content.skills.length > 0) {
    lines.push("## Skills", "");
    for (const skill of content.skills) {
      lines.push(`- ${skill.name}${skill.category ? ` (${skill.category})` : ""}`);
    }
    lines.push("");
  }
  if (content.certifications.length > 0) {
    lines.push("## Certifications", "");
    for (const certification of content.certifications) {
      lines.push(
        `- ${certification.name}${certification.issuer ? ` — ${certification.issuer}` : ""}`,
      );
    }
    lines.push("");
  }
  if (content.languages.length > 0) {
    lines.push("## Languages", "");
    for (const language of content.languages) {
      lines.push(`- ${language.name}${language.proficiency ? ` — ${language.proficiency}` : ""}`);
    }
    lines.push("");
  }
  if (content.interests.length > 0) {
    lines.push("## Interests", "");
    for (const interest of content.interests) {
      lines.push(`- ${interest.name}${interest.description ? ` — ${interest.description}` : ""}`);
    }
    lines.push("");
  }
  lines.push("## Projects", "");
  if (content.projects.length === 0) {
    lines.push("Project case studies are being prepared.", "");
  } else {
    for (const project of content.projects) {
      lines.push(`### ${project.title}`, "", project.summary, "");
      if (project.category) {
        lines.push(`- Category: ${project.category}`);
      }
      if (project.role) {
        lines.push(`- Role: ${project.role}`);
      }
      if (project.technologies) {
        lines.push(`- Technology: ${project.technologies}`);
      }
      if (project.outcome) {
        lines.push(`- Outcome: ${project.outcome}`);
      }
      for (const link of projectLinks(project)) {
        lines.push(`- ${link}`);
      }
      lines.push(`- Case study: ${baseUrl}/projects/${project.slug}`, "");
      if (project.contributions) {
        lines.push("#### Contributions", "", project.contributions, "");
      }
    }
  }
  lines.push("## Contact", "", ...contactLines(content, env), "");
  return lines.join("\n");
}

/** Exported for tests: the canonical home URL used by the LLM outputs. */
export function llmsCanonicalFor(env: SiteEnv = process.env): string {
  return canonicalUrlFor(siteUrl(env), "/");
}

export { markdownPathFor };
