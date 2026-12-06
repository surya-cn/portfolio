"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Terminal, Mail, User, Gamepad2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { ROUTES, funSubpath } from "@/lib/routes";

export const NAVBAR_MOTION_CONFIG = {
  tapScale: 0.96,
  hoverSpring: {
    type: "spring" as const,
    bounce: 0,
    duration: 0.25,
  },
};

const PixelArrowRight = () => (
  <svg width="24" height="24" viewBox="0 0 16 16" fill="currentColor" style={{ shapeRendering: "crispEdges" }}>
    <path d="M 6,2 v 12 h 2 v -2 h 2 v -2 h 2 v -2 h 2 v -2 h -2 v -2 h -2 v -2 h -2 v -2 z" />
  </svg>
);

export default function Navbar() {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [isExpanded, setIsExpanded] = useState(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startAutoCollapse = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setIsExpanded(false);
    }, 10000);
  };

  const expandDock = () => {
    setIsExpanded(true);
    startAutoCollapse();
  };

  useEffect(() => {
    startAutoCollapse();
    
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Path within the fun site ("/fun/world" -> "/world"); the dock only exists there
  const sub = funSubpath(pathname);
  // Do not render dock on the gate page, 3D world, or outside the fun site
  if (sub === null || sub === "/" || sub.startsWith("/world")) {
    return null;
  }

  const isClassicPrefix = sub.startsWith("/classic");

  const links = [
    { href: ROUTES.classic, icon: Home, label: "Home" },
    { href: isClassicPrefix ? ROUTES.classicAbout : ROUTES.about, icon: User, label: "About" },
    { href: isClassicPrefix ? ROUTES.classicProducts : ROUTES.products, icon: Terminal, label: "Projects" },
    { href: isClassicPrefix ? ROUTES.classicGames : ROUTES.games, icon: Gamepad2, label: "Games" },
    { href: isClassicPrefix ? ROUTES.classicContact : ROUTES.contact, icon: Mail, label: "Contact" },
  ];

  return (
    <AnimatePresence>
      {!isExpanded && (
        <motion.button
          key="nav-arrow"
          layoutId="nav-container"
          onClick={expandDock}
          className="fixed bottom-8 left-0 z-[60] bg-[var(--bg-primary)] border-y-4 border-r-4 border-[var(--border)] p-3 shadow-pixel text-[var(--accent-yellow)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          aria-label="Expand Navigation"
        >
          {/* Idle nudge animation (paused under prefers-reduced-motion) */}
          <motion.div
            animate={shouldReduceMotion ? { x: 0 } : { x: [0, 4, 0] }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { repeat: Infinity, duration: 1.5, ease: "easeInOut", repeatDelay: 2 }
            }
          >
            <PixelArrowRight />
          </motion.div>
        </motion.button>
      )}

      {isExpanded && (
        <div className="fixed bottom-6 left-0 right-0 z-[60] flex justify-center pointer-events-none">
          <motion.nav
            key="nav-dock"
            layoutId="nav-container"
            onPointerEnter={startAutoCollapse}
            onPointerLeave={startAutoCollapse}
            onFocusCapture={startAutoCollapse}
            className="flex items-center gap-2 p-2 bg-[var(--bg-primary)] border-4 border-[var(--border)] shadow-pixel pointer-events-auto"
            aria-label="Main Navigation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-2"
            >
              {links.map((link) => {
                const isActive = pathname === link.href;
                const Icon = link.icon;

                return (
                  <Link key={link.href} href={link.href} passHref aria-label={`Navigate to ${link.label}`}>
                    <motion.div
                      whileHover={shouldReduceMotion ? {} : { scale: 1.08, y: -3 }}
                      whileTap={{ scale: NAVBAR_MOTION_CONFIG.tapScale }}
                      transition={NAVBAR_MOTION_CONFIG.hoverSpring}
                      className={`relative flex items-center justify-center w-12 h-12 transition-colors group cursor-pointer ${
                        isActive ? "bg-[var(--bg-secondary)]" : "hover:bg-[var(--bg-secondary)]"
                      }`}
                    >
                      <Icon
                        size={20}
                        className={isActive ? "text-[var(--accent-yellow)]" : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"}
                      />
                      
                      {/* Tooltip: anchors and scales smoothly from the icon center-bottom */}
                      <div
                        className="absolute -top-12 left-1/2 -translate-x-1/2 px-2.5 py-1 bg-[var(--bg-primary)] text-[var(--accent-yellow)] font-heading text-[14px] uppercase tracking-widest border-2 border-[var(--accent-yellow)] opacity-0 scale-75 origin-bottom group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 shadow-pixel whitespace-nowrap pointer-events-none"
                        aria-hidden="true"
                      >
                        {link.label}
                      </div>
                      
                      {/* Active Indicator Glow */}
                      {isActive && (
                        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-1 bg-[var(--accent-yellow)]" aria-hidden="true" />
                      )}
                    </motion.div>
                  </Link>
                );
              })}
            </motion.div>
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}
