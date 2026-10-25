"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, Award, Terminal, X, User } from "lucide-react";

interface BillboardOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function BillboardOverlay({ isOpen, onClose }: BillboardOverlayProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm pointer-events-auto select-none font-mono">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 15 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="relative w-full max-w-2xl max-h-[85vh] bg-zinc-950/95 border-2 border-emerald-500/70 rounded-2xl shadow-[0_0_60px_rgba(16,185,129,0.35)] flex flex-col overflow-hidden text-left"
        >
          {/* Top Decorative Cyber Stripe */}
          <div className="w-full h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />

          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-zinc-800 flex items-center justify-between gap-4 bg-zinc-900/40">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
                <User className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 uppercase tracking-wider">
                    Dossier // Verified
                  </span>
                  <span className="text-xs text-zinc-400 font-mono">Electronic Arts QA</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-heading text-white tracking-wide mt-1">
                  Surya CN
                </h2>
                <p className="text-xs text-emerald-400 font-mono">
                  The Lazy Genius XD // QA Engineer & Anti-Cheat Specialist
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-800 transition-colors"
              aria-label="Close dossier"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs sm:text-sm text-zinc-300 font-mono leading-relaxed">
            {/* Summary */}
            <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
              <h3 className="text-xs uppercase tracking-widest text-emerald-400 font-bold mb-2 flex items-center gap-2">
                <Award className="w-4 h-4" />
                <span>Executive Summary</span>
              </h3>
              <p className="text-zinc-300">
                QA Engineer with over 6 years of specialized experience in anti-cheat validation and functionality testing for video games and platform software. Currently working on anti-cheat validation at Electronic Arts, focusing on EA&apos;s proprietary anti-cheat technology and Sony PlayStation TRC/TCR compliance.
              </p>
            </div>

            {/* EA & Javelin Anti-Cheat */}
            <div>
              <h3 className="text-xs uppercase tracking-widest text-emerald-400 font-bold mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>Electronic Arts — Anti-Cheat Validation (Javelin)</span>
              </h3>
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-zinc-900/40 border border-zinc-800/80">
                  <span className="text-white font-bold block mb-1">
                    Javelin Anti-Cheat Functionality &amp; Stability Testing
                  </span>
                  <p className="text-zinc-400 text-xs">
                    Comprehensive testing of Javelin, EA&apos;s proprietary kernel-mode anti-cheat software, validating driver stability, process isolation, and bypass resistance on PC across EA Sports FC / FIFA titles.
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-zinc-900/40 border border-zinc-800/80">
                  <span className="text-white font-bold block mb-1">
                    PlayStation TRC / TCR Compliance
                  </span>
                  <p className="text-zinc-400 text-xs">
                    Extensive experience executing and verifying Sony PlayStation Technical Requirements Checklist (TRC) compliance, including crash dump analysis, save-game persistence, suspend/resume handling, and user authentication stability.
                  </p>
                </div>
              </div>
            </div>

            {/* Technical Arsenal */}
            <div>
              <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-bold mb-3 flex items-center gap-2">
                <Terminal className="w-4 h-4" />
                <span>Core Competencies &amp; Technical Arsenal</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Discipline</span>
                  <span className="text-zinc-200 font-bold text-xs">Anti-Cheat QA</span>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Platform</span>
                  <span className="text-zinc-200 font-bold text-xs">PC &amp; PlayStation</span>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Automation</span>
                  <span className="text-zinc-200 font-bold text-xs">Playwright &amp; TS</span>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Languages</span>
                  <span className="text-zinc-200 font-bold text-xs">TS, Python, C++</span>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Compliance</span>
                  <span className="text-zinc-200 font-bold text-xs">Sony TRC / TCR</span>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Experience</span>
                  <span className="text-zinc-200 font-bold text-xs">6+ Years</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Strip */}
          <div className="p-4 border-t border-zinc-800 bg-zinc-900/70 flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-400">
              Press <kbd className="px-2 py-0.5 rounded bg-zinc-800 text-emerald-400 border border-zinc-700">ESC</kbd> to return to city
            </span>

            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider transition-all"
            >
              Close Dossier
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
