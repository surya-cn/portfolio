"use client";

import Link from "next/link";
import { Zap, ArrowLeft, ShieldCheck, Terminal, Award, Gamepad2, Mail, Info } from "lucide-react";
import { StationData } from "./StationDetailsModal";

interface WorldHUDProps {
  stations: StationData[];
  onSelectStation: (station: StationData) => void;
  selectedStationId?: string;
}

export default function WorldHUD({ stations, onSelectStation, selectedStationId }: WorldHUDProps) {
  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 sm:p-6 select-none font-mono">
      {/* Top Bar */}
      <div className="w-full flex items-center justify-between gap-4 pointer-events-auto">
        {/* Left Branding */}
        <div className="flex items-center gap-3 bg-black/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-zinc-800 shadow-pixel">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div className="flex flex-col">
            <span className="text-xs font-heading text-white tracking-wider">
              SURYA CN // WORLD 1.0
            </span>
            <span className="text-[10px] text-zinc-400 font-mono">
              WebGL 3D • Rapier Physics Engine
            </span>
          </div>
        </div>

        {/* Right Action: Switch to Classic Mode */}
        <Link
          href="/classic"
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/85 hover:bg-black text-[var(--accent-yellow)] hover:text-white border border-[var(--accent-yellow)]/50 hover:border-[var(--accent-yellow)] text-xs font-mono shadow-pixel backdrop-blur-md transition-all hover:scale-105 active:scale-95 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-yellow)]"
          aria-label="Switch to Classic Site"
        >
          <Zap className="w-3.5 h-3.5 text-[var(--accent-yellow)] group-hover:scale-110 transition-transform" />
          <span className="font-bold tracking-wider hidden sm:inline">Switch to Classic Site</span>
          <span className="font-bold sm:hidden">Classic</span>
          <ArrowLeft className="w-3 h-3 text-zinc-400 group-hover:text-white group-hover:-translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Bottom Control & Station Selector Bar */}
      <div className="w-full flex flex-col items-center gap-3 pointer-events-auto">
        {/* Quick Station Selectors */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl px-3 py-2 rounded-2xl bg-black/80 backdrop-blur-md border border-zinc-800 shadow-pixel">
          {stations.map((st) => {
            const isSelected = selectedStationId === st.id;
            return (
              <button
                key={st.id}
                onClick={() => onSelectStation(st)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                  isSelected
                    ? "bg-zinc-800 text-white border border-zinc-600 shadow-sm"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`}
                style={{
                  borderLeft: `3px solid ${st.color}`,
                }}
              >
                {st.icon === "shield" && <ShieldCheck className="w-3.5 h-3.5" style={{ color: st.color }} />}
                {st.icon === "terminal" && <Terminal className="w-3.5 h-3.5" style={{ color: st.color }} />}
                {st.icon === "skills" && <Award className="w-3.5 h-3.5" style={{ color: st.color }} />}
                {st.icon === "gamepad" && <Gamepad2 className="w-3.5 h-3.5" style={{ color: st.color }} />}
                {st.icon === "mail" && <Mail className="w-3.5 h-3.5" style={{ color: st.color }} />}
                <span className="font-medium">{st.title.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Interaction Hint */}
        <div className="flex items-center gap-2 text-[11px] text-zinc-400 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full border border-zinc-800/80">
          <Info className="w-3 h-3 text-emerald-400" />
          <span>Drag to orbit • Click 3D stations or buttons to inspect details • Scroll to zoom</span>
        </div>
      </div>
    </div>
  );
}
