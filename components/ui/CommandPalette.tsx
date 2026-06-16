"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Home, Briefcase, Mail, Moon, Sun, ShieldAlert } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    } else {
      setQuery("");
    }
  }, [isOpen]);

  const commands = [
    { id: "home", title: "Go to Home", icon: Home, action: () => router.push("/") },
    { id: "products", title: "View Products & Tools", icon: Briefcase, action: () => router.push("/products") },
    { id: "contact", title: "Contact / Terminal", icon: Mail, action: () => router.push("/contact") },
    { id: "theme", title: `Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`, icon: theme === "dark" ? Sun : Moon, action: () => toggleTheme() },
    { id: "konami", title: "Hint, try yourself", icon: ShieldAlert, action: () => setShowHint(true) },
  ];

  const filteredCommands = query === "" 
    ? commands 
    : commands.filter(cmd => cmd.title.toLowerCase().includes(query.toLowerCase()));

  const handleCommand = (action: () => void, id: string) => {
    action();
    if (id !== "konami") {
      setIsOpen(false);
      setShowHint(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-x-0 top-[20%] z-50 mx-auto max-w-xl w-[90%] bg-black/60 backdrop-blur-md rounded-xl overflow-hidden border border-green-500/30 shadow-2xl shadow-green-500/10"
          >
            {showHint && (
              <div className="absolute top-3 right-4 z-50 bg-[#050508] border border-green-500/50 px-3 py-2 rounded flex items-center gap-4 shadow-[0_0_15px_rgba(0,255,0,0.15)]">
                <span className="font-mono text-green-400 text-sm tracking-[0.2em]">
                  ↑ ↑ ↓ ↓ ← → ← →
                </span>
                <button onClick={() => setShowHint(false)} className="text-green-500/50 hover:text-green-400 font-mono text-xs">
                  X
                </button>
              </div>
            )}
            <div className="flex items-center px-4 border-b border-green-500/30">
              <Search className="text-green-500/70 mr-3" size={20} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search..."
                className="w-full bg-transparent py-4 text-green-500 font-mono outline-none placeholder-green-500/50"
              />
              <span className="text-[10px] font-mono border border-green-500/30 rounded px-2 py-1 text-green-500/70">ESC</span>
            </div>
            
            <div className="max-h-96 overflow-y-auto py-2">
              {filteredCommands.length === 0 ? (
                <div className="px-6 py-8 text-center text-green-500/70 font-mono text-sm">
                  No commands found matching &quot;{query}&quot;
                </div>
              ) : (
                filteredCommands.map((cmd) => (
                  <button
                    key={cmd.id}
                    onClick={() => handleCommand(cmd.action, cmd.id)}
                    className="w-full flex items-center px-4 py-3 hover:bg-green-500/10 transition-colors text-left group"
                  >
                    <cmd.icon className="text-green-500/70 group-hover:text-green-400 transition-colors mr-4" size={18} />
                    <span className="font-mono text-sm text-green-500 group-hover:text-green-400 transition-colors">{cmd.title}</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
