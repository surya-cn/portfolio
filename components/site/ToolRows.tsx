"use client";

import { ArrowUpRight } from "lucide-react";
import type { Product } from "@/lib/content";
import { Scramble } from "@/components/site/fx/motion";

/**
 * Tools as large rows: the name decrypts on hover / focus, a light bar sweeps in from the left,
 * the arrow lifts. No boxes; rows are separated by hairlines only.
 */
export default function ToolRows({ products }: { products: Product[] }) {
  if (products.length === 0) return null;
  return (
    <ul className="border-t border-[var(--site-border)]">
      {products.map((p) => (
        <li key={p.id} className="border-b border-[var(--site-border)]">
          <a
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
            data-scramble-host
            className="row-sweep group grid gap-3 py-8 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto] sm:items-center sm:gap-10 sm:px-3"
          >
            <span className="block">
              <span className="block font-display text-[34px] font-semibold leading-none tracking-[-0.035em] transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover:translate-x-2 sm:text-[52px]">
                <Scramble text={p.name} trigger="hover" duration={0.6} />
              </span>
              <span className="mt-3 block text-[15px] text-[var(--site-faint)]">{p.type}</span>
            </span>
            <span className="block">
              <span className="block text-[16px] leading-relaxed text-[var(--site-muted)]">{p.description}</span>
              <span className="mt-3 block font-site-mono text-[14px] text-[var(--signal)]">{p.tags.join("  /  ")}</span>
            </span>
            <ArrowUpRight
              className="hidden h-7 w-7 text-[var(--site-faint)] transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--fix)] sm:block"
              aria-hidden
            />
            <span className="sr-only">(opens GitHub in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
