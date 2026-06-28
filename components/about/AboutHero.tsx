"use client";

import { motion } from "framer-motion";
import ScrambleText from "@/components/ui/ScrambleText";
import { ChevronDown } from "lucide-react";

export default function AboutHero() {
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
            className="text-3xl md:text-5xl font-bold text-[var(--accent-cyan)] font-mono tracking-wider drop-shadow-[0_0_15px_var(--accent-cyan)]"
          />
        </h1>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.5 }}
        className="max-w-2xl"
      >
        <p className="text-[var(--text-secondary)] text-lg md:text-xl font-mono leading-relaxed bg-black/40 p-6 rounded-xl border border-[var(--border)] glass-card">
          Hey, I&apos;m Surya. I specialize in breaking AAA games and decoding ad-tech pipelines. 
          When I&apos;m not analyzing Ring-0 anti-cheat modules or intercepting mobile telemetry, 
          I&apos;m building aesthetic, high-performance web experiences like the one you&apos;re currently on. 
          Welcome to my digital footprint.
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.2 }}
        className="mt-16 flex flex-col items-center gap-2 text-[var(--text-secondary)]"
      >
        <span className="text-xs font-mono tracking-widest uppercase opacity-70">Scroll to Decrypt</span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
        >
          <ChevronDown size={20} className="text-[var(--accent-cyan)] drop-shadow-[0_0_8px_var(--accent-cyan)]" />
        </motion.div>
      </motion.div>
    </section>
  );
}
