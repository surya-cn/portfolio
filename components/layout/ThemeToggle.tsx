"use client";

import { useState, useEffect } from "react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-10 h-10 border-2 border-[var(--border)] bg-[var(--bg-secondary)] shadow-pixel" />
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className="relative flex items-center justify-center w-10 h-10 border-2 border-[var(--border)] bg-[var(--bg-secondary)] overflow-hidden shadow-pixel hover:border-[var(--accent-yellow)] hover:-translate-y-1 hover:shadow-pixel-hover transition-all"
      aria-label="Toggle Theme"
    >
      <motion.div
        initial={false}
        animate={{
          scale: theme === "dark" ? 1 : 0,
          opacity: theme === "dark" ? 1 : 0,
          rotate: theme === "dark" ? 0 : -90,
        }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Moon className="w-5 h-5 text-[var(--accent-purple)]" />
      </motion.div>
      
      <motion.div
        initial={false}
        animate={{
          scale: theme === "light" ? 1 : 0,
          opacity: theme === "light" ? 1 : 0,
          rotate: theme === "light" ? 0 : 90,
        }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Sun className="w-5 h-5 text-[var(--accent-amber)]" />
      </motion.div>
    </button>
  );
}
