import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  it("renders the brand link and semantic primary navigation", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.getByRole("link", { name: "David Matias" }).getAttribute("href")).toBe("/");
    const primary = screen.getByRole("navigation", { name: "Primary" });
    const links = within(primary).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["About", "/#about"],
      ["Experience", "/experience"],
      ["Projects", "/projects"],
      ["Contact", "/#contact"],
    ]);
  });

  it("provides an accessible CSS-only mobile menu with the same destinations", () => {
    render(<SiteHeader />);

    const summary = screen.getByText("Menu");
    expect(summary.tagName).toBe("SUMMARY");
    const mobile = screen.getByRole("navigation", { name: "Mobile" });
    const links = within(mobile).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["About", "/#about"],
      ["Experience", "/experience"],
      ["Projects", "/projects"],
      ["Contact", "/#contact"],
    ]);
  });
});
