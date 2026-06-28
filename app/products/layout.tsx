import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Products & Projects | Surya CN — The Lazy Genius XD",
  description: "Explore the technical projects, QA testing toolsets, and professional portfolio of Surya CN (The Lazy Genius XD).",
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    title: "Products & Projects | Surya CN — The Lazy Genius XD",
    description: "Explore the technical projects, QA testing toolsets, and professional portfolio of Surya CN (The Lazy Genius XD).",
    url: '/products',
  },
  twitter: {
    title: "Products & Projects | Surya CN — The Lazy Genius XD",
    description: "Explore the technical projects, QA testing toolsets, and professional portfolio of Surya CN (The Lazy Genius XD).",
  },
};

export default function ProductsLayout({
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
        "name": "Projects",
        "item": "https://www.thelazygeniusxd.com/products"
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
