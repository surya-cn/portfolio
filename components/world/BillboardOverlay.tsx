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
}: BillboardOverlayProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md pointer-events-auto select-none font-mono">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 15 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          style={{
            backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
            borderColor: "var(--world-ui-border, #263349)",
            color: "var(--world-ui-text, #f1f5f9)",
            boxShadow: "0 0 60px rgba(0, 0, 0, 0.9), 0 0 25px rgba(34, 211, 238, 0.15)",
          }}
          className="relative w-full max-w-2xl max-h-[85vh] border-2 rounded-2xl flex flex-col overflow-hidden text-left"
        >
          {/* Top Decorative Cyber Stripe */}
          <div className="w-full h-1.5 bg-gradient-to-r from-[var(--world-ui-accent,#22d3ee)] via-cyan-400 to-[var(--world-ui-warning,#fbbf24)]" />

          {/* Header */}
          <div
            style={{ borderColor: "var(--world-ui-border, #263349)" }}
            className="p-5 sm:p-6 border-b flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]">
                <User className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded border uppercase tracking-wider bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-accent,#22d3ee)] border-[var(--world-ui-border,#263349)] font-bold">
                    Dossier // Verified
                  </span>
                  <span
                    style={{ color: "var(--world-ui-muted, #aab6cb)" }}
                    className="text-xs font-mono"
                  >
                    Electronic Arts QA
                  </span>
                </div>
                <h2
                  style={{ color: "var(--world-ui-text, #f1f5f9)" }}
                  className="text-xl sm:text-2xl font-heading tracking-wide mt-1 font-black"
                >
                  Surya CN
                </h2>
                <p className="text-xs font-mono font-bold text-[var(--world-ui-accent,#22d3ee)]">
                  The Lazy Genius XD // QA Engineer &amp; Anti-Cheat Specialist
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#aab6cb)] hover:text-white transition-colors cursor-pointer"
              aria-label="Close dossier"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs sm:text-sm font-mono leading-relaxed text-[var(--world-ui-text,#f1f5f9)]">
            {/* Summary */}
            <div className="p-4 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)]">
              <h3 className="text-xs uppercase tracking-widest font-bold mb-2 flex items-center gap-2 text-[var(--world-ui-accent,#22d3ee)]">
                <Award className="w-4 h-4" />
                <span>Executive Summary</span>
              </h3>
              <p className="text-[var(--world-ui-muted,#aab6cb)] leading-relaxed">
                QA Engineer with over 6 years of specialized experience in anti-cheat validation and functionality testing for video games and platform software. Currently working on anti-cheat validation at Electronic Arts, focusing on EA&apos;s proprietary anti-cheat technology and Sony PlayStation TRC/TCR compliance.
              </p>
            </div>

            {/* EA & Javelin Anti-Cheat */}
            <div>
              <h3 className="text-xs uppercase tracking-widest font-bold mb-3 flex items-center gap-2 text-[var(--world-ui-accent,#22d3ee)]">
                <ShieldCheck className="w-4 h-4" />
                <span>Electronic Arts — Anti-Cheat Validation (Javelin)</span>
              </h3>
              <div className="space-y-2">
                <div className="p-3 rounded-lg border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)]">
                  <span className="font-bold block mb-1 text-[var(--world-ui-text,#f1f5f9)]">
                    Javelin Anti-Cheat Functionality &amp; Stability Testing
                  </span>
                  <p className="text-xs text-[var(--world-ui-muted,#aab6cb)] leading-relaxed">
                    Comprehensive testing of Javelin, EA&apos;s proprietary kernel-mode anti-cheat software, validating driver stability, process isolation, and bypass resistance on PC across EA Sports FC / FIFA titles.
                  </p>
                </div>

                <div className="p-3 rounded-lg border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)]">
                  <span className="font-bold block mb-1 text-[var(--world-ui-text,#f1f5f9)]">
                    PlayStation TRC / TCR Compliance
                  </span>
                  <p className="text-xs text-[var(--world-ui-muted,#aab6cb)] leading-relaxed">
                    Extensive experience executing and verifying Sony PlayStation Technical Requirements Checklist (TRC) compliance, including crash dump analysis, save-game persistence, suspend/resume handling, and user authentication stability.
                  </p>
                </div>
              </div>
            </div>

            {/* Technical Arsenal */}
            <div>
              <h3 className="text-xs uppercase tracking-widest font-bold mb-3 flex items-center gap-2 text-[var(--world-ui-accent,#22d3ee)]">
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
                    className="p-2.5 rounded-lg border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)]"
                  >
                    <span className="text-[10px] uppercase block text-[var(--world-ui-muted,#aab6cb)]">
                      {item.label}
                    </span>
                    <span className="font-bold text-xs text-[var(--world-ui-text,#f1f5f9)]">
                      {item.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Strip */}
          <div className="p-4 border-t border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] flex items-center justify-between text-xs font-mono text-[var(--world-ui-muted,#aab6cb)]">
            <span>
              Press{" "}
              <kbd className="px-2 py-0.5 rounded border bg-[var(--world-ui-bg,#0b1220)] border-[var(--world-ui-border,#263349)] text-[var(--world-ui-accent,#22d3ee)] font-bold">
                ESC
              </kbd>{" "}
              to return to city
            </span>

            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all bg-[var(--world-ui-accent,#22d3ee)] hover:brightness-110 text-[var(--world-ui-bg,#0b1220)] cursor-pointer shadow-md"
            >
              Close Dossier
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
