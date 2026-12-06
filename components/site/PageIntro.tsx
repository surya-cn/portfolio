import { SplitReveal } from "@/components/site/fx/motion";

/** Shared page container: one measure for every page so edges line up across the site. */
export const CONTAINER = "mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12";

/**
 * Page opening: a giant title (letters rise in) beside the lead, on a 12-column grid that
 * stacks on phones. Optional stats sit underneath on a hairline.
 */
export default function PageIntro({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <header className={`${CONTAINER} pb-16 pt-32 sm:pt-40 lg:pb-24 lg:pt-48`}>
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
        <SplitReveal as="h1" by="chars" onMount stagger={0.03} className="whitespace-nowrap text-[clamp(60px,14vw,200px)] font-bold leading-[0.86] tracking-[-0.055em] lg:col-span-12">
          {title}
        </SplitReveal>
        <SplitReveal onMount delay={0.2} className="max-w-xl text-[clamp(18px,1.5vw,21px)] leading-relaxed text-[var(--site-muted)] lg:col-span-5 lg:col-start-8">
          {lead}
        </SplitReveal>
      </div>
      {children}
    </header>
  );
}

/** Large figures in a ruled grid: 2 columns on phones, 3 or 4 on wide screens. */
export function StatGrid({ items }: { items: { key: string; value: React.ReactNode; label: string; accent?: boolean; wide?: boolean }[] }) {
  if (items.length === 0) return null;
  const wide = items.length === 4 && items[0].wide;
  // on phones (2 columns) an odd cell count leaves a hole: let the last figure take the full row
  const oddOnPhone = (items.length + (items.some((i) => i.wide) ? 1 : 0)) % 2 === 1;
  return (
    <dl
      className={`mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--site-border)] bg-[var(--site-border)] lg:mt-20 ${
        wide ? "md:grid-cols-[1.7fr_1fr_1fr_1fr]" : items.length >= 4 ? "md:grid-cols-4" : items.length === 3 ? "md:grid-cols-3" : ""
      }`}
    >
      {items.map((it, i) => (
        <div key={it.key} className={`flex flex-col-reverse justify-end bg-[rgba(9,10,12,0.86)] p-5 sm:p-7 lg:p-8 ${it.wide || (oddOnPhone && i === items.length - 1) ? "col-span-2 md:col-span-1" : ""}`}>
          <dt className="mt-3 text-[14px] text-[var(--site-muted)] sm:text-[15px]">{it.label}</dt>
          <dd className={`font-display text-[clamp(32px,4.4vw,60px)] font-bold leading-none tracking-[-0.045em] ${it.accent ? "text-[var(--fix)]" : ""}`}>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Section: title on a hairline, optional note at the right; content below. */
export function SiteSection({ title, note, children, id }: { title: string; note?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className={`${CONTAINER} py-20 lg:py-32`}>
      <div className="mb-12 grid gap-4 border-t border-[var(--site-border)] pt-8 lg:mb-20 lg:grid-cols-12 lg:gap-12">
        <SplitReveal as="h2" by="words" className={`text-[clamp(36px,5.4vw,76px)] font-bold leading-[0.95] tracking-[-0.045em] lg:col-span-9`}>
          {title}
        </SplitReveal>
        {note && <p className="max-w-sm text-[15px] leading-relaxed text-[var(--site-faint)] lg:col-span-3 lg:pt-4">{note}</p>}
      </div>
      {children}
    </section>
  );
}
