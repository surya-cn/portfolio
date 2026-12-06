"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { funSubpath } from "@/lib/routes";

export const FLOATING_BADGE_CONFIG = {
  tipBoxSpring: {
    type: "spring" as const,
    bounce: 0,
    duration: 0.35,
  },
  launchDuration: 2.2,
};

const HINTS = [
  "Try 'help' for all commands",
  "'main' opens the main portfolio",
  "'clear' wipes the screen",
  "'history' shows past commands",
  "'theme' toggles dark/light mode",
  "'whoami' gives a quick bio",
  "'ls' lists hidden files",
  "'cat about.txt' tells my story",
  "Try typing 'vim'... good luck",
  "'skills' loads my skillset",
  "'projects' lists my work",
  "'contact' opens a direct channel",
  "'social' links my profiles",
  "'contact' opens a secure channel",
  "'neofetch' shows system specs",
  "'sudo' won't get you far",
  "'cowsay' makes a cow talk",
  "'ping' simulates real latency",
  "'hack' triggers something dramatic",
  "A secret code hides somewhere...",
  "'break' cracks the screen",
  "'meme' rains stamps everywhere",
  "A button submits commands",
  "B button deletes your input",
  "Start reboots the terminal",
  "D-pad cycles command history",
  "The speaker icon mutes music",
  "Hover 'aquascaping' on About",
  "Feed the fish once they appear",
  "Click my photo fast a few times",
  "Watch the background closely",
  "There's a game hiding somewhere",
  "This nav dock likes to hide",
];

