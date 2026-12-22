import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { homeMetadata } from "./seo.ts";
import { SITE_BACKGROUND_COLOR, SITE_THEME_COLOR, siteViewport } from "./site.ts";

const ROOT = process.cwd();

function readPngSize(path: string): { width: number; height: number } {
  const buffer = readFileSync(join(ROOT, path));
  expect(buffer.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  );
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

describe("site theme constants", () => {
  it("match the Tailwind design tokens in globals.css", () => {
    const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
    expect(css).toContain(`--color-accent: ${SITE_THEME_COLOR};`);
    expect(css).toContain(`--color-background: ${SITE_BACKGROUND_COLOR};`);
  });

  it("wire the manifest and theme color through root metadata/viewport", () => {
    const metadata = homeMetadata({
      NODE_ENV: "production",
      NEXT_PUBLIC_SITE_URL: "https://example.com",
    });
    expect(metadata).toMatchObject({
      title: "David Matias — Software Engineer",
      applicationName: "David Matias",
      manifest: "/manifest.webmanifest",
    });
    expect(siteViewport.themeColor).toBe(SITE_THEME_COLOR);
  });
});

describe("icon assets", () => {
  it("provides a multi-size ICO favicon with 16, 32, and 48 pixel PNG entries", () => {
    const buffer = readFileSync(join(ROOT, "src/app/favicon.ico"));
    expect(buffer.readUInt16LE(0)).toBe(0);
    expect(buffer.readUInt16LE(2)).toBe(1);
    expect(buffer.readUInt16LE(4)).toBe(3);
    const sizes = [0, 1, 2].map((index) => buffer.readUInt8(6 + index * 16));
    expect(sizes).toEqual([16, 32, 48]);
    for (let index = 0; index < 3; index += 1) {
      const length = buffer.readUInt32LE(6 + index * 16 + 8);
      const offset = buffer.readUInt32LE(6 + index * 16 + 12);
      expect(length).toBeGreaterThan(0);
      expect(buffer.subarray(offset, offset + 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    }
  });

  it("provides expected PNG icon dimensions for apple and manifest icons", () => {
    expect(readPngSize("src/app/apple-icon.png")).toEqual({ width: 180, height: 180 });
    expect(readPngSize("public/icons/icon-192.png")).toEqual({ width: 192, height: 192 });
    expect(readPngSize("public/icons/icon-512.png")).toEqual({ width: 512, height: 512 });
    expect(readPngSize("public/icons/icon-maskable-512.png")).toEqual({
      width: 512,
      height: 512,
    });
    expect(readPngSize("public/social-preview.png")).toEqual({ width: 1200, height: 630 });
  });

  it("provides the scalable SVG icon with the design-system accent and accessible title", () => {
    const svg = readFileSync(join(ROOT, "src/app/icon.svg"), "utf8");
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).toContain('fill="#1d4ed8"');
    expect(svg).toContain("<title>David Matias</title>");
  });

  it("keeps every manifest icon file present", () => {
    for (const asset of [
      "public/icons/icon-192.png",
      "public/icons/icon-512.png",
      "public/icons/icon-maskable-512.png",
    ]) {
      expect(existsSync(join(ROOT, asset))).toBe(true);
    }
  });
});
