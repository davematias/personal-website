import { describe, expect, it } from "vitest";

import manifest from "./manifest";

describe("web app manifest", () => {
  it("exposes app identity, standalone display, theme colors, and icon set", () => {
    const result = manifest();

    expect(result).toMatchObject({
      name: "David Matias — Personal Website",
      short_name: "David Matias",
      description: "Personal portfolio website for David Matias, a software engineer.",
      start_url: "/",
      display: "standalone",
      theme_color: "#1d4ed8",
      background_color: "#fafaf9",
    });
    expect(result.icons).toEqual([
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ]);
  });
});
