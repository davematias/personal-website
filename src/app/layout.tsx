import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { AnalyticsConsent } from "@/components/analytics-consent";
import { SiteAnalytics } from "@/components/site-analytics";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSiteContent } from "@/content/site-content";
import { resolveAnalyticsConfig } from "@/lib/analytics";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, siteViewport } from "@/lib/site";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

// Keep robots directives out of the root layout so Next.js can mark 404 responses noindex.
export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = siteViewport;

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const analytics = resolveAnalyticsConfig(process.env);
  const content = await getSiteContent();

  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-background font-sans text-body text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-accent focus:px-4 focus:py-2 focus:text-small focus:font-medium focus:text-accent-foreground focus:outline-2 focus:outline-offset-2 focus:outline-focus"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
        <SiteFooter showCookieSettings={analytics.enabled} contact={content.contact} />
        <SiteAnalytics measurementId={analytics.measurementId} enabled={analytics.enabled} />
        <AnalyticsConsent enabled={analytics.enabled} />
      </body>
    </html>
  );
}
