"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ExternalLink, ShieldAlert } from "lucide-react";

interface ReflexNetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Port of Classic Site's ReflexNet Easter Egg Modal
 *
 * Sequence:
 * Stage 1 ('violation'): 2.5-second retro anti-cheat violation glitch alert.
 * Stage 2 ('promo'): ReflexNet project spotlight with live external link.
 *
 * Uses the locked in-world UI palette, fixed styling, and rel="noopener noreferrer".
 */
export default function ReflexNetModal({ isOpen, onClose }: ReflexNetModalProps) {
  const [stage, setStage] = useState<"violation" | "promo">("violation");

  // Reset stage when opened
  useEffect(() => {
    if (isOpen) {
      setStage("violation");
      const timer = setTimeout(() => {
        setStage("promo");
      }, 2400);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Escape listener closes modal and returns to game
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        data-easter-egg-modal="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-none font-mono pointer-events-auto backdrop-blur-md bg-black/85"
      >
        {stage === "violation" ? (
          /* Stage 1: Anti-Cheat Violation Alert */
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setStage("promo")}
            className="relative max-w-md w-full rounded-2xl border-2 border-red-500/80 p-6 flex flex-col items-center text-center gap-4 bg-[#0a0508] shadow-[0_0_50px_rgba(239,68,68,0.4)] cursor-pointer"
          >
            <div className="w-16 h-16 rounded-2xl bg-red-950/80 border-2 border-red-500 flex items-center justify-center text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse">
              <ShieldAlert className="w-8 h-8" />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] tracking-widest uppercase font-bold text-red-400">
                KERNEL INTEGRITY AUDIT
              </span>
              <h3 className="text-xl font-heading font-black tracking-wide uppercase text-red-500">
                ANTI-CHEAT VIOLATION
              </h3>
              <p className="text-xs text-red-200 mt-2 leading-relaxed">
                UNAUTHORIZED KERNEL ACCESS DETECTED.
                <br />
                CODE INJECTION BLOCKED.
              </p>
            </div>

            <div className="px-3 py-1 rounded bg-black/60 border border-red-500/50 text-[11px] text-red-400 font-bold tracking-wider">
              ERROR_CODE: 0x0000EA04
            </div>

            <span className="text-[10px] text-red-400/80 animate-pulse pt-2">
              [ Click to bypass security ]
            </span>
          </motion.div>
        ) : (
          /* Stage 2: ReflexNet Project Promo */
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 0 60px rgba(0, 0, 0, 0.95), 0 0 25px rgba(34, 211, 238, 0.2)",
            }}
            className="relative max-w-lg w-full rounded-2xl border-2 p-6 flex flex-col gap-5 overflow-hidden"
          >
            {/* Emerald Top Glow Bar */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-[var(--world-ui-accent,#22d3ee)] to-transparent" />

            {/* Close Button */}
            <button
              onClick={onClose}
              aria-label="Close easter egg"
              className="absolute top-4 right-4 p-1.5 rounded-lg border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#aab6cb)] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex flex-col gap-1 pr-8">
              <span className="text-[10px] tracking-widest uppercase font-bold text-emerald-400 animate-pulse">
                {"//"} SYSTEM_UNLOCK: SUCCESS
              </span>
              <h3 className="text-lg font-heading tracking-wide uppercase font-black text-[var(--world-ui-text,#f1f5f9)]">
                You&apos;ve Discovered an Easter Egg!
              </h3>
            </div>

            {/* Body Description */}
            <div className="p-4 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-xs text-[var(--world-ui-text,#f1f5f9)] leading-relaxed">
              Check out my project{" "}
              <span className="text-[var(--world-ui-accent,#22d3ee)] font-bold">
                &quot;ReflexNet&quot;
              </span>{" "}
              — An AI aim trainer that analyzes your gameplay telemetry and suggests calibrated in-game sensitivity.
            </div>

            {/* External Link Button */}
            <a
              href="https://reflexnet.thelazygeniusxd.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl text-xs font-bold font-mono tracking-wider text-[var(--world-ui-bg,#0b1220)] bg-[var(--world-ui-warning,#fbbf24)] hover:brightness-110 transition-all active:scale-95 cursor-pointer shadow-md"
            >
              <span>TAKE ME THERE</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-[var(--world-ui-border,#263349)] text-[10px] text-[var(--world-ui-muted,#aab6cb)]">
              <span>REFLEXNET AI // AIM TRAINER</span>
              <button
                onClick={onClose}
                className="underline hover:text-[var(--world-ui-accent,#22d3ee)] cursor-pointer"
              >
                Return to game [ESC]
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
