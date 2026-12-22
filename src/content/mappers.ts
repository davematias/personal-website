import type { ProvisionlessContentEntry } from "./provisionless-client.ts";
import type {
  Certification,
  ContactInfo,
  Education,
  ExperienceItem,
  Interest,
  Language,
  Profile,
  Project,
  SiteContent,
  Skill,
  SocialLink,
} from "./types.ts";

/** Provisionless content-type slugs backing each site content collection. */
export const SITE_CONTENT_TYPES = {
  profile: "profile",
  experience: "experience",
  skill: "skill",
  certification: "certification",
  language: "language",
  interest: "interest",
  education: "education",
  project: "project",
  socialLink: "social-link",
} as const;

export type SiteContentCollection = keyof typeof SITE_CONTENT_TYPES;

export type RawSiteContent = Record<SiteContentCollection, ProvisionlessContentEntry[]>;

export class ContentModelError extends Error {
  readonly contentType: string;
  readonly field?: string;
  readonly entryId?: string;

  constructor(
    contentType: string,
    message: string,
    options: { field?: string; entryId?: string; cause?: unknown } = {},
  ) {
    super(
      `Invalid ${contentType} content: ${message}`,
      options.cause === undefined ? undefined : { cause: options.cause },
    );
    this.name = "ContentModelError";
    this.contentType = contentType;
    this.field = options.field;
    this.entryId = options.entryId;
  }
}

function entryLabel(entry: ProvisionlessContentEntry): { entryId: string } {
  return { entryId: entry.id };
}

function requiredString(
  contentType: string,
  entry: ProvisionlessContentEntry,
  field: string,
): string {
  const value = entry.values[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new ContentModelError(contentType, `missing required text field "${field}"`, {
      ...entryLabel(entry),
      field,
    });
  }
  return value.trim();
}

function optionalString(
  contentType: string,
  entry: ProvisionlessContentEntry,
  field: string,
): string | undefined {
  const value = entry.values[field];
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new ContentModelError(contentType, `field "${field}" must be text`, {
      ...entryLabel(entry),
      field,
    });
  }
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function booleanField(
  contentType: string,
  entry: ProvisionlessContentEntry,
  field: string,
): boolean {
  const value = entry.values[field];
  if (value === undefined) {
    return false;
  }
  if (typeof value !== "boolean") {
    throw new ContentModelError(contentType, `field "${field}" must be a boolean`, {
      ...entryLabel(entry),
      field,
    });
  }
  return value;
}

function httpUrl(
  contentType: string,
  entry: ProvisionlessContentEntry,
  field: string,
  required: boolean,
): string | undefined {
  const raw = required
    ? requiredString(contentType, entry, field)
    : optionalString(contentType, entry, field);
  if (raw === undefined) {
    return undefined;
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch (error) {
    throw new ContentModelError(contentType, `field "${field}" must be an absolute URL`, {
      ...entryLabel(entry),
      field,
      cause: error,
    });
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ContentModelError(contentType, `field "${field}" must use http or https`, {
      ...entryLabel(entry),
      field,
    });
  }
  return raw;
}

function latestEntry(
  contentType: string,
  entries: ProvisionlessContentEntry[],
): ProvisionlessContentEntry {
  const found = entries
    .slice()
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0];
  if (!found) {
    throw new ContentModelError(contentType, "at least one entry is required");
  }
  return found;
}

function profileEntry(entries: ProvisionlessContentEntry[]): ProvisionlessContentEntry {
  return latestEntry(SITE_CONTENT_TYPES.profile, entries);
}

export function mapProfile(entries: ProvisionlessContentEntry[]): Profile {
  const contentType = SITE_CONTENT_TYPES.profile;
  const entry = profileEntry(entries);
  return {
    name: requiredString(contentType, entry, "name"),
    role: requiredString(contentType, entry, "role"),
    ...definedOnly({
      headline: optionalString(contentType, entry, "headline"),
      summary: optionalString(contentType, entry, "summary"),
      about: optionalString(contentType, entry, "about"),
      location: optionalString(contentType, entry, "location"),
    }),
  };
}

export function mapContact(
  profileEntries: ProvisionlessContentEntry[],
  socialLinkEntries: ProvisionlessContentEntry[],
): ContactInfo {
  const contentType = SITE_CONTENT_TYPES.profile;
  const entry = profileEntry(profileEntries);
  const email = optionalString(contentType, entry, "email");
  if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ContentModelError(contentType, 'field "email" must be a valid email address', {
      ...entryLabel(entry),
      field: "email",
    });
  }
  const links: SocialLink[] = socialLinkEntries.map((socialEntry) => ({
    label: requiredString(SITE_CONTENT_TYPES.socialLink, socialEntry, "label"),
    url: httpUrl(SITE_CONTENT_TYPES.socialLink, socialEntry, "url", true) as string,
  }));
  return {
    ...definedOnly({
      email,
      note: optionalString(contentType, entry, "contactNote"),
    }),
    links,
  };
}

export function mapExperience(entries: ProvisionlessContentEntry[]): ExperienceItem[] {
  const contentType = SITE_CONTENT_TYPES.experience;
  return entries
    .map((entry) => ({
      id: entry.id,
      company: requiredString(contentType, entry, "company"),
      title: requiredString(contentType, entry, "title"),
      ...definedOnly({
        startDate: optionalString(contentType, entry, "startDate"),
        endDate: optionalString(contentType, entry, "endDate"),
        location: optionalString(contentType, entry, "location"),
        summary: optionalString(contentType, entry, "summary"),
        highlights: optionalString(contentType, entry, "highlights"),
      }),
    }))
    .sort((left, right) => {
      const startOrder = (right.startDate ?? "").localeCompare(left.startDate ?? "");
      if (startOrder !== 0) {
        return startOrder;
      }
      const endOrder = (right.endDate ?? "9999").localeCompare(left.endDate ?? "9999");
      return endOrder !== 0 ? endOrder : left.title.localeCompare(right.title);
    });
}

