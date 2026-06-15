"use client";

import { motion } from "framer-motion";
import { PERSONAL_INFO } from "@/lib/data";
import { Mail, Globe, Briefcase } from "lucide-react";

export default function ContactInfo() {
  const cards = [
    {
      icon: Mail,
      label: "Email",
      value: PERSONAL_INFO.email,
      color: "var(--accent-purple)",
      link: `mailto:${PERSONAL_INFO.email}`,
    },
    {
      icon: Globe,
      label: "LinkedIn",
      value: "/in/surya-c-n",
      color: "var(--accent-amber)",
      link: PERSONAL_INFO.linkedin,
    },
    {
      icon: Briefcase,
      label: "Status",
      value: "Currently employed | Open to future opportunities",
      color: "var(--accent-green)",
      link: null,
      pulse: true,
    },
  ];

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    // Could add a toast notification here
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-sm">
      {cards.map((card, i) => {
        const Icon = card.icon;
        const Content = (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.1, duration: 0.5 }}
            whileHover={{ scale: 1.02, x: -5 }}
            className="glass-card p-4 rounded-xl flex items-center gap-4 group cursor-pointer transition-colors relative overflow-hidden"
            onClick={() => {
              if (card.link) window.open(card.link, "_blank");
              else handleCopy(card.value);
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[var(--bg-secondary)] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            
            <div className="w-12 h-12 rounded bg-[var(--bg-secondary)] border border-[var(--border)] flex items-center justify-center group-hover:border-current transition-colors" style={{ color: card.color }}>
              <Icon size={20} />
            </div>
            
            <div className="flex-1">
              <div className="text-[10px] font-mono text-[var(--text-secondary)] uppercase tracking-wider mb-1 flex items-center gap-2">
                {card.label}
                {card.pulse && <span className="w-2 h-2 rounded-full animate-pulse shadow-[0_0_10px_currentColor]" style={{ backgroundColor: card.color }} />}
              </div>
              <div className="font-mono text-sm text-[var(--text-primary)] group-hover:text-current transition-colors relative" style={{ color: card.color }}>
                {card.value}
                {card.link && <span className="absolute bottom-0 left-0 w-full h-[1px] bg-current scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />}
              </div>
            </div>
          </motion.div>
        );

        return Content;
      })}

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="mt-8 text-xs font-mono text-[var(--text-secondary)] border-l border-[var(--border-glow)] pl-4"
      >
        <p className="mb-2">System command available:</p>
        <p className="text-[var(--accent-cyan)]">Press Ctrl+K to open command palette anywhere on the site.</p>
      </motion.div>
    </div>
  );
}
