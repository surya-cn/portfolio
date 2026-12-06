"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Zap, ArrowRight, Loader2 } from "lucide-react";
import { ROUTES } from "@/lib/routes";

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

export default function WorldPage() {
  return (
    <main className="w-full h-screen overflow-hidden bg-black">
      <WorldScene />
    </main>
  );
}
