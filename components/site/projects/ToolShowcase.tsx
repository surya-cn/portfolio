"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Product } from "@/lib/content";
import { PROJECTS_COPY } from "@/lib/content";
import { Scramble } from "@/components/site/fx/motion";
import { RevealList } from "@/components/site/fx/reveal";
import { SpotlightCard } from "@/components/site/fx/surfaces";
import ToolVisual from "./ToolVisual";

const LABEL: Record<string, string> = { automation: "Automation", testing: "Testing & security", "game-dev": "Game dev" };

/**
 * Tools as feature cards, each with a live canvas of what it does. A type filter appears only
 * once the list is long enough to need one. Works for any number of products.
 */
export default function ToolShowcase({ products }: { products: Product[] }) {
  const types = useMemo(() => Array.from(new Set(products.map((p) => p.projectType))), [products]);
  const [active, setActive] = useState<string>("all");
  if (products.length === 0) return null;
  const showFilter = products.length > 3 && types.length > 1;
  const shown = active === "all" ? products : products.filter((p) => p.projectType === active);
  const options = [{ id: "all", label: PROJECTS_COPY.allFilter }, ...types.map((t) => ({ id: t, label: LABEL[t] ?? t }))];

  return (
    <div>
      {showFilter && (
        <div role="group" aria-label="Filter tools" className="mb-10 flex flex-wrap gap-x-8 gap-y-2">
          {options.map((o) => {
            const on = active === o.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => setActive(o.id)}
                data-active={on ? "true" : undefined}
                className={`site-link min-h-[44px] font-display text-[20px] font-semibold tracking-[-0.02em] transition-colors sm:text-[24px] ${on ? "text-[var(--site-text)]" : "text-[var(--site-faint)] hover:text-[var(--site-text)]"}`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      )}
      <RevealList key={active} as="ul" className={`grid gap-4 ${shown.length > 1 ? "md:grid-cols-2" : ""} ${shown.length > 2 ? "xl:grid-cols-3" : ""}`}>
        {shown.map((p) => (
          <li key={p.id} className="h-full">
            <SpotlightCard className="h-full overflow-hidden">
              <a href={p.url} target="_blank" rel="noopener noreferrer" data-scramble-host className="group flex h-full flex-col">
                <div className="relative aspect-[16/9] border-b border-[var(--site-border)] bg-[rgba(5,6,8,0.7)]">
                  <ToolVisual type={p.projectType} />
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[14px] text-[var(--site-faint)]">{p.type}</p>
                      <h3 className="mt-2 font-display text-[clamp(32px,3.4vw,46px)] font-semibold leading-none tracking-[-0.04em]">
                        <Scramble text={p.name} trigger="hover" duration={0.6} />
                      </h3>
                    </div>
                    <ArrowUpRight
                      className="mt-1 h-7 w-7 shrink-0 text-[var(--site-faint)] transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--fix)]"
                      aria-hidden
                    />
                  </div>
                  <p className="mt-5 flex-1 text-[16px] leading-relaxed text-[var(--site-muted)]">{p.description}</p>
                  <p className="mt-6 font-site-mono text-[14px] text-[var(--signal)]">{p.tags.join("  /  ")}</p>
                  <span className="sr-only">(opens GitHub in a new tab)</span>
                </div>
              </a>
            </SpotlightCard>
          </li>
        ))}
      </RevealList>
    </div>
  );
}
