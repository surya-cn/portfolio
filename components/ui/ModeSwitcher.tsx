"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, Home, Globe2 } from "lucide-react";
import ModeMenu from "@/components/ui/ModeMenu";
import { useWorldSupported } from "@/lib/world/deviceSupport";
import { ROUTES, funSubpath } from "@/lib/routes";

export default function ModeSwitcher() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const worldOk = useWorldSupported();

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
        <ModeMenu
          label="Switch mode"
          shortLabel="Mode"
          leading={
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <Compass className="w-3.5 h-3.5 text-[var(--accent-cyan)] group-hover:rotate-45 transition-transform" />
            </>
          }
          items={[
            { href: ROUTES.home, label: "Main portfolio", hint: "The professional site", icon: Home },
            ...(worldOk ? [{ href: ROUTES.world, label: "3D World", hint: "Explore the interactive city", icon: Globe2 }] : []),
          ]}
          triggerClassName="flex min-h-[36px] items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/85 hover:bg-black text-[var(--accent-yellow)] border border-[var(--accent-yellow)]/40 hover:border-[var(--accent-yellow)] text-[14px] font-mono shadow-pixel backdrop-blur-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-yellow)]"
          panelClassName="overflow-hidden rounded-2xl border border-[var(--accent-yellow)]/30 bg-black/95 p-1.5 shadow-pixel backdrop-blur-md antialiased"
          itemClassName="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-100 outline-none transition-colors hover:bg-white/10 hover:text-[var(--accent-yellow)] focus-visible:bg-white/10 focus-visible:text-[var(--accent-yellow)]"
        />
      </motion.div>
    </AnimatePresence>
  );
}
