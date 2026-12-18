"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { lockScroll } from "./scrollLock";

const SESSION_KEY = "site-intro-played";
/** bumps on every effect run, so a cleanup can tell a real unmount from an immediate remount */
let RUN = 0;

/**
 * Runs before first paint (inline in the layout): marks <html data-intro="play"> on the first hard
 * load of a browser session, so the overlay is already covering the page when it renders.
 * Client-side navigations never replay it.
 */
export const SITE_INTRO_BOOT = `try{var d=document.documentElement;if(!sessionStorage.getItem("${SESSION_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.setAttribute("data-intro","play")}}catch(e){}`;

const GREETING = "Hello, I'm";
const DISPLAY_NAME = "Surya C N";

/**
 * Intro reveal: "Hello, I'm" + "Surya C N" rise in cleanly on a solid dark screen.
 * "Hello, I'm" smoothly fades away while only "Surya C N" swells and glides into
 * the header SCN logo, followed by a circular screen reveal.
 */
export default function SiteIntro() {
  const overlay = useRef<HTMLDivElement>(null);
  const greeting = useRef<HTMLParagraphElement>(null);
  const nameMark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const ov = overlay.current;
    const gr = greeting.current;
    const lg = nameMark.current;
    if (html.getAttribute("data-intro") !== "play" || !ov || !lg) return;
    const run = ++RUN;

    const finish = () => {
      html.setAttribute("data-intro", "done");
      unlock();
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // private mode: it simply plays again next load
      }
    };

    const unlock = lockScroll();
    const greetChars = gr ? gr.querySelectorAll("[data-intro-ch]") : [];
    const nameChars = lg.querySelectorAll("[data-intro-ch]");
    const mask = { r: 0, x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const setMask = () => {
      ov.style.setProperty("--intro-r", `${mask.r}px`);
      ov.style.setProperty("--intro-x", `${mask.x}px`);
      ov.style.setProperty("--intro-y", `${mask.y}px`);
    };
    setMask();

    const target = () =>
      document.querySelector<HTMLElement>("[data-site-logo]")?.getBoundingClientRect() ?? null;
    const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

    let safety = 0;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });

      // 1. "Hello, I'm" and "Surya C N" rise in cleanly
      if (greetChars.length) {
        tl.fromTo(
          greetChars,
          { y: 0, yPercent: 110, opacity: 0 },
          { y: 0, yPercent: 0, opacity: 1, duration: 0.55, ease: "expo.out", stagger: 0.028 },
        );
      }
      tl.fromTo(
        nameChars,
        { y: 0, yPercent: 110, opacity: 0 },
        { y: 0, yPercent: 0, opacity: 1, duration: 0.65, ease: "expo.out", stagger: 0.038 },
        greetChars.length ? "-=0.35" : 0,
      );

      // 2. Pause briefly, smoothly dissolve "Hello, I'm", and swell only "Surya C N"
      if (gr) {
        tl.to(
          gr,
          { y: -14, opacity: 0, filter: "blur(6px)", duration: 0.45, ease: "power2.inOut" },
          "+=0.22",
        );
      }
      tl.to(
        lg,
        { scale: 1.12, duration: 0.5, ease: "power2.out" },
        gr ? "<0.1" : "+=0.1",
      );

      // 3. Glide ONLY "Surya C N" directly onto the top-left header logo
      tl.to(
        lg,
        {
          x: () => {
            const to = target();
            return to ? centre(to).x - centre(lg.getBoundingClientRect()).x : 0;
          },
          y: () => {
            const to = target();
            return to ? centre(to).y - centre(lg.getBoundingClientRect()).y : 0;
          },
          scale: () => {
            const to = target();
            const base =
              lg.getBoundingClientRect().width / (Number(gsap.getProperty(lg, "scale")) || 1);
            return to && base ? to.width / base : 1;
          },
          duration: 0.9,
          ease: "expo.inOut",
        },
        "-=0.1",
      );

      // 4. Screen opens radially from the header logo
      tl.add(() => {
        const to = target();
        if (to) Object.assign(mask, centre(to));
        setMask();
      });
      tl.to(mask, {
        r: () =>
          Math.hypot(
            Math.max(mask.x, window.innerWidth - mask.x),
            Math.max(mask.y, window.innerHeight - mask.y),
          ),
        duration: 1,
        ease: "power3.inOut",
        onUpdate: setMask,
      });
      tl.set(lg, { opacity: 0 });
      safety = window.setTimeout(() => void (tl.progress() < 1 && tl.progress(1)), 5500);
    });

    return () => {
      window.clearTimeout(safety);
      ctx.revert();
      unlock();
      window.setTimeout(() => {
        if (RUN === run) finish();
      }, 0);
    };
  }, []);

  const greetWords = GREETING.split(" ");
  const nameWords = DISPLAY_NAME.split(" ");

  return (
    <div aria-hidden className="site-intro">
      <div ref={overlay} className="site-intro__screen" />
      <div className="site-intro__stage flex-col gap-3 px-4 text-center">
        <p
          ref={greeting}
          className="font-display text-[clamp(22px,3vw,38px)] font-medium tracking-[-0.02em] text-[var(--site-muted)]"
        >
          {greetWords.map((w, wi) => (
            <span key={wi} className="inline-block overflow-hidden whitespace-nowrap pb-[0.06em] align-top">
              {Array.from(w).map((ch, ci) => (
                <span key={ci} data-intro-ch className="inline-block">
                  {ch}
                </span>
              ))}
              {wi < greetWords.length - 1 && <span className="inline-block">&nbsp;</span>}
            </span>
          ))}
        </p>

        <div
          ref={nameMark}
          className="site-intro__logo font-display font-semibold tracking-tight text-[var(--site-text)]"
        >
          {nameWords.map((w, wi) => (
            <span key={wi} className="inline-block overflow-hidden whitespace-nowrap pb-[0.08em] align-top">
              {Array.from(w).map((ch, ci) => (
                <span key={ci} data-intro-ch className="inline-block">
                  {ch}
                </span>
              ))}
              {wi < nameWords.length - 1 && <span className="inline-block">&nbsp;</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
