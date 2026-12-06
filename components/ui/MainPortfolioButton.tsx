"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ROUTES, funSubpath } from "@/lib/routes";

/**
 * Way back to the production portfolio from the /fun gate. The classic pages and the 3D world
 * reach it through their "Switch mode" menu instead (ModeSwitcher, WorldHUD), so no second
 * corner button competes for space there.
 */
export default function MainPortfolioButton() {
  const pathname = usePathname();
  if (funSubpath(pathname) !== "/") return null;
  return (
    <Link
      href={ROUTES.home}
      className="fixed right-4 top-4 z-[95] inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/20 bg-black/80 px-4 font-sans text-[14px] font-semibold text-white shadow-lg transition-colors duration-200 hover:border-white/60 hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-6 sm:top-5"
      aria-label="Back to main portfolio"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Main portfolio
    </Link>
  );
}
