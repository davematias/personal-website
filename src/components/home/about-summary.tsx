import { Prose, Section } from "@/components/ui";
import type { Profile } from "@/content/types";
import { SITE_DESCRIPTION } from "@/lib/site";

export interface AboutSummaryProps {
  profile: Profile;
}

export function AboutSummary({ profile }: AboutSummaryProps) {
  const about = profile.about ?? profile.summary ?? profile.headline ?? SITE_DESCRIPTION;

  return (
    <Section id="about" title="About">
      <Prose className="max-w-narrow">
        <p>{about}</p>
      </Prose>
    </Section>
  );
}
