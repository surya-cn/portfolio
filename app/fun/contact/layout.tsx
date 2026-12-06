import { Metadata } from "next";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Contact | Surya CN — The Lazy Genius XD",
  description: "Get in touch with Surya CN (The Lazy Genius XD) for deep technical validation, automated QA solutions, or potential roles.",
  alternates: {
    canonical: ROUTES.contact,
  },
  openGraph: {
    title: "Contact | Surya CN — The Lazy Genius XD",
    description: "Get in touch with Surya CN (The Lazy Genius XD) for deep technical validation, automated QA solutions, or potential roles.",
    url: ROUTES.contact,
  },
  twitter: {
    title: "Contact | Surya CN — The Lazy Genius XD",
    description: "Get in touch with Surya CN (The Lazy Genius XD) for deep technical validation, automated QA solutions, or potential roles.",
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
        "name": "Contact",
        "item": "https://www.thelazygeniusxd.com/contact"
      }
    ]
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {children}
    </>
  );
}
