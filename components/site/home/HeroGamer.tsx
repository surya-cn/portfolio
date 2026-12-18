"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef } from "react";

/**
 * Interactive Hero Character (1024x752 coordinate space):
 * - Cursor tracking: whole character stage adds subtle 2.5D perspective tilt (+/-2.2 deg) while
 *   head shifts cleanly (translate3d +/-3.4px X, +/-2.2px Y) and inclines subtly (rotateZ +/-2.2 deg)
 *   around the collar-seated neck pivot (zero 2D trapezoid rotateY/rotateX warping), paired with
 *   sclera-safe iris tracking ([-2.2, +2.1] px X, [-0.6, +0.75] px Y) behind a crisp lash frame.
 * - Idle gaming mode (~1.65s after pointer stops, and active initially before cursor movement):
 *   cycles smoothly through Focused Play -> Intense Clutch -> Winning Celebration with clean
 *   cuff-attached forearms, zero duplicate background hand ghosts, and zero glow effects.
 */

const BASE = "/images/hero-gamer";
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export default function HeroGamer() {
  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const browsRef = useRef<HTMLImageElement>(null);
  const irisRef = useRef<HTMLImageElement>(null);
  const lidLRef = useRef<SVGPathElement>(null);
  const lidRRef = useRef<SVGPathElement>(null);
  const mouthWinRef = useRef<SVGGElement>(null);
  const controllerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let pointerX = 0;
    let pointerY = 0;
    let hasMovedMouse = false;
    let lastMoveTime = 0;

    let curHeadRoll = 0;
    let curHeadX = 0;
    let curHeadY = 0;
    let curEyeX = 0;
    let curEyeY = 0;
    let curBodyYaw = 0;
    let curBodyPitch = 0;
    let curCtrlX = 0;
    let curCtrlY = 0;
    let curCtrlTilt = 0;
    let idleBlend = 1;
    let nextBlinkAt = performance.now() + 2600;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && !finePointer) return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      hasMovedMouse = true;
      lastMoveTime = performance.now();
    };

    const onPointerLeave = () => {
      hasMovedMouse = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    let rafId = 0;
    let prevTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - prevTs) / 1000, 0.05);
      prevTs = now;
      const t = now / 1000;

      if (reduce) {
        return;
      }

      const pointerActive = hasMovedMouse && now - lastMoveTime < 1650;
      const targetIdle = pointerActive ? 0 : 1;
      idleBlend = lerp(idleBlend, targetIdle, clamp(dt * (pointerActive ? 7.5 : 2.6), 0, 1));

      // --- 1. Cursor focus parallax (non-deforming 2D shift + subtle whole-card perspective) ---
      let trackHeadRoll = 0;
      let trackHeadX = 0;
      let trackHeadY = 0;
      let trackEyeX = 0;
      let trackEyeY = 0;
      let trackBodyYaw = 0;
      let trackBodyPitch = 0;
      let trackCtrlX = 0;
      let trackCtrlY = 0;

      if (hasMovedMouse) {
        const rect = stage.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const anchorX = rect.left + rect.width * 0.355;
          const anchorY = rect.top + rect.height * 0.245;
          const normScaleX = Math.max(window.innerWidth * 0.45, 280);
          const normScaleY = Math.max(window.innerHeight * 0.45, 240);
          const nx = clamp((pointerX - anchorX) / normScaleX, -1, 1);
          const ny = clamp((pointerY - anchorY) / normScaleY, -1, 1);

          // Anatomically bounded head shift & roll (never stretches neck or pinches face)
          trackHeadRoll = clamp(nx * 2.1, -2.2, 2.2);
          trackHeadX = clamp(nx * 3.4, -3.4, 3.4);
          trackHeadY = clamp(ny * 2.2, -2.2, 2.2);

          // Clean sclera-safe gaze range keeping pupils intact
          trackEyeX = clamp(nx * 2.15, -2.2, 2.1);
          trackEyeY = clamp(ny * 0.7, -0.6, 0.75);

          // Gentle whole-stage depth tilt + foreground controller offset
          trackBodyYaw = clamp(nx * 2.2, -2.2, 2.2);
          trackBodyPitch = clamp(-ny * 1.8, -1.8, 1.8);
          trackCtrlX = clamp(nx * 3.0, -3.0, 3.0);
          trackCtrlY = clamp(ny * 1.8, -1.8, 1.8);
        }
      }

      // --- 2. Idle Gaming Choreography (12.5s cycle: Focus -> Intense Clutch -> Win) ---
      const cycle = t % 12.5;
      const intenseW =
        smoothstep(4.2, 5.0, cycle) * (1 - smoothstep(8.2, 8.8, cycle));
      const winW =
        smoothstep(8.6, 9.2, cycle) * (1 - smoothstep(11.4, 12.3, cycle));
      const focusW = clamp(1 - intenseW - winW, 0, 1);

      // Calm screen-focused gaze: gentle natural drift when playing casually, locked steady during clutch
      const driftAmp = 1 - intenseW * 0.9;
      const focusDriftX = Math.sin(t * 0.85) * 0.55 * driftAmp;
      const focusDriftY = Math.cos(t * 0.65) * 0.2 * driftAmp;

      const idleEyeX =
        winW > 0.35
          ? lerp(0.6 + focusDriftX, 0.85, winW)
          : clamp(0.65 + focusDriftX, -1.2, 1.4);
      const idleEyeY =
        winW > 0.35
          ? lerp(focusDriftY, -0.25, winW)
          : clamp(0.05 + focusDriftY, -0.35, 0.45);

      const grooveNod = Math.sin(t * 2.8) * 1.1 * focusW;
      const intenseLean = intenseW * (Math.sin(t * 14.0) * 0.6);
      const winNod = winW * Math.sin(t * 9.0) * 1.8;

      const idleHeadRoll =
        focusW * Math.sin(t * 1.9) * 1.1 +
        intenseW * (-1.5 + Math.sin(t * 7.0) * 0.65) +
        winW * (1.8 * Math.sin(t * 5.0));
      const idleHeadX = intenseW * 1.6 - winW * 0.9;
      const idleHeadY = grooveNod * 0.6 + intenseLean + intenseW * 1.4 - winW * 1.4 + winNod * 0.4;

      // Tight forearm-connected controller cadence (zero under-hand exposure)
      const mashFreq = focusW * 7.5 + intenseW * 17.5 + winW * 3.0;
      const thumbTapL = Math.max(0, Math.sin(t * mashFreq));
      const thumbTapR = Math.max(0, Math.sin(t * (mashFreq * 1.23) + 1.4));
      const rumbleX = intenseW * Math.sin(t * 42.0) * 0.7;
      const rumbleY = intenseW * Math.cos(t * 36.0) * 0.65;
      const winBounce = winW * (-1.5 - Math.abs(Math.sin(t * 8.0)) * 0.8);

      const idleCtrlX = rumbleX + (thumbTapR - thumbTapL) * (0.45 + intenseW * 0.45);
      const idleCtrlY =
        Math.sin(t * 3.2) * 0.65 * focusW + rumbleY + intenseW * 0.7 + winBounce;
      const idleCtrlTilt =
        Math.sin(t * 3.8) * (0.55 + intenseW * 0.9) +
        winW * (-1.2 - Math.sin(t * 8.0) * 0.7);

      let blinkClose = 0;
      if (now >= nextBlinkAt) {
        const elapsed = now - nextBlinkAt;
        if (elapsed < 150) {
          blinkClose = Math.sin((elapsed / 150) * Math.PI);
        } else {
          nextBlinkAt = now + 2600 + Math.random() * 2400;
        }
      }
      const lidOffset = clamp(
        -12.0 + blinkClose * 12.5 + idleBlend * intenseW * 4.5,
        -12.0,
        1.5,
      );

      // --- 3. Smooth blending + damping ---
      const targetHeadRoll = lerp(trackHeadRoll, idleHeadRoll, idleBlend);
      const targetHeadX = lerp(trackHeadX, idleHeadX, idleBlend);
      const targetHeadY = lerp(trackHeadY, idleHeadY, idleBlend);
      const targetEyeX = lerp(trackEyeX, idleEyeX, idleBlend);
      const targetEyeY = lerp(trackEyeY, idleEyeY, idleBlend);
      const targetBodyYaw = lerp(trackBodyYaw, idleBlend * (intenseW * 1.2 - winW * 1.0), idleBlend);
      const targetBodyPitch = lerp(trackBodyPitch, idleBlend * (winW * 1.5 - intenseW * 1.2), idleBlend);
      const targetCtrlX = lerp(trackCtrlX, idleCtrlX, idleBlend);
      const targetCtrlY = lerp(trackCtrlY, idleCtrlY, idleBlend);
      const targetCtrlTilt = lerp(0, idleCtrlTilt, idleBlend);

      const dampRate = clamp(dt * 12, 0, 1);
      const eyeDamp = clamp(dt * 18, 0, 1);
      curHeadRoll = lerp(curHeadRoll, targetHeadRoll, dampRate);
      curHeadX = lerp(curHeadX, targetHeadX, dampRate);
      curHeadY = lerp(curHeadY, targetHeadY, dampRate);
      curEyeX = lerp(curEyeX, targetEyeX, eyeDamp);
      curEyeY = lerp(curEyeY, targetEyeY, eyeDamp);
      curBodyYaw = lerp(curBodyYaw, targetBodyYaw, dampRate);
      curBodyPitch = lerp(curBodyPitch, targetBodyPitch, dampRate);
      curCtrlX = lerp(curCtrlX, targetCtrlX, clamp(dt * 16, 0, 1));
      curCtrlY = lerp(curCtrlY, targetCtrlY, clamp(dt * 16, 0, 1));
      curCtrlTilt = lerp(curCtrlTilt, targetCtrlTilt, dampRate);

      // --- 4. Apply transforms cleanly ---
      if (bodyRef.current) {
        bodyRef.current.style.transform = `perspective(1100px) rotateY(${curBodyYaw.toFixed(2)}deg) rotateX(${curBodyPitch.toFixed(2)}deg)`;
      }
      if (headRef.current) {
        headRef.current.style.transform = `translate3d(${curHeadX.toFixed(2)}px, ${curHeadY.toFixed(2)}px, 0px) rotateZ(${curHeadRoll.toFixed(2)}deg)`;
      }
      if (irisRef.current) {
        irisRef.current.style.transform = `translate3d(${curEyeX.toFixed(2)}px, ${curEyeY.toFixed(2)}px, 0px)`;
      }
      if (browsRef.current) {
        const browShiftY = idleBlend * (intenseW * 2.0 - winW * 2.4);
        const browShiftX = idleBlend * (intenseW * 0.5);
        browsRef.current.style.transform = `translate3d(${browShiftX.toFixed(2)}px, ${browShiftY.toFixed(2)}px, 0px)`;
      }
      if (lidLRef.current) {
        lidLRef.current.style.transform = `translate3d(0px, ${lidOffset.toFixed(2)}px, 0px)`;
      }
      if (lidRRef.current) {
        lidRRef.current.style.transform = `translate3d(0px, ${lidOffset.toFixed(2)}px, 0px)`;
      }
      if (mouthWinRef.current) {
        mouthWinRef.current.style.opacity = (idleBlend * winW).toFixed(3);
      }
      if (controllerRef.current) {
        controllerRef.current.style.transform = `translate3d(${curCtrlX.toFixed(2)}px, ${curCtrlY.toFixed(2)}px, 0px) rotate(${curCtrlTilt.toFixed(2)}deg)`;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      role="img"
      aria-label="Interactive illustration of Surya sitting in a beanbag holding a controller, focusing on the cursor or playing intently when idle"
      className="relative mx-auto w-full max-w-[420px] select-none lg:max-w-[450px] xl:max-w-[495px]"
    >
      {/* Subtle static ambient backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[12%] rounded-full opacity-40 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 48% 55%, rgba(52, 211, 153, 0.14), rgba(92, 255, 157, 0.03) 55%, transparent 75%)",
        }}
      />

      <div ref={bodyRef} className="relative aspect-[1024/752] w-full will-change-transform">
        {/* Layer 1: Beanbag, Hoodie, Jeans & Sneakers */}
        <img
          src={`${BASE}/hero-body.png`}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />

        {/* Layer 2: Head + Masked Eyes + Eyelashes + Brows + Subtle Idle Facial Expressions */}
        <div
          ref={headRef}
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{ transformOrigin: "33.6% 35.5%" }}
        >
          <img
            src={`${BASE}/hero-head.png`}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain"
          />

          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              WebkitMaskImage: `url(${BASE}/hero-eye-mask.png)`,
              maskImage: `url(${BASE}/hero-eye-mask.png)`,
              WebkitMaskSize: "100% 100%",
              maskSize: "100% 100%",
              WebkitMaskRepeat: "no-repeat",
              maskRepeat: "no-repeat",
            }}
          >
            <img
              ref={irisRef}
              src={`${BASE}/hero-irises.png`}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-contain will-change-transform"
            />
            <svg viewBox="0 0 1024 752" className="absolute inset-0 h-full w-full">
              <path
                ref={lidLRef}
                d="M347 175 L375 175 L375 189 L347 189 Z"
                fill="#a35e3e"
                style={{ transform: "translate3d(0px, -12px, 0px)" }}
              />
              <path
                ref={lidRRef}
                d="M391 174 L415 174 L415 188 L391 188 Z"
                fill="#995638"
                style={{ transform: "translate3d(0px, -12px, 0px)" }}
              />
            </svg>
          </div>

          <img
            src={`${BASE}/hero-lashes.png`}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain"
          />

          <img
            ref={browsRef}
            src={`${BASE}/hero-brows.png`}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain will-change-transform"
          />

          <svg viewBox="0 0 1024 752" className="absolute inset-0 h-full w-full">
            <g ref={mouthWinRef} style={{ opacity: 0 }}>
              <path
                d="M365 226 C378 225, 394 224, 405 225 C403 236, 389 240, 371 236 C366 234, 364 231, 365 226 Z"
                fill="#52261e"
              />
              <path
                d="M369 226.5 C380 226.5, 393 226, 401 226.5 C398 231, 387 232.5, 372 230.5 Z"
                fill="#e4d8ce"
              />
              <path
                d="M368 226 Q385 225 402 226"
                stroke="#2c1712"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M371 234.5 Q386 238 399 233.5"
                stroke="#b9785d"
                strokeWidth="2.1"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </svg>
        </div>

        {/* Layer 3: Hands + DualSense Controller only (tucked behind stationary sleeve cuff) */}
        <div
          ref={controllerRef}
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{ transformOrigin: "50% 55%" }}
        >
          <img
            src={`${BASE}/hero-controller.png`}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain"
          />
        </div>

        {/* Layer 4: Stationary left hoodie sleeve cuff sitting cleanly over wrist tuck */}
        <img
          src={`${BASE}/hero-cuffs.png`}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
      </div>
    </div>
  );
}
