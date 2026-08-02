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
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border-2 transition-all
              ${filter === f 
                ? "bg-[var(--accent-yellow)] text-[var(--bg-primary)] border-[var(--accent-yellow)] shadow-pixel-yellow -translate-y-1" 
                : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border)] shadow-pixel hover:border-[var(--accent-yellow)] hover:text-[var(--accent-yellow)] hover:shadow-pixel-yellow hover:-translate-y-1"
              }
            `}
          >
            {f}
          </button>
        ))}
      </div>

      {/* List */}
      <motion.div layout className="flex flex-col gap-8 max-w-5xl mx-auto w-full">
        {filteredProducts.map((product, index) => (
          <ProductCard key={product.id} product={product} index={index} />
        ))}
        
        {/* Coming Soon Card */}
        {filter === "all" || filter === "game-dev" ? (
          <motion.div
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-[var(--bg-secondary)] p-6 flex flex-col items-center justify-center border-4 border-dashed border-[var(--border)] shadow-pixel relative overflow-hidden group min-h-[300px]"
          >
            <div className="absolute inset-0 bg-[var(--bg-secondary)] filter blur-md opacity-50 group-hover:opacity-10 transition-opacity duration-700" />
            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="px-3 py-1 bg-[var(--accent-red)] text-[var(--bg-primary)] font-heading text-[10px] uppercase font-bold mb-4 transform -rotate-12 group-hover:rotate-0 transition-transform">
                CLASSIFIED
              </span>
              <h2 className="text-xl font-heading font-bold text-[var(--text-secondary)]">Project &apos;Chimera&apos;</h2>
              <p className="text-sm font-mono text-[var(--border)] mt-2">[ UNDER DEVELOPMENT ]</p>
            </div>
          </motion.div>
        ) : null}
      </motion.div>
    </div>
  );
}
