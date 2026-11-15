"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useContent, EDUCATION, LANGUAGES, Experience } from "@/lib/content";
import SineWaveLine from "./SineWaveLine";
import { ChevronDown, ChevronUp, Trophy, GraduationCap, Globe } from "lucide-react";

export default function Timeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const { experiences, personal } = useContent();

  const education = personal.education || EDUCATION;
  const languages = personal.languages || LANGUAGES;

  return (
    <section className="relative w-full max-w-5xl mx-auto py-24 px-6 z-10" ref={containerRef}>
      <SineWaveLine containerRef={containerRef} />

      <div className="flex flex-col gap-12 md:gap-40 relative z-10">
        {experiences.length === 0 ? (
          <div className="w-full py-16 text-center border-4 border-dashed border-[var(--border)] bg-[var(--bg-secondary)] font-mono text-sm text-[var(--text-muted)] shadow-pixel">
            {"// ZERO CAREER DOSSIER RECORDS IN ACTIVE BUFFER //"}
          </div>
        ) : (
          experiences.map((exp, index) => {
            const isEven = index % 2 === 0;

            return (
              <motion.div
                key={exp.id}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: isEven ? -50 : 50, y: 30 }}
                whileInView={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, type: "spring", bounce: 0.2 }}
                className={`w-full md:w-[45%] bg-[var(--bg-secondary)] p-6 md:p-8 border-4 border-[var(--border)] shadow-pixel
                  ${isEven ? "md:self-start md:mr-auto" : "md:self-end md:ml-auto"}
                  relative
                `}
              >
                {/* Timeline dot marker (Mobile only) */}
                <div className="absolute top-8 -left-5 w-4 h-4 border-2 border-[var(--border)] bg-[var(--accent-yellow)] shadow-pixel md:hidden" />

                <div className="flex flex-col gap-2 mb-4">
                  <h3 className="text-xl md:text-2xl font-bold text-[var(--text-primary)]">
                    {exp.role}
                  </h3>
                  <h4 className={`text-lg font-mono text-${exp.themeColor}-400`}>
                    @ {exp.company}
                  </h4>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--text-secondary)] font-mono mt-1">
                    <span>{exp.duration}</span>
                    <span>|</span>
                    <span>{exp.location}</span>
                  </div>
                </div>

                <ul className="flex flex-col gap-3 text-sm md:text-base text-[var(--text-secondary)] list-disc list-inside marker:text-[var(--accent-yellow)]">
                  {exp.bullets.map((bullet, i) => (
                    <li key={i} className="leading-relaxed">
                      <span className="relative -left-1">{bullet}</span>
                    </li>
                  ))}
                </ul>

                {/* Nested Projects */}
                {exp.projects && exp.projects.length > 0 && (
                  <NestedProjects projects={exp.projects} />
                )}

                {/* Awards */}
                {exp.awards && exp.awards.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-[var(--border)]">
                    {exp.awards.map((award, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 p-3 bg-[var(--bg-primary)] border-4 border-[var(--accent-yellow)] shadow-pixel"
                      >
                        <Trophy className="text-yellow-500 shrink-0 mt-1" size={20} />
                        <div>
                          <h5 className="text-yellow-500 font-bold">{award.title}</h5>
                          <p className="text-sm text-[var(--text-secondary)] mt-1">{award.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })
        )}

        {/* Education & Credentials */}
        <motion.div
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -50, y: 30 }}
          whileInView={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, type: "spring", bounce: 0.2 }}
          className="w-full md:w-[45%] bg-[var(--bg-secondary)] p-6 md:p-8 border-4 border-[var(--border)] shadow-pixel md:self-start md:mr-auto relative"
        >
          <div className="absolute top-8 -left-5 w-4 h-4 border-2 border-[var(--border)] bg-[var(--accent-yellow)] shadow-pixel md:hidden" />

          <div className="flex items-center gap-2 mb-2 text-[var(--accent-yellow)] font-mono text-[14px] uppercase tracking-wider">
            <GraduationCap size={16} />
            <span>Academic Credentials</span>
          </div>

          <h3 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] mb-1">
            {education.degree}
          </h3>
          <h4 className="text-lg font-mono text-amber-400">
            @ {education.institution}
          </h4>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--text-secondary)] font-mono mt-1 mb-4">
            <span>{education.duration}</span>
            <span>|</span>
            <span>{education.location}</span>
            <span>|</span>
            <span className="text-[var(--accent-green)] font-bold">Grade: {education.grade}</span>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[14px] font-mono text-[var(--text-secondary)] uppercase">
              <Globe size={14} className="text-[var(--accent-cyan)]" />
              <span>Languages:</span>
              <span className="text-[var(--text-primary)] font-bold">{languages.join(", ")}</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function NestedProjects({ projects }: { projects: NonNullable<Experience["projects"]> }) {
  const [expanded, setExpanded] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="mt-6 pt-4 border-t border-[var(--border)]">
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-[var(--accent-yellow)] hover:opacity-80 font-mono text-sm transition-opacity"
      >
        <span>{projects.length} Client Projects</span>
        {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </motion.button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.15 }
                : { type: "spring", bounce: 0, duration: 0.35 }
            }
            className="flex flex-col gap-6 mt-4 pl-2 md:pl-4 border-l-2 border-[var(--border)] overflow-hidden"
          >
            {projects.map((proj) => (
              <div key={proj.id} className="flex flex-col gap-1">
                <h5 className="text-[var(--text-primary)] font-bold">{proj.name}</h5>
                <p className="text-[14px] font-mono text-[var(--text-secondary)]">
                  {proj.subtitle} | {proj.duration}
                </p>
                <ul className="flex flex-col gap-2 mt-2 text-sm text-[var(--text-secondary)] list-disc list-inside marker:text-[var(--border)]">
                  {(proj.bullets || []).map((b: string, i: number) => (
                    <li key={i}>
                      <span className="relative -left-1">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
