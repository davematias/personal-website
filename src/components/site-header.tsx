import { Container } from "@/components/ui";

const NAV_LINKS = [
  { label: "About", href: "/#about" },
  { label: "Experience", href: "/experience" },
  { label: "Projects", href: "/projects" },
  { label: "Contact", href: "/#contact" },
] as const;

const linkClass =
  "rounded-control text-small font-medium text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

/** Semantic site header with primary navigation and a CSS-only mobile menu. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm supports-[backdrop-filter]:bg-background/80">
      <Container className="flex h-16 items-center justify-between gap-4">
        <a
          href="/"
          className="rounded-control text-body font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          David Matias
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.href} className={linkClass} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <details className="relative sm:hidden">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-control border border-border bg-surface px-3 py-1.5 text-small font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
            Menu
          </summary>
          <nav
            aria-label="Mobile"
            className="absolute right-0 top-11 z-50 flex w-56 flex-col gap-1 rounded-card border border-border bg-surface p-2 shadow-card-hover"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                className="rounded-control px-3 py-2 text-small font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
                href={link.href}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </details>
      </Container>
    </header>
  );
}
