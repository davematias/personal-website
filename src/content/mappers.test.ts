import { describe, expect, it } from "vitest";

import {
  ContentModelError,
  SITE_CONTENT_TYPES,
  mapSiteContent,
  type RawSiteContent,
} from "./mappers.ts";
import type { ProvisionlessContentEntry } from "./provisionless-client.ts";

function entry(
  type: string,
  values: ProvisionlessContentEntry["values"],
  id = `${type}-1`,
  updatedAt = "2026-01-01T00:00:00.000Z",
): ProvisionlessContentEntry {
  return {
    id,
    type,
    values,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt,
  };
}

function rawFixture(overrides: Partial<RawSiteContent> = {}): RawSiteContent {
  return {
    profile: [
      entry("profile", {
        name: " David Matias ",
        role: "Software Engineer",
        headline: "Building calm, useful software.",
        summary: "A short summary.",
        about: "A longer about section.",
        location: "Portugal",
        email: "hello@example.com",
        contactNote: "Email is best.",
      }),
    ],
    socialLink: [
      entry("social-link", { label: "GitHub", url: "https://github.com/davematias" }, "social-1"),
      entry(
        "social-link",
        { label: "LinkedIn", url: "https://linkedin.com/in/davematias" },
        "social-2",
      ),
    ],
    experience: [
      entry(
        "experience",
        {
          company: "Older Co",
          title: "Engineer",
          startDate: "2020-01",
          endDate: "2022-06",
          summary: "Built things.",
          highlights: "- One\n- Two",
        },
        "exp-1",
      ),
      entry(
        "experience",
        {
          company: "Current Co",
          title: "Senior Engineer",
          startDate: "2022-07",
          location: "Remote",
        },
        "exp-2",
      ),
    ],
    skill: [
      entry("skill", { name: "Zig", category: "Languages" }, "skill-1"),
      entry("skill", { name: "TypeScript", category: "Languages", featured: true }, "skill-2"),
      entry("skill", { name: "AWS", category: "Cloud" }, "skill-3"),
    ],
    language: [
      entry("language", { name: "Portuguese", proficiency: "Native" }, "lang-1"),
      entry("language", { name: "English", proficiency: "Fluent" }, "lang-2"),
    ],
    interest: [
      entry("interest", { name: "Running" }, "interest-1"),
      entry("interest", { name: "Cooking", description: "Sourdough" }, "interest-2"),
    ],
    education: [
      entry(
        "education",
        {
          institution: "Polytechnic Institute of Leiria",
          degree: "BSc, Computer Engineering",
          startDate: "2006",
          endDate: "2010",
        },
        "edu-1",
      ),
      entry(
        "education",
        {
          institution: "Instituto Superior Técnico, Lisbon",
          degree: "MSc, Information Systems & Computer Engineering",
          startDate: "2010",
          endDate: "2012",
          location: "Lisbon, Portugal",
        },
        "edu-2",
      ),
    ],
    certification: [
      entry(
        "certification",
        {
          name: "Old Cert",
          issuer: "Issuer A",
          issuedDate: "2021-01",
        },
        "cert-1",
      ),
      entry(
        "certification",
        {
          name: "AWS Solutions Architect",
          issuer: "AWS",
          issuedDate: "2024-05",
          credentialUrl: "https://aws.amazon.com/verification",
        },
        "cert-2",
      ),
    ],
    project: [
      entry(
        "project",
        {
          slug: "provisionless",
          title: "Provisionless",
          summary: "A serverless headless CMS.",
          role: "Creator",
          contributions: "API and CLI.",
          technologies: "TypeScript, AWS",
          outcome: "Shipped.",
          category: "Work",
          url: "https://provisionless.dev",
          repoUrl: "https://github.com/davematias/provisionless",
          featured: true,
        },
        "project-1",
      ),
      entry(
        "project",
        {
          slug: "portfolio",
          title: "Personal Website",
          summary: "This site.",
        },
        "project-2",
      ),
    ],
    ...overrides,
  };
}

