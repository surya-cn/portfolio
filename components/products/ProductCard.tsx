"use client";

import { motion } from "framer-motion";
import { Product } from "@/lib/types";
import { Terminal, Network, ShieldAlert, Database, CheckSquare } from "lucide-react";

interface ProductCardProps {
  product: Product;
  index: number;
}

const ICONS = {
  terminal: Terminal,
  network: Network,
  shield: ShieldAlert,
  database: Database,
  checklist: CheckSquare,
};

export default function ProductCard({ product, index }: ProductCardProps) {
  const Icon = ICONS[product.iconType] || Terminal;
  
  const statusColors = {
    released: "var(--accent-green)",
    beta: "var(--accent-amber)",
    wip: "var(--accent-red)",
    prototype: "var(--accent-cyan)"
  };

  const glowColor = statusColors[product.statusType];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className={`glass-card p-6 rounded-xl flex flex-col justify-between group relative overflow-hidden transition-all duration-300 hover:-translate-y-2
        ${product.colSpan === 2 ? "md:col-span-2" : ""}
        ${product.colSpan === 3 ? "md:col-span-3" : ""}
      `}
      style={{
        boxShadow: `0 0 0 rgba(0,0,0,0)`, // initial
      }}
      whileHover={{
        boxShadow: `0 0 20px ${glowColor}40`,
        borderColor: glowColor
      }}
    >
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Icon size={120} color={glowColor} />
      </div>

      <div className="relative z-10 flex flex-col h-full">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-[var(--bg-secondary)] flex items-center justify-center border border-[var(--border)]" style={{ borderColor: glowColor }}>
              <Icon size={20} color={glowColor} />
            </div>
            <div>
              <h3 className="text-xl font-heading font-bold text-[var(--text-primary)]">{product.name}</h3>
              <p className="text-sm font-mono text-[var(--text-secondary)]">{product.type}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-secondary)]">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: glowColor }} />
            <span className="text-[10px] font-mono text-[var(--text-secondary)] uppercase">{product.status}</span>
          </div>
        </div>

        <p className="text-[var(--text-secondary)] text-sm mb-8 leading-relaxed">
          {product.description}
        </p>

        <div className="mt-auto pt-4 border-t border-[var(--border)] flex flex-wrap gap-2">
          {product.tags.map((tag, i) => (
            <span key={i} className="px-2 py-1 text-[10px] font-mono text-[var(--text-secondary)] border border-[var(--border)] rounded hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] transition-colors">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
