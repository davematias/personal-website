import { Badge, ButtonLink, Heading, Section } from "@/components/ui";
import type { Profile, SocialLink } from "@/content/types";
import { SITE_DESCRIPTION } from "@/lib/site";

export interface HomeHeroProps {
  profile: Profile;
  socialLinks: SocialLink[];
}

const linkClass =
  "rounded-control text-small font-medium text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export function HomeHero({ profile, socialLinks }: HomeHeroProps) {
  const bio = profile.summary ?? profile.headline ?? SITE_DESCRIPTION;

  return (
    <Section id="hero" className="border-t-0">
      <div className="max-w-narrow">
        <Badge>Portfolio</Badge>
        <Heading as="h1" className="mt-4">
          {profile.name}
        </Heading>
        <p className="mt-3 text-subheading text-muted">{profile.role}</p>
        <p className="mt-4 text-lead text-muted">{bio}</p>
        {profile.location ? <p className="mt-2 text-small text-muted">{profile.location}</p> : null}

        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="#projects">View projects</ButtonLink>
          <ButtonLink href="#contact" variant="secondary">
            Get in touch
          </ButtonLink>
        </div>

        {socialLinks.length > 0 ? (
          <ul aria-label="Social links" className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
            {socialLinks.map((link) => (
              <li key={`${link.label}-${link.url}`}>
                <a className={linkClass} href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Section>
  );
}
