"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, ShieldCheck, Terminal, Award, Gamepad2, Mail } from "lucide-react";

export interface StationData {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  description: string[];
  specs: { label: string; value: string }[];
  actionLabel: string;
  actionHref: string;
}

interface StationDetailsModalProps {
  station: StationData | null;
  onClose: () => void;
}

export default function StationDetailsModal({ station, onClose }: StationDetailsModalProps) {
  if (!station) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm pointer-events-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 15 }}
          className="relative w-full max-w-lg p-6 sm:p-7 bg-zinc-950 border-2 rounded-xl text-left font-mono shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden"
          style={{ borderColor: station.color }}
        >
          {/* Accent top glow line */}
          <div
            className="absolute top-0 left-0 right-0 h-1.5 opacity-80"
            style={{ backgroundColor: station.color }}
          />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <div
              className="p-2.5 rounded-lg border"
              style={{
                backgroundColor: `${station.color}15`,
                borderColor: `${station.color}40`,
                color: station.color,
              }}
            >
              {station.icon === "shield" && <ShieldCheck className="w-6 h-6" />}
              {station.icon === "terminal" && <Terminal className="w-6 h-6" />}
              {station.icon === "skills" && <Award className="w-6 h-6" />}
              {station.icon === "gamepad" && <Gamepad2 className="w-6 h-6" />}
              {station.icon === "mail" && <Mail className="w-6 h-6" />}
            </div>

            <div>
              <h3 className="text-xl font-heading text-white tracking-wide">
                {station.title}
              </h3>
              <p className="text-xs font-mono" style={{ color: station.color }}>
                {station.subtitle}
              </p>
            </div>
          </div>

          {/* Bullet points */}
          <div className="space-y-2 mb-6">
            {station.description.map((item, idx) => (
              <p key={idx} className="text-xs sm:text-sm text-zinc-300 leading-relaxed flex items-start gap-2">
                <span className="text-emerald-400 mt-1 font-bold">›</span>
                <span>{item}</span>
              </p>
            ))}
          </div>

          {/* Spec details grid */}
          <div className="grid grid-cols-2 gap-2 mb-6 p-3 rounded-lg bg-zinc-900/80 border border-zinc-800">
            {station.specs.map((spec, idx) => (
              <div key={idx} className="text-xs">
                <span className="text-zinc-500 block uppercase text-[10px] tracking-wider">{spec.label}</span>
                <span className="text-zinc-200 font-bold">{spec.value}</span>
              </div>
            ))}
          </div>

          {/* Action button */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-zinc-800">
            <Link
              href={station.actionHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-black font-bold text-xs uppercase tracking-wider transition-all shadow-pixel hover:opacity-90 active:scale-95"
              style={{ backgroundColor: station.color }}
            >
              <span>{station.actionLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              onClick={onClose}
              className="px-4 py-2 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              Back to World
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
