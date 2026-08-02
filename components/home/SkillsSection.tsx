"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import ScrambleText from "@/components/ui/ScrambleText";

const Skills3D = dynamic(() => import("./Skills3D"), { ssr: false });

export default function SkillsSection() {
  return (
    <section id="skills" className="relative w-full py-24 flex flex-col items-center justify-center border-t border-[var(--border)] bg-[var(--bg-secondary)]">
      <div className="w-full max-w-7xl mx-auto px-6 flex flex-col gap-8">
        
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="flex flex-col items-center text-center gap-2"
        >
          <div className="text-[var(--accent-yellow)] font-mono text-sm uppercase tracking-widest">
            <ScrambleText text="// TECHNICAL_ARSENAL.exe" />
          </div>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-[var(--text-primary)]">
            Core Competencies
          </h2>
          <div className="w-24 h-2 bg-[var(--accent-yellow)] mt-4" />
        </motion.div>

        <div className="w-full mt-12 overflow-hidden bg-[var(--bg-primary)] border-4 border-[var(--border)] shadow-pixel relative">
          {/* Subtle noise/grid overlay on the container itself */}
          <div className="absolute inset-0 bg-[url('/assets/grid.svg')] opacity-[0.03] pointer-events-none" />
          
          <Skills3D />
        </div>
        
      </div>
    </section>
  );
}
