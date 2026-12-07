"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { PERSONAL_INFO } from "@/lib/content";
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

/**
 * Logo reveal: the name rises in, large, on a solid screen, expands, then glides into the header,
 * landing exactly on the header logo (measured, FLIP-style). Only then does the screen open as a
 * circle from the logo, so the big name never sits over page text. Plays once per session;
 * reduced motion skips it.
 */
export default function SiteIntro() {
  const overlay = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const ov = overlay.current;
    const lg = logo.current;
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
    const chars = lg.querySelectorAll("[data-intro-ch]");
    const mask = { r: 0, x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const setMask = () => {
      ov.style.setProperty("--intro-r", `${mask.r}px`);
      ov.style.setProperty("--intro-x", `${mask.x}px`);
      ov.style.setProperty("--intro-y", `${mask.y}px`);
    };
    setMask();

    // where the header logo sits, measured when the glide starts (fonts are settled by then)
    const target = () => document.querySelector<HTMLElement>("[data-site-logo]")?.getBoundingClientRect() ?? null;
    const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

    let safety = 0;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      // y: 0 clears the pre-paint CSS offset that hides the letters before this runs
      tl.fromTo(chars, { y: 0, yPercent: 110, opacity: 0 }, { y: 0, yPercent: 0, opacity: 1, duration: 0.7, ease: "expo.out", stagger: 0.04 });
      // expand: the logo swells on the solid screen
      tl.to(lg, { scale: 1.14, duration: 0.6, ease: "power2.out" }, "+=0.1");
      // glide into the header logo while the screen still covers the page, so it never crosses text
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
            const base = lg.getBoundingClientRect().width / (Number(gsap.getProperty(lg, "scale")) || 1);
            return to && base ? to.width / base : 1;
          },
          duration: 0.9,
          ease: "expo.inOut",
        },
        "-=0.1",
      );
      // reveal: the screen opens as a circle from the logo, now sitting in the header
      tl.add(() => {
        const to = target();
        if (to) Object.assign(mask, centre(to));
        setMask();
      });
      tl.to(mask, {
        r: () => Math.hypot(Math.max(mask.x, window.innerWidth - mask.x), Math.max(mask.y, window.innerHeight - mask.y)),
        duration: 1,
        ease: "power3.inOut",
        onUpdate: setMask,
      });
      tl.set(lg, { opacity: 0 });
      // safety net on the wall clock (GSAP's own clock stalls when frames are throttled, e.g. a
      // background tab): the page is never left covered or unscrollable
      safety = window.setTimeout(() => void (tl.progress() < 1 && tl.progress(1)), 5000);
    });

    return () => {
      window.clearTimeout(safety);
      ctx.revert();
      unlock();
      // a remount (dev Strict Mode) replays from the start; a real unmount ends the intro
      window.setTimeout(() => {
        if (RUN === run) finish();
      }, 0);
    };
  }, []);

  const words = PERSONAL_INFO.name.split(" ");

  return (
    <div aria-hidden className="site-intro">
      <div ref={overlay} className="site-intro__screen" />
      <div className="site-intro__stage">
        <div ref={logo} className="site-intro__logo font-display font-semibold tracking-tight text-[var(--site-text)]">
          {words.map((w, wi) => (
            <span key={wi} className="inline-block overflow-hidden whitespace-nowrap pb-[0.08em] align-top">
              {Array.from(w).map((ch, ci) => (
                <span key={ci} data-intro-ch className="inline-block">
                  {ch}
                </span>
              ))}
              {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
