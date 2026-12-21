"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { disableAnalytics, enableAnalytics, trackPageView } from "@/lib/analytics";
import { useAnalyticsConsent } from "@/lib/use-analytics-consent";

export interface SiteAnalyticsProps {
  measurementId: string | null;
  enabled: boolean;
}

/**
 * Loads GA4 only after consent is granted, sends pageviews for the initial page and subsequent
 * client-side route changes, and disables analytics and clears GA cookies when consent is denied.
 */
export function SiteAnalytics({ measurementId, enabled }: SiteAnalyticsProps) {
  const pathname = usePathname();
  const consent = useAnalyticsConsent();

  useEffect(() => {
    if (!enabled || !measurementId) {
      return;
    }
    if (consent === "granted") {
      enableAnalytics(measurementId);
      trackPageView(measurementId);
    } else if (consent === "denied") {
      disableAnalytics(measurementId);
    }
  }, [enabled, measurementId, consent, pathname]);

  return null;
}
