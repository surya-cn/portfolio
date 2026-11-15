"use client";

import { motion } from "framer-motion";
import ScrambleText from "@/components/ui/ScrambleText";
import { ChevronDown } from "lucide-react";
import { useRef, useEffect } from "react";

export default function AboutHero() {
  const hoverTimer = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    hoverTimer.current = setTimeout(() => {
      window.dispatchEvent(new CustomEvent("trigger-aquarium"));
    }, 1000);
  };

  const handleMouseLeave = () => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => handleMouseLeave();
  }, []);

  return (
    <section className="relative w-full max-w-5xl mx-auto pt-32 pb-16 px-6 z-10 flex flex-col items-center text-center">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="mb-6"
      >
        <h1 className="mb-6 flex flex-col items-center">
          <span className="sr-only">
            About Surya CN - QA Engineer & Anti-Cheat Specialist
          </span>
          <ScrambleText 
            text="> ABOUT_ME.exe" 
            className="text-3xl md:text-5xl font-bold text-[var(--accent-yellow)] font-heading tracking-wider"
          />
        </h1>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.5 }}
        className="max-w-2xl"
      >
        <p className="text-[var(--text-primary)] font-mono bg-[var(--bg-secondary)] p-6 border-4 border-[var(--border)] shadow-pixel">
          Hey, I&apos;m Surya. I specialize in breaking AAA games and decoding ad-tech pipelines. 
          When I&apos;m not analyzing Ring-0 anti-cheat modules or intercepting mobile telemetry, 
          I&apos;m building aesthetic, high-performance web experiences like the one you&apos;re currently on. 
          Off the clock, you&apos;ll probably find me knee-deep in an <span id="aquascaping-trigger" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} className="cursor-pointer underline decoration-dotted underline-offset-4 decoration-[var(--accent-yellow)] hover:text-[var(--accent-yellow)] transition-colors">aquascape</span> tank. Welcome to my digital footprint.
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.2 }}
        className="mt-16 flex flex-col items-center gap-2 text-[var(--text-secondary)]"
      >
        <span className="text-[14px] font-mono tracking-widest uppercase opacity-70">Scroll to Decrypt</span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
        >
          <ChevronDown size={20} className="text-[var(--accent-yellow)]" />
        </motion.div>
      </motion.div>
    </section>
  );
}
