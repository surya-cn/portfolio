"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function CustomCursor() {
  const [isMounted, setIsMounted] = useState(false);
  const [isPointer, setIsPointer] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  // Use motion values to completely bypass React state re-renders for mouse position
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  // Springs for smooth tracking (follower only, main cursor should be instantaneous)
  const springConfig = { damping: 25, stiffness: 700, mass: 0.5 };
  const smoothX = useSpring(cursorX, springConfig);
  const smoothY = useSpring(cursorY, springConfig);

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

  return (
    <>
      {/* Follower (Glowing Orb) */}
      <motion.div
        className="fixed top-0 left-0 w-8 h-8 rounded-full border border-[var(--border-glow)] pointer-events-none z-[9998] mix-blend-screen shadow-[0_0_15px_var(--accent-cyan)]"
        style={{
          x: smoothX,
          y: smoothY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          scale: isPointer ? 1.5 : 1,
          opacity: isClicked ? 0.5 : 1,
          borderColor: isPointer ? "var(--accent-green)" : "var(--border-glow)",
          boxShadow: isPointer 
            ? "0 0 25px var(--accent-green)" 
            : "0 0 15px var(--accent-cyan)"
        }}
        transition={{ duration: 0.15 }}
      />
      
      {/* Main Cursor (Cyberpunk Crosshair - Instant Latency) */}
      <motion.div
        className="fixed top-0 left-0 w-2 h-2 rounded-full bg-[var(--accent-cyan)] pointer-events-none z-[9999]"
        style={{
          x: cursorX,
          y: cursorY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          scale: isClicked ? 0.5 : isPointer ? 0 : 1,
          backgroundColor: isPointer ? "rgba(0, 0, 0, 0)" : "var(--accent-cyan)",
        }}
        transition={{ duration: 0.1 }}
      >
        {!isPointer && (
          <>
            <div className="absolute top-1/2 left-[-6px] w-1 h-[1px] bg-[var(--accent-cyan)] -translate-y-1/2" />
            <div className="absolute top-1/2 right-[-6px] w-1 h-[1px] bg-[var(--accent-cyan)] -translate-y-1/2" />
            <div className="absolute left-1/2 top-[-6px] w-[1px] h-1 bg-[var(--accent-cyan)] -translate-x-1/2" />
            <div className="absolute left-1/2 bottom-[-6px] w-[1px] h-1 bg-[var(--accent-cyan)] -translate-x-1/2" />
          </>
        )}
      </motion.div>
    </>
  );
}
