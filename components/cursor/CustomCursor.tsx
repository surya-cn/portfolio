/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useMotionValue } from "framer-motion";
import { funSubpath } from "@/lib/routes";

export default function CustomCursor() {
  const pathname = usePathname();
  const isClassic = Boolean(funSubpath(pathname)?.startsWith("/classic"));

  const [isMounted, setIsMounted] = useState(false);
  const [isCoarse, setIsCoarse] = useState(false);
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false);
  const [isPointer, setIsPointer] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [isOverPanel, setIsOverPanel] = useState(false);

  // Use motion values to completely bypass React state re-renders for mouse position
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  useEffect(() => {
    // Rule 4: Sword cursor is strictly scoped to /classic only.
    // In /world and the gate (/), use the native default OS cursor.
    if (!isClassic) {
      document.documentElement.classList.remove("cursor-sword");
      document.body.style.cursor = "auto";
      return;
    }

    const coarseMedia = window.matchMedia("(pointer: coarse)");
    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateMedia = () => {
      setIsCoarse(coarseMedia.matches);
      setShouldReduceMotion(motionMedia.matches);
    };

    updateMedia();
    setIsMounted(true);

    if (coarseMedia.matches) {
      document.documentElement.classList.remove("cursor-sword");
      document.body.style.cursor = "auto";
      return; // Touch device: preserve native touch behavior, do not render or hide cursor
    }

    // Enable sword cursor mode on classic site for fine pointer devices
    document.documentElement.classList.add("cursor-sword");
    document.body.style.cursor = "none";

    const moveCursor = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
    };

    const handleMouseDown = () => setIsClicked(true);
    const handleMouseUp = () => setIsClicked(false);

    // Explicit interactive element check (immune to cursor: none in computed style)
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const isPanel = Boolean(
        target.closest(
          '[role="dialog"], [data-panel="true"], [data-easter-egg-modal="true"], .world-panel'
        )
      );
      setIsOverPanel(isPanel);

      const isClickable = Boolean(
        target.closest(
          "a, button, [role='button'], input[type='submit'], input[type='button'], input[type='checkbox'], input[type='radio'], select, summary, [data-clickable]"
        )
      );

      setIsPointer(isClickable);
    };

    window.addEventListener("mousemove", moveCursor, { passive: true });
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mouseover", handleMouseOver, { passive: true });

    const handlePointerLockChange = () => {
      setIsPointerLocked(Boolean(document.pointerLockElement));
    };
    document.addEventListener("pointerlockchange", handlePointerLockChange);

    coarseMedia.addEventListener?.("change", updateMedia);
    motionMedia.addEventListener?.("change", updateMedia);

    return () => {
      window.removeEventListener("mousemove", moveCursor);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      coarseMedia.removeEventListener?.("change", updateMedia);
      motionMedia.removeEventListener?.("change", updateMedia);
      document.documentElement.classList.remove("cursor-sword");
      document.body.style.cursor = "auto";
    };
  }, [cursorX, cursorY, isClassic]);

  // If not on classic site, touch / coarse pointer, pointer locked, or over modal panels, unmount
  if (!isClassic || !isMounted || isCoarse || isPointerLocked || isOverPanel) return null;

  // Pixel Sword from public asset (hotspot at top-left tip)
  const PixelSword = (
    <img
      src="/cursor-sword.svg"
      alt="cursor"
      className={`w-8 h-8 ${
        shouldReduceMotion
          ? isPointer
            ? "drop-shadow-[0_0_8px_var(--accent-yellow)]"
            : ""
          : `transition-all duration-200 ${
              isPointer
                ? "scale-110 drop-shadow-[0_0_8px_var(--accent-yellow)]"
                : "scale-100"
            }`
      }`}
      style={{ imageRendering: "pixelated", filter: "drop-shadow(2px 2px 0px rgba(0,0,0,1))" }}
    />
  );

  return (
    <motion.div
      className="fixed top-0 left-0 pointer-events-none z-[9999]"
      style={{
        x: cursorX,
        y: cursorY,
        translateX: "0%", // Align tip (x=0) to cursor X
        translateY: "0%", // Align tip (y=0) to cursor Y
      }}
      animate={
        shouldReduceMotion
          ? { scale: 1 }
          : { scale: isClicked ? 0.8 : isPointer ? 1.1 : 1 }
      }
      transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.1 }}
    >
      {PixelSword}
    </motion.div>
  );
}