export default function FloatingBadge() {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [isExpanding, setIsExpanding] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [isHintCollapsed, setIsHintCollapsed] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const launchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hintBoxRef = useRef<HTMLDivElement>(null);

  // Auto-collapse hint box after 2s on load
  useEffect(() => {
    const collapseTimer = setTimeout(() => {
      setIsHintCollapsed(true);
    }, 2000);
    return () => clearTimeout(collapseTimer);
  }, []);

  // Collapse when clicking outside the expanded hint box
  useEffect(() => {
    if (isHintCollapsed) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (hintBoxRef.current && !hintBoxRef.current.contains(e.target as Node)) {
        setIsHintCollapsed(true);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isHintCollapsed]);

  const startAutoAdvance = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setHintIndex((prev) => (prev + 1) % HINTS.length);
    }, 3000);
  };

  useEffect(() => {
    startAutoAdvance();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (launchTimerRef.current) clearTimeout(launchTimerRef.current);
    };
  }, []);

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHintIndex((prev) => (prev + 1) % HINTS.length);
    startAutoAdvance();
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHintIndex((prev) => (prev - 1 + HINTS.length) % HINTS.length);
    startAutoAdvance();
  };

  const dispatchTerminalOpen = useCallback(() => {
    if (launchTimerRef.current) {
      clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);
    setIsExpanding(false);
  }, []);

  const handleOpenTerminal = () => {
    // If user clicks while launch animation is in-flight, immediately skip to terminal
    if (isExpanding) {
      dispatchTerminalOpen();
      return;
    }

    if (shouldReduceMotion) {
      dispatchTerminalOpen();
      return;
    }

    setIsExpanding(true);

    launchTimerRef.current = setTimeout(() => {
      dispatchTerminalOpen();
    }, FLOATING_BADGE_CONFIG.launchDuration * 1000);
  };

  // Keyboard shortcut listener to skip expansion instantly if Escape or Enter pressed
  useEffect(() => {
    if (!isExpanding) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        dispatchTerminalOpen();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isExpanding, dispatchTerminalOpen]);

  const sub = funSubpath(pathname);
  if (sub === null || sub === "/" || sub.startsWith("/world")) {
    return null;
  }

  return (
    <>
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={
          isExpanding
            ? {
                scale: [1, 10, 10, 12],
                x: [0, "-45vw", "-45vw", "-45vw"],
                y: [0, "-40vh", "-40vh", "-40vh"],
                opacity: [1, 1, 1, 0],
                transition: {
                  duration: FLOATING_BADGE_CONFIG.launchDuration,
                  times: [0, 0.2, 0.8, 1],
                  ease: "easeInOut",
                },
              }
            : { scale: 1, x: 0, y: 0, opacity: 1, transition: { delay: 1.5, type: "spring", stiffness: 100 } }
        }
        className="fixed bottom-6 right-6 z-[60] cursor-pointer group select-none"
        onClick={handleOpenTerminal}
        aria-label="Open OS Terminal (click to launch, click again to skip)"
        role="button"
      >
        <motion.div
          animate={shouldReduceMotion ? { rotate: 0 } : { rotate: 360 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { repeat: Infinity, duration: 20, ease: "linear" }
          }
          className="relative w-16 h-16 md:w-20 md:h-20 overflow-hidden group-hover:-translate-y-1 transition-transform"
        >
          <Image
            src="/assets/logo.png"
            alt="The Lazy Genius XD Logo"
            fill
            priority
            className="object-cover opacity-80 group-hover:opacity-100 transition-opacity"
          />
        </motion.div>
      </motion.div>

      {/* Hint Box Tooltip / Icon */}
      <AnimatePresence mode="wait">
        {!isExpanding && (
          isHintCollapsed ? (
            <motion.div
              key="hint-icon"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className="fixed top-6 right-6 z-40 cursor-pointer"
              onClick={() => setIsHintCollapsed(false)}
              aria-label="Show hints"
            >
              <motion.div
                animate={shouldReduceMotion ? { y: 0 } : { y: [0, -10, 0, 0] }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : {
                        duration: 4,
                        times: [0, 0.125, 0.25, 1],
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
                className="w-10 h-10 rounded-full border-[3px] border-[var(--accent-yellow)] bg-[var(--bg-secondary)] shadow-[4px_4px_0_rgba(0,0,0,0.5)] flex items-center justify-center text-[var(--accent-yellow)] font-heading font-bold text-xl hover:bg-[var(--accent-purple)] hover:text-white transition-colors hover:border-[var(--accent-purple)]"
              >
                i
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="hint-box"
              ref={hintBoxRef}
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.85, x: 12, y: -8 }
              }
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.85, x: 12, y: -8 }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.15 }
                  : FLOATING_BADGE_CONFIG.tipBoxSpring
              }
              style={{ transformOrigin: "top right" }}
              className="fixed top-6 right-6 bg-[var(--bg-secondary)] border-4 border-[var(--border)] shadow-pixel p-3 flex flex-col gap-2 z-40 w-max max-w-[90vw] md:max-w-none origin-top-right"
            >
              {/* Header */}
              <div className="w-full border-b-2 border-dotted border-[var(--border)] pb-2 flex justify-between items-center gap-4">
                <span
                  className="font-mono font-bold text-[14px] uppercase tracking-widest"
                  style={{ color: "var(--accent-yellow)", textShadow: "1px 1px 0px var(--accent-purple)" }}
                >
                  LGXD TERMINAL [CTRL+K]
                </span>
                <button
                  onClick={() => setIsHintCollapsed(true)}
                  className="text-[var(--text-secondary)] hover:text-white transition-colors"
                  aria-label="Close hint"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>

              {/* Hint Carousel */}
              <div className="flex items-center justify-between w-full">
                <button
                  onClick={handlePrev}
                  className="text-[var(--text-secondary)] hover:text-[var(--accent-yellow)] transition-colors font-mono font-bold px-2 py-1 active:scale-90"
                  aria-label="Previous hint"
                >
                  &lt;
                </button>
                <div className="flex flex-col sm:flex-row items-center gap-1.5 justify-center text-center px-2">
                  <span
                    className="font-mono font-bold text-[14px] uppercase tracking-widest"
                    style={{ color: "var(--accent-yellow)", textShadow: "1px 1px 0px var(--accent-purple)" }}
                  >
                    TIP:
                  </span>
                  <span className="font-sans text-[14px] text-[var(--text-primary)] font-medium">
                    {HINTS[hintIndex]}
                  </span>
                </div>
                <button
                  onClick={handleNext}
                  className="text-[var(--text-secondary)] hover:text-[var(--accent-yellow)] transition-colors font-mono font-bold px-2 py-1 active:scale-90"
                  aria-label="Next hint"
                >
                  &gt;
                </button>
              </div>
            </motion.div>
          )
        )}
      </AnimatePresence>
    </>
  );
}
