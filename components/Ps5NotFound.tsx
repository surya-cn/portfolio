"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SITE_ROUTES } from "@/lib/routes";

type PillKey = "contact" | "home";

const PS5_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * PlayStation 5 system-style 404 screen active across main portfolio & /fun routes:
 * - Real volumetric PS5 light-ray backdrop asset (/images/ps5-backdrop.jpg)
 * - Single smooth non-looping closing/error loading bar (0 -> 1 once, no particles)
 * - Clean PS5 reference composition: top-left light title, centered copy, bottom dual pills
 *   with animated DualSense outer focus ring & arrow-key navigation
 */
export default function Ps5NotFound() {
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<"loading" | "ready">("loading");
  const [activePill, setActivePill] = useState<PillKey>("home");
  const contactRef = useRef<HTMLAnchorElement>(null);
  const homeRef = useRef<HTMLAnchorElement>(null);

  // Guaranteed single non-looping transition into the error prompt
  useEffect(() => {
    if (shouldReduceMotion) {
      setPhase("ready");
      return;
    }

    const fallback = window.setTimeout(() => setPhase("ready"), 1650);
    return () => window.clearTimeout(fallback);
  }, [shouldReduceMotion]);

  // DualSense Left/Right arrow navigation between action pills
  useEffect(() => {
    if (phase !== "ready") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActivePill("contact");
        contactRef.current?.focus();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setActivePill("home");
        homeRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase]);

  return (
    <div
      data-panel="true"
      className="fixed inset-0 z-[9999] h-[100dvh] overflow-hidden bg-[#101216] text-[#f2f4f8] antialiased select-none"
      style={{
        fontFamily:
          'var(--font-ps5), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Real Volumetric PS5 Light-Ray Asset Backdrop */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 origin-top-left"
        initial={shouldReduceMotion ? false : { opacity: 0.92, scale: 1.01 }}
        animate={
          shouldReduceMotion
            ? { opacity: 1, scale: 1 }
            : {
                opacity: [0.95, 1, 0.95],
                scale: [1, 1.028, 1],
              }
        }
        transition={
          shouldReduceMotion
            ? { duration: 0.2 }
            : { duration: 11, ease: "easeInOut", repeat: Infinity }
        }
      >
        <Image
          src="/images/ps5-backdrop.jpg"
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover object-left-top"
        />
        {/* Subtle edge vignette preserving deep PS5 darkness & legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(115% 105% at 50% 48%, transparent 45%, rgba(8, 10, 14, 0.42) 100%)",
          }}
        />
      </motion.div>

      {/* Main Full-Viewport PS5 System Stage */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-7 py-9 sm:px-14 sm:py-12 lg:px-20 lg:py-14">
        {/* Top-Left Title matching PS5 system screen hierarchy */}
        <motion.header
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: PS5_EASE }}
          className="pt-1"
        >
          <h1 className="text-[22px] font-light tracking-[-0.015em] text-[#f4f6fa]/[0.94] sm:text-[28px] lg:text-[31px]">
            404 — Page Not Found
          </h1>
        </motion.header>

        {/* Center Stage: Single Smooth Closing Bar -> Crossfades into Message */}
        <main className="relative flex flex-1 items-center justify-center">
          <AnimatePresence mode="wait">
            {phase === "loading" ? (
              <motion.div
                key="ps5-loading"
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.24, ease: PS5_EASE } }}
                transition={{ duration: 0.25, ease: PS5_EASE }}
                className="flex w-full max-w-[340px] flex-col items-center sm:max-w-[380px]"
                aria-label="Loading"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="relative h-[4px] w-full overflow-hidden rounded-full bg-white/[0.14]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 1.25, ease: PS5_EASE }}
                    onAnimationComplete={() => {
                      window.setTimeout(() => setPhase("ready"), 140);
                    }}
                    className="h-full w-full origin-left rounded-full bg-[#f5f7fb] shadow-[0_0_14px_rgba(255,255,255,0.5)]"
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="ps5-message"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, ease: PS5_EASE }}
                className="mx-auto w-fit max-w-[540px] px-2 text-left sm:px-0"
              >
                <p className="text-[16px] font-normal leading-[1.68] text-[#eef1f7]/[0.9] sm:text-[18px]">
                  Uh oh, Something is broken.
                  <br />
                  You were not supposed to be seeing this.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom-Center Dual PS5 Stadium Pills */}
        <footer className="flex min-h-[76px] items-start justify-center pb-4 sm:min-h-[88px] sm:pb-6">
          {phase === "ready" && (
            <motion.nav
              aria-label="Error screen actions"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.05, ease: PS5_EASE }}
              className="flex w-full max-w-[460px] flex-col-reverse items-center justify-center gap-3.5 sm:w-auto sm:max-w-none sm:flex-row sm:gap-5"
            >
              <Link
                ref={contactRef}
                href={SITE_ROUTES.contact}
                onMouseEnter={() => setActivePill("contact")}
                onFocus={() => setActivePill("contact")}
                className={`relative inline-flex h-[48px] w-full items-center justify-center rounded-full px-8 text-[15px] tracking-[-0.01em] transition-all duration-150 ease-out active:scale-[0.97] focus:outline-none sm:w-[208px] ${
                  activePill === "contact"
                    ? "bg-white font-medium text-[#111318]"
                    : "bg-white/[0.12] font-normal text-[#f2f4f8]/90 hover:bg-white/[0.18]"
                }`}
              >
                {activePill === "contact" && (
                  <motion.span
                    layoutId="ps5-pill-focus"
                    aria-hidden
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="pointer-events-none absolute -inset-[5px] rounded-full border-[1.5px] border-white/85"
                  />
                )}
                Contact
              </Link>

              <Link
                ref={homeRef}
                href={SITE_ROUTES.home}
                onMouseEnter={() => setActivePill("home")}
                onFocus={() => setActivePill("home")}
                className={`relative inline-flex h-[48px] w-full items-center justify-center rounded-full px-8 text-[15px] tracking-[-0.01em] transition-all duration-150 ease-out active:scale-[0.97] focus:outline-none sm:w-[208px] ${
                  activePill === "home"
                    ? "bg-white font-medium text-[#111318]"
                    : "bg-white/[0.12] font-normal text-[#f2f4f8]/90 hover:bg-white/[0.18]"
                }`}
              >
                {activePill === "home" && (
                  <motion.span
                    layoutId="ps5-pill-focus"
                    aria-hidden
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="pointer-events-none absolute -inset-[5px] rounded-full border-[1.5px] border-white/85"
                  />
                )}
                Return to Home
              </Link>
            </motion.nav>
          )}
        </footer>
      </div>
    </div>
  );
}