export function mapSkills(entries: ProvisionlessContentEntry[]): Skill[] {
  const contentType = SITE_CONTENT_TYPES.skill;
  return entries
    .map((entry) => ({
      id: entry.id,
      name: requiredString(contentType, entry, "name"),
      ...definedOnly({ category: optionalString(contentType, entry, "category") }),
      featured: booleanField(contentType, entry, "featured"),
    }))
    .sort((left, right) => {
      if (left.featured !== right.featured) {
        return left.featured ? -1 : 1;
      }
      const categoryOrder = (left.category ?? "").localeCompare(right.category ?? "");
      return categoryOrder !== 0 ? categoryOrder : left.name.localeCompare(right.name);
    });
}

export function mapCertifications(entries: ProvisionlessContentEntry[]): Certification[] {
  const contentType = SITE_CONTENT_TYPES.certification;
  return entries
    .map((entry) => ({
      id: entry.id,
      name: requiredString(contentType, entry, "name"),
      ...definedOnly({
        issuer: optionalString(contentType, entry, "issuer"),
        issuedDate: optionalString(contentType, entry, "issuedDate"),
        credentialUrl: httpUrl(contentType, entry, "credentialUrl", false),
      }),
    }))
    .sort((left, right) => {
      const dateOrder = (right.issuedDate ?? "").localeCompare(left.issuedDate ?? "");
      return dateOrder !== 0 ? dateOrder : left.name.localeCompare(right.name);
    });
}

export function mapLanguages(entries: ProvisionlessContentEntry[]): Language[] {
  const contentType = SITE_CONTENT_TYPES.language;
  return entries
    .map((entry) => ({
      id: entry.id,
      name: requiredString(contentType, entry, "name"),
      ...definedOnly({ proficiency: optionalString(contentType, entry, "proficiency") }),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function mapInterests(entries: ProvisionlessContentEntry[]): Interest[] {
  const contentType = SITE_CONTENT_TYPES.interest;
  return entries
    .map((entry) => ({
      id: entry.id,
      name: requiredString(contentType, entry, "name"),
      ...definedOnly({ description: optionalString(contentType, entry, "description") }),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function mapEducation(entries: ProvisionlessContentEntry[]): Education[] {
  const contentType = SITE_CONTENT_TYPES.education;
  return entries
    .map((entry) => ({
      id: entry.id,
      institution: requiredString(contentType, entry, "institution"),
      degree: requiredString(contentType, entry, "degree"),
      ...definedOnly({
        startDate: optionalString(contentType, entry, "startDate"),
        endDate: optionalString(contentType, entry, "endDate"),
        location: optionalString(contentType, entry, "location"),
        description: optionalString(contentType, entry, "description"),
        url: httpUrl(contentType, entry, "url", false),
      }),
    }))
    .sort((left, right) => {
      const endOrder = (right.endDate ?? "").localeCompare(left.endDate ?? "");
      return endOrder !== 0 ? endOrder : right.degree.localeCompare(left.degree);
    });
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function mapProjects(entries: ProvisionlessContentEntry[]): Project[] {
  const contentType = SITE_CONTENT_TYPES.project;
  const seenSlugs = new Set<string>();
  return entries
    .map((entry) => {
      const slug = requiredString(contentType, entry, "slug");
      if (!SLUG_PATTERN.test(slug)) {
        throw new ContentModelError(
          contentType,
          'field "slug" must be lowercase letters, numbers, and single hyphens',
          { ...entryLabel(entry), field: "slug" },
        );
      }
      if (seenSlugs.has(slug)) {
        throw new ContentModelError(contentType, `duplicate project slug "${slug}"`, {
          ...entryLabel(entry),
          field: "slug",
        });
      }
      seenSlugs.add(slug);
      return {
        id: entry.id,
        slug,
        title: requiredString(contentType, entry, "title"),
        summary: requiredString(contentType, entry, "summary"),
        ...definedOnly({
          role: optionalString(contentType, entry, "role"),
          contributions: optionalString(contentType, entry, "contributions"),
          technologies: optionalString(contentType, entry, "technologies"),
          outcome: optionalString(contentType, entry, "outcome"),
          category: optionalString(contentType, entry, "category"),
          url: httpUrl(contentType, entry, "url", false),
          repoUrl: httpUrl(contentType, entry, "repoUrl", false),
        }),
        featured: booleanField(contentType, entry, "featured"),
      };
    })
    .sort((left, right) => {
      if (left.featured !== right.featured) {
        return left.featured ? -1 : 1;
      }
      return left.title.localeCompare(right.title);
    });
}

export function mapSiteContent(raw: RawSiteContent): SiteContent {
  return {
    profile: mapProfile(raw.profile),
    contact: mapContact(raw.profile, raw.socialLink),
    experience: mapExperience(raw.experience),
    skills: mapSkills(raw.skill),
    certifications: mapCertifications(raw.certification),
    languages: mapLanguages(raw.language),
    interests: mapInterests(raw.interest),
    education: mapEducation(raw.education),
    projects: mapProjects(raw.project),
  };
}

function definedOnly<T extends Record<string, string | undefined>>(values: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}
