"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui";
import { ANALYTICS_OPEN_PREFERENCES_EVENT } from "@/lib/analytics";
import { updateAnalyticsConsent, useAnalyticsConsent } from "@/lib/use-analytics-consent";

export interface AnalyticsConsentProps {
  enabled: boolean;
}

/**
 * First-visit analytics consent banner. Nothing is rendered when analytics is disabled, and the
 * banner reappears when the footer's Cookie settings button requests it.
 */
export function AnalyticsConsent({ enabled }: AnalyticsConsentProps) {
  const consent = useAnalyticsConsent();
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const onOpen = () => setRequested(true);
    window.addEventListener(ANALYTICS_OPEN_PREFERENCES_EVENT, onOpen);
    return () => {
      window.removeEventListener(ANALYTICS_OPEN_PREFERENCES_EVENT, onOpen);
    };
  }, [enabled]);

  if (!enabled || (!requested && consent !== null)) {
    return null;
  }

  const choose = (choice: "granted" | "denied") => {
    updateAnalyticsConsent(choice);
    setRequested(false);
  };

  return (
    <aside
      aria-label="Analytics cookie consent"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-3xl rounded-card border border-border bg-surface p-4 text-small text-foreground shadow-card-hover"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-semibold">Analytics cookies</h2>
          <p className="text-muted">
            I use Google Analytics cookies to understand how people use this site. Analytics only
            runs if you accept, and you can change your choice later.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => choose("denied")}>
            Reject analytics
          </Button>
          <Button type="button" size="sm" onClick={() => choose("granted")}>
            Accept analytics
          </Button>
        </div>
      </div>
    </aside>
  );
}

/** Footer control that reopens the analytics consent choices at any time. */
export function CookieSettingsButton({ enabled }: { enabled: boolean }) {
  if (!enabled) {
    return null;
  }
  return (
    <button
      type="button"
      className="rounded-control text-small text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
      onClick={() => window.dispatchEvent(new Event(ANALYTICS_OPEN_PREFERENCES_EVENT))}
    >
      Cookie settings
    </button>
  );
}
