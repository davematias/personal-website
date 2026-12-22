import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ExperienceItem, Project, Profile, SocialLink } from "@/content/types";

import { AboutSummary } from "./about-summary";
import { ContactSection } from "./contact-section";
import { ExperienceHighlights } from "./experience-highlights";
import { FeaturedProjects } from "./featured-projects";
import { HomeHero } from "./home-hero";

const profile: Profile = {
  name: "David Matias",
  role: "Software Engineer",
  headline: "Building calm, useful software.",
  summary: "A short bio.",
  about: "A longer about section.",
  location: "Lisbon, Portugal",
};

const socialLinks: SocialLink[] = [
  { label: "GitHub", url: "https://github.com/davematias" },
  { label: "LinkedIn", url: "https://linkedin.com/in/davematias" },
];

const experience: ExperienceItem[] = [
  {
    id: "exp-1",
    title: "Senior Engineer",
    company: "Current Co",
    startDate: "2023-01",
  },
  {
    id: "exp-2",
    title: "Engineer",
    company: "Previous Co",
    startDate: "2020-01",
    endDate: "2022-12",
  },
  {
    id: "exp-3",
    title: "Junior Engineer",
    company: "First Co",
    startDate: "2018-01",
    endDate: "2019-12",
  },
  {
    id: "exp-4",
    title: "Intern",
    company: "Old Co",
    startDate: "2017-06",
    endDate: "2017-12",
  },
];

const projects: Project[] = [
  {
    id: "p1",
    slug: "alpha",
    title: "Alpha Project",
    summary: "First featured project.",
    featured: true,
    category: "Work",
  },
  {
    id: "p2",
    slug: "beta",
    title: "Beta Project",
    summary: "Second featured project.",
    featured: true,
  },
  {
    id: "p3",
    slug: "gamma",
    title: "Gamma Project",
    summary: "Regular project.",
    featured: false,
  },
  {
    id: "p4",
    slug: "delta",
    title: "Delta Project",
    summary: "Another regular project.",
    featured: false,
  },
];

describe("HomeHero", () => {
  it("renders name as the single h1, role, bio, location, actions, and safe social links", () => {
    render(<HomeHero profile={profile} socialLinks={socialLinks} />);

    expect(screen.getByRole("heading", { level: 1, name: "David Matias" })).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("Software Engineer")).toBeTruthy();
    expect(screen.getByText("A short bio.")).toBeTruthy();
    expect(screen.getByText("Lisbon, Portugal")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View projects" }).getAttribute("href")).toBe(
      "#projects",
    );
    expect(screen.getByRole("link", { name: "Get in touch" }).getAttribute("href")).toBe(
      "#contact",
    );
    const github = screen.getByRole("link", { name: "GitHub" });
    expect(github.getAttribute("href")).toBe("https://github.com/davematias");
    expect(github.getAttribute("target")).toBe("_blank");
    expect(github.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("falls back to the headline when no summary is present and omits empty social lists", () => {
    render(
      <HomeHero
        profile={{ name: "David Matias", role: "Engineer", headline: "Headline bio." }}
        socialLinks={[]}
      />,
    );

    expect(screen.getByText("Headline bio.")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Social links" })).toBeNull();
  });
});

describe("AboutSummary", () => {
  it("renders the about section with a semantic heading and prose", () => {
    render(<AboutSummary profile={profile} />);

    expect(screen.getByRole("heading", { level: 2, name: "About" })).toBeTruthy();
    expect(screen.getByText("A longer about section.")).toBeTruthy();
  });
});

describe("ExperienceHighlights", () => {
  it("shows at most three roles in order with dates and links to the full page", () => {
    render(<ExperienceHighlights experience={experience} />);

    expect(screen.getByRole("heading", { level: 2, name: "Experience" })).toBeTruthy();
    expect(screen.getByText("Senior Engineer")).toBeTruthy();
    expect(screen.getByText("Engineer")).toBeTruthy();
    expect(screen.getByText("Junior Engineer")).toBeTruthy();
    expect(screen.queryByText("Intern")).toBeNull();
    expect(screen.getByText("2023-01 – Present")).toBeTruthy();
    expect(screen.getByText("2020-01 – 2022-12")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View full experience" }).getAttribute("href")).toBe(
      "/experience",
    );
  });

  it("renders a graceful empty state", () => {
    render(<ExperienceHighlights experience={[]} />);

    expect(screen.getByText("Experience details are being updated.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View full experience" })).toBeTruthy();
  });
});

describe("FeaturedProjects", () => {
  it("prioritizes featured projects, limits to three, and links to case studies and index", () => {
    render(<FeaturedProjects projects={projects} />);

    expect(screen.getByRole("heading", { level: 2, name: "Featured projects" })).toBeTruthy();
    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(["Alpha Project", "Beta Project", "Gamma Project"]);
    expect(screen.queryByText("Delta Project")).toBeNull();
    expect(screen.getByRole("link", { name: "Alpha Project" }).getAttribute("href")).toBe(
      "/projects/alpha",
    );
    expect(
      screen.getByRole("link", { name: "Read case study: Beta Project" }).getAttribute("href"),
    ).toBe("/projects/beta");
    expect(screen.getByRole("link", { name: "View all projects" }).getAttribute("href")).toBe(
      "/projects",
    );
  });

  it("renders a graceful empty state", () => {
    render(<FeaturedProjects projects={[]} />);

    expect(screen.getByText("Project case studies are being prepared.")).toBeTruthy();
    const projectsLink = screen.getByRole("link", { name: "View all projects" });
    expect(projectsLink.getAttribute("href")).toBe("/projects");
  });
});

describe("ContactSection", () => {
  it("renders email, note, and safe external profile links", () => {
    render(
      <ContactSection
        contact={{ email: "hello@example.com", note: "Email is best.", links: socialLinks }}
      />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Contact" })).toBeTruthy();
    expect(screen.getByText("Email is best.")).toBeTruthy();
    const email = screen.getByRole("link", { name: "hello@example.com" });
    expect(email.getAttribute("href")).toBe("mailto:hello@example.com");

    const list = screen.getByRole("list", { name: "Contact profiles" });
    const links = within(list).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["GitHub", "LinkedIn"]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("renders a graceful empty state when contact details are missing", () => {
    render(<ContactSection contact={{ links: [] }} />);

    expect(screen.getByText("Contact details are being updated.")).toBeTruthy();
  });
});
