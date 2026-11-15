import { Metadata } from "next";
import Link from "next/link";
import GateCards from "@/components/gate/GateCards";
import { ShieldCheck } from "lucide-react";
import { PERSONAL_INFO } from "@/lib/content";

export const metadata: Metadata = {
  title: "Surya CN | Senior QA Engineer & Anti-Cheat Specialist",
  description: PERSONAL_INFO.summary,
  alternates: {
    canonical: "/",
  },
};

export default function GatePage() {
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-between px-4 sm:px-6 py-12 md:py-16 text-zinc-900 dark:text-zinc-100 max-w-6xl mx-auto w-full">
      {/* Top Banner / Moniker */}
      <header className="w-full text-center flex flex-col items-center pt-4 pb-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-200/90 dark:bg-zinc-800/80 border border-zinc-300 dark:border-zinc-700 text-[14px] font-mono text-cyan-800 dark:text-[var(--accent-cyan)] font-bold tracking-wider uppercase mb-5 shadow-sm">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Electronic Arts • Anti-Cheat Validation</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-heading tracking-tight text-zinc-950 dark:text-white mb-4 leading-tight">
          {PERSONAL_INFO.name}
        </h1>

        <p className="text-[16px] sm:text-[18px] md:text-[20px] font-mono text-amber-800 dark:text-[var(--accent-yellow)] font-bold tracking-wide mb-4 max-w-3xl">
          {PERSONAL_INFO.headline}
        </p>

        <p className="max-w-2xl text-[15px] sm:text-[16px] text-zinc-800 dark:text-zinc-300 font-mono leading-relaxed text-center">
          {PERSONAL_INFO.summary}
        </p>
      </header>

      {/* The Two Gate Mode Options */}
      <section className="w-full my-auto py-4" aria-label="Portfolio Experience Selection">
        <div className="text-center mb-3">
          <p className="text-[14px] uppercase tracking-widest font-mono font-bold text-zinc-700 dark:text-zinc-300">
            Select Your Preferred Experience
          </p>
        </div>

        <GateCards />
      </section>

      {/* Crawlable Semantic SEO & Quick Navigation Footer */}
      <footer className="w-full pt-8 pb-4 border-t border-zinc-300 dark:border-zinc-800/80 flex flex-col md:flex-row items-center justify-between gap-6 text-[14px] font-mono text-zinc-700 dark:text-zinc-400">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 sm:gap-6">
          <span className="text-zinc-600 dark:text-zinc-500 font-bold">DIRECT INDEX:</span>
          <Link href="/classic" className="hover:text-amber-700 dark:hover:text-[var(--accent-yellow)] transition-colors underline-offset-4 hover:underline">
            Classic Portfolio
          </Link>
          <Link href="/world" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors underline-offset-4 hover:underline">
            3D World
          </Link>
          <Link href="/about" className="hover:text-zinc-950 dark:hover:text-white transition-colors underline-offset-4 hover:underline">
            About & Experience
          </Link>
          <Link href="/products" className="hover:text-zinc-950 dark:hover:text-white transition-colors underline-offset-4 hover:underline">
            Featured Projects
          </Link>
          <Link href="/games" className="hover:text-zinc-950 dark:hover:text-white transition-colors underline-offset-4 hover:underline">
            Games Library
          </Link>
          <Link href="/contact" className="hover:text-zinc-950 dark:hover:text-white transition-colors underline-offset-4 hover:underline">
            Contact
          </Link>
        </div>

        <div className="flex items-center gap-3 text-zinc-700 dark:text-zinc-400">
          <span>Terminal: <kbd className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-[14px] font-mono">Ctrl+K</kbd> or <kbd className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-[14px] font-mono">~</kbd></span>
        </div>
      </footer>
    </main>
  );
}
