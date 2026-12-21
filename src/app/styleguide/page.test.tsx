import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import StyleguidePage, { metadata } from "./page";

describe("StyleguidePage", () => {
  it("renders the showcase heading and a button example", () => {
    render(<StyleguidePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Styleguide" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Primary button" })).toBeTruthy();
    expect(screen.getByText("Accessible color contrast")).toBeTruthy();
  });

  it("keeps the styleguide out of search indexes", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
