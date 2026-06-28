"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";

export default function FloatingBadge() {
  const [isExpanding, setIsExpanding] = useState(false);

  const handleOpenTerminal = () => {
    if (isExpanding) return;
    setIsExpanding(true);

    setTimeout(() => {
      // Dispatch custom event to open the command palette
      const event = new KeyboardEvent("keydown", {
        key: "k",
        metaKey: true,
        ctrlKey: true,
        bubbles: true,
      });
      window.dispatchEvent(event);
      
      // Reset state after a delay so it bounces back when terminal closes
      setTimeout(() => setIsExpanding(false), 500);
    }, 2400); // Trigger terminal right as it dissolves
  };

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={
        isExpanding 
          ? { 
              scale: [1, 10, 10, 12], 
              x: [0, "-45vw", "-45vw", "-45vw"], 
              y: [0, "-40vh", "-40vh", "-40vh"],
              opacity: [1, 1, 1, 0],
              transition: { 
                duration: 2.5, 
                times: [0, 0.2, 0.8, 1], // Expand, Hold, Hold, Dissolve
                ease: "easeInOut"
              } 
            } 
          : { scale: 1, x: 0, y: 0, opacity: 1, transition: { delay: 1.5, type: "spring", stiffness: 100 } }
      }
      className={`fixed bottom-6 right-6 z-50 cursor-pointer group ${isExpanding ? "pointer-events-none" : ""}`}
      onClick={handleOpenTerminal}
      aria-label="Open OS Terminal"
      role="button"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
        className="relative w-16 h-16 md:w-20 md:h-20 rounded-full border border-[var(--border)] overflow-hidden shadow-[0_0_20px_rgba(0,0,0,0.5)] group-hover:shadow-[0_0_30px_var(--accent-cyan)] transition-shadow duration-300"
      >
        <Image 
          src="/assets/logo.png" 
          alt="The Lazy Genius XD Logo" 
          fill 
          priority
          className="object-cover opacity-80 group-hover:opacity-100 transition-opacity" 
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent to-[var(--accent-cyan)] opacity-10 group-hover:opacity-30 mix-blend-overlay transition-opacity" />
      </motion.div>
      
      {/* Tooltip */}
      <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-black/80 backdrop-blur-md text-[var(--accent-cyan)] font-mono text-[10px] uppercase tracking-widest rounded border border-[var(--accent-cyan)] opacity-0 group-hover:opacity-100 transition-opacity shadow-[0_0_10px_var(--border-glow)] whitespace-nowrap pointer-events-none">
        Boot Terminal
      </div>
    </motion.div>
  );
}
