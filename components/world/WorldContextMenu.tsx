"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, User, HelpCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WorldContextMenuProps {
  onOpenBillboard: () => void;
}

export default function WorldContextMenu({ onOpenBillboard }: WorldContextMenuProps) {
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [showControlsHelp, setShowControlsHelp] = useState(false);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      // Keep inside window bounds
      const x = Math.min(e.clientX, window.innerWidth - 220);
      const y = Math.min(e.clientY, window.innerHeight - 180);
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
  }, []);

  return (
    <>
      <AnimatePresence>
        {menuPos && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.12 }}
            style={{ top: menuPos.y, left: menuPos.x }}
            className="fixed z-[100] w-52 p-1.5 rounded-xl bg-zinc-950/95 border-2 border-emerald-500/60 shadow-[0_0_30px_rgba(0,0,0,0.85)] text-left font-mono select-none pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-1.5 border-b border-zinc-800 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
              World Menu
            </div>

            <div className="py-1 space-y-0.5 text-xs">
              {/* Option 1: Switch to Classic Site */}
              <Link
                href="/classic"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[var(--accent-yellow)] hover:bg-zinc-800/80 hover:text-amber-300 transition-colors font-bold"
                onClick={() => setMenuPos(null)}
              >
                <Zap className="w-4 h-4 text-[var(--accent-yellow)]" />
                <span>Switch to Classic</span>
              </Link>

              {/* Option 2: Inspect Billboard */}
              <button
                onClick={() => {
                  setMenuPos(null);
                  onOpenBillboard();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-200 hover:bg-zinc-800/80 hover:text-white transition-colors"
              >
                <User className="w-4 h-4 text-emerald-400" />
                <span>About Surya CN</span>
              </button>

              {/* Option 3: Controls Help */}
              <button
                onClick={() => {
                  setMenuPos(null);
                  setShowControlsHelp(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200 transition-colors"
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
              className="relative w-full max-w-sm p-6 bg-zinc-950 border border-zinc-800 rounded-xl text-left"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-heading text-white uppercase tracking-wider">
                  Controls Guide
                </h3>
                <button
                  onClick={() => setShowControlsHelp(false)}
                  className="p-1 rounded bg-zinc-900 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-zinc-300">
                <div className="flex items-center justify-between p-2 rounded bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-zinc-400">Movement</span>
                  <span className="text-emerald-400 font-bold">W / A / S / D</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-zinc-400">Orbit Camera</span>
                  <span className="text-cyan-400 font-bold">Mouse Drag</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-zinc-400">Auto-Follow Camera</span>
                  <span className="text-zinc-300 font-bold">GTA Style</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-zinc-400">Inspect Billboard</span>
                  <span className="text-amber-400 font-bold">[E] Key</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-zinc-400">Exit Interaction</span>
                  <span className="text-red-400 font-bold">[ESC] Key</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-zinc-400">Context Menu</span>
                  <span className="text-purple-400 font-bold">Right-Click</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
