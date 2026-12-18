import type { Metadata } from "next";
import DeviceStory from "@/components/site/home/DeviceStory";
import { TitlesBand, RecordSection, ToolsList, ClosingCta } from "@/components/site/home/HomeSections";
import { PERSONAL_INFO } from "@/lib/content";
import { SITE_ROUTES } from "@/lib/routes";
import { buildPersonJsonLd } from "@/lib/seo";

const pageTitle = `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}`;

export const metadata: Metadata = {
  title: { absolute: pageTitle },
  description: PERSONAL_INFO.summary,
  alternates: { canonical: SITE_ROUTES.home },
  openGraph: {
    title: pageTitle,
    description: PERSONAL_INFO.summary,
    url: SITE_ROUTES.home,
    siteName: PERSONAL_INFO.name,
    locale: "en_US",
    type: "profile",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: pageTitle,
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: PERSONAL_INFO.summary,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: pageTitle,
      },
    ],
  },
};

export default function HomePage() {
  const personJsonLd = buildPersonJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <DeviceStory />
      <TitlesBand />
      <RecordSection />
      <ToolsList />
      <ClosingCta />
    </>
  );
}
