import type { Metadata, Viewport } from "next";

export const SITE_NAME = "David Matias";
export const SITE_SHORT_NAME = "David Matias";
export const SITE_TITLE = "David Matias — Software Engineer";
export const SITE_DESCRIPTION = "Personal portfolio website for David Matias, a software engineer.";

// Keep these values in sync with the semantic tokens in src/app/globals.css.
export const SITE_THEME_COLOR = "#1d4ed8";
export const SITE_BACKGROUND_COLOR = "#fafaf9";

export const siteMetadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
};

export const siteViewport: Viewport = {
  themeColor: SITE_THEME_COLOR,
};
