"use client";

import { motion } from "framer-motion";
import ScrambleText from "@/components/ui/ScrambleText";
import ProductGrid from "@/components/products/ProductGrid";

export default function ProductsPage() {
  return (
    <main className="relative min-h-screen pt-32 pb-24">
      {/* Header */}
      <div className="w-full max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="text-[var(--accent-cyan)] font-mono text-sm uppercase tracking-widest mb-2 flex items-center gap-2">
            <span className="w-2 h-2 bg-[var(--accent-cyan)] animate-pulse" />
            <ScrambleText text="> TOOLS_AND_SOFTWARE.exe" />
          </div>
          <h1 className="text-4xl md:text-6xl font-heading font-bold text-[var(--text-primary)]">
            Precision Instruments
          </h1>
          <p className="mt-4 max-w-2xl text-[var(--text-secondary)] font-sans text-lg">
            Forged in the QA trenches. A collection of automation scripts, validation tools, and standalone projects built to accelerate game delivery and ensure compliance.
          </p>
        </motion.div>
      </div>

      {/* Grid */}
      <ProductGrid />
    </main>
  );
}
