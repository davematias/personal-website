import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { AnalyticsConsent } from "@/components/analytics-consent";
import { SiteAnalytics } from "@/components/site-analytics";
import { SiteFooter } from "@/components/site-footer";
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

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const analytics = resolveAnalyticsConfig(process.env);

  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-background font-sans text-body text-foreground antialiased">
        {children}
        <SiteFooter showCookieSettings={analytics.enabled} />
        <SiteAnalytics measurementId={analytics.measurementId} enabled={analytics.enabled} />
        <AnalyticsConsent enabled={analytics.enabled} />
      </body>
    </html>
  );
}
