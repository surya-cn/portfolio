"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { PRODUCTS } from "@/lib/data";
import ProductCard from "./ProductCard";

export default function ProductGrid() {
  const [filter, setFilter] = useState<"all" | "automation" | "testing" | "game-dev">("all");

  const filteredProducts = PRODUCTS.filter(p => filter === "all" || p.projectType === filter);

  return (
    <div className="w-full max-w-7xl mx-auto px-6 py-24">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-12">
        <span className="font-mono text-[var(--text-secondary)] text-sm mr-4">FILTER:</span>
        {["all", "automation", "testing", "game-dev"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f as "all" | "automation" | "testing" | "game-dev")}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider rounded border transition-colors
              ${filter === f 
                ? "bg-[var(--accent-cyan)] text-black border-[var(--accent-cyan)] shadow-[0_0_15px_rgba(0,255,204,0.3)]" 
                : "bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)]"
              }
            `}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Grid */}
      <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product, index) => (
          <ProductCard key={product.id} product={product} index={index} />
        ))}
        
        {/* Coming Soon Card */}
        {filter === "all" || filter === "game-dev" ? (
          <motion.div
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-6 rounded-xl flex flex-col items-center justify-center border-dashed border-[var(--border)] relative overflow-hidden group min-h-[300px]"
          >
            <div className="absolute inset-0 bg-[var(--bg-secondary)] filter blur-md opacity-50 group-hover:opacity-10 transition-opacity duration-700" />
            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="px-3 py-1 bg-[var(--accent-red)] text-black font-mono text-xs font-bold rounded-sm mb-4 transform -rotate-12 group-hover:rotate-0 transition-transform">
                CLASSIFIED
              </span>
              <h3 className="text-xl font-heading font-bold text-[var(--text-secondary)]">Project &apos;Chimera&apos;</h3>
              <p className="text-sm font-mono text-[var(--border)] mt-2">[ REDACTED UNTIL Q4 2026 ]</p>
            </div>
          </motion.div>
        ) : null}
      </motion.div>
    </div>
  );
}
