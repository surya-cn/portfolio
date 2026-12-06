import AboutHero from "@/components/about/AboutHero";
import Timeline from "@/components/about/Timeline";
import InterestsGrid from "@/components/about/InterestsGrid";

import { Metadata } from "next";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "About | Surya CN — The Lazy Genius XD",
  description: "Learn more about Surya CN (The Lazy Genius XD), a Senior QA Engineer & Anti-Cheat Validation Tester specializing in AAA game security.",
  alternates: {
    canonical: ROUTES.about,
  },
  openGraph: {
    title: "About | Surya CN — The Lazy Genius XD",
    description: "Learn more about Surya CN (The Lazy Genius XD), a Senior QA Engineer & Anti-Cheat Validation Tester specializing in AAA game security.",
    url: ROUTES.about,
  },
  twitter: {
    title: "About | Surya CN — The Lazy Genius XD",
    description: "Learn more about Surya CN (The Lazy Genius XD), a Senior QA Engineer & Anti-Cheat Validation Tester specializing in AAA game security.",
  },
};

export default function AboutPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://www.thelazygeniusxd.com/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "About",
        "item": "https://www.thelazygeniusxd.com/about"
      }
    ]
  };

  const profileSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "dateCreated": "2024-01-01T00:00:00Z",
    "dateModified": new Date().toISOString(),
    "mainEntity": {
      "@type": "Person",
      "name": "Surya CN",
      "alternateName": "The Lazy Genius XD"
    }
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }} />
      <main className="min-h-screen relative flex flex-col items-center overflow-hidden font-sans pt-12 pb-24">
      <AboutHero />
      <Timeline />
      <InterestsGrid />
      </main>
    </>
  );
}
