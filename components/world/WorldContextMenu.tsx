"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, Terminal, BedDouble } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WorldContextMenuProps {
  onSleep: () => void;
  dayFactor?: number;
  isSleeping?: boolean;
}

export default function WorldContextMenu({
  onSleep,
  dayFactor = 1.0,
  isSleeping = false,
}: WorldContextMenuProps) {
  const isNight = dayFactor < 0.5;
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      if (p.has("menu")) {
        setMenuPos({ x: 500, y: 300 });
      }
    }

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      // If sleeping, suppress context menu
      if (isSleeping) return;

      // Release pointer lock if active when right-click menu opens
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }

      // Keep inside window bounds
      const x = Math.min(e.clientX, window.innerWidth - 230);
      const y = Math.min(e.clientY, window.innerHeight - 200);
      setMenuPos({ x, y });
    };

    const handleClick = () => {
      setMenuPos(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuPos(null);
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
            backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
            borderColor: "var(--world-ui-border, #263349)",
            color: "var(--world-ui-text, #f1f5f9)",
            boxShadow: "0 0 35px rgba(0, 0, 0, 0.85), 0 0 15px rgba(34, 211, 238, 0.15)",
          }}
          className="fixed z-[100] w-56 p-1.5 rounded-xl border-2 text-left font-mono select-none pointer-events-auto backdrop-blur-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{ borderColor: "var(--world-ui-border, #263349)", color: "var(--world-ui-muted, #aab6cb)" }}
            className="px-3 py-1.5 border-b text-[10px] uppercase tracking-widest font-bold"
          >
            World Menu
          </div>

          <div className="py-1 space-y-0.5 text-xs">
            {/* 1. Terminal (stub, closes menu) */}
            <button
              onClick={() => setMenuPos(null)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors font-medium text-[var(--world-ui-accent,#22d3ee)] hover:bg-[var(--world-ui-surface,#131c2e)] cursor-pointer"
            >
              <Terminal className="w-4 h-4 text-[var(--world-ui-accent,#22d3ee)]" />
              <span>Terminal</span>
            </button>

            {/* 2. Switch to Classic Site */}
            <Link
              href="/classic"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg font-bold transition-colors text-[var(--world-ui-warning,#fbbf24)] hover:bg-[var(--world-ui-surface,#131c2e)] cursor-pointer"
              onClick={() => setMenuPos(null)}
            >
              <Zap className="w-4 h-4 text-[var(--world-ui-warning,#fbbf24)]" />
              <span>Switch to Classic</span>
            </Link>

            {/* 3. Sleep (label changes to Sleep to Night or Sleep to Day) */}
            <button
              onClick={() => {
                setMenuPos(null);
                onSleep();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors font-medium text-[var(--world-ui-text,#f1f5f9)] hover:bg-[var(--world-ui-surface,#131c2e)] cursor-pointer"
            >
              <BedDouble className="w-4 h-4 text-[var(--world-ui-accent,#22d3ee)]" />
              <span>{isNight ? "Sleep to Day" : "Sleep to Night"}</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
