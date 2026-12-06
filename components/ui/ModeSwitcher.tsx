"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, ArrowRight } from "lucide-react";
import { ROUTES, funSubpath } from "@/lib/routes";

export default function ModeSwitcher() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Persist choice when browsing classic pages
    const fsub = funSubpath(pathname);
    if (fsub !== null && !fsub.startsWith("/world") && fsub !== "/") {
      try {
        localStorage.setItem("portfolio_last_mode", "classic");
      } catch {
        // ignore localStorage errors
      }
    }
  }, [pathname]);

  if (!mounted) return null;

  // Do not show on the gate page, 3D world, or hidden privacy page
  const sub = funSubpath(pathname);
  if (sub === null || sub === "/" || sub.startsWith("/world")) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2 }}
        className="fixed top-4 left-4 sm:top-5 sm:left-6 z-50 pointer-events-auto"
      >
        <Link
          href={ROUTES.world}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/85 hover:bg-black text-[var(--accent-yellow)] border border-[var(--accent-yellow)]/40 hover:border-[var(--accent-yellow)] text-[14px] font-mono shadow-pixel backdrop-blur-md transition-all hover:scale-105 active:scale-95 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-yellow)]"
          aria-label="Switch mode: Enter the 3D World"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <Compass className="w-3.5 h-3.5 text-[var(--accent-cyan)] group-hover:rotate-45 transition-transform" />
          <span className="hidden sm:inline font-bold tracking-wider">Switch to 3D World</span>
          <span className="sm:hidden font-bold">3D World</span>
          <ArrowRight className="w-3 h-3 text-zinc-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
        </Link>
      </motion.div>
    </AnimatePresence>
  );
}
