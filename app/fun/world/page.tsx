"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Zap, ArrowRight, Loader2, Monitor, Home } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import { isWorldSupported } from "@/lib/world/deviceSupport";

// Dynamic import with ssr: false so Three.js & Rapier WASM are strictly loaded client-side
const WorldScene = dynamic(() => import("@/components/world/WorldScene"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center p-6 bg-black text-white font-mono select-none">
      <div className="relative mb-6">
        <div className="w-16 h-16 rounded-2xl bg-emerald-950/80 border-2 border-emerald-500/50 flex items-center justify-center text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.3)] animate-pulse">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        </div>
      </div>

      <h2 className="text-xl sm:text-2xl font-heading tracking-wider text-white mb-2">
        INITIALIZING WORLD
      </h2>

      <p className="text-[14px] text-zinc-400 font-mono tracking-widest uppercase mb-6">
        Loading WebGL Engine & Physics
      </p>

      {/* Progress Bar */}
      <div className="w-full max-w-xs bg-zinc-900 border border-zinc-700/80 rounded-full h-2.5 p-0.5 overflow-hidden mb-6 shadow-inner">
        <div className="h-full bg-emerald-400 rounded-full w-2/3 animate-pulse" />
      </div>

      {/* Skip button */}
      <Link
        href={ROUTES.classic}
        className="inline-flex items-center min-h-[44px] gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-[var(--accent-yellow)] hover:text-white border border-[var(--accent-yellow)]/40 hover:border-[var(--accent-yellow)] text-[14px] font-mono tracking-wider uppercase transition-all shadow-pixel hover:scale-105 active:scale-95 cursor-pointer"
      >
        <Zap className="w-4 h-4 text-[var(--accent-yellow)]" />
        <span>Skip to classic site</span>
        <ArrowRight className="w-4 h-4 ml-1" />
      </Link>
    </div>
  ),
});

/** Shown instead of the world on phones and touch-only devices: nothing 3D is downloaded. */
function DesktopOnly() {
  return (
    <main className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black px-6 text-center text-white select-none">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-emerald-500/50 bg-emerald-950/80 text-emerald-400">
        <Monitor className="h-8 w-8" aria-hidden />
      </div>
      <h1 className="font-heading text-xl tracking-wider sm:text-2xl">DESKTOP ONLY</h1>
      <p className="mt-4 max-w-sm font-sans text-[16px] leading-relaxed text-zinc-300">
        The 3D world needs a mouse and keyboard and a desktop-class GPU. Open it on a computer, or take one of these instead.
      </p>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <Link
          href={ROUTES.home}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white px-5 font-sans text-[16px] font-semibold text-black transition-colors hover:bg-zinc-200"
        >
          <Home className="h-4 w-4" aria-hidden />
          Main portfolio
        </Link>
        <Link
          href={ROUTES.classic}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--accent-yellow)]/50 bg-zinc-900 px-5 font-sans text-[16px] font-semibold text-[var(--accent-yellow)] transition-colors hover:border-[var(--accent-yellow)]"
        >
          <Zap className="h-4 w-4" aria-hidden />
          Classic site
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </main>
  );
}

export default function WorldPage() {
  // decided once on arrival: a desktop that is later resized keeps its world
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => setSupported(isWorldSupported()), []);

  if (supported === null) return <main className="w-full h-screen bg-black" />;
  if (!supported) return <DesktopOnly />;
  return (
    <main className="w-full h-screen overflow-hidden bg-black">
      <WorldScene />
    </main>
  );
}
