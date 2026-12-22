import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SiteContent } from "@/content/types";

import { ExperienceView } from "./experience-view";

const content: SiteContent = {
  profile: { name: "David Matias", role: "Software Engineer" },
  contact: { links: [] },
  experience: [
    {
      id: "exp-old",
      company: "First Co",
      title: "Junior Engineer",
      startDate: "2018-01",
      endDate: "2019-12",
      location: "Remote",
      summary: "Built early features.",
      highlights: "- Shipped thing one\n- Learned thing two",
    },
    {
      id: "exp-new",
      company: "Current Co",
      title: "Senior Engineer",
      startDate: "2023-01",
      summary: "Leading platform work.",
    },
    {
      id: "exp-mid",
      company: "Middle Co",
      title: "Engineer",
      startDate: "2020-01",
      endDate: "2022-12",
    },
  ],
  skills: [
    { id: "s1", name: "TypeScript", featured: true },
    { id: "s2", name: "AWS", featured: false },
  ],
  certifications: [
    {
      id: "c1",
      name: "AWS Solutions Architect",
      issuer: "AWS",
      issuedDate: "2024-05",
      credentialUrl: "https://aws.amazon.com/verification",
    },
  ],
  languages: [
    { id: "l1", name: "Portuguese", proficiency: "Native" },
    { id: "l2", name: "English", proficiency: "Fluent" },
  ],
  interests: [
    { id: "i1", name: "Running" },
    { id: "i2", name: "Cooking", description: "Sourdough" },
  ],
  education: [
    {
      id: "edu-1",
      institution: "Instituto Superior Técnico, Lisbon",
      degree: "MSc, Information Systems & Computer Engineering",
      startDate: "2010",
      endDate: "2012",
      location: "Lisbon, Portugal",
      url: "https://fenix.tecnico.ulisboa.pt/cursos/meic-a",
    },
    {
      id: "edu-2",
      institution: "Polytechnic Institute of Leiria",
      degree: "BSc, Computer Engineering",
      startDate: "2006",
      endDate: "2010",
      location: "Leiria, Portugal",
    },
  ],
  projects: [],
};

describe("ExperienceView", () => {
  it("renders the page heading and work history in reverse chronological order with semantic markup", () => {
    render(<ExperienceView content={content} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Experience" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Work history" })).toBeTruthy();

    const workList = screen
      .getByRole("heading", { level: 2, name: "Work history" })
      .closest("section");
    const items = within(workList as HTMLElement).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(
      items.map((item) => within(item).getByRole("heading", { level: 3 }).textContent),
    ).toEqual(["Senior Engineer", "Engineer", "Junior Engineer"]);
    expect(within(items[0] as HTMLElement).getByText("Current Co")).toBeTruthy();
    expect(within(items[0] as HTMLElement).getByText("2023-01 – Present")).toBeTruthy();
    expect(within(items[1] as HTMLElement).getByText("2020-01 – 2022-12")).toBeTruthy();
    expect(within(items[2] as HTMLElement).getByText("Remote")).toBeTruthy();
    expect(within(items[2] as HTMLElement).getByText("Built early features.")).toBeTruthy();
    expect(
      within(items[2] as HTMLElement).getByText((text) => text.includes("Shipped thing one")),
    ).toBeTruthy();
    expect(items[0]?.querySelector("time")?.getAttribute("dateTime")).toBe("2023-01");
  });

  it("renders skills, certifications, languages, and interests", () => {
    render(<ExperienceView content={content} />);

    expect(screen.getByRole("heading", { level: 2, name: "Skills" })).toBeTruthy();
    expect(screen.getByText("TypeScript")).toBeTruthy();
    expect(screen.getAllByText("AWS").length).toBeGreaterThanOrEqual(1);

    expect(screen.getByRole("heading", { level: 2, name: "Certifications" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "AWS Solutions Architect" })).toBeTruthy();
    expect(screen.getAllByText("AWS").length).toBeGreaterThanOrEqual(1);
    const credential = screen.getByRole("link", {
      name: "View credential: AWS Solutions Architect",
    });
    expect(credential.getAttribute("href")).toBe("https://aws.amazon.com/verification");
    expect(credential.getAttribute("target")).toBe("_blank");
    expect(credential.getAttribute("rel")).toBe("noopener noreferrer");

    expect(screen.getByRole("heading", { level: 2, name: "Languages" })).toBeTruthy();
    expect(screen.getByText("Portuguese")).toBeTruthy();
    expect(screen.getByText(/Native/)).toBeTruthy();

    expect(screen.getByRole("heading", { level: 2, name: "Interests" })).toBeTruthy();
    expect(screen.getByText("Running")).toBeTruthy();
    expect(screen.getByText(/Sourdough/)).toBeTruthy();

    expect(screen.getByRole("heading", { level: 2, name: "Education" })).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "MSc, Information Systems & Computer Engineering",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Instituto Superior Técnico, Lisbon")).toBeTruthy();
    expect(screen.getByText("2010 – 2012")).toBeTruthy();
    const programme = screen.getByRole("link", {
      name: "Programme page: MSc, Information Systems & Computer Engineering",
    });
    expect(programme.getAttribute("href")).toBe("https://fenix.tecnico.ulisboa.pt/cursos/meic-a");
    expect(programme.getAttribute("target")).toBe("_blank");
    expect(programme.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("omits empty optional sections and shows a graceful empty work history state", () => {
    render(
      <ExperienceView
        content={{
          profile: content.profile,
          contact: content.contact,
          experience: [],
          skills: [],
          certifications: [],
          languages: [],
          interests: [],
          education: [],
          projects: [],
        }}
      />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Work history" })).toBeTruthy();
    expect(screen.getByText("Work history is being updated.")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 2, name: "Skills" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: "Certifications" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: "Languages" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: "Interests" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: "Education" })).toBeNull();
  });
});
