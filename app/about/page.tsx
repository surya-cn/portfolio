import AboutHero from "@/components/about/AboutHero";
import Timeline from "@/components/about/Timeline";
import InterestsGrid from "@/components/about/InterestsGrid";

import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About | Surya CN — The Lazy Genius XD",
  description: "Learn more about Surya CN (The Lazy Genius XD), a Senior QA Engineer & Anti-Cheat Validation Tester specializing in AAA game security.",
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: "About | Surya CN — The Lazy Genius XD",
    description: "Learn more about Surya CN (The Lazy Genius XD), a Senior QA Engineer & Anti-Cheat Validation Tester specializing in AAA game security.",
    url: '/about',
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
      <main className="min-h-screen relative flex flex-col items-center bg-[var(--bg-primary)] overflow-hidden font-sans pt-12 pb-24">
      {/* Background gradients inherited from globals or add specific ones if needed */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-[50vw] h-[50vw] bg-[var(--accent-cyan)] rounded-full mix-blend-screen filter blur-[100px] opacity-[0.03]" />
        <div className="absolute bottom-0 right-1/4 w-[50vw] h-[50vw] bg-purple-500 rounded-full mix-blend-screen filter blur-[100px] opacity-[0.03]" />
      </div>

      <AboutHero />
      <Timeline />
      <InterestsGrid />
      </main>
    </>
  );
}
