import { Card, Section } from "@/components/ui";
import type { ContactInfo } from "@/content/types";

export interface ContactSectionProps {
  contact: ContactInfo;
}

const linkClass =
  "rounded-control text-body font-medium text-accent underline underline-offset-4 transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export function ContactSection({ contact }: ContactSectionProps) {
  const hasDetails = Boolean(contact.email) || contact.links.length > 0 || Boolean(contact.note);

  return (
    <Section
      id="contact"
      title="Contact"
      description="Get in touch by email or find me on these profiles."
    >
      <Card className="max-w-narrow">
        {contact.note ? <p className="text-muted">{contact.note}</p> : null}
        {contact.email ? (
          <p className={contact.note ? "mt-4" : undefined}>
            <a className={linkClass} href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
          </p>
        ) : null}
        {contact.links.length > 0 ? (
          <ul
            aria-label="Contact profiles"
            className={
              contact.email || contact.note
                ? "mt-4 flex flex-wrap gap-x-5 gap-y-2"
                : "flex flex-wrap gap-x-5 gap-y-2"
            }
          >
            {contact.links.map((link) => (
              <li key={`${link.label}-${link.url}`}>
                <a
                  className="rounded-control text-body font-medium text-accent underline underline-offset-4 transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {!hasDetails ? <p className="text-muted">Contact details are being updated.</p> : null}
      </Card>
    </Section>
  );
}
