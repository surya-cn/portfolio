"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState, useEffect } from "react";
import ScrambleText from "@/components/ui/ScrambleText";
import AnimatedText from "@/components/ui/AnimatedText";
import MarqueeScroll from "@/components/ui/MarqueeScroll";

function StatCard({ stat, i }: { stat: { value: string; label: string; color: string; }, i: number }) {
  const [isGlitching, setIsGlitching] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let timeoutId: NodeJS.Timeout;
    const runGlitchSequence = () => {
      setIsGlitching(true);
      setTimeout(() => {
        setIsGlitching(false);
        const nextDelay = Math.random() * 2000 + 1000;
        timeoutId = setTimeout(runGlitchSequence, nextDelay);
      }, 600); // Doubled duration
    };
    
    timeoutId = setTimeout(runGlitchSequence, Math.random() * 2000 + 500);
    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ delay: i * 0.15, duration: 0.6, type: "spring" }}
      whileHover={{ scale: 1.05, borderColor: stat.color }}
      className="bg-[var(--bg-secondary)] px-6 py-4 w-full text-right border-4 shadow-pixel transition-colors"
      style={{ borderColor: stat.color }}
    >
      <div 
        className={`text-3xl font-bold font-heading ${isGlitching ? 'glitch-active' : ''}`} 
        data-text={stat.value} 
        style={{ color: stat.color }}
      >
        {stat.value}
      </div>
      <div className="text-sm font-mono text-[var(--text-secondary)] uppercase tracking-wider mt-1">
        {stat.label}
      </div>
    </motion.div>
  );
}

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

  const calculateExperience = () => {
    const startDate = new Date('2022-08-18');
    const now = new Date();
    let years = now.getFullYear() - startDate.getFullYear();
    let months = now.getMonth() - startDate.getMonth();
    if (months < 0) {
      years--;
      months += 12;
    }
    return `${years}.${months}+`;
  };

  return (
    <>
    <section className="relative w-full min-h-screen flex flex-col justify-center overflow-hidden pt-32 pb-20 lg:pt-24 lg:pb-0">
      {/* Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 flex flex-col justify-center">
        {/* Left Side: Typography */}
        <div className="flex flex-col items-start gap-4">
          <div className="flex items-center gap-4 mb-2">
            <span className="text-[var(--text-secondary)] font-mono text-sm">
              <ScrambleText text="// SYS_INIT: IN-PROGRESS" delay={0.5} />
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold font-heading text-[var(--accent-yellow)] drop-shadow-[4px_4px_0_var(--accent-purple)] leading-tight">
            SURYA CN
          </h1>
          
          <div className="text-xl md:text-3xl font-mono text-[var(--text-primary)] h-12 flex items-center">
            <span className="text-[var(--accent-purple)] mr-3">{">"}</span>
            <AnimatedText texts={roles} className="font-semibold" />
          </div>

          <div className="mt-6 flex flex-col lg:flex-row gap-6 lg:gap-32 lg:items-end w-full relative z-10">
            <div className="text-[var(--text-primary)] w-full max-w-3xl font-mono p-6 bg-[var(--bg-secondary)] border-4 border-[var(--border)] shadow-pixel">
              <ScrambleText 
                text={`Highly analytical Senior QA Engineer with ${calculateExperience()} years of specialized experience driving functionality, PlayStation compliance, and technical security testing across PC, console, and mobile (iOS/Android) ecosystems. Proven track record managing major AAA platform releases, executing kernel-level anti-cheat security audits, and utilizing network proxies to validate critical AdTech pipelines and global data privacy compliance. Off the clock, I channel my meticulous nature into aquascaping and fishkeeping.`}
                delay={1}
              />
            </div>
            
            {/* Scroll Indicator */}
            <motion.div 
              className="hidden lg:block pb-24"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 2, duration: 1 }}
            >
              <MarqueeScroll />
            </motion.div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-8 w-full max-w-3xl justify-between items-center sm:items-start">
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Link href="/products" passHref className="w-full sm:w-auto">
                <motion.button 
                  whileHover={{ scale: 1.04, y: -3 }}
                  whileTap={{ scale: 0.96, y: 0 }}
                  transition={{ type: "spring", bounce: 0, duration: 0.2 }}
                  className="w-full sm:w-auto px-6 py-3 bg-[var(--accent-yellow)] border-4 border-[var(--accent-yellow)] text-[var(--text-primary)] dark:text-[#0a0612] font-heading font-bold uppercase hover:shadow-pixel-yellow transition-colors shadow-pixel"
                >
                  View My Work
                </motion.button>
              </Link>
              <Link href="/contact" passHref className="w-full sm:w-auto">
                <motion.button 
                  whileHover={{ scale: 1.04, y: -3 }}
                  whileTap={{ scale: 0.96, y: 0 }}
                  transition={{ type: "spring", bounce: 0, duration: 0.2 }}
                  className="w-full sm:w-auto px-6 py-3 bg-transparent border border-[var(--border)] text-[var(--text-primary)] font-mono font-bold uppercase hover:border-[var(--accent-purple)] hover:text-[var(--accent-purple)] transition-colors"
                >
                  Contact Me
                </motion.button>
              </Link>
            </div>
          </div>
        </div>

      </div>

    </section>

    {/* Dedicated Stats Section */}
    <section className="w-full py-12 relative z-10">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
          {[
            { value: calculateExperience(), label: "Years Experience", color: "var(--accent-cyan)" },
            { value: "50+", label: "Titles Tested", color: "var(--accent-purple)" },
            { value: "600+", label: "Bugs Filed", color: "var(--accent-red)" },
            { value: "200+", label: "TRC Blockers", color: "var(--accent-amber)" },
          ].map((stat, i) => (
            <StatCard key={i} stat={stat} i={i} />
          ))}
        </div>
      </div>
    </section>
    </>
  );
}
