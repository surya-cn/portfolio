"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { SITE_NAV, ROUTES } from "@/lib/routes";
import HeaderSignatureLogo from "./HeaderSignatureLogo";

export default function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname?.startsWith(href));

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-300 ${
        scrolled || open ? "border-b border-[var(--site-border)] bg-[rgba(11,12,14,0.94)]" : "border-b border-transparent"
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-black"
      >
        Skip to content
      </a>
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" data-site-logo className="group inline-flex items-center py-1 text-[var(--site-text)] transition-opacity hover:opacity-95">
          <HeaderSignatureLogo />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {SITE_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="flex min-h-[44px] items-center px-3"
              >
                <span
                  className={`site-link pb-0.5 text-[15px] ${
                    isActive(item.href) ? "text-[var(--site-text)]" : "text-[var(--site-muted)] hover:text-[var(--site-text)]"
                  }`}
                  data-active={isActive(item.href) ? "true" : undefined}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          ))}
          <li className="ml-3">
            <Link
              href={ROUTES.gate}
              className="site-btn site-btn--line inline-flex min-h-[40px] items-center rounded-full border border-[var(--site-border-strong)] px-4 text-[14px] text-[var(--site-muted)] hover:text-[var(--site-text)]"
            >
              Interactive version
            </Link>
          </li>
        </ul>

        <button
          type="button"
          className="site-btn inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--site-text)] md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div id="mobile-nav" className="border-t border-[var(--site-border)] px-5 pb-6 md:hidden">
          <ul className="flex flex-col py-2">
            {SITE_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`flex min-h-[48px] items-center text-[17px] ${
                    isActive(item.href) ? "text-[var(--site-text)]" : "text-[var(--site-muted)]"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={ROUTES.gate} className="flex min-h-[48px] items-center text-[17px] text-[var(--site-muted)]">
                Interactive version
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