describe("mapSiteContent", () => {
  it("maps all content collections into the typed model with deterministic ordering", () => {
    const content = mapSiteContent(rawFixture());

    expect(content.profile).toEqual({
      name: "David Matias",
      role: "Software Engineer",
      headline: "Building calm, useful software.",
      summary: "A short summary.",
      about: "A longer about section.",
      location: "Portugal",
    });
    expect(content.contact).toEqual({
      email: "hello@example.com",
      note: "Email is best.",
      links: [
        { label: "GitHub", url: "https://github.com/davematias" },
        { label: "LinkedIn", url: "https://linkedin.com/in/davematias" },
      ],
    });
    expect(content.experience.map((item) => item.company)).toEqual(["Current Co", "Older Co"]);
    expect(content.experience[0]).toMatchObject({ location: "Remote", id: "exp-2" });
    expect(content.experience[1]).toMatchObject({ endDate: "2022-06", highlights: "- One\n- Two" });
    expect(content.skills).toEqual([
      { id: "skill-2", name: "TypeScript", category: "Languages", featured: true },
      { id: "skill-3", name: "AWS", category: "Cloud", featured: false },
      { id: "skill-1", name: "Zig", category: "Languages", featured: false },
    ]);
    expect(content.certifications.map((item) => item.name)).toEqual([
      "AWS Solutions Architect",
      "Old Cert",
    ]);
    expect(content.languages).toEqual([
      { id: "lang-2", name: "English", proficiency: "Fluent" },
      { id: "lang-1", name: "Portuguese", proficiency: "Native" },
    ]);
    expect(content.interests).toEqual([
      { id: "interest-2", name: "Cooking", description: "Sourdough" },
      { id: "interest-1", name: "Running" },
    ]);
    expect(content.education.map((item) => item.degree)).toEqual([
      "MSc, Information Systems & Computer Engineering",
      "BSc, Computer Engineering",
    ]);
    expect(content.projects.map((item) => item.slug)).toEqual(["provisionless", "portfolio"]);
    expect(content.projects[0]).toMatchObject({
      featured: true,
      url: "https://provisionless.dev",
      repoUrl: "https://github.com/davematias/provisionless",
    });
    expect(content.projects[1]).toMatchObject({ featured: false, title: "Personal Website" });
    expect(content.projects[1]).not.toHaveProperty("url");
  });

  it("uses the most recently updated profile entry", () => {
    const raw = rawFixture({
      profile: [
        entry(
          "profile",
          { name: "Old Name", role: "Engineer" },
          "profile-old",
          "2025-01-01T00:00:00.000Z",
        ),
        entry(
          "profile",
          { name: "New Name", role: "Senior Engineer" },
          "profile-new",
          "2026-01-01T00:00:00.000Z",
        ),
      ],
    });

    expect(mapSiteContent(raw).profile.name).toBe("New Name");
  });

  it("orders roles with the same start year by end date to keep reverse chronology", () => {
    const raw = rawFixture({
      experience: [
        entry(
          "experience",
          { company: "Short Co", title: "Engineer", startDate: "2018", endDate: "2018" },
          "short",
        ),
        entry(
          "experience",
          { company: "Long Co", title: "Engineer", startDate: "2018", endDate: "2021" },
          "long",
        ),
      ],
    });
    expect(mapSiteContent(raw).experience.map((item) => item.company)).toEqual([
      "Long Co",
      "Short Co",
    ]);
  });

  it("supports empty optional collections", () => {
    const content = mapSiteContent(
      rawFixture({
        socialLink: [],
        experience: [],
        skill: [],
        certification: [],
        language: [],
        interest: [],
        education: [],
        project: [],
      }),
    );
    expect(content.experience).toEqual([]);
    expect(content.languages).toEqual([]);
    expect(content.interests).toEqual([]);
    expect(content.education).toEqual([]);
    expect(content.projects).toEqual([]);
    expect(content.contact.links).toEqual([]);
  });

  it("throws typed ContentModelError for missing required fields and bad values", () => {
    expect(() =>
      mapSiteContent(
        rawFixture({
          profile: [],
        }),
      ),
    ).toThrow(ContentModelError);

    expect(() =>
      mapSiteContent(
        rawFixture({
          profile: [entry("profile", { name: "Only Name" })],
        }),
      ),
    ).toThrow(/missing required text field "role"/);

    expect(() =>
      mapSiteContent(
        rawFixture({
          profile: [entry("profile", { name: "Name", role: "Role", email: "not-an-email" })],
        }),
      ),
    ).toThrow(/valid email/);

    expect(() =>
      mapSiteContent(
        rawFixture({
          project: [entry("project", { slug: "Bad Slug!", title: "X", summary: "Y" })],
        }),
      ),
    ).toThrow(/field "slug"/);

    expect(() =>
      mapSiteContent(
        rawFixture({
          project: [
            entry("project", { slug: "same", title: "One", summary: "Y" }, "p1"),
            entry("project", { slug: "same", title: "Two", summary: "Y" }, "p2"),
          ],
        }),
      ),
    ).toThrow(/duplicate project slug "same"/);

    expect(() =>
      mapSiteContent(
        rawFixture({
          socialLink: [entry("social-link", { label: "Bad", url: "ftp://example.com" })],
        }),
      ),
    ).toThrow(/must use http or https/);

    expect(() =>
      mapSiteContent(
        rawFixture({
          skill: [entry("skill", { name: "Bad", featured: "yes" })],
        }),
      ),
    ).toThrow(/must be a boolean/);
  });

  it("exposes the Provisionless content-type slugs", () => {
    expect(SITE_CONTENT_TYPES).toEqual({
      profile: "profile",
      experience: "experience",
      skill: "skill",
      certification: "certification",
      language: "language",
      interest: "interest",
      education: "education",
      project: "project",
      socialLink: "social-link",
    });
  });
});
