"use client";

import React, { useEffect, useState, useRef } from "react";

interface DebugStateOverlayProps {
  activeInteraction: { id?: string; type?: string; title?: string } | null;
  portalState: string;
  portalFramingTarget: unknown | null;
  isSleeping: boolean;
  isFrameThrottled: boolean;
  cameraMode?: string;
  lastWatchdogEvent?: { time: string; reason: string } | null;
  lastError?: string | null;
}

/**
 * State overlay HUD (?debug=state):
 * Visualizes current scripted state, sub-state, elapsed time, frame rate,
 * and watchdog timer status in real-time.
 */
export default function DebugStateOverlay({
  activeInteraction,
  portalState,
  portalFramingTarget,
  isSleeping,
  isFrameThrottled,
  cameraMode = "Follow",
  lastWatchdogEvent,
  lastError,
}: DebugStateOverlayProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [fps, setFps] = useState(60);
  const [elapsed, setElapsed] = useState(0);

  const stateKey = `${activeInteraction?.type || "none"}_${portalState}_${!!portalFramingTarget}_${isSleeping}`;
  const stateStartTimeRef = useRef(Date.now());
  const prevStateKeyRef = useRef(stateKey);

  // Check URL query parameter ?debug=state (gated behind NEXT_PUBLIC_E2E)
  useEffect(() => {
    if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
      const p = new URLSearchParams(window.location.search);
      setIsVisible(p.get("debug") === "state");
    }
  }, []);

  // Track elapsed time in current state
  useEffect(() => {
    if (prevStateKeyRef.current !== stateKey) {
      prevStateKeyRef.current = stateKey;
      stateStartTimeRef.current = Date.now();
      setElapsed(0);
    }
  }, [stateKey]);

  // Timer tick & FPS estimation
  useEffect(() => {
    if (!isVisible) return;
    let frameCount = 0;
    let lastFpsTime = performance.now();

    const interval = setInterval(() => {
      setElapsed(Number(((Date.now() - stateStartTimeRef.current) / 1000).toFixed(2)));
    }, 100);

    let animId: number;
    const calcFps = () => {
      frameCount++;
      const now = performance.now();
      if (now - lastFpsTime >= 1000) {
        setFps(Math.round((frameCount * 1000) / (now - lastFpsTime)));
        frameCount = 0;
        lastFpsTime = now;
      }
      animId = requestAnimationFrame(calcFps);
    };
    animId = requestAnimationFrame(calcFps);

    return () => {
      clearInterval(interval);
      cancelAnimationFrame(animId);
    };
  }, [isVisible]);

  if (!process.env.NEXT_PUBLIC_E2E || !isVisible) return null;

  if (!isVisible) return null;

  // Determine current high-level state
  let primaryState = "FREE";
  let subState = "Exploration";
  let isScripted = false;

  if (activeInteraction) {
    primaryState = "INTERACTION";
    subState = activeInteraction.title || activeInteraction.type || "Active";
    isScripted = true;
  } else if (portalFramingTarget) {
    primaryState = "SCRIPTED_CAMERA";
    subState = "Portal Framing";
    isScripted = true;
  } else if (portalState !== "OFF") {
    primaryState = "PORTAL";
    subState = portalState;
    isScripted = portalState === "BOOTING";
  } else if (isSleeping) {
    primaryState = "SLEEP";
    subState = "Night/Day Cycle";
    isScripted = true;
  }

  // Watchdog status: any non-interactive phase has a max 4s limit; unhandled lock has 2s limit
  const isNonInteractive = !!portalFramingTarget || portalState === "BOOTING" || isSleeping;
  const watchdogThreshold = isNonInteractive ? 4.0 : 2.0;
  const watchdogRatio = Math.min(1.0, elapsed / watchdogThreshold);
  const isWatchdogWarning = isScripted && isNonInteractive && elapsed > 2.5;

  return (
    <div
      data-testid="debug-state-overlay"
      className="fixed top-16 right-4 z-[999] w-80 p-3.5 rounded-lg border font-mono text-[14px] leading-tight select-none backdrop-blur-md shadow-2xl pointer-events-none"
      style={{
        backgroundColor: "rgba(10, 15, 26, 0.92)",
        borderColor: isWatchdogWarning ? "#ef4444" : "#22d3ee",
        color: "#e2e8f0",
      }}
    >
      <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-cyan-800/40 font-bold text-cyan-400">
        <span>STATE DEBUG OVERLAY</span>
        <span className={fps < 30 ? "text-amber-400" : "text-emerald-400"}>
          {fps} FPS {isFrameThrottled ? "(THROTTLED)" : ""}
        </span>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between">
          <span className="text-slate-400">Primary:</span>
          <span className="font-bold text-cyan-300">{primaryState}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Sub-State:</span>
          <span className="font-semibold text-slate-200">{subState}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Elapsed:</span>
          <span className={isWatchdogWarning ? "text-red-400 font-bold" : "text-slate-200"}>
            {elapsed.toFixed(1)}s
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Camera Mode:</span>
          <span className="text-slate-300">{cameraMode}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Watchdog:</span>
          <span
            className={
              isWatchdogWarning
                ? "text-red-400 font-bold animate-pulse"
                : isNonInteractive
                ? "text-amber-300"
                : "text-emerald-400"
            }
          >
            {isNonInteractive ? `ACTIVE (${elapsed.toFixed(1)}s / 4.0s)` : "IDLE (FREE)"}
          </span>
        </div>
        {isNonInteractive && (
          <div className="w-full bg-slate-800 h-1.5 rounded overflow-hidden mt-1">
            <div
              className={`h-full transition-all duration-100 ${
                watchdogRatio > 0.75 ? "bg-red-500" : "bg-cyan-500"
              }`}
              style={{ width: `${watchdogRatio * 100}%` }}
            />
          </div>
        )}
      </div>

      {lastWatchdogEvent && (
        <div className="mt-2 pt-1.5 border-t border-slate-700/60 text-[14px] text-amber-300">
          <div className="font-bold">Last Watchdog Event:</div>
          <div className="truncate">{lastWatchdogEvent.reason}</div>
          <div className="text-slate-400">{lastWatchdogEvent.time}</div>
        </div>
      )}

      {lastError && (
        <div className="mt-2 pt-1.5 border-t border-red-800/60 text-[14px] text-red-300">
          <div className="font-bold text-red-400">Last Error:</div>
          <div className="truncate">{lastError}</div>
        </div>
      )}
    </div>
  );
}
