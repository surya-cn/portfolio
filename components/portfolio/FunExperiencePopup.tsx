"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Sparkles, X, ArrowRight } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import { FUN_EXPERIENCE_INVITE } from "@/lib/content";

const DISMISS_KEY = "fun_invite_dismissed";

/**
 * Non-modal invite shown after a delay on the production portfolio, linking to the /fun site.
 * - Never steals focus or blocks the page (role="dialog", aria-modal="false").
 * - Esc or "Maybe later" dismisses; dismissal is remembered for the browser session.
 * - Respects prefers-reduced-motion.
 */
export default function FunExperiencePopup({
  delayMs = FUN_EXPERIENCE_INVITE.delaySeconds * 1000,
}: {
  delayMs?: number;
}) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "true") return;
    } catch {
      // sessionStorage unavailable (private mode): still show
    }
    timer.current = setTimeout(() => setOpen(true), delayMs);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [delayMs]);

  const dismiss = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "true");
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const c = FUN_EXPERIENCE_INVITE;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="false"
          aria-labelledby="fun-invite-title"
          aria-describedby="fun-invite-body"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
          transition={reduceMotion ? { duration: 0.15 } : { type: "spring", bounce: 0.15, duration: 0.45 }}
          className="fixed z-50 bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[380px] rounded-2xl border border-white/10 bg-zinc-900/95 backdrop-blur-md shadow-[0_20px_60px_rgba(0,0,0,0.55)] p-5 text-zinc-100 font-sans"
        >
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="absolute top-3 right-3 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 text-[14px] font-medium text-emerald-300 mb-2">
            <Sparkles className="w-4 h-4" />
            <span>{c.eyebrow}</span>
          </div>
          <h2 id="fun-invite-title" className="text-[20px] font-semibold leading-snug pr-8">
            {c.title}
          </h2>
          <p id="fun-invite-body" className="mt-2 text-[15px] leading-relaxed text-zinc-300">
            {c.body}
          </p>

          <div className="mt-5 flex items-center gap-3">
            <Link
              href={ROUTES.gate}
              onClick={dismiss}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-emerald-400 text-zinc-950 text-[15px] font-semibold hover:bg-emerald-300 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            >
              {c.cta}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="min-h-[44px] px-3 rounded-xl text-[15px] text-zinc-300 hover:text-white hover:bg-white/5 transition-colors"
            >
              {c.dismiss}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
