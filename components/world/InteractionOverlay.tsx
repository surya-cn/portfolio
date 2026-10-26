"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Shield, Gamepad2, ExternalLink } from "lucide-react";
import Link from "next/link";
import { InteractionTarget } from "./CharacterController";
import MarioRunner from "@/components/games/MarioRunner";
import SpaceInvadersDX from "@/components/games/SpaceInvadersDX";
import BlockMatrix from "@/components/games/BlockMatrix";
import { ARCADE_TITLES } from "@/components/games/arcadeConfig";

interface InteractionOverlayProps {
  target: InteractionTarget | null;
  isOpen: boolean;
  onClose: () => void;
  dayFactor?: number;
}

// =========================================================================
// REAL PROJECT POD SUMMARY DETAILS (From lib/data.ts)
// =========================================================================

interface PodDetailDef {
  organization: string;
  role: string;
  summary: string;
  tags: string[];
  linkText: string;
  linkHref: string;
}

const POD_DETAILS: Record<string, PodDetailDef> = {
  "javelin-anticheat": {
    organization: "Electronic Arts Games India Pvt. Ltd.",
    role: "QA 2 – Anti-Cheat & AdTech Validation Tester",
    summary:
      "Deep technical security analysis on EA's proprietary 'Javelin' anti-cheat system. Executed kernel-level (Ring 0) disruption tests, verified driver integrity, VM detection behavior, and third-party overlay integrations (Discord, Steam, NVIDIA). Validated Steam Depot migration across 16 live AAA titles simultaneously.",
    tags: ["Ring 0 / Kernel", "WinDbg", "Anti-Cheat", "ProcMon", "Steam Depots"],
    linkText: "View EA Experience in Career Dossier",
    linkHref: "/classic/about",
  },
  "playstation-compliance": {
    organization: "Side (Formerly Pole to Win)",
    role: "Senior Test Engineer",
    summary:
      "Directed PlayStation TRC platform compliance sweeps on physical DevKit hardware, filing 200+ certification blockers to secure platform launch approval. Managed age-rating certification checks across ESRB, PEGI, and CERO standards via PMATS, owning testing for major 3D platformers.",
    tags: ["PlayStation DevKit", "TRC Compliance", "PMATS", "JIRA", "Cross-Platform"],
    linkText: "View Platform Certification Details",
    linkHref: "/classic/about",
  },
  "adtech-pipeline": {
    organization: "Electronic Arts Games India Pvt. Ltd.",
    role: "AdTech Network Telemetry Validator",
    summary:
      "Audited real-time mobile ad pipelines (iOS/Android) via Charles Proxy and ADB logcat. Verified GDPR, CCPA, and COPPA data privacy compliance, monitored telemetry beacons, and tracked network payloads across multiple live commercial ad SDKs.",
    tags: ["Charles Proxy", "ADB Logcat", "GDPR / CCPA", "Wireshark", "ironSource"],
    linkText: "View Security & AdTech Experience",
    linkHref: "/classic/about",
  },
};

// =========================================================================
// MAIN INTERACTION OVERLAY MODAL (Locked Fixed Palette, CRT Window)
// =========================================================================

