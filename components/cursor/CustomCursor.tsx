/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue } from "framer-motion";

export default function CustomCursor() {
  const [isMounted, setIsMounted] = useState(false);
  const [isPointer, setIsPointer] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  // Use motion values to completely bypass React state re-renders for mouse position
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  useEffect(() => {
    setIsMounted(true);
    
    // Hide native cursor globally
    document.body.style.cursor = "none";

    const moveCursor = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
    };

    const handleMouseDown = () => setIsClicked(true);
    const handleMouseUp = () => setIsClicked(false);

    // Track when hovering over clickable elements
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const isClickable = 
        window.getComputedStyle(target).cursor === "pointer" ||
        target.tagName.toLowerCase() === "a" ||
        target.tagName.toLowerCase() === "button" ||
        target.closest("a") || 
        target.closest("button");
        
      if (isClickable) {
        setIsPointer(true);
      } else {
        setIsPointer(false);
      }
    };

    window.addEventListener("mousemove", moveCursor, { passive: true });
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mouseover", handleMouseOver, { passive: true });

    return () => {
      window.removeEventListener("mousemove", moveCursor);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mouseover", handleMouseOver);
      document.body.style.cursor = "auto";
    };
  }, [cursorX, cursorY]);

  if (!isMounted) return null;

  // Pixel Sword from public asset (hotspot at top-left tip)
  const PixelSword = (
    <img 
      src="/cursor-sword.svg"
      alt="cursor"
      className={`w-8 h-8 transition-all duration-200 ${isPointer ? "scale-110 drop-shadow-[0_0_8px_var(--accent-yellow)]" : "scale-100"}`}
      style={{ imageRendering: "pixelated", filter: "drop-shadow(2px 2px 0px rgba(0,0,0,1))" }}
    />
  );

  return (
    <>
      {/* Follower (Glowing Orb) */}
      <motion.div
        className="fixed top-0 left-0 pointer-events-none z-[9999]"
        style={{
          x: cursorX,
          y: cursorY,
          translateX: "0%", // Align tip (x=0) to cursor X
          translateY: "0%", // Align tip (y=0) to cursor Y
        }}
        animate={{
          scale: isClicked ? 0.8 : isPointer ? 1.1 : 1,
        }}
        transition={{ duration: 0.1 }}
      >
        {PixelSword}
      </motion.div>
    </>
  );
}
