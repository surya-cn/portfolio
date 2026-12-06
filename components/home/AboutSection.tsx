"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { User } from "lucide-react";
import ScrambleText from "@/components/ui/ScrambleText";
import Image from "next/image";
import { useTheme } from "@/components/layout/ThemeProvider";
import profileImg from "@/public/profile.jpg";
import profileLightImg from "@/public/profile_light.jpg";
import BreakOverlay from "@/components/ui/BreakOverlay";
import { useRetroAudio } from "@/hooks/useRetroAudio";
import { PERSONAL_INFO, EDUCATION, getYearsOfExperience } from "@/lib/content";

export default function AboutSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [imgError, setImgError] = useState(false);
  
  const { playError } = useRetroAudio();
  const clickTimes = useRef<number[]>([]);
  const [isBroken, setIsBroken] = useState(false);
  
  const handleProfileClick = () => {
    if (isBroken) return;
    const now = Date.now();
    clickTimes.current.push(now);
    
    // Keep only clicks within the last 2.5 seconds
    clickTimes.current = clickTimes.current.filter(t => now - t <= 2500);
    
    if (clickTimes.current.length >= 5) {
      setIsBroken(true);
      clickTimes.current = [];
      playError();
      
      setTimeout(() => {
        setIsBroken(false);
      }, 3000);
    }
  };
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);

  return (
    <section 
      ref={containerRef}
      id="about" 
      className="relative w-full min-h-screen flex items-center justify-center py-24 overflow-hidden border-t border-[var(--border)]"
    >
      {/* Parallax Background */}
      <motion.div 
        className="absolute inset-0 z-0 bg-[var(--bg-primary)] opacity-50"
        style={{ y: bgY }}
      >
      </motion.div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        
        {/* SEO Hidden Text */}
        <p className="sr-only">
          Surya CN — also known online as The Lazy Genius, LazyGenius, and TheLazyGeniusXD —
          is a Senior QA Engineer and Anti-Cheat Specialist based in Hyderabad, India.
        </p>

        {/* Left: Avatar & Orbits (Pins during scroll) */}
        <div className="lg:col-span-5 lg:sticky lg:top-32 flex flex-col items-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, type: "spring" }}
            className="relative w-64 h-64 md:w-80 md:h-80 border-4 border-[var(--border)] p-4 shadow-pixel bg-[var(--bg-secondary)]"
          >
            {/* Avatar Placeholder */}
            <div 
              className="w-full h-full bg-[var(--bg-primary)] overflow-hidden flex items-center justify-center border-4 border-[var(--border)] relative group cursor-pointer"
              onClick={handleProfileClick}
            >
              {isBroken && <BreakOverlay />}
              
              {!imgError ? (
                <>
                  {/* Light Mode Image */}
                  <motion.div 
                    initial={{ opacity: 1 }}
                    animate={{ opacity: isDark ? 0 : 1 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 w-full h-full z-10"
                  >
                    <Image 
                      src={profileLightImg} 
                      alt="Identity Light" 
                      fill
                      className="object-cover"
                      placeholder="blur"
                      onError={() => setImgError(true)}
                    />
                  </motion.div>
                  {/* Dark Mode Image */}
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isDark ? 1 : 0 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 w-full h-full z-10"
                  >
                    <Image 
                      src={profileImg} 
                      alt="Identity Dark" 
                      fill
                      className="object-cover"
                      placeholder="blur"
                      onError={() => setImgError(true)}
                    />
                  </motion.div>
                </>
              ) : null}

              <User size={64} className="text-[var(--accent-cyan)] opacity-50 drop-shadow-[0_0_15px_var(--accent-cyan)] z-0" />
            </div>

          </motion.div>
        </div>

        {/* Right: Bio & Bento Grid */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-[var(--accent-cyan)] font-mono text-sm uppercase tracking-widest mb-4">
              <ScrambleText text="// IDENTITY_DECRYPT.sh" />
            </div>
            
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-[var(--text-primary)] mb-6">
              Breaking games so players don&apos;t have to.
            </h2>
            
            <div className="space-y-4 text-[var(--text-secondary)] font-sans leading-relaxed">
              <p>
                {PERSONAL_INFO.summary}
              </p>
              <p>
                Currently validating Electronic Arts&apos; kernel-level (Ring 0) anti-cheat across its AAA portfolio: stability, driver, software and hardware compatibility, false detections and exit verification.
              </p>
              <p>
                When I&apos;m not validating anti-cheat builds or intercepting network streams, you&apos;ll probably find me knee-deep in water. I&apos;m a dedicated aquascaping and fishkeeping enthusiast—crafting balanced, thriving aquatic ecosystems takes the exact same patience and precision as hunting down complex software bugs.
              </p>
            </div>
          </motion.div>

          {/* EA Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-[var(--bg-secondary)] p-6 border-4 border-[var(--border)] shadow-pixel flex flex-col md:flex-row items-start md:items-center justify-between gap-4 group hover:-translate-y-1 hover:shadow-pixel-yellow hover:border-[var(--accent-yellow)] transition-all"
          >
            <div>
              <div className="text-[14px] font-mono text-[var(--accent-green)] uppercase tracking-wider mb-1">Current Status</div>
              <div className="text-xl font-bold font-heading text-[var(--text-primary)]">
                <a href="https://ea.com" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-400 transition-colors underline decoration-emerald-500/30 underline-offset-4">Electronic Arts Games India Private Limited</a>
              </div>
              <div className="text-[15px] text-[var(--text-secondary)]">QA 2, Anti-Cheat &amp; AdTech Validation Tester</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-mono uppercase text-[var(--text-secondary)]">Active</span>
              <div className="w-3 h-3 bg-[var(--accent-yellow)] animate-pulse border-2 border-[var(--border)]" />
            </div>
          </motion.div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            {[
              { title: "Location", value: PERSONAL_INFO.location, color: "var(--accent-cyan)" },
              { title: "Experience", value: `${getYearsOfExperience()} Years`, color: "var(--accent-purple)" },
              { title: "Specialization", value: "Anti-Cheat & AdTech Validation", color: "var(--accent-red)" },
              { title: "Education", value: `${EDUCATION.degree} (${EDUCATION.grade})`, color: "var(--accent-amber)" },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.3 + i * 0.1 }}
                whileHover={{ y: -5, borderColor: item.color }}
                className="bg-[var(--bg-secondary)] p-6 border-4 border-[var(--border)] shadow-pixel relative overflow-hidden group transition-all hover:shadow-pixel-hover"
              >
                <div className="text-[14px] font-mono text-[var(--text-secondary)] uppercase tracking-wider mb-2 group-hover:text-[var(--text-primary)] transition-colors">
                  {item.title}
                </div>
                <div className="text-lg sm:text-xl lg:text-2xl font-bold font-heading text-[var(--text-primary)]" style={{ color: item.color }}>
                  {item.value}
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
