"use client";

import { useEffect, useState } from "react";
import { interactionManager } from "@/lib/world/interactionManager";

interface DebugInteractOverlayProps {
  playerPosRef?: React.MutableRefObject<{ x: number; y: number; z: number }>;
}

export default function DebugInteractOverlay({ playerPosRef }: DebugInteractOverlayProps) {
  const [enabled, setEnabled] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_E2E) return;

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const isDebug =
        params.get("debug") === "interact" ||
        params.has("interact") ||
        params.get("debug") === "all";
      setEnabled(Boolean(isDebug));
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const unsub = interactionManager.subscribeDebug(() => {
      setTick((t) => t + 1);
    });
    // Interval to refresh live distances in debug table
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 200);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [enabled]);

  if (!enabled) return null;

  const all = interactionManager.getAll();
  const active = interactionManager.getActiveTarget();
  const activeDist = interactionManager.getActiveDistance();
  const isPanelOpen = interactionManager.getIsPanelOpen();
  const p = playerPosRef?.current || { x: 0, y: 0, z: 0 };

  return (
    <aside
      aria-label="Interact Debug Overlay"
      data-testid="debug-interact-overlay"
      style={{
        backgroundColor: "rgba(11, 18, 32, 0.95)",
        borderColor: "#22d3ee",
      }}
      className="fixed top-4 right-4 z-50 w-96 max-h-[85vh] overflow-y-auto rounded-2xl border-2 p-4 text-[14px] font-mono text-slate-100 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-slate-700 pb-2 mb-3">
        <span className="font-bold tracking-wider text-cyan-400">
          ⚙️ ?debug=interact
        </span>
        <span className="text-[14px] text-slate-400">
          Total: {all.length}
        </span>
      </div>

      <div className="mb-3 space-y-1 bg-slate-900/80 p-2.5 rounded-xl border border-slate-700/80">
        <div className="flex justify-between">
          <span className="text-slate-400">Panel Open:</span>
          <span className={isPanelOpen ? "text-amber-400 font-bold" : "text-emerald-400 font-bold"}>
            {isPanelOpen ? "YES" : "NO"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Active Target:</span>
          <span className="font-bold text-cyan-300 truncate max-w-[200px]">
            {active ? active.id : "NONE"}
          </span>
        </div>
        {active && (
          <>
            <div className="flex justify-between">
              <span className="text-slate-400">Title:</span>
              <span className="text-slate-200">{active.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Verb:</span>
              <span className="text-emerald-300">{active.verb}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Distance:</span>
              <span className="text-cyan-400">{activeDist.toFixed(2)}m (radius: {active.radius}m)</span>
            </div>
          </>
        )}
      </div>

      <div className="text-[14px] font-bold text-slate-300 mb-1.5 flex justify-between items-center">
        <span>Anchor Transform Audit:</span>
        <button
          onClick={() => setTick((t) => t + 1)}
          className="text-xs text-cyan-400 hover:underline cursor-pointer"
        >
          [Re-run Audit]
        </button>
      </div>

      {(() => {
        const audit = interactionManager.runAnchorAudit();
        const maxDist = audit.reduce((m, e) => Math.max(m, e.distanceToBBox === 999 ? 0 : e.distanceToBBox), 0);
        const allPass = audit.every((e) => e.status.includes("PASS"));

        return (
          <div className="mb-4 bg-slate-900/90 p-2.5 rounded-xl border border-slate-700/80">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">Audit Status:</span>
              <span className={allPass ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                {allPass ? "ALL PASS (<= 1.5m) ✅" : "VIOLATIONS DETECTED ❌"}
              </span>
            </div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-400">Max BBox Offset:</span>
              <span className="text-cyan-300 font-bold">{maxDist.toFixed(3)}m</span>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1 text-[11px] font-mono">
              {audit.map((a) => (
                <div key={a.id} className="flex justify-between border-b border-slate-800 pb-0.5">
                  <span className="truncate max-w-[170px]" title={a.id}>
                    {a.id} {a.hasViewingZone ? "🔭" : ""}
                  </span>
                  <span className={a.status.includes("PASS") ? "text-emerald-300" : "text-rose-400 font-bold"}>
                    {a.distanceToBBox.toFixed(2)}m {a.hasViewingZone && a.fitsInView ? "📐" : ""} {a.status.includes("PASS") ? "✓" : "✗"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      <div className="text-[14px] font-bold text-slate-300 mb-1.5">Registered Targets:</div>
      <div className="space-y-2">
        {all.map((t) => {
          const d = Math.hypot(p.x - t.anchor[0], p.z - t.anchor[2]);
          const inRange = d <= t.radius;
          const isCurrent = active?.id === t.id;

          return (
            <div
              key={t.id}
              className={`p-2 rounded-lg border text-[14px] ${
                isCurrent
                  ? "border-cyan-400 bg-cyan-950/40"
                  : inRange
                  ? "border-emerald-500/60 bg-emerald-950/20"
                  : "border-slate-800 bg-slate-950/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-cyan-300 truncate">{t.title}</span>
                <span
                  className={`text-[14px] px-1.5 py-0.5 rounded font-mono ${
                    inRange
                      ? "bg-emerald-900/60 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {d.toFixed(1)}m / {t.radius}m
                </span>
              </div>
              <div className="text-slate-400 text-[14px] flex justify-between mt-1">
                <span>kind: {t.kind}</span>
                <span className="text-emerald-400">{t.verb}</span>
              </div>
              <div className="text-slate-400 text-[14px]">
                anchor: [{t.anchor[0]}, {t.anchor[1]}, {t.anchor[2]}]
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
