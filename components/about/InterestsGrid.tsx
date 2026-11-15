"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useContent } from "@/lib/content";
import { Shield, Dog, Target, Gamepad2, Sparkles, Waves, Cpu } from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  Shield,
  Dog,
  Target,
  Gamepad2,
  Sparkles,
  Waves,
  Cpu,
};

export default function InterestsGrid() {
  const shouldReduceMotion = useReducedMotion();
  const { interests } = useContent();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  };

  const itemVariants = {
    hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20 },
    show: shouldReduceMotion
      ? { opacity: 1 }
      : { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 100 } },
  };

  return (
    <section className="w-full max-w-5xl mx-auto py-24 px-6 z-10 relative">
      <div className="mb-12 text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-[var(--accent-cyan)] font-mono drop-shadow-[0_0_10px_var(--accent-cyan)] mb-4">
          {">"} OFF_DUTY_TELEMETRY.log
        </h2>
        <p className="text-[var(--text-secondary)]">
          What I run in the background when I&apos;m not breaking games.
        </p>
      </div>

      {interests.length === 0 ? (
        <div className="w-full py-16 text-center border-4 border-dashed border-[var(--border)] bg-[var(--bg-secondary)] font-mono text-sm text-[var(--text-muted)] shadow-pixel">
          {"// ZERO OFF-DUTY TELEMETRY LOGS IN CURRENT BUFFER //"}
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {interests.map((interest) => {
            const Icon = iconMap[interest.icon] || Sparkles;

            return (
              <motion.div
                key={interest.id}
                variants={itemVariants}
                whileHover={
                  shouldReduceMotion
                    ? {}
                    : { y: -5, scale: 1.02, transition: { type: "spring", bounce: 0, duration: 0.2 } }
                }
                whileTap={
                  shouldReduceMotion
                    ? {}
                    : { scale: 0.98, y: -2, transition: { type: "spring", bounce: 0, duration: 0.15 } }
                }
                className="bg-[var(--bg-secondary)] p-6 border-4 border-[var(--border)] flex flex-col gap-4 group hover:border-[var(--accent-yellow)] transition-colors shadow-pixel hover:shadow-pixel-yellow"
              >
                <div className="w-12 h-12 bg-[var(--bg-primary)] border-2 border-[var(--border)] flex items-center justify-center group-hover:border-[var(--accent-yellow)] transition-colors">
                  <Icon
                    size={24}
                    className="text-[var(--text-secondary)] group-hover:text-[var(--accent-yellow)] transition-colors"
                  />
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
      )}
    </section>
  );
}
