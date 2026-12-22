import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ANALYTICS_OPEN_PREFERENCES_EVENT } from "@/lib/analytics";

import { SiteFooter } from "./site-footer";

describe("SiteFooter", () => {
  it("renders external links to Provisionless and the GitHub repository safely", () => {
    render(<SiteFooter />);

    const provisionless = screen.getByRole("link", { name: "Powered by Provisionless" });
    expect(provisionless.getAttribute("href")).toBe("https://provisionless.dev");
    expect(provisionless.getAttribute("target")).toBe("_blank");
    expect(provisionless.getAttribute("rel")).toBe("noopener noreferrer");

    const github = screen.getByRole("link", { name: "GitHub repository" });
    expect(github.getAttribute("href")).toBe("https://github.com/davematias/personal-website");
    expect(github.getAttribute("target")).toBe("_blank");
    expect(github.getAttribute("rel")).toBe("noopener noreferrer");

    expect(screen.queryByRole("button", { name: "Cookie settings" })).toBeNull();
  });

  it("shows Cookie settings when analytics is enabled and opens preferences on click", () => {
    let opened = 0;
    const onOpen = () => {
      opened += 1;
    };
    window.addEventListener(ANALYTICS_OPEN_PREFERENCES_EVENT, onOpen);
    try {
      render(<SiteFooter showCookieSettings />);
      const button = screen.getByRole("button", { name: "Cookie settings" });
      fireEvent.click(button);
      expect(opened).toBe(1);
    } finally {
      window.removeEventListener(ANALYTICS_OPEN_PREFERENCES_EVENT, onOpen);
    }
  });

  it("renders footer contact email and safe social links from the content model", () => {
    render(
      <SiteFooter
        contact={{
          email: "hello@example.com",
          links: [
            { label: "GitHub", url: "https://github.com/davematias" },
            { label: "LinkedIn", url: "https://linkedin.com/in/davematias" },
          ],
        }}
      />,
    );

    expect(screen.getByText("Get in touch")).toBeTruthy();
    const email = screen.getByRole("link", { name: "hello@example.com" });
    expect(email.getAttribute("href")).toBe("mailto:hello@example.com");

    const list = screen.getByRole("list", { name: "Footer contact links" });
    const external = within(list)
      .getAllByRole("link")
      .filter((link) => link.textContent !== "hello@example.com");
    expect(external.map((link) => link.textContent)).toEqual(["GitHub", "LinkedIn"]);
    for (const link of external) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("omits the contact block cleanly when optional contact details are missing", () => {
    render(<SiteFooter contact={{ links: [] }} />);

    expect(screen.queryByText("Get in touch")).toBeNull();
    expect(screen.queryByRole("list", { name: "Footer contact links" })).toBeNull();
    expect(screen.getByRole("link", { name: "Powered by Provisionless" })).toBeTruthy();
    expect(screen.queryByRole("form")).toBeNull();
  });
});
