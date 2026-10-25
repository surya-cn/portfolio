"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, User, HelpCircle, X, Moon, Sun, BedDouble } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WorldContextMenuProps {
  onOpenBillboard: () => void;
  onSleep: () => void;
  onToggleTheme: () => void;
  isNight?: boolean;
  dayFactor?: number;
  isSleeping?: boolean;
}

export default function WorldContextMenu({
  onOpenBillboard,
  onSleep,
  onToggleTheme,
  dayFactor = 1.0,
  isSleeping = false,
}: WorldContextMenuProps) {
  const isNight = dayFactor < 0.5;
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [showControlsHelp, setShowControlsHelp] = useState(false);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      // If sleeping, suppress context menu
      if (isSleeping) return;

      // Keep inside window bounds
      const x = Math.min(e.clientX, window.innerWidth - 230);
      const y = Math.min(e.clientY, window.innerHeight - 260);
      setMenuPos({ x, y });
    };

    const handleClick = () => {
      setMenuPos(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuPos(null);
        setShowControlsHelp(false);
      }
    };

    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("click", handleClick);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("click", handleClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSleeping]);

  if (isSleeping) return null;

  return (
    <>
      <AnimatePresence>
        {menuPos && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.12 }}
            style={{
              top: menuPos.y,
              left: menuPos.x,
              backgroundColor: "var(--world-ui-bg)",
              borderColor: "var(--world-ui-border)",
              color: "var(--world-ui-text)",
            }}
            className="fixed z-[100] w-56 p-1.5 rounded-xl border-2 shadow-[0_0_35px_rgba(0,0,0,0.85)] text-left font-mono select-none pointer-events-auto backdrop-blur-md transition-all duration-[1500ms] ease-out"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{ borderColor: "var(--world-ui-border)", color: "var(--world-ui-muted)" }}
              className="px-3 py-1.5 border-b text-[10px] uppercase tracking-widest font-bold transition-colors duration-[1500ms]"
            >
              World Menu
            </div>

            <div className="py-1 space-y-0.5 text-xs">
              {/* Option 1: Switch to Classic Site */}
              <Link
                href="/classic"
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg font-bold transition-colors ${
                  isNight
                    ? "text-[var(--accent-yellow)] hover:bg-zinc-800/80 hover:text-amber-300"
                    : "text-amber-800 hover:bg-amber-100/80 hover:text-amber-950"
                }`}
                onClick={() => setMenuPos(null)}
              >
                <Zap className="w-4 h-4 text-[var(--accent-yellow)]" />
                <span>Switch to Classic</span>
              </Link>

              {/* Option 2: Sleep (Fade out & jump time) */}
              <button
                onClick={() => {
                  setMenuPos(null);
                  onSleep();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors font-medium ${
                  isNight
                    ? "text-cyan-300 hover:bg-zinc-800/80 hover:text-white"
                    : "text-teal-800 hover:bg-teal-100/70 hover:text-teal-950"
                }`}
              >
                <BedDouble className="w-4 h-4 text-cyan-400" />
                <span>Sleep ({isNight ? "to Day" : "to Night"})</span>
              </button>

              {/* Option 3: Switch Theme directly */}
              <button
                onClick={() => {
                  setMenuPos(null);
                  onToggleTheme();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors font-medium ${
                  isNight
                    ? "text-amber-300 hover:bg-zinc-800/80 hover:text-white"
                    : "text-amber-800 hover:bg-amber-100/70 hover:text-amber-950"
                }`}
              >
                {isNight ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-purple-600" />
                )}
                <span>Switch Theme ({isNight ? "Day" : "Night"})</span>
              </button>

              {/* Option 4: Inspect Billboard */}
              <button
                onClick={() => {
                  setMenuPos(null);
                  onOpenBillboard();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${
                  isNight
                    ? "text-zinc-200 hover:bg-zinc-800/80 hover:text-white"
                    : "text-zinc-800 hover:bg-zinc-200/80 hover:text-black"
                }`}
              >
                <User className="w-4 h-4 text-emerald-500" />
                <span>About Surya CN</span>
              </button>

              {/* Option 5: Controls Help */}
              <button
                onClick={() => {
                  setMenuPos(null);
                  setShowControlsHelp(true);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${
                  isNight
                    ? "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200"
                    : "text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-900"
                }`}
              >
                <HelpCircle className="w-4 h-4 text-cyan-400" />
                <span>Controls Guide</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls Help Modal */}
      <AnimatePresence>
        {showControlsHelp && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm pointer-events-auto select-none font-mono">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-sm p-6 rounded-xl border text-left ${
                isNight
                  ? "bg-zinc-950 border-zinc-800 text-zinc-300"
                  : "bg-[#fbf9ee] border-zinc-300 text-zinc-800 shadow-xl"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-heading uppercase tracking-wider">
                  Controls Guide
                </h3>
                <button
                  onClick={() => setShowControlsHelp(false)}
                  className="p-1 rounded bg-zinc-800/40 hover:bg-zinc-800/80"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div
                  className={`flex items-center justify-between p-2 rounded border ${
                    isNight ? "bg-zinc-900/60 border-zinc-800/80" : "bg-[#f2ebd4] border-zinc-300/80"
                  }`}
                >
                  <span className="text-zinc-500">Movement</span>
                  <span className="text-emerald-500 font-bold">W / A / S / D</span>
                </div>
                <div
                  className={`flex items-center justify-between p-2 rounded border ${
                    isNight ? "bg-zinc-900/60 border-zinc-800/80" : "bg-[#f2ebd4] border-zinc-300/80"
                  }`}
                >
                  <span className="text-zinc-500">Orbit Camera</span>
                  <span className="text-cyan-500 font-bold">Mouse Drag</span>
                </div>
                <div
                  className={`flex items-center justify-between p-2 rounded border ${
                    isNight ? "bg-zinc-900/60 border-zinc-800/80" : "bg-[#f2ebd4] border-zinc-300/80"
                  }`}
                >
                  <span className="text-zinc-500">Auto-Follow Camera</span>
                  <span className="font-bold">GTA Style</span>
                </div>
                <div
                  className={`flex items-center justify-between p-2 rounded border ${
                    isNight ? "bg-zinc-900/60 border-zinc-800/80" : "bg-[#f2ebd4] border-zinc-300/80"
                  }`}
                >
                  <span className="text-zinc-500">Inspect Billboard</span>
                  <span className="text-amber-500 font-bold">[E] Key</span>
                </div>
                <div
                  className={`flex items-center justify-between p-2 rounded border ${
                    isNight ? "bg-zinc-900/60 border-zinc-800/80" : "bg-[#f2ebd4] border-zinc-300/80"
                  }`}
                >
                  <span className="text-zinc-500">Exit Billboard</span>
                  <span className="text-red-500 font-bold">[ESC] Key</span>
                </div>
                <div
                  className={`flex items-center justify-between p-2 rounded border ${
                    isNight ? "bg-zinc-900/60 border-zinc-800/80" : "bg-[#f2ebd4] border-zinc-300/80"
                  }`}
                >
                  <span className="text-zinc-500">Sleep / Switch Theme</span>
                  <span className="text-purple-500 font-bold">Right-Click</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
