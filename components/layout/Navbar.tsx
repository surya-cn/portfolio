"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Terminal, Mail, User } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();

  const links = [
    { href: "/", icon: Home, label: "Home" },
    { href: "/about", icon: User, label: "About" },
    { href: "/products", icon: Terminal, label: "Projects" },
    { href: "/contact", icon: Mail, label: "Contact" },
  ];

  return (
    <motion.nav
      initial={{ y: 50, opacity: 0, x: "-50%" }}
      animate={{ y: 0, opacity: 1, x: "-50%" }}
      transition={{ duration: 0.8, type: "spring", stiffness: 100 }}
      className="fixed bottom-6 left-1/2 z-50 flex items-center gap-2 p-2 rounded-2xl glass-card border border-[var(--border)] shadow-[0_0_30px_rgba(0,0,0,0.5)]"
      aria-label="Main Navigation"
    >
      {links.map((link) => {
        const isActive = pathname === link.href;
        const Icon = link.icon;

        return (
          <Link key={link.href} href={link.href} passHref aria-label={`Navigate to ${link.label}`}>
            <motion.div
              whileHover={{ scale: 1.2, y: -2 }}
              whileTap={{ scale: 0.9 }}
              className={`relative flex items-center justify-center w-12 h-12 rounded-xl transition-colors group cursor-pointer ${
                isActive ? "bg-[var(--bg-secondary)]" : "hover:bg-[var(--bg-secondary)]"
              }`}
            >
              <Icon
                size={20}
                className={isActive ? "text-[var(--accent-cyan)]" : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"}
              />
              
              {/* Tooltip */}
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-black text-[var(--accent-cyan)] font-mono text-[10px] uppercase tracking-widest rounded border border-[var(--accent-cyan)] opacity-0 group-hover:opacity-100 transition-opacity shadow-[0_0_10px_var(--border-glow)] whitespace-nowrap pointer-events-none" aria-hidden="true">
                {link.label}
              </div>
              
              {/* Active Indicator Glow */}
              {isActive && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-[var(--accent-cyan)] rounded-full blur-[2px]" aria-hidden="true" />
              )}
            </motion.div>
          </Link>
        );
      })}
    </motion.nav>
  );
}
