"use client";

import { Component, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { DEVICE_CHAPTERS, HOME_COPY, PERSONAL_INFO } from "@/lib/content";
import { SITE_ROUTES, RESUME_ROUTE } from "@/lib/routes";
import { YearsDecimal } from "@/components/site/LiveExperience";
import { Scramble, Magnetic } from "@/components/site/fx/motion";
import { panelOpacity, captionStep } from "@/components/site/devices/storyMath";
import { lockScroll } from "@/components/site/fx/scrollLock";
import HeroGamer from "@/components/site/home/HeroGamer";

gsap.registerPlugin(ScrollTrigger);

const DeviceStage = dynamic(() => import("@/components/site/devices/DeviceStage"), { ssr: false });

/** If WebGL or the 3D stage fails, render nothing: the story's text works on its own. */
class StageBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The name rises in on every visit to Home. It is pure CSS (transform + opacity on pre-split
 * letters), so it runs on the compositor and stays smooth while the 3D stage boots; the stage
 * itself mounts only after the intro. The tagline decrypts once per page load.
 */
let introPlayed = false;
const INTRO_MS = 1100;
/** Each chapter gets this much scroll (svh): time to watch the build and read the caption */
const CHAPTER_SVH = 170;
/** Story progress runs from -1 (hero) to n - 0.5: the last device has fully left before the page moves on */
const TAIL = 0.5;

function HeroName({ text, className }: { text: string; className?: string }) {
  let k = 0;
  return (
    <h1 aria-label={text} className={className}>
      {text.split(" ").map((word, w, all) => (
        <span key={w} aria-hidden className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch) => (
            <span key={k} className="hero-char inline-block" style={{ animationDelay: `${(k++ * 0.028).toFixed(3)}s` }}>
              {ch}
            </span>
          ))}
          {w < all.length - 1 ? "\u00a0" : ""}
        </span>
      ))}
    </h1>
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Giant platform word sized to its own length so every word spans the stage, never overflows. */
const giantSize = (word: string) => `min(30vh, ${(92 / Math.max(word.length * 0.66, 2.2)).toFixed(2)}vw)`;

/**
 * Home scroll moment: the stage holds with position: sticky while the page scrolls natively. Each
 * device rises in through its giant platform word, holds centre stage while a green inspection seam
 * runs down it, then lifts out before the next one rises in.
 * One ScrollTrigger maps scroll to progress; panels are updated on the DOM (no per-frame React state).
 */
