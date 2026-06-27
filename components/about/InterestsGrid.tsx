"use client";

import { motion, useReducedMotion } from "framer-motion";
import { INTERESTS } from "@/lib/data";
import { Shield, Dog, Target, Gamepad2, Sparkles } from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  Shield,
  Dog,
  Target,
  Gamepad2,
  Sparkles
};

export default function InterestsGrid() {
  const shouldReduceMotion = useReducedMotion();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15
      }
    }
  };

  const itemVariants = {
    hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20 },
    show: shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 100 } }
  };

  return (
    <section className="w-full max-w-5xl mx-auto py-24 px-6 z-10 relative">
      <div className="mb-12 text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-[var(--accent-cyan)] font-mono drop-shadow-[0_0_10px_var(--accent-cyan)] mb-4">
          {">"} OFF_DUTY_TELEMETRY.log
        </h2>
        <p className="text-[var(--text-secondary)]">What I run in the background when I&apos;m not breaking games.</p>
      </div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-50px" }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {INTERESTS.map((interest) => {
          const Icon = iconMap[interest.icon] || Sparkles;

          return (
            <motion.div
              key={interest.id}
              variants={itemVariants}
              whileHover={shouldReduceMotion ? {} : { y: -5, scale: 1.02 }}
              className="glass-card p-6 rounded-2xl border border-[var(--border)] flex flex-col gap-4 group hover:border-[var(--accent-cyan)] transition-colors shadow-[0_0_20px_rgba(0,0,0,0.3)] hover:shadow-[0_0_20px_var(--border-glow)]"
            >
              <div className="w-12 h-12 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] flex items-center justify-center group-hover:border-[var(--accent-cyan)] transition-colors">
                <Icon size={24} className="text-[var(--text-secondary)] group-hover:text-[var(--accent-cyan)] transition-colors" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2 font-mono">
                  {interest.name}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {interest.description}
                </p>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
