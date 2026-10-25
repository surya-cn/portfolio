"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Navigation, Compass, Sparkles, Lock } from "lucide-react";
import { WORLD_DISTRICTS } from "./worldConfig";

interface FastTravelOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  currentDistrictId: string;
  onSelectDistrict: (districtId: string) => void;
  dayFactor: number;
}

export default function FastTravelOverlay({
  isOpen,
  onClose,
  currentDistrictId,
  onSelectDistrict,
  dayFactor,
}: FastTravelOverlayProps) {
  const isNight = dayFactor < 0.5;
  const districts = Object.values(WORLD_DISTRICTS);

  // Keyboard shortcut listener for F (Fast Travel to first active other district) and Escape (Close)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.code === "KeyF") {
        e.preventDefault();
        // Find the active destination that is not current
        const target = districts.find((d) => d.isActive && d.id !== currentDistrictId);
        if (target) {
          onSelectDistrict(target.id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, onSelectDistrict, currentDistrictId, districts]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-none font-mono pointer-events-auto backdrop-blur-md ${
            isNight ? "bg-black/80" : "bg-black/55"
          }`}
        >
          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.94, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg)",
              borderColor: "var(--world-ui-accent)",
              color: "var(--world-ui-text)",
              textShadow: "var(--world-ui-text-shadow)",
            }}
            className="relative w-full max-w-2xl rounded-2xl border-2 p-6 shadow-[0_0_50px_rgba(0,0,0,0.85)] flex flex-col gap-5 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b pb-4 border-[var(--world-ui-border)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border bg-emerald-950/80 border-emerald-500 text-emerald-400">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span
                    style={{ color: "var(--world-ui-muted)" }}
                    className="text-[10px] uppercase tracking-widest font-bold"
                  >
                    DIRECTORY // FAST TRAVEL GATEWAY
                  </span>
                  <h3 className="text-lg font-heading tracking-wide uppercase font-black text-white">
                    District Waypoint Transit
                  </h3>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Close fast travel directory"
                className="p-1.5 rounded-lg border border-[var(--world-ui-border)] hover:bg-zinc-800/80 text-[var(--world-ui-muted)] hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subtitle / Instructions */}
            <p className="text-xs text-[var(--world-ui-muted)] -mt-2">
              Select an active sector to initiate immediate spatial translocation, or press{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-cyan-300 font-bold">
                F
              </kbd>{" "}
              to travel to the active gateway. Press{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold">
                ESC
              </kbd>{" "}
              to exit without travelling.
            </p>

            {/* District Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto pr-1">
              {districts.map((district) => {
                const isCurrent = district.id === currentDistrictId;
                const canTravel = district.isActive && !isCurrent;

                return (
                  <div
                    key={district.id}
                    className={`flex flex-col justify-between p-4 rounded-xl border transition-all ${
                      isCurrent
                        ? "bg-zinc-900/60 border-zinc-700/80 opacity-80"
                        : canTravel
                        ? "bg-black/50 border-cyan-500/50 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(0,240,255,0.2)]"
                        : "bg-black/30 border-zinc-800/60 opacity-60"
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold font-heading uppercase text-white">
                          {district.name}
                        </span>
                        {isCurrent && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500 text-emerald-400 font-bold">
                            CURRENT
                          </span>
                        )}
                        {!district.isActive && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-400 font-bold flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> COMING SOON
                          </span>
                        )}
                        {canTravel && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500 text-cyan-300 font-bold flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> ACTIVE
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-cyan-400/90 font-mono">
                        {district.subtitle}
                      </span>
                      <p className="text-[11px] text-[var(--world-ui-muted)] line-clamp-2 mt-1">
                        {district.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-end">
                      {isCurrent ? (
                        <span className="text-[11px] text-zinc-500 font-bold">You are here</span>
                      ) : canTravel ? (
                        <button
                          onClick={() => onSelectDistrict(district.id)}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5 fill-black" />
                          <span>TRAVEL THERE</span>
                          <kbd className="px-1 py-0.2 rounded bg-cyan-600 text-black text-[10px] font-black">
                            F
                          </kbd>
                        </button>
                      ) : (
                        <button
                          disabled
                          className="w-full py-2 px-3 rounded-lg bg-zinc-800 text-zinc-500 font-bold text-xs cursor-not-allowed text-center"
                        >
                          Coming Soon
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
