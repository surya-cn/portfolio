import type { Metadata } from "next";
import DeviceStory from "@/components/site/home/DeviceStory";
import { TitlesBand, RecordSection, ToolsList, ClosingCta } from "@/components/site/home/HomeSections";
import { PERSONAL_INFO } from "@/lib/content";
import { SITE_ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: { absolute: `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}` },
  description: PERSONAL_INFO.summary,
  alternates: { canonical: SITE_ROUTES.home },
};

export default function HomePage() {
  return (
    <>
      <DeviceStory />
      <TitlesBand />
      <RecordSection />
      <ToolsList />
      <ClosingCta />
    </>
  );
}
