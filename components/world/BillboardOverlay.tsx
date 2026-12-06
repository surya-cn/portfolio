"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award as AwardIcon,
  Cpu,
  X,
  User,
  Briefcase,
  GraduationCap,
  Globe,
  Layers,
  FolderGit2,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { useContent, getYearsOfExperience, AAA_TITLE_COUNT } from "@/lib/content";

interface BillboardOverlayProps {
  isOpen: boolean;
  onClose: (reason?: "esc" | "gesture") => void;
  isNight?: boolean;
  dayFactor?: number;
}

type TabType = "overview" | "experience" | "projects" | "skills" | "interests" | "credentials";

const TAB_LIST: TabType[] = ["overview", "experience", "projects", "skills", "interests", "credentials"];

export default function BillboardOverlay({
  isOpen,
  onClose,
}: BillboardOverlayProps) {
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { personal, experiences, projects, skills, interests, socials } = useContent();

  // every tab opens at its top, not at the scroll position left by the previous tab
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeTab, isOpen]);

  // Keyboard navigation for Dossier: E closes, Tab cycles tabs, 1-6 switches tab, Arrows/Page scroll, Esc closes
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName?.toLowerCase();
      const isInput = tag === "input" || tag === "textarea" || activeEl?.isContentEditable;
      if (isInput) return;

      if (e.code === "KeyE" || e.key === "e" || e.key === "E" || e.code === "Space") {
        e.preventDefault();
        onClose("gesture");
        return;
      }

      if (e.code === "Escape" || e.key === "Escape") {
        e.preventDefault();
        onClose("esc");
        return;
      }

      if (e.code === "Tab" || e.key === "Tab") {
        e.preventDefault();
        const curIdx = TAB_LIST.indexOf(activeTab);
        const nextIdx = e.shiftKey
          ? (curIdx - 1 + TAB_LIST.length) % TAB_LIST.length
          : (curIdx + 1) % TAB_LIST.length;
        setActiveTab(TAB_LIST[nextIdx]);
        return;
      }

      let digitIdx = -1;
      if (e.code === "Digit1" || e.key === "1") digitIdx = 0;
      else if (e.code === "Digit2" || e.key === "2") digitIdx = 1;
      else if (e.code === "Digit3" || e.key === "3") digitIdx = 2;
      else if (e.code === "Digit4" || e.key === "4") digitIdx = 3;
      else if (e.code === "Digit5" || e.key === "5") digitIdx = 4;
      else if (e.code === "Digit6" || e.key === "6") digitIdx = 5;

      if (digitIdx >= 0 && digitIdx < TAB_LIST.length) {
        e.preventDefault();
        setActiveTab(TAB_LIST[digitIdx]);
        return;
      }

      if (e.code === "ArrowDown" || e.key === "ArrowDown") {
        if (scrollRef.current) {
          e.preventDefault();
          scrollRef.current.scrollTop += 120;
        }
        return;
      }

      if (e.code === "ArrowUp" || e.key === "ArrowUp") {
        if (scrollRef.current) {
          e.preventDefault();
          scrollRef.current.scrollTop -= 120;
        }
        return;
      }

      if (e.code === "PageDown" || e.key === "PageDown") {
        if (scrollRef.current) {
          e.preventDefault();
          scrollRef.current.scrollTop += 350;
        }
        return;
      }

      if (e.code === "PageUp" || e.key === "PageUp") {
        if (scrollRef.current) {
          e.preventDefault();
          scrollRef.current.scrollTop -= 350;
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, activeTab, onClose]);

  // Sort experiences newest first
  const sortedExperiences = useMemo(() => {
    return [...experiences].sort((a, b) => {
      const getYear = (dur: string) => {
        if (dur.includes("Present")) return 9999;
        const matches = dur.match(/\b(20\d\d)\b/g);
        if (matches) return Math.max(...matches.map(Number));
        return 0;
      };
      return getYear(b.duration) - getYear(a.duration);
    });
  }, [experiences]);

  // Aggregate stats dynamically from data
  const dynamicStats = useMemo(() => {
    const list: { label: string; val: string }[] = [];
    if (experiences.length > 0) {
      list.push({ label: "Primary Role", val: experiences[0].role });
      list.push({ label: "Experience", val: `${getYearsOfExperience()} Years` });

      const allMetrics = experiences.flatMap((e) => e.metrics || []);
      if (AAA_TITLE_COUNT > 0) {
        list.push({ label: "AAA Titles", val: `${AAA_TITLE_COUNT} Titles` });
      }

      const blockersMetric = allMetrics.find((m) => /blocker|bug|defect/i.test(m.label));
      if (blockersMetric) {
        list.push({
          label: blockersMetric.label,
          val: `${blockersMetric.value}${blockersMetric.suffix || ""} ${blockersMetric.label}`,
        });
      }
    } else {
      list.push({ label: "Status", val: "Standby" });
      list.push({ label: "Profile", val: "Verified" });
    }
    return list.slice(0, 4);
  }, [experiences]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md pointer-events-auto select-none font-sans">
        {/* Dossier Container: capped at max min(960px, 92vw) by 85vh */}
        <motion.div
          role="dialog"
          data-panel="true"
          aria-modal="true"
          aria-label="Security Dossier"
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          style={{
            backgroundColor: "var(--world-ui-bg, rgba(12, 16, 28, 0.96))",
            borderColor: "var(--world-ui-border, #263349)",
            color: "var(--world-ui-text, #ffffff)",
            boxShadow: "0 0 60px rgba(0, 0, 0, 0.95), 0 0 25px rgba(34, 211, 238, 0.15)",
          }}
          className="relative w-[min(960px,92vw)] max-h-[85vh] border-2 rounded-2xl flex flex-col overflow-hidden text-left"
        >
          {/* Top Decorative Cyber Stripe */}
          <div className="w-full h-1 bg-gradient-to-r from-[var(--world-ui-accent,#22d3ee)] via-cyan-400 to-[var(--world-ui-warning,#fbbf24)] shrink-0" />

          {/* Header */}
          <div
            style={{ borderColor: "var(--world-ui-border, #263349)" }}
            className="p-3.5 sm:p-5 border-b flex items-start justify-between gap-4 shrink-0 bg-[var(--world-ui-surface,#131c2e)]/50"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[14px] font-sans px-2.5 py-0.5 rounded border uppercase tracking-wider bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-accent,#22d3ee)] border-[var(--world-ui-border,#263349)] font-bold">
                    Dossier // Verified
                  </span>
                  <span
                    style={{ color: "var(--world-ui-muted, #cbd5e1)" }}
                    className="text-[14px] font-sans font-medium"
                  >
                    {personal.location} {experiences.length > 0 ? `• ${getYearsOfExperience()} Years Exp` : ""}
                  </span>
                </div>
                {/* Panel Title: Pixel font strictly capped at 24px (never 40px) */}
                <h2
                  style={{ color: "var(--world-ui-text, #ffffff)" }}
                  className="text-[clamp(22px,0.15vw+20px,24px)] font-heading tracking-wide font-black leading-tight"
                >
                  {personal.name}
                </h2>
                <p className="text-[15px] font-sans text-[var(--world-ui-accent,#22d3ee)] leading-[1.5] max-w-[68ch] break-words mt-0.5">
                  {personal.headline}
                </p>
              </div>
            </div>

            <button
              onClick={() => onClose("gesture")}
              aria-label="Close dossier"
              className="p-2 rounded-xl border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#cbd5e1)] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Dossier Tab Bar: Tabs 14-15px, strictly 40px high */}
          <div className="flex border-b border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)]/80 px-3 sm:px-4 overflow-x-auto scrollbar-none shrink-0 h-[40px] min-h-[40px]">
            {[
              { id: "overview", label: "Overview", icon: Layers },
              { id: "experience", label: "Experience", icon: Briefcase },
              { id: "projects", label: "Projects", icon: FolderGit2 },
              { id: "skills", label: "Skills", icon: Cpu },
              { id: "interests", label: "Interests", icon: Sparkles },
              { id: "credentials", label: "Credentials", icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  data-tab-id={tab.id}
                  data-active-tab={isActive ? "true" : "false"}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center gap-2 h-[40px] min-h-[40px] px-3.5 sm:px-4 border-b-2 font-bold font-sans text-[clamp(14px,0.1vw+13px,15px)] whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] bg-[var(--world-ui-surface,#131c2e)]"
                      : "border-transparent text-[var(--world-ui-muted,#cbd5e1)] hover:text-[var(--world-ui-text,#ffffff)]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Tab Content (Reading Mode: Body 16px, Line-height 1.6, max ~68ch, Headings <= 22px) */}
          <div
            ref={scrollRef}
            data-panel-scroll="true"
            onWheel={(e) => e.stopPropagation()}
            className="p-4 sm:p-5 overflow-y-auto overscroll-contain space-y-4 text-[16px] font-sans leading-[1.6] text-[var(--world-ui-text,#ffffff)] break-words"
          >
            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-4">
                <div className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)]">
                  <h3 className="text-[14px] uppercase tracking-wider font-bold mb-2 flex items-center gap-2 text-[var(--world-ui-accent,#22d3ee)]">
                    <AwardIcon className="w-4 h-4" />
                    <span>Executive Summary</span>
                  </h3>
                  <p className="text-[16px] leading-[1.6] max-w-[68ch] text-[var(--world-ui-text,#ffffff)]">
                    {personal.summary || "No executive summary provided."}
                  </p>
                </div>

                {dynamicStats.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {dynamicStats.map((stat, i) => (
                      <div
                        key={i}
                        className="p-3 sm:p-3.5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] flex flex-col justify-between"
                      >
                        <span className="text-[14px] uppercase block text-[var(--world-ui-muted,#cbd5e1)] truncate font-medium">
                          {stat.label}
                        </span>
                        <span className="font-bold text-[clamp(16px,0.1vw+15px,17px)] text-[var(--world-ui-accent,#22d3ee)] break-words mt-1">
                          {stat.val}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Active Roles Preview */}
                <div className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-3">
                  <h4 className="text-[14px] uppercase tracking-wider font-bold text-[var(--world-ui-accent,#22d3ee)]">
                    Career Timeline Summary
                  </h4>
                  {sortedExperiences.length === 0 ? (
                    <div className="text-[15px] text-[var(--world-ui-muted,#cbd5e1)] py-2">
                      No career timeline records active in current buffer.
                    </div>
                  ) : (
                    sortedExperiences.map((exp) => (
                      <div key={exp.id} className="border-l-2 border-[var(--world-ui-accent,#22d3ee)] pl-3.5 py-1">
                        <div className="font-bold text-[clamp(16px,0.1vw+15px,17px)] text-[var(--world-ui-text,#ffffff)]">
                          {exp.role}
                        </div>
                        <div className="text-[14px] text-[var(--world-ui-muted,#cbd5e1)]">
                          {exp.company} • {exp.duration} ({exp.location})
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Social Channels Relay */}
                {socials && socials.length > 0 && (
                  <div className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-2.5">
                    <h4 className="text-[14px] uppercase tracking-wider font-bold text-[var(--world-ui-accent,#22d3ee)]">
                      Direct Relay Channels
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {socials.map((soc) => (
                        <a
                          key={soc.id}
                          href={soc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 rounded-lg border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-bg,#0b1220)] hover:border-[var(--world-ui-accent,#22d3ee)] text-[14px] text-[var(--world-ui-accent,#22d3ee)] font-bold flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>{soc.name}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: EXPERIENCE */}
            {activeTab === "experience" && (
              <div className="space-y-4">
                {sortedExperiences.length === 0 ? (
                  <div className="p-6 text-center border rounded-xl bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#cbd5e1)] text-[15px]">
                    No career experience records logged in current buffer.
                  </div>
                ) : (
                  sortedExperiences.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[var(--world-ui-border,#263349)] pb-2.5">
                        <div>
                          <h4 className="font-bold text-[clamp(17px,0.1vw+16px,18px)] text-[var(--world-ui-text,#ffffff)]">
                            {exp.role}
                          </h4>
                          <div className="text-[14px] font-bold text-[var(--world-ui-accent,#22d3ee)]">
                            {exp.company}
                          </div>
                        </div>
                        <div className="text-[14px] text-[var(--world-ui-muted,#cbd5e1)] sm:text-right font-medium">
                          <div>{exp.duration}</div>
                          <div>{exp.location}</div>
                        </div>
                      </div>

                      {exp.tags && exp.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {exp.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-0.5 text-[14px] font-sans font-medium rounded-md bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-text,#ffffff)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Experience bullets: generous vertical spacing, readable font */}
                      <ul className="space-y-2 text-[16px] leading-[1.6] max-w-[68ch] text-[var(--world-ui-text,#ffffff)] list-disc list-inside marker:text-[var(--world-ui-accent,#22d3ee)]">
                        {exp.bullets.map((bullet, idx) => (
                          <li key={idx} className="leading-[1.6]">
                            <span className="relative -left-1">{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 3: PROJECTS */}
            {activeTab === "projects" && (
              <div className="space-y-4">
                <div className="text-[14px] text-[var(--world-ui-muted,#cbd5e1)] font-medium">
                  Major productions, client engagements, and validation lifecycles:
                </div>
                {projects.length === 0 ? (
                  <div className="p-6 text-center border rounded-xl bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#cbd5e1)] text-[15px]">
                    No client projects recorded in current buffer.
                  </div>
                ) : (
                  projects.map((proj) => (
                    <div
                      key={proj.id}
                      className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div>
                          <span className="font-bold text-[clamp(17px,0.1vw+16px,18px)] text-[var(--world-ui-accent,#22d3ee)]">
                            {proj.name}
                          </span>
                          <span className="text-[14px] text-[var(--world-ui-text,#ffffff)] ml-2">
                            {proj.subtitle}
                          </span>
                        </div>
                        <span className="text-[14px] font-medium text-[var(--world-ui-muted,#cbd5e1)]">
                          {proj.duration}
                        </span>
                      </div>

                      {proj.tags && proj.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {proj.tags.map((t, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 rounded-md text-[14px] font-sans font-medium bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-text,#ffffff)]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="space-y-1.5 text-[16px] leading-[1.6] max-w-[68ch] text-[var(--world-ui-text,#ffffff)]">
                        {proj.description.map((line, i) => (
                          <p key={i} className="leading-[1.6]">
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: SKILLS */}
            {activeTab === "skills" && (
              <div className="space-y-4">
                {skills.length === 0 ? (
                  <div className="p-6 text-center border rounded-xl bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#cbd5e1)] text-[15px]">
                    No technical skill categories active in buffer.
                  </div>
                ) : (
                  skills.map((category) => (
                    <div
                      key={category.id}
                      className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-[clamp(16px,0.1vw+15px,17px)] uppercase tracking-wider font-bold text-[var(--world-ui-accent,#22d3ee)]">
                          {category.name}
                        </h4>
                        <span className="text-[14px] px-2.5 py-0.5 rounded border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-bg,#0b1220)] text-[var(--world-ui-muted,#cbd5e1)] font-medium">
                          Ring Level {category.ringLevel}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {category.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 rounded-lg text-[14px] font-sans font-medium border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-bg,#0b1220)] text-[var(--world-ui-text,#ffffff)]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 5: INTERESTS */}
            {activeTab === "interests" && (
              <div className="space-y-4">
                <div className="text-[14px] text-[var(--world-ui-muted,#cbd5e1)] font-medium">
                  Personal pursuits, creative disciplines, and creative flow states:
                </div>
                {interests.length === 0 ? (
                  <div className="p-6 text-center border rounded-xl bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#cbd5e1)] text-[15px]">
                    No creative interests logged in current buffer.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {interests.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-2"
                      >
                        <div className="font-bold text-[clamp(16px,0.1vw+15px,17px)] text-[var(--world-ui-accent,#22d3ee)] flex items-center gap-2">
                          <Sparkles className="w-4 h-4" />
                          <span>{item.name}</span>
                        </div>
                        <p className="text-[15px] text-[var(--world-ui-text,#ffffff)] leading-[1.5]">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: CREDENTIALS */}
            {activeTab === "credentials" && (
              <div className="space-y-4">
                {/* Education */}
                {personal.education && (
                  <div className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-2">
                    <h4 className="text-[14px] uppercase tracking-wider font-bold flex items-center gap-2 text-[var(--world-ui-accent,#22d3ee)]">
                      <GraduationCap className="w-4 h-4" />
                      <span>Education</span>
                    </h4>
                    <div className="font-bold text-[clamp(16px,0.1vw+15px,17px)] text-[var(--world-ui-text,#ffffff)]">
                      {personal.education.degree}
                    </div>
                    <div className="text-[14px] text-[var(--world-ui-muted,#cbd5e1)]">
                      {personal.education.institution}, {personal.education.location}
                    </div>
                    <div className="text-[14px] text-[var(--world-ui-accent,#22d3ee)] font-bold">
                      {personal.education.duration} • Grade: {personal.education.grade}
                    </div>
                  </div>
                )}

                {/* Award */}
                {personal.award && (
                  <div className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-2">
                    <h4 className="text-[14px] uppercase tracking-wider font-bold flex items-center gap-2 text-[var(--world-ui-warning,#fbbf24)]">
                      <AwardIcon className="w-4 h-4" />
                      <span>Honors &amp; Awards</span>
                    </h4>
                    <div className="font-bold text-[clamp(16px,0.1vw+15px,17px)] text-[var(--world-ui-text,#ffffff)]">
                      {personal.award.title}
                    </div>
                    <div className="text-[14px] text-[var(--world-ui-muted,#cbd5e1)] font-medium">
                      {personal.award.org}
                    </div>
                    <p className="text-[15px] text-[var(--world-ui-text,#ffffff)] leading-[1.5]">
                      {personal.award.description}
                    </p>
                  </div>
                )}

                {/* Languages */}
                {personal.languages && personal.languages.length > 0 && (
                  <div className="p-4 sm:p-5 rounded-xl border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] space-y-2.5">
                    <h4 className="text-[14px] uppercase tracking-wider font-bold flex items-center gap-2 text-[var(--world-ui-accent,#22d3ee)]">
                      <Globe className="w-4 h-4" />
                      <span>Languages</span>
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {personal.languages.map((lang, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 rounded-lg bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[14px] font-bold text-[var(--world-ui-text,#ffffff)]"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Strip */}
          <div className="p-3 sm:p-4 border-t border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] flex items-center justify-between text-[14px] font-sans text-[var(--world-ui-muted,#cbd5e1)] shrink-0">
            <span className="flex items-center gap-2">
              <span>[E] CLOSE</span>
              <span>•</span>
              <span>[TAB / 1-6] TABS</span>
              <span>•</span>
              <span>[↑/↓/WHEEL] SCROLL</span>
            </span>

            <button
              onClick={() => onClose("gesture")}
              className="h-[36px] px-4 rounded-xl font-bold text-[14px] font-sans uppercase tracking-wider transition-all bg-[var(--world-ui-accent,#22d3ee)] hover:brightness-110 text-[var(--world-ui-bg,#0b1220)] cursor-pointer shadow-md"
            >
              Close Dossier
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
