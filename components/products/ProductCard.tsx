"use client";

import { useState, useEffect } from "react";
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
  
  const [isGlitching, setIsGlitching] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let timeoutId: NodeJS.Timeout;
    const runGlitchSequence = () => {
      setIsGlitching(true);
      setTimeout(() => {
        setIsGlitching(false);
        const nextDelay = Math.random() * 2000 + 1000;
        timeoutId = setTimeout(runGlitchSequence, nextDelay);
      }, 600);
    };
    
    timeoutId = setTimeout(runGlitchSequence, Math.random() * 2000 + 500);
    return () => clearTimeout(timeoutId);
  }, []);
  
  const statusColors = {
    released: "var(--accent-green)",
    beta: "var(--accent-amber)",
    wip: "var(--accent-red)",
    prototype: "var(--accent-cyan)"
  };

  const glowColor = statusColors[product.statusType];

  return (
    <motion.a
      href={product.url || "#"}
      target={product.url ? "_blank" : undefined}
      rel={product.url ? "noopener noreferrer" : undefined}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ 
        opacity: { duration: 0.5, delay: index * 0.1 },
        y: { duration: 0.5, delay: index * 0.1 },
        boxShadow: { duration: 0.1 },
        borderColor: { duration: 0.1 }
      }}
      className={`bg-[var(--bg-secondary)] p-6 flex flex-col justify-between h-full group relative overflow-hidden border-4 border-[var(--border)] shadow-pixel transition-colors duration-200
        ${product.colSpan === 2 ? "md:col-span-2" : ""}
        ${product.colSpan === 3 ? "md:col-span-3" : ""}
      `}
      style={{
        boxShadow: `0 0 0 rgba(0,0,0,0)`, // initial
      }}
      whileHover={{
        y: -6,
        boxShadow: `6px 6px 0px 0px ${glowColor}`,
        borderColor: glowColor,
        transition: { type: "spring", bounce: 0, duration: 0.25 },
      }}
      whileTap={{
        scale: 0.98,
        y: -2,
        transition: { type: "spring", bounce: 0, duration: 0.15 },
      }}
    >
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Icon size={120} color={glowColor} />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row gap-6 md:gap-8 h-full items-start md:items-center">
        <div className="flex flex-col justify-start md:w-[250px] shrink-0">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-[var(--bg-primary)] flex items-center justify-center border-2 border-[var(--border)] shrink-0" style={{ borderColor: glowColor }}>
              <Icon size={20} color={glowColor} />
            </div>
            <div>
              <h2 
                className={`text-xl font-heading font-bold text-[var(--text-primary)] ${isGlitching ? 'glitch-active' : ''}`}
                data-text={product.name}
              >
                {product.name}
              </h2>
              <p className="text-sm font-mono text-[var(--text-secondary)]">{product.type}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 border-2 border-[var(--border)] bg-[var(--bg-primary)] w-max">
            <div className="w-2 h-2 animate-pulse" style={{ backgroundColor: glowColor }} />
            <span className="text-[14px] font-mono text-[var(--text-secondary)] uppercase">{product.status}</span>
          </div>
        </div>

        <div className="flex flex-col flex-1 border-t md:border-t-0 md:border-l border-[var(--border)] pt-4 md:pt-0 md:pl-8 md:min-h-[100px] justify-between gap-4 w-full">
          <p className="text-[var(--text-secondary)] text-sm leading-relaxed max-w-2xl">
            {product.description}
          </p>

          <div className="flex flex-wrap gap-2 mt-auto">
            {product.tags.map((tag, i) => (
              <span key={i} className="px-2.5 py-1 text-[14px] font-mono text-[var(--text-secondary)] border-2 border-[var(--border)] hover:border-[var(--accent-yellow)] hover:text-[var(--accent-yellow)] transition-colors">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.a>
  );
}
