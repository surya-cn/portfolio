"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import Link from "next/link";
import ScrambleText from "@/components/ui/ScrambleText";
import AnimatedText from "@/components/ui/AnimatedText";

// Dynamically import Three.js components with no SSR for performance
const Hero3D = dynamic(() => import("./Hero3D"), { ssr: false });

export default function HeroSection() {
  const roles = [
    "AdTech Validator",
    "Anti-Cheat Validation Specialist",
    "Game Functionality Tester",
    "Game Performance Tester",
    "Game Stability Tester",
    "PlayStation Compliance Validator",
    "Age Rating Validator"
  ];

  return (
    <section className="relative w-full h-screen flex flex-col items-center justify-center overflow-hidden">
      {/* 3D Background */}
      <Hero3D />

      {/* Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        {/* Left Side: Typography */}
        <div className="flex flex-col items-start gap-4">
          <div className="flex items-center gap-4 mb-2">
            <span className="text-[var(--text-secondary)] font-mono text-sm">
              <ScrambleText text="// SYS_INIT: IN-PROGRESS" delay={0.5} />
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold font-heading text-gradient leading-tight">
            SURYA CN
          </h1>
          
          <div className="text-xl md:text-3xl font-mono text-[var(--text-primary)] h-12 flex items-center">
            <span className="text-[var(--accent-purple)] mr-3">{">"}</span>
            <AnimatedText texts={roles} className="font-semibold" />
          </div>

          <div className="mt-6 text-[var(--text-secondary)] max-w-lg font-mono text-sm leading-relaxed p-6 rounded-xl glass-card border border-[var(--border)] border-l-4 border-l-[var(--border-glow)] shadow-[0_0_30px_rgba(0,0,0,0.5)] bg-black/40 backdrop-blur-md relative z-10">
            <ScrambleText 
              text="Highly analytical Senior QA Engineer with 3.5+ years of specialized experience driving functionality, PlayStation compliance, and technical security testing across PC, console, and mobile (iOS/Android) ecosystems. Proven track record managing major AAA platform releases, executing kernel-level anti-cheat security audits, and utilizing network proxies to validate critical AdTech pipelines and global data privacy compliance."
              delay={1}
            />
          </div>

          <div className="mt-8 flex gap-4">
            <Link href="/products" passHref>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-3 bg-[var(--bg-card)] border border-[var(--accent-cyan)] text-[var(--accent-cyan)] font-mono font-bold uppercase hover:bg-[var(--accent-cyan)] hover:text-black transition-all shadow-[0_0_15px_var(--border-glow)]"
              >
                View My Work
              </motion.button>
            </Link>
            <Link href="/contact" passHref>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-3 bg-transparent border border-[var(--border)] text-[var(--text-primary)] font-mono font-bold uppercase hover:border-[var(--accent-purple)] hover:text-[var(--accent-purple)] transition-all"
              >
                Contact Me
              </motion.button>
            </Link>
          </div>
        </div>

        {/* Right Side: Floating Stats (Blueprint requested) */}
        <div className="hidden md:flex flex-col gap-6 items-end justify-center perspective-[1000px]">
          {[
            { value: "3.5+", label: "Years Experience", color: "var(--accent-cyan)" },
            { value: "16+", label: "Titles Tested", color: "var(--accent-purple)" },
            { value: "600+", label: "Bugs Filed", color: "var(--accent-red)" },
            { value: "200+", label: "TRC Blockers", color: "var(--accent-amber)" },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 50, rotateY: 20 }}
              animate={{ opacity: 1, x: 0, rotateY: -10 }}
              transition={{ delay: 1.5 + i * 0.1, duration: 0.8, type: "spring" }}
              whileHover={{ scale: 1.05, rotateY: 0, borderColor: stat.color }}
              className="glass-card px-6 py-4 rounded w-64 text-right border-r-4"
              style={{ borderRightColor: stat.color }}
            >
              <div className="text-3xl font-bold font-heading" style={{ color: stat.color }}>
                {stat.value}
              </div>
              <div className="text-sm font-mono text-[var(--text-secondary)] uppercase tracking-wider mt-1">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div 
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
      >
        <span className="text-xs font-mono text-[var(--text-secondary)] uppercase tracking-widest">
          Scroll to explore
        </span>
        <motion.div 
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          className="w-[1px] h-12 bg-gradient-to-b from-[var(--accent-cyan)] to-transparent"
        />
      </motion.div>
    </section>
  );
}
