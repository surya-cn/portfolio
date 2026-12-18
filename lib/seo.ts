import { PERSONAL_INFO } from "./content/personal";
import { AWARD, EDUCATION, LANGUAGES, SOCIAL_LINKS } from "./content/personal";
import { EXPERIENCES } from "./content/experience";
import { SKILL_CATEGORIES } from "./content/skills";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "https://www.thelazygeniusxd.com";
  return raw.replace(/\/+$/, "");
}

export function buildPersonJsonLd() {
  const siteUrl = getSiteUrl();
  const currentRole = EXPERIENCES[0];
  const knowsAbout = Array.from(
    new Set(SKILL_CATEGORIES.flatMap((category) => category.skills)),
  );

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${siteUrl}/#person`,
    name: PERSONAL_INFO.name,
    alternateName: "The Lazy Genius XD",
    url: `${siteUrl}/`,
    mainEntityOfPage: `${siteUrl}/`,
    image: `${siteUrl}/opengraph-image`,
    jobTitle: PERSONAL_INFO.title,
    description: PERSONAL_INFO.summary,
    email: `mailto:${PERSONAL_INFO.email}`,
    homeLocation: {
      "@type": "Place",
      name: PERSONAL_INFO.location,
    },
    ...(currentRole
      ? {
          worksFor: {
            "@type": "Organization",
            name: currentRole.company,
          },
        }
      : {}),
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: EDUCATION.institution,
      address: EDUCATION.location,
    },
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      name: EDUCATION.degree,
    },
    award: `${AWARD.title} — ${AWARD.org}`,
    knowsLanguage: LANGUAGES,
    knowsAbout,
    sameAs: SOCIAL_LINKS.map((s) => s.url),
  };
}
