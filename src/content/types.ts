/** Single typed content model for every page and component in the personal website. */

export interface SocialLink {
  label: string;
  url: string;
}

export interface Profile {
  name: string;
  role: string;
  headline?: string;
  summary?: string;
  about?: string;
  location?: string;
}

export interface ContactInfo {
  email?: string;
  note?: string;
  links: SocialLink[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  title: string;
  startDate?: string;
  /** Omitted for the current role. */
  endDate?: string;
  location?: string;
  summary?: string;
  highlights?: string;
}

export interface Skill {
  id: string;
  name: string;
  category?: string;
  featured: boolean;
}

export interface Certification {
  id: string;
  name: string;
  issuer?: string;
  issuedDate?: string;
  credentialUrl?: string;
}

export interface Language {
  id: string;
  name: string;
  proficiency?: string;
}

export interface Interest {
  id: string;
  name: string;
  description?: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  description?: string;
  url?: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  summary: string;
  role?: string;
  contributions?: string;
  technologies?: string;
  outcome?: string;
  category?: string;
  url?: string;
  repoUrl?: string;
  featured: boolean;
}

export interface SiteContent {
  profile: Profile;
  contact: ContactInfo;
  experience: ExperienceItem[];
  skills: Skill[];
  certifications: Certification[];
  languages: Language[];
  interests: Interest[];
  education: Education[];
  projects: Project[];
}
