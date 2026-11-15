"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useContent } from "@/lib/content";
import ProductCard from "./ProductCard";

export default function ProductGrid() {
  const [filter, setFilter] = useState<"all" | "automation" | "testing" | "game-dev">("all");
  const { products } = useContent();

  const filteredProducts = products.filter(
    (p) => filter === "all" || p.projectType === filter
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-6 py-24">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-12">
        <span className="font-mono text-[var(--text-secondary)] text-sm mr-4">FILTER:</span>
        {["all", "automation", "testing", "game-dev"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f as "all" | "automation" | "testing" | "game-dev")}
            className={`px-4 py-2 text-[14px] font-mono uppercase tracking-wider border-2 transition-all
              ${
                filter === f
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
      {filteredProducts.length === 0 ? (
        <div className="w-full max-w-5xl mx-auto py-16 text-center border-4 border-dashed border-[var(--border)] bg-[var(--bg-secondary)] font-mono text-sm text-[var(--text-muted)] shadow-pixel">
          {"// ZERO PROJECTS MATCH ACTIVE CRITERIA IN BUFFER //"}
        </div>
      ) : (
        <motion.div layout className="flex flex-col gap-8 max-w-5xl mx-auto w-full">
          {filteredProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
