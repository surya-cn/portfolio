import { Metadata } from "next";
import Link from "next/link";
import GateCards from "@/components/gate/GateCards";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Surya CN | The Lazy Genius XD — QA Engineer & Anti-Cheat Specialist",
  description: "Surya CN (The Lazy Genius XD) is a QA Engineer specializing in functionality and stability testing for Javelin, Electronic Arts' anti-cheat software, with extensive PlayStation compliance experience.",
  alternates: {
    canonical: "/",
  },
};

export default function GatePage() {
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-between px-4 sm:px-6 py-12 md:py-16 text-zinc-100 max-w-6xl mx-auto w-full">
      {/* Top Banner / Moniker */}
      <header className="w-full text-center flex flex-col items-center pt-4 pb-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-800/80 border border-zinc-700 text-xs font-mono text-[var(--accent-cyan)] tracking-wider uppercase mb-5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Electronic Arts • Anti-Cheat Validation</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-heading tracking-tight text-white mb-4 leading-tight">
          Surya CN
        </h1>

        <p className="text-lg sm:text-xl font-mono text-[var(--accent-yellow)] tracking-wide mb-4">
          The Lazy Genius XD // QA Engineer & Anti-Cheat Specialist
        </p>

        <p className="max-w-2xl text-sm sm:text-base text-zinc-400 font-mono leading-relaxed text-center">
          Specializing in functionality and stability testing for <strong className="text-zinc-200">Javelin</strong>, Electronic Arts&apos; proprietary anti-cheat software. Experience includes Sony PlayStation TRC/TCR compliance testing, automated verification pipelines, and AAA game security.
        </p>
      </header>

      {/* The Two Gate Mode Options */}
      <section className="w-full my-auto py-4" aria-label="Portfolio Experience Selection">
        <div className="text-center mb-3">
          <p className="text-xs uppercase tracking-widest font-mono text-zinc-500">
            Select Your Preferred Experience
          </p>
        </div>

        <GateCards />
      </section>

      {/* Crawlable Semantic SEO & Quick Navigation Footer */}
      <footer className="w-full pt-8 pb-4 border-t border-zinc-800/80 flex flex-col md:flex-row items-center justify-between gap-6 text-xs font-mono text-zinc-400">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 sm:gap-6">
          <span className="text-zinc-500">DIRECT INDEX:</span>
          <Link href="/classic" className="hover:text-[var(--accent-yellow)] transition-colors underline-offset-4 hover:underline">
            Classic Portfolio
          </Link>
          <Link href="/world" className="hover:text-emerald-400 transition-colors underline-offset-4 hover:underline">
            3D World
          </Link>
          <Link href="/about" className="hover:text-white transition-colors underline-offset-4 hover:underline">
            About & Experience
          </Link>
          <Link href="/products" className="hover:text-white transition-colors underline-offset-4 hover:underline">
            Featured Projects
          </Link>
          <Link href="/games" className="hover:text-white transition-colors underline-offset-4 hover:underline">
            Games Library
          </Link>
          <Link href="/contact" className="hover:text-white transition-colors underline-offset-4 hover:underline">
            Contact
          </Link>
        </div>

        <div className="flex items-center gap-3 text-zinc-500">
          <span>Terminal: <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 text-[10px]">Ctrl+K</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 text-[10px]">~</kbd></span>
        </div>
      </footer>
    </main>
  );
}
