"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Play, Shield, Gamepad2, ExternalLink } from "lucide-react";
import Link from "next/link";
import { InteractionTarget } from "./CharacterController";

interface InteractionOverlayProps {
  target: InteractionTarget | null;
  isOpen: boolean;
  onClose: () => void;
  dayFactor: number;
}

export default function InteractionOverlay({
  target,
  isOpen,
  onClose,
  dayFactor,
}: InteractionOverlayProps) {
  if (!target || target.type === "sign") return null;

  const isNight = dayFactor < 0.5;
  const isCabinet = target.type === "cabinet";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-none font-mono pointer-events-auto backdrop-blur-md ${
            isNight ? "bg-black/75" : "bg-black/50"
          }`}
        >
          {/* Main Modal Card */}
          <motion.div
            initial={{ scale: 0.92, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg)",
              borderColor: isCabinet ? "#00f0ff" : "var(--world-ui-accent)",
              color: "var(--world-ui-text)",
              textShadow: "var(--world-ui-text-shadow)",
            }}
            className="relative w-full max-w-xl rounded-2xl border-2 p-6 shadow-[0_0_50px_rgba(0,0,0,0.85)] flex flex-col gap-5 overflow-hidden"
          >
            {/* Header with Title and Close Button */}
            <div className="flex items-start justify-between gap-4 border-b pb-4 border-[var(--world-ui-border)]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                    isCabinet
                      ? "bg-cyan-950/80 border-cyan-500 text-cyan-400"
                      : "bg-emerald-950/80 border-emerald-500 text-emerald-400"
                  }`}
                >
                  {isCabinet ? <Gamepad2 className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
                </div>
                <div className="flex flex-col">
                  <span
                    style={{ color: "var(--world-ui-muted)" }}
                    className="text-[10px] uppercase tracking-widest font-bold"
                  >
                    {isCabinet ? "ARCADE SECTOR // RETRO TERMINAL" : "PROJECT POD // SECURITY DOSSIER"}
                  </span>
                  <h3 className="text-lg font-heading tracking-wide uppercase font-black text-white">
                    {target.name}
                  </h3>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="p-1.5 rounded-lg border border-[var(--world-ui-border)] hover:bg-zinc-800/80 text-[var(--world-ui-muted)] hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Content */}
            <div className="flex flex-col gap-4 text-xs leading-relaxed">
              {isCabinet ? (
                <>
                  <p className="text-[var(--world-ui-muted)]">
                    Step up to the vintage cyber cabinet. Engineered with authentic sprite animation, physics-based collision routines, and global retro high-score leaderboards.
                  </p>

                  <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-black/40 border border-[var(--world-ui-border)] text-[11px]">
                    <div>
                      <span className="text-[var(--world-ui-muted)] block">GENRE:</span>
                      <span className="font-bold text-cyan-300">Retro Arcade / 2D Action</span>
                    </div>
                    <div>
                      <span className="text-[var(--world-ui-muted)] block">CONTROLS:</span>
                      <span className="font-bold text-emerald-400">WASD / Arrow Keys</span>
                    </div>
                    <div>
                      <span className="text-[var(--world-ui-muted)] block">HIGH SCORE:</span>
                      <span className="font-bold text-amber-400">99,450 [LGXD]</span>
                    </div>
                    <div>
                      <span className="text-[var(--world-ui-muted)] block">STATUS:</span>
                      <span className="font-bold text-emerald-400">ONLINE // 60 FPS</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Link
                      href="/classic/games"
                      className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-heading text-xs font-bold uppercase tracking-wider bg-cyan-500 hover:bg-cyan-400 text-black transition-all hover:scale-[1.02] active:scale-95 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Launch In Classic Arcade</span>
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[var(--world-ui-muted)]">
                    Enterprise QA &amp; security validation suite deployed across PC, PlayStation, and mobile platforms at Electronic Arts.
                  </p>

                  <div className="flex flex-col gap-2 p-3 rounded-xl bg-black/40 border border-[var(--world-ui-border)] text-[11px]">
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted)]">ORGANIZATION:</span>
                      <span className="font-bold text-zinc-200">Electronic Arts (EA)</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted)]">VALIDATION SCOPE:</span>
                      <span className="font-bold text-emerald-400">Anti-Cheat, TRC Compliance, AdTech</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted)]">EXPERIENCE:</span>
                      <span className="font-bold text-cyan-400">4.2+ Years Specialized QA</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Link
                      href="/classic/products"
                      className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-heading text-xs font-bold uppercase tracking-wider bg-emerald-500 hover:bg-emerald-400 text-black transition-all hover:scale-[1.02] active:scale-95 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Full Project Case Study</span>
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Footer Status & Escape Hint */}
            <div className="flex items-center justify-between pt-3 border-t border-[var(--world-ui-border)] text-[10px] text-[var(--world-ui-muted)]">
              <span>ACTIVE SESSION // SURYA CN 3D</span>
              <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-bold border border-zinc-700">
                [ ESC TO EXIT ]
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
