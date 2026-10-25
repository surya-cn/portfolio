"use client";

import { useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Navigation, Compass, Sparkles, Lock, MapPin, Power, RotateCw } from "lucide-react";
import { WORLD_DISTRICTS } from "./worldConfig";
import { PortalState } from "./portalState";

interface FastTravelOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  currentDistrictId: string;
  onOpenPortal: (districtId: string) => void;
  activePortalId?: string | null;
  portalState?: PortalState;
  dayFactor?: number;
}

export default function FastTravelOverlay({
  isOpen,
  onClose,
  currentDistrictId,
  onOpenPortal,
  activePortalId = null,
  portalState = "OFF",
}: FastTravelOverlayProps) {
  // Ordered district list: 1=City, 2=Arcade, 3=Valley, 4=Tech Foundry, 5=Comms Tower
  const districts = useMemo(() => {
    const list = [
      WORLD_DISTRICTS.city,
      WORLD_DISTRICTS.arcade,
      WORLD_DISTRICTS.valley,
      WORLD_DISTRICTS.skills,
      WORLD_DISTRICTS.contact,
    ].filter(Boolean);
    return list;
  }, []);

  // Keyboard shortcut listener for Number keys (1 to 4/5) and Escape (Close)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      // Check number keys 1 to 5
      let targetIndex = -1;
      if (e.code === "Digit1" || e.code === "Numpad1" || e.key === "1") targetIndex = 0;
      else if (e.code === "Digit2" || e.code === "Numpad2" || e.key === "2") targetIndex = 1;
      else if (e.code === "Digit3" || e.code === "Numpad3" || e.key === "3") targetIndex = 2;
      else if (e.code === "Digit4" || e.code === "Numpad4" || e.key === "4") targetIndex = 3;
      else if (e.code === "Digit5" || e.code === "Numpad5" || e.key === "5") targetIndex = 4;

      if (targetIndex >= 0 && targetIndex < districts.length) {
        e.preventDefault();
        const selected = districts[targetIndex];
        if (selected && selected.isActive && selected.id !== currentDistrictId) {
          onOpenPortal(selected.id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, onOpenPortal, currentDistrictId, districts]);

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
          {/* Modal Container with Fixed Locked Palette */}
          <motion.div
            initial={{ scale: 0.94, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 0 50px rgba(0, 0, 0, 0.9), 0 0 25px rgba(34, 211, 238, 0.2)",
            }}
            className="relative w-full max-w-2xl rounded-2xl border-2 p-6 flex flex-col gap-5 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b pb-4 border-[var(--world-ui-border,#263349)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--world-ui-accent,#22d3ee)]">
                    TRANSIT MATRIX // PORTAL CONSOLE
                  </span>
                  <h3 className="text-xl font-heading tracking-wide uppercase font-black text-[var(--world-ui-text,#f1f5f9)]">
                    TRAVEL MAP
                  </h3>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Close travel map directory"
                className="p-1.5 rounded-lg border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#aab6cb)] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subtitle / Instructions */}
            <p className="text-xs text-[var(--world-ui-muted,#aab6cb)] -mt-2 leading-relaxed">
              Select a sector to activate its transit portal, or press number keys{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-accent,#22d3ee)] font-bold">
                1
              </kbd>{" "}
              to{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-accent,#22d3ee)] font-bold">
                4
              </kbd>
              . Press{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#aab6cb)] font-bold">
                ESC
              </kbd>{" "}
              to exit without opening.
            </p>

            {/* District Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto pr-1">
              {districts.map((district, index) => {
                const keyNum = index + 1;
                const isCurrent = district.id === currentDistrictId;
                const isDormant = !district.isActive;
                const isThisPortalActive = activePortalId === district.id;

                let rowStatus: "CURRENT" | "COMING_SOON" | "OFFLINE" | "OPENING" | "ONLINE" | "SHUTTING_DOWN" = "OFFLINE";
                if (isCurrent) rowStatus = "CURRENT";
                else if (isDormant) rowStatus = "COMING_SOON";
                else if (isThisPortalActive) {
                  if (portalState === "ONLINE") rowStatus = "ONLINE";
                  else if (portalState === "BOOTING") rowStatus = "OPENING";
                  else if (portalState === "SHUTTING_DOWN") rowStatus = "SHUTTING_DOWN";
                  else rowStatus = "OFFLINE";
                }

                return (
                  <div
                    key={district.id}
                    className={`flex flex-col justify-between p-4 rounded-xl border transition-all ${
                      isCurrent
                        ? "bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)] shadow-[0_0_20px_rgba(34,211,238,0.2)]"
                        : rowStatus === "ONLINE"
                        ? "bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)] shadow-[0_0_25px_rgba(34,211,238,0.3)]"
                        : rowStatus === "OPENING"
                        ? "bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-warning,#fbbf24)] shadow-[0_0_20px_rgba(251,191,36,0.25)]"
                        : !isDormant
                        ? "bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] hover:border-[var(--world-ui-accent,#22d3ee)] hover:shadow-[0_0_20px_rgba(34,211,238,0.25)]"
                        : "bg-[var(--world-ui-bg,#0b1220)] border-[var(--world-ui-border,#263349)] opacity-60"
                    }`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-black bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-accent,#22d3ee)]">
                            {keyNum}
                          </span>
                          <span className="text-sm font-bold font-heading uppercase text-[var(--world-ui-text,#f1f5f9)]">
                            {district.name}
                          </span>
                        </div>

                        {/* Status Badges */}
                        {rowStatus === "CURRENT" && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] font-bold flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" /> CURRENT
                          </span>
                        )}
                        {rowStatus === "COMING_SOON" && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#aab6cb)] font-bold flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> COMING SOON
                          </span>
                        )}
                        {rowStatus === "ONLINE" && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] font-bold flex items-center gap-1 animate-pulse">
                            <Sparkles className="w-2.5 h-2.5" /> ONLINE
                          </span>
                        )}
                        {rowStatus === "OPENING" && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-warning,#fbbf24)] text-[var(--world-ui-warning,#fbbf24)] font-bold flex items-center gap-1 animate-pulse">
                            <RotateCw className="w-2.5 h-2.5 animate-spin" /> OPENING
                          </span>
                        )}
                        {rowStatus === "SHUTTING_DOWN" && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-warning,#fbbf24)] text-[var(--world-ui-warning,#fbbf24)] font-bold flex items-center gap-1">
                            SHUTTING DOWN
                          </span>
                        )}
                        {rowStatus === "OFFLINE" && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#aab6cb)] font-bold flex items-center gap-1">
                            <Power className="w-2.5 h-2.5" /> OFFLINE
                          </span>
                        )}
                      </div>

                      <span className="text-[10px] text-[var(--world-ui-accent,#22d3ee)] font-mono">
                        {district.subtitle}
                      </span>
                      <p className="text-[11px] text-[var(--world-ui-muted,#aab6cb)] line-clamp-2 mt-1">
                        {district.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[var(--world-ui-border,#263349)] flex items-center justify-end">
                      {isCurrent ? (
                        <div className="w-full py-2 px-3 rounded-lg bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-accent,#22d3ee)] font-bold text-xs flex items-center justify-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>CURRENT LOCATION</span>
                        </div>
                      ) : isDormant ? (
                        <button
                          disabled
                          className="w-full py-2 px-3 rounded-lg bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#aab6cb)] opacity-50 font-bold text-xs cursor-not-allowed text-center"
                        >
                          COMING SOON [{keyNum}]
                        </button>
                      ) : rowStatus === "ONLINE" ? (
                        <button
                          onClick={() => onOpenPortal(district.id)}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[var(--world-ui-accent,#22d3ee)] hover:brightness-110 text-[var(--world-ui-bg,#0b1220)] font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5 fill-current" />
                          <span>PORTAL ONLINE // VIEW</span>
                          <kbd className="px-1.5 py-0.5 rounded bg-[var(--world-ui-bg,#0b1220)] text-[var(--world-ui-accent,#22d3ee)] text-[10px] font-black">
                            [{keyNum}]
                          </kbd>
                        </button>
                      ) : rowStatus === "OPENING" ? (
                        <button
                          disabled
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-warning,#fbbf24)] text-[var(--world-ui-warning,#fbbf24)] font-bold text-xs cursor-wait"
                        >
                          <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          <span>OPENING PORTAL...</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => onOpenPortal(district.id)}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[var(--world-ui-accent,#22d3ee)] hover:brightness-110 text-[var(--world-ui-bg,#0b1220)] font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>OPEN PORTAL</span>
                          <kbd className="px-1.5 py-0.5 rounded bg-[var(--world-ui-bg,#0b1220)] text-[var(--world-ui-accent,#22d3ee)] text-[10px] font-black">
                            [{keyNum}]
                          </kbd>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