export default function DeviceStory() {
  const chapters = DEVICE_CHAPTERS;
  const n = chapters.length;
  const section = useRef<HTMLElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const captions = useRef<(HTMLDivElement | null)[]>([]);
  const steps = useRef<HTMLElement[][]>([]);
  const railItems = useRef<(HTMLButtonElement | null)[]>([]);
  const progress = useRef(-1); // -1 = hero, 0..n-1 = chapters
  const [inView, setInView] = useState(true);
  const activeRef = useRef(-1);
  const stageDevices = useMemo(() => chapters.map((c) => ({ device: c.device, accent: c.accent })), [chapters]);
  const [webgl, setWebgl] = useState(true);
  const [instantIntro] = useState(() => introPlayed);
  const [stageReady, setStageReady] = useState(false);

  // The 3D stage boots after the intro so shader compilation never competes with the name
  useEffect(() => {
    const id = window.setTimeout(() => setStageReady(true), 700);
    return () => window.clearTimeout(id);
  }, []);

  // Hold the page still until the intro has finished (touch users could otherwise scroll the
  // story in under a half-drawn hero). Hard cap at INTRO_MS.
  useEffect(() => {
    introPlayed = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.scrollY > 0) return;
    const release = lockScroll();
    const id = window.setTimeout(release, INTRO_MS);
    return () => {
      window.clearTimeout(id);
      release();
    };
  }, []);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
  }, []);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const apply = (raw: number) => {
      // Reduced motion: chapters switch discretely, nothing moves with the scroll
      progress.current = reduce ? Math.round(raw) : raw;
      const active = Math.round(raw);
      const chapterNow = raw > -0.5 ? Math.max(0, Math.min(n - 1, active)) : -1;
      activeRef.current = chapterNow;
      if (hero.current) {
        const h = reduce ? (raw < -0.5 ? 1 : 0) : clamp01(1 - (raw + 1) * 2.4);
        hero.current.style.opacity = String(h);
        hero.current.style.visibility = h < 0.01 ? "hidden" : "visible";
      }
      chapters.forEach((_, i) => {
        const d = raw - i;
        const o = reduce ? (active === i ? 1 : 0) : panelOpacity(d);
        const w = words.current[i];
        const c = captions.current[i];
        if (w) w.style.opacity = String(o);
        if (c) {
          c.style.visibility = o < 0.01 ? "hidden" : "visible";
          // caption lines reveal one by one as the device assembles
          const els = steps.current[i] ?? [];
          els.forEach((el, j) => {
            const e = reduce ? o : captionStep(d, j, els.length);
            el.style.opacity = String(e);
            el.style.transform = `translate3d(0, ${((1 - e) * 18).toFixed(1)}px, 0)`;
          });
        }
        const b = railItems.current[i];
        if (b) {
          const on = raw > -0.5 && active === i;
          b.dataset.active = on ? "true" : "false";
          b.setAttribute("aria-current", on ? "step" : "false");
        }
      });
    };

    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => apply(-1 + self.progress * (n + TAIL)),
    });
    apply(-1 + st.progress * (n + TAIL));
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => {
      st.kill();
      io.disconnect();
    };
  }, [chapters, n]);

  const goTo = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // land on the assembled device (a little past the chapter's start)
    window.scrollTo({ top: top + ((i + 1.15) / (n + TAIL)) * span, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section ref={section} aria-label="Career story" className="relative" style={{ height: `${(n + TAIL) * CHAPTER_SVH + 100}svh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* Spotlight floor (taste-skill grounds: hardware stage on a dark page): light pool + side vignettes */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(38% 26% at var(--spot-x, 50%) 78%, rgba(255,255,255,0.075), rgba(255,255,255,0.035) 40%, rgba(255,255,255,0.01) 70%, transparent 100%), radial-gradient(120% 90% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)",
          }}
        />

        {/* Giant platform words (behind the device), outlined */}
        {chapters.map((c, i) => (
          <div
            key={`word-${c.id}`}
            ref={(el) => { words.current[i] = el; }}
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{ opacity: 0 }}
          >
            <span
              className="type-outline select-none whitespace-nowrap font-display font-extrabold uppercase leading-none tracking-[-0.045em]"
              style={{ fontSize: giantSize(c.platform) }}
            >
              {c.platform}
            </span>
          </div>
        ))}

        {/* Legibility: the captions sit on a soft shade, never a box */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(0deg,rgba(8,9,11,0.92),rgba(8,9,11,0.55)_38%,transparent_60%)] md:bg-[linear-gradient(90deg,rgba(8,9,11,0.88),rgba(8,9,11,0.55)_34%,transparent_58%)]" />

        {webgl && stageReady && (
          <div className="absolute inset-0">
            <StageBoundary>
              <DeviceStage devices={stageDevices} progress={progress} active={inView} />
            </StageBoundary>
          </div>
        )}

        {/* Hero */}
        <div ref={hero} className="absolute inset-x-0 top-0 z-10 mx-auto max-w-6xl px-5 pt-24 sm:px-8 sm:pt-28 lg:pr-24 lg:pt-32 xl:pr-14">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-8">
            <div>
              <HeroName text={PERSONAL_INFO.name} className="max-w-4xl text-[46px] font-bold leading-[0.95] tracking-[-0.045em] sm:text-[76px] lg:text-[92px]" />
              <p className="mt-5 max-w-2xl font-display text-[20px] font-medium leading-snug sm:text-[28px] lg:mt-6 lg:text-[32px]">
                <Scramble text={HOME_COPY.heroLead} trigger="mount" duration={0.9} instant={instantIntro} />
              </p>
              <p className="mt-3 max-w-xl text-[15px] text-[var(--site-muted)] sm:mt-4 sm:text-[17px]">
                {PERSONAL_INFO.title} · <span className="font-site-mono text-[var(--fix)]"><YearsDecimal /></span> years in game QA
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4 lg:mt-9">
                <Magnetic>
                  <Link href={SITE_ROUTES.projects} className="site-btn site-btn--solid inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[var(--site-accent)] px-6 text-[15px] font-semibold text-[#0b0c0e] sm:min-h-[52px] sm:text-[16px]">
                    View projects <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </Magnetic>
                <Magnetic>
                  <Link href={SITE_ROUTES.contact} className="site-btn site-btn--line inline-flex min-h-[50px] items-center rounded-full border border-[var(--site-border-strong)] px-6 text-[15px] font-medium sm:min-h-[52px] sm:text-[16px]">
                    Get in touch
                  </Link>
                </Magnetic>
                <a
                  href={RESUME_ROUTE}
                  target="_blank"
                  rel="noopener"
                  className="group inline-flex min-h-[44px] items-center gap-1.5 px-1 text-[15px] font-medium text-[var(--site-muted)] transition-colors duration-200 hover:text-[var(--site-text)] sm:text-[16px]"
                >
                  <span>Résumé</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </a>
              </div>
              <p className="mt-7 flex items-center gap-3 text-[14px] text-[var(--site-faint)] sm:mt-10 lg:mt-12">
                <svg aria-hidden viewBox="0 0 12 48" className="h-10 w-3 overflow-visible sm:h-12">
                  <path d="M6 0 Q10 6 6 12 T6 24 T6 36 T6 48" fill="none" stroke="var(--site-border-strong)" strokeWidth="1.2" />
                  <path className="cue-sine" d="M6 0 Q10 6 6 12 T6 24 T6 36 T6 48" fill="none" stroke="var(--fix)" strokeWidth="1.6" strokeLinecap="round" pathLength={1} />
                </svg>
                {HOME_COPY.scrollHint}
              </p>
            </div>
            <div className="mx-auto w-full max-w-[300px] sm:max-w-[380px] lg:max-w-none">
              <HeroGamer />
            </div>
          </div>
        </div>

        {/* Chapter captions: left column on wide screens, bottom on phones */}
        {chapters.map((c, i) => (
          <div
            key={c.id}
            ref={(el) => { captions.current[i] = el; }}
            className="absolute inset-x-0 bottom-0 z-10 mx-auto max-w-6xl px-5 pb-9 sm:px-8 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:pb-0"
            style={{ visibility: "hidden" }}
          >
            <div
              className="max-w-[480px]"
              ref={(el) => {
                steps.current[i] = el ? (Array.from(el.querySelectorAll("[data-step]")) as HTMLElement[]) : [];
              }}
            >
              <h2 data-step className="text-[28px] font-semibold leading-[1.06] tracking-[-0.03em] sm:text-[44px]" style={{ opacity: 0 }}>
                {c.title}
              </h2>
              <p data-step className="mt-4 hidden text-[16px] leading-relaxed text-[var(--site-muted)] sm:block" style={{ opacity: 0 }}>
                {c.body}
              </p>
              <dl data-step className="mt-6 flex flex-wrap gap-x-10 gap-y-3" style={{ opacity: 0 }}>
                {c.facts.map((f) => (
                  <div key={f.label} className="flex flex-col-reverse">
                    <dt className="mt-2 text-[14px] text-[var(--site-muted)]">{f.label}</dt>
                    <dd className="font-display text-[30px] font-semibold leading-none tracking-[-0.03em] sm:text-[40px]">{f.value}</dd>
                  </div>
                ))}
              </dl>
              <p data-step className="mt-6 font-site-mono text-[14px] leading-relaxed text-[var(--site-faint)]" style={{ opacity: 0 }}>
                {c.tools.join("  /  ")}
              </p>
            </div>
          </div>
        ))}

        {/* Chapter rail (keyboard accessible jump links) */}
        <nav aria-label="Story chapters" className="absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 sm:right-8 md:block">
          <ol className="flex flex-col items-end gap-1">
            {chapters.map((c, i) => (
              <li key={c.id}>
                <button
                  ref={(b) => { railItems.current[i] = b; }}
                  type="button"
                  onClick={() => goTo(i)}
                  data-active="false"
                  className="group flex min-h-[40px] items-center gap-3 text-[14px] text-[var(--site-faint)] transition-colors duration-200 hover:text-[var(--site-text)] data-[active=true]:text-[var(--site-text)]"
                >
                  {c.platform}
                  <span aria-hidden className="h-px w-4 bg-current transition-[width] duration-300 group-data-[active=true]:w-8" />
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}
