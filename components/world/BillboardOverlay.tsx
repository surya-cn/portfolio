"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, Award, Terminal, X, User } from "lucide-react";

interface BillboardOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  isNight?: boolean;
  dayFactor?: number;
}

export default function BillboardOverlay({
  isOpen,
  onClose,
  isNight = false,
  dayFactor = 1.0,
}: BillboardOverlayProps) {
  if (!isOpen) return null;

  const nightActive = dayFactor !== undefined ? dayFactor < 0.5 : isNight;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm pointer-events-auto select-none font-mono">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 15 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          style={{
            backgroundColor: "var(--world-ui-bg)",
            borderColor: "var(--world-ui-accent)",
            color: "var(--world-ui-text)",
          }}
          className="relative w-full max-w-2xl max-h-[85vh] border-2 rounded-2xl flex flex-col overflow-hidden text-left transition-all duration-[1500ms] ease-out shadow-[0_0_60px_rgba(16,185,129,0.35)]"
        >
          {/* Top Decorative Cyber Stripe */}
          <div className="w-full h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />

          {/* Header */}
          <div
            style={{ borderColor: "var(--world-ui-border)" }}
            className="p-5 sm:p-6 border-b flex items-center justify-between gap-4 transition-colors duration-[1500ms]"
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl border transition-colors duration-[1500ms] ${
                  nightActive
                    ? "bg-emerald-950/80 border-emerald-500/40 text-emerald-400"
                    : "bg-emerald-100 border-emerald-400 text-emerald-800"
                }`}
              >
                <User className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded border uppercase tracking-wider transition-colors duration-[1500ms] ${
                      nightActive
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                        : "bg-emerald-200/80 text-emerald-900 border-emerald-400/50"
                    }`}
                  >
                    Dossier // Verified
                  </span>
                  <span
                    style={{ color: "var(--world-ui-muted)" }}
                    className="text-xs font-mono transition-colors duration-[1500ms]"
                  >
                    Electronic Arts QA
                  </span>
                </div>
                <h2
                  style={{ color: "var(--world-ui-text)" }}
                  className="text-xl sm:text-2xl font-heading tracking-wide mt-1 transition-colors duration-[1500ms]"
                >
                  Surya CN
                </h2>
                <p className="text-xs font-mono font-bold text-emerald-500">
                  The Lazy Genius XD // QA Engineer &amp; Anti-Cheat Specialist
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className={`p-2 rounded-xl border transition-colors ${
                nightActive
                  ? "bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 border-zinc-800"
                  : "bg-zinc-200 text-zinc-700 hover:text-black hover:bg-zinc-300 border-zinc-300"
              }`}
              aria-label="Close dossier"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div
            className={`p-5 sm:p-6 overflow-y-auto space-y-6 text-xs sm:text-sm font-mono leading-relaxed ${
              nightActive ? "text-zinc-300" : "text-zinc-800"
            }`}
          >
            {/* Summary */}
            <div
              className={`p-4 rounded-xl border ${
                nightActive ? "bg-zinc-900/60 border-zinc-800" : "bg-[#f2ebd4] border-zinc-300/80 text-zinc-900"
              }`}
            >
              <h3
                className={`text-xs uppercase tracking-widest font-bold mb-2 flex items-center gap-2 ${
                  nightActive ? "text-emerald-400" : "text-emerald-800"
                }`}
              >
                <Award className="w-4 h-4" />
                <span>Executive Summary</span>
              </h3>
              <p>
                QA Engineer with over 6 years of specialized experience in anti-cheat validation and functionality testing for video games and platform software. Currently working on anti-cheat validation at Electronic Arts, focusing on EA&apos;s proprietary anti-cheat technology and Sony PlayStation TRC/TCR compliance.
              </p>
            </div>

            {/* EA & Javelin Anti-Cheat */}
            <div>
              <h3
                className={`text-xs uppercase tracking-widest font-bold mb-3 flex items-center gap-2 ${
                  nightActive ? "text-emerald-400" : "text-emerald-800"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Electronic Arts — Anti-Cheat Validation (Javelin)</span>
              </h3>
              <div className="space-y-2">
                <div
                  className={`p-3 rounded-lg border ${
                    nightActive ? "bg-zinc-900/40 border-zinc-800/80" : "bg-[#f4efe0] border-zinc-300/70"
                  }`}
                >
                  <span className={`font-bold block mb-1 ${nightActive ? "text-white" : "text-zinc-950"}`}>
                    Javelin Anti-Cheat Functionality &amp; Stability Testing
                  </span>
                  <p className={`text-xs ${nightActive ? "text-zinc-400" : "text-zinc-600"}`}>
                    Comprehensive testing of Javelin, EA&apos;s proprietary kernel-mode anti-cheat software, validating driver stability, process isolation, and bypass resistance on PC across EA Sports FC / FIFA titles.
                  </p>
                </div>

                <div
                  className={`p-3 rounded-lg border ${
                    nightActive ? "bg-zinc-900/40 border-zinc-800/80" : "bg-[#f4efe0] border-zinc-300/70"
                  }`}
                >
                  <span className={`font-bold block mb-1 ${nightActive ? "text-white" : "text-zinc-950"}`}>
                    PlayStation TRC / TCR Compliance
                  </span>
                  <p className={`text-xs ${nightActive ? "text-zinc-400" : "text-zinc-600"}`}>
                    Extensive experience executing and verifying Sony PlayStation Technical Requirements Checklist (TRC) compliance, including crash dump analysis, save-game persistence, suspend/resume handling, and user authentication stability.
                  </p>
                </div>
              </div>
            </div>

            {/* Technical Arsenal */}
            <div>
              <h3
                className={`text-xs uppercase tracking-widest font-bold mb-3 flex items-center gap-2 ${
                  nightActive ? "text-cyan-400" : "text-teal-800"
                }`}
              >
                <Terminal className="w-4 h-4" />
                <span>Core Competencies &amp; Technical Arsenal</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { label: "Discipline", val: "Anti-Cheat QA" },
                  { label: "Platform", val: "PC & PlayStation" },
                  { label: "Automation", val: "Playwright & TS" },
                  { label: "Languages", val: "TS, Python, C++" },
                  { label: "Compliance", val: "Sony TRC / TCR" },
                  { label: "Experience", val: "6+ Years" },
                ].map((item, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-lg border ${
                      nightActive ? "bg-zinc-900/60 border-zinc-800" : "bg-[#f2ebd4] border-zinc-300/70 text-zinc-900"
                    }`}
                  >
                    <span className={`text-[10px] uppercase block ${nightActive ? "text-zinc-500" : "text-zinc-500"}`}>
                      {item.label}
                    </span>
                    <span className={`font-bold text-xs ${nightActive ? "text-zinc-200" : "text-zinc-900"}`}>
                      {item.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Strip */}
          <div
            className={`p-4 border-t flex items-center justify-between text-xs font-mono ${
              nightActive ? "border-zinc-800 bg-zinc-900/80 text-zinc-400" : "border-zinc-300 bg-[#ede5cd] text-zinc-700"
            }`}
          >
            <span>
              Press{" "}
              <kbd
                className={`px-2 py-0.5 rounded border ${
                  nightActive
                    ? "bg-zinc-800 text-emerald-400 border-zinc-700"
                    : "bg-zinc-200 text-emerald-800 border-zinc-400 font-bold"
                }`}
              >
                ESC
              </kbd>{" "}
              to return to city
            </span>

            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all shadow-pixel ${
                nightActive
                  ? "bg-emerald-500 hover:bg-emerald-400 text-black"
                  : "bg-emerald-700 hover:bg-emerald-600 text-white"
              }`}
            >
              Close Dossier
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
