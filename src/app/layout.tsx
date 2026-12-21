import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { AnalyticsConsent, CookieSettingsButton } from "@/components/analytics-consent";
import { SiteAnalytics } from "@/components/site-analytics";
import { Container } from "@/components/ui";
import { resolveAnalyticsConfig } from "@/lib/analytics";
import { siteMetadata, siteViewport } from "@/lib/site";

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

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = siteViewport;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const analytics = resolveAnalyticsConfig(process.env);

  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-background font-sans text-body text-foreground antialiased">
        {children}
        {analytics.enabled ? (
          <footer className="border-t border-border py-6">
            <Container className="flex justify-end">
              <CookieSettingsButton enabled />
            </Container>
          </footer>
        ) : null}
        <SiteAnalytics measurementId={analytics.measurementId} enabled={analytics.enabled} />
        <AnalyticsConsent enabled={analytics.enabled} />
      </body>
    </html>
  );
}
