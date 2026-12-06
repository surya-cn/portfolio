import type { Metadata } from "next";
import { Sora, Figtree, Martian_Mono } from "next/font/google";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import SiteBackdrop from "@/components/site/fx/SiteBackdrop";
import SineScrollbar from "@/components/site/fx/SineScrollbar";
import FunExperiencePopup from "@/components/portfolio/FunExperiencePopup";
import { PERSONAL_INFO } from "@/lib/content";

// Type pairing from taste-skill's library (library/type.json, id "sora"): ranked first for games and
// hardware — "a wide, geometric face with a clear text partner". Mono only for data and tool names.
// Sora loads as a variable font (wght 100-800) so the toolkit words can swell under the pointer
const display = Sora({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const text = Figtree({ subsets: ["latin"], variable: "--font-text", weight: ["400", "500", "600"], display: "swap" });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--font-data", weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: {
    default: `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}`,
    template: `%s | ${PERSONAL_INFO.name}`,
  },
  description: PERSONAL_INFO.summary,
};

/**
 * Production portfolio shell (thelazygeniusxd.com): /, /about, /projects, /contact.
 * No ReflexOS chrome. Native scrolling (no smooth-scroll library): the one scroll moment is the
 * home page's sticky device story. Type and grounds follow taste-skill / impeccable references.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site-root ${display.variable} ${text.variable} ${mono.variable} min-h-screen antialiased`}>
      <SiteBackdrop />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <SineScrollbar />
      <FunExperiencePopup />
    </div>
  );
}
