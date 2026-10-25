"use client";

import { useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Navigation, Compass, Sparkles, Lock, MapPin } from "lucide-react";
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
      else if (e.code === "KeyF") {
        // Fallback F key: travel to first active other district
        const otherActive = districts.find((d) => d.isActive && d.id !== currentDistrictId);
        if (otherActive) {
          e.preventDefault();
          onSelectDistrict(otherActive.id);
          return;
        }
      }

      if (targetIndex >= 0 && targetIndex < districts.length) {
        e.preventDefault();
        const selected = districts[targetIndex];
        if (selected && selected.isActive && selected.id !== currentDistrictId) {
          onSelectDistrict(selected.id);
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-none font-mono pointer-events-auto backdrop-blur-md bg-black/80"
        >
          {/* Modal Container with Fixed Dark Palette (consistent at both day & night) */}
          <motion.div
            initial={{ scale: 0.94, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "rgba(10, 15, 26, 0.97)",
              borderColor: "#00f0ff",
              color: "#ffffff",
              boxShadow: "0 0 50px rgba(0, 0, 0, 0.9), 0 0 25px rgba(0, 240, 255, 0.2)",
            }}
            className="relative w-full max-w-2xl rounded-2xl border-2 p-6 flex flex-col gap-5 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b pb-4 border-slate-700/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border bg-cyan-950/80 border-cyan-500 text-cyan-400">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-cyan-400">
                    TRANSIT MATRIX // WAYPOINT DIRECTORY
                  </span>
                  <h3 className="text-xl font-heading tracking-wide uppercase font-black text-white">
                    TRAVEL MAP
                  </h3>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Close travel map directory"
                className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subtitle / Instructions */}
            <p className="text-xs text-slate-300 -mt-2 leading-relaxed">
              Select an active sector to initiate instant transit, or press number keys{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300 font-bold">
                1
              </kbd>{" "}
              to{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300 font-bold">
                4
              </kbd>
              . Press{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-zinc-300 font-bold">
                ESC
              </kbd>{" "}
              to exit without travelling.
            </p>

            {/* District Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto pr-1">
              {districts.map((district, index) => {
                const keyNum = index + 1;
                const isCurrent = district.id === currentDistrictId;
                const canTravel = district.isActive && !isCurrent;

                return (
                  <div
                    key={district.id}
                    className={`flex flex-col justify-between p-4 rounded-xl border transition-all ${
                      isCurrent
                        ? "bg-emerald-950/40 border-emerald-500/80 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                        : canTravel
                        ? "bg-slate-900/90 border-cyan-500/60 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(0,240,255,0.25)]"
                        : "bg-slate-900/40 border-slate-800/80 opacity-60"
                    }`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-black bg-slate-800 border border-slate-700 text-cyan-300">
                            {keyNum}
                          </span>
                          <span className="text-sm font-bold font-heading uppercase text-white">
                            {district.name}
                          </span>
                        </div>
                        {isCurrent && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500 text-emerald-400 font-bold flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" /> CURRENT
                          </span>
                        )}
                        {!district.isActive && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-400 font-bold flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> COMING SOON
                          </span>
                        )}
                        {canTravel && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500 text-cyan-300 font-bold flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> ACTIVE
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-cyan-400 font-mono">
                        {district.subtitle}
                      </span>
                      <p className="text-[11px] text-slate-300 line-clamp-2 mt-1">
                        {district.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-end">
                      {isCurrent ? (
                        <div className="w-full py-2 px-3 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 font-bold text-xs flex items-center justify-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>CURRENT LOCATION</span>
                        </div>
                      ) : canTravel ? (
                        <button
                          onClick={() => onSelectDistrict(district.id)}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5 fill-black" />
                          <span>TRAVEL THERE</span>
                          <kbd className="px-1.5 py-0.5 rounded bg-cyan-600 text-black text-[10px] font-black">
                            [{keyNum}]
                          </kbd>
                        </button>
                      ) : (
                        <button
                          disabled
                          className="w-full py-2 px-3 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs cursor-not-allowed text-center"
                        >
                          Coming Soon [{keyNum}]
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
