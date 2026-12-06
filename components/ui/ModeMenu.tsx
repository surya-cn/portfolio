"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const MENU_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export interface ModeMenuItem {
  href: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * One "switch mode" button that opens a small menu of the other ways to view the portfolio
 * (main portfolio, 3D world, classic site). Replaces separate corner buttons that could overlap.
 * Closes on outside click, Esc, choosing an item or navigating; arrow keys move between items.
 */
export default function ModeMenu({
  label,
  shortLabel,
  leading,
  items,
  triggerClassName,
  triggerStyle,
  panelClassName,
  panelStyle,
  itemClassName,
  disabled = false,
}: {
  label: string;
  shortLabel: string;
  leading?: React.ReactNode;
  items: ModeMenuItem[];
  triggerClassName: string;
  triggerStyle?: React.CSSProperties;
  panelClassName: string;
  panelStyle?: React.CSSProperties;
  itemClassName: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const links = Array.from(root.current?.querySelectorAll<HTMLAnchorElement>("[role=menuitem]") ?? []);
      if (links.length === 0) return;
      e.preventDefault();
      const at = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next = e.key === "ArrowDown" ? (at + 1) % links.length : (at - 1 + links.length) % links.length;
      links[next].focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        style={triggerStyle}
        className={`group ${triggerClassName}`}
      >
        {leading}
        <span className="hidden font-bold tracking-wider sm:inline">{label}</span>
        <span className="font-bold sm:hidden">{shortLabel}</span>
        <ChevronDown className={`h-3.5 w-3.5 opacity-70 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={label}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            // menu text is set in a plain system sans: the pixel fonts blur at small sizes
            style={{ fontFamily: MENU_FONT, ...panelStyle }}
            className={`absolute left-0 top-[calc(100%+8px)] min-w-[240px] origin-top-left ${panelClassName}`}
          >
            {items.map((it) => {
              const Icon = it.icon;
              return (
                <Link key={it.href} href={it.href} role="menuitem" onClick={() => setOpen(false)} className={itemClassName}>
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-semibold leading-tight tracking-normal">{it.label}</span>
                    <span className="text-[13px] font-normal leading-snug tracking-normal opacity-75">{it.hint}</span>
                  </span>
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
