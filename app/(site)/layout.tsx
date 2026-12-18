import type { Metadata } from "next";
import localFont from "next/font/local";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import SiteBackdrop from "@/components/site/fx/SiteBackdrop";
import SineScrollbar from "@/components/site/fx/SineScrollbar";
import SiteIntro, { SITE_INTRO_BOOT } from "@/components/site/fx/SiteIntro";
import FunExperiencePopup from "@/components/portfolio/FunExperiencePopup";
import { PERSONAL_INFO } from "@/lib/content";

// Type pairing from taste-skill's library (library/type.json, id "sora"): ranked first for games and
// hardware — "a wide, geometric face with a clear text partner". Mono only for data and tool names.
// Sora loads as a variable font (wght 100-800) so the toolkit words can swell under the pointer
// Self-hosted from @fontsource-variable (latin, variable weight) rather than next/font/google, so the
// build never depends on what Google Fonts serves the build machine.
const display = localFont({
  src: "../../node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-display",
  display: "swap",
});
const text = localFont({
  src: "../../node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2",
  weight: "300 900",
  variable: "--font-text",
  display: "swap",
});
const mono = localFont({
  src: "../../node_modules/@fontsource-variable/martian-mono/files/martian-mono-latin-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-data",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}`,
    template: `%s | ${PERSONAL_INFO.name}`,
  },
  description: PERSONAL_INFO.summary,
  openGraph: {
    title: `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}`,
    description: PERSONAL_INFO.summary,
    siteName: PERSONAL_INFO.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}`,
    description: PERSONAL_INFO.summary,
  },
};

/**
 * Production portfolio shell (thelazygeniusxd.com): /, /about, /projects, /contact.
 * No ReflexOS chrome. Native scrolling (no smooth-scroll library): the one scroll moment is the
 * home page's sticky device story. Type and grounds follow taste-skill / impeccable references.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site-root ${display.variable} ${text.variable} ${mono.variable} min-h-screen antialiased selection:bg-[#34d399] selection:text-[#0b0c0e]`}>
      {/* decides before first paint whether the logo intro covers the page */}
      <script dangerouslySetInnerHTML={{ __html: SITE_INTRO_BOOT }} />
      <SiteIntro />
      <SiteBackdrop />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <SineScrollbar />
      <FunExperiencePopup />
    </div>
  );
}