export default function InteractionOverlay({
  target,
  isOpen,
  onClose,
}: InteractionOverlayProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.code === "Escape") {
        // If an inner easter egg modal is active, let it handle Escape
        if (typeof document !== "undefined" && document.querySelector('[data-easter-egg-modal="true"]')) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!target || target.type === "sign" || target.type === "kiosk") return null;

  const isCabinet = target.type === "cabinet";
  const podData = !isCabinet ? POD_DETAILS[target.id] : null;

  const cabinetTitle =
    target.id === "mario-run"
      ? ARCADE_TITLES.mario
      : target.id === "space-invaders"
      ? ARCADE_TITLES.invaders
      : target.id === "tetris-matrix"
      ? ARCADE_TITLES.matrix
      : target.name;

  const controlsHint =
    target.id === "mario-run"
      ? "Space / ↑: Jump | P: Pause"
      : target.id === "space-invaders"
      ? "← / →: Move | Space: Fire | P: Pause"
      : "← / →: Move | ↑: Rotate | ↓: Soft Drop | Space: Hard Drop | P: Pause";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-none font-mono pointer-events-auto backdrop-blur-md bg-black/80"
        >
          {/* Main Modal Card (Using locked palette: #0b1220 at 0.96 opacity, #263349 border) */}
          <motion.div
            initial={{ scale: 0.92, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 0 60px rgba(0, 0, 0, 0.9), 0 0 25px rgba(34, 211, 238, 0.15)",
            }}
            className="relative w-full max-w-2xl rounded-2xl border-2 p-6 flex flex-col gap-5 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b pb-4 border-[var(--world-ui-border,#263349)]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                    isCabinet
                      ? "bg-cyan-950/80 border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]"
                      : "bg-emerald-950/80 border-emerald-500 text-emerald-400"
                  }`}
                >
                  {isCabinet ? <Gamepad2 className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--world-ui-accent,#22d3ee)]">
                    {isCabinet ? "ARCADE SECTOR // RETRO TERMINAL" : "PROJECT POD // SECURITY DOSSIER"}
                  </span>
                  <h3 className="text-lg font-heading tracking-wide uppercase font-black text-[var(--world-ui-text,#f1f5f9)]">
                    {isCabinet ? cabinetTitle : target.name}
                  </h3>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="p-1.5 rounded-lg border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#aab6cb)] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Content */}
            <div className="flex flex-col gap-4 text-xs leading-relaxed">
              {isCabinet ? (
                <>
                  {target.id === "mario-run" && <MarioRunner />}
                  {target.id === "space-invaders" && <SpaceInvadersDX />}
                  {target.id === "tetris-matrix" && <BlockMatrix />}

                  {/* Secondary Text Link to Classic Site (Never main action) */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[var(--world-ui-muted,#aab6cb)]">
                      Controls: <span className="text-[var(--world-ui-accent,#22d3ee)] font-bold">{controlsHint}</span>
                    </span>
                    <Link
                      href="/classic#game-terminal"
                      className="text-[11px] text-[var(--world-ui-muted,#aab6cb)] hover:text-[var(--world-ui-accent,#22d3ee)] underline transition-colors"
                    >
                      Open in classic site →
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  {/* Real Project Pod Content */}
                  <p className="text-[var(--world-ui-text,#f1f5f9)] text-xs leading-relaxed">
                    {podData?.summary || "Enterprise security validation and compliance architecture."}
                  </p>

                  <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[11px]">
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted,#aab6cb)]">ORGANIZATION:</span>
                      <span className="font-bold text-[var(--world-ui-text,#f1f5f9)]">
                        {podData?.organization || "Electronic Arts"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted,#aab6cb)]">ENGINEERING ROLE:</span>
                      <span className="font-bold text-[var(--world-ui-accent,#22d3ee)]">
                        {podData?.role || "QA Engineer"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {podData?.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded text-[10px] bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#aab6cb)] font-bold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {podData && (
                    <div className="flex items-center justify-between pt-2">
                      <Link
                        href={podData.linkHref}
                        className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-[var(--world-ui-bg,#0b1220)] bg-[var(--world-ui-accent,#22d3ee)] hover:brightness-110 transition-all active:scale-95 cursor-pointer shadow-md"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{podData.linkText}</span>
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Status & Escape Hint */}
            <div className="flex items-center justify-between pt-3 border-t border-[var(--world-ui-border,#263349)] text-[10px] text-[var(--world-ui-muted,#aab6cb)]">
              <span>ACTIVE SESSION // SURYA CN 3D</span>
              <span className="px-2 py-0.5 rounded bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-text,#f1f5f9)] font-bold border border-[var(--world-ui-border,#263349)]">
                [ ESC TO CLOSE ]
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
