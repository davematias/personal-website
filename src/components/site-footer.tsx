import { CookieSettingsButton } from "@/components/analytics-consent";
import { Container } from "@/components/ui";

const PROVISIONLESS_URL = "https://provisionless.dev";
const GITHUB_URL = "https://github.com/davematias/personal-website";

const footerLinkClass =
  "rounded-control text-small text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export interface SiteFooterProps {
  showCookieSettings?: boolean;
}

/** Shared site footer with platform credit, source link, and analytics preferences control. */
export function SiteFooter({ showCookieSettings = false }: SiteFooterProps) {
  return (
    <footer className="border-t border-border py-8">
      <Container className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a
            className={footerLinkClass}
            href={PROVISIONLESS_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Powered by Provisionless
          </a>
          <a
            className={footerLinkClass}
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub repository
          </a>
        </nav>
        <CookieSettingsButton enabled={showCookieSettings} />
      </Container>
    </footer>
  );
}
