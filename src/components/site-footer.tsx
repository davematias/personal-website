import { CookieSettingsButton } from "@/components/analytics-consent";
import { Container } from "@/components/ui";
import type { ContactInfo } from "@/content/types";

const PROVISIONLESS_URL = "https://provisionless.dev";
const GITHUB_URL = "https://github.com/davematias/personal-website";

const footerLinkClass =
  "rounded-control text-small text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

const contactLinkClass =
  "rounded-control text-small font-medium text-accent underline underline-offset-4 transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export interface SiteFooterProps {
  showCookieSettings?: boolean;
  contact?: ContactInfo;
}

/** Shared site footer with contact links, platform credit, source link, and analytics preferences. */
export function SiteFooter({ showCookieSettings = false, contact }: SiteFooterProps) {
  const hasContact = Boolean(contact?.email) || (contact?.links.length ?? 0) > 0;

  return (
    <footer className="border-t border-border py-8">
      <Container className="flex flex-col gap-6">
        {hasContact && contact ? (
          <div className="flex flex-col gap-2">
            <p className="text-small font-medium text-foreground">Get in touch</p>
            <ul
              aria-label="Footer contact links"
              className="flex flex-wrap items-center gap-x-5 gap-y-2"
            >
              {contact.email ? (
                <li>
                  <a className={contactLinkClass} href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                </li>
              ) : null}
              {contact.links.map((link) => (
                <li key={`${link.label}-${link.url}`}>
                  <a
                    className={contactLinkClass}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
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
        </div>
      </Container>
    </footer>
  );
}
