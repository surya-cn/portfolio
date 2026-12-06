import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EXPERIENCES, PRODUCTS, PROJECTS, HOME_COPY, PERSONAL_INFO, LIVE_TITLES } from "@/lib/content";
import { codename } from "@/components/site/dates";
import { SITE_ROUTES } from "@/lib/routes";
import { LiveDays } from "@/components/site/LiveExperience";
import { SplitReveal, Scramble, Magnetic, VelocityMarquee } from "@/components/site/fx/motion";
import MetricWall from "./MetricWall";
import ToolRows from "@/components/site/ToolRows";

/**
 * Every AAA title as two scroll-velocity rows: the full list in large type, and the same list again,
 * reversed, as smaller glass chips running the other way.
 */
export function TitlesBand() {
  // live titles plus the codenamed client productions (confidential projects), all from data
  const productions = PROJECTS.filter((p) => p.confidential).map((p) => codename(p.name));
  const all = [...LIVE_TITLES, ...productions];
  if (all.length === 0) return null;
  return (
    <section aria-labelledby="titles-heading" className="py-24 md:py-32">
      <h2 id="titles-heading" className="mx-auto max-w-6xl px-5 text-[15px] font-medium text-[var(--site-muted)] sm:px-8">
        <span className="font-site-mono text-[var(--fix)]">{all.length}</span> {HOME_COPY.titlesTitle}
        {LIVE_TITLES.length > 0 && productions.length > 0 && (
          <>
            {": "}
            <span className="font-site-mono text-[var(--fix)]">{LIVE_TITLES.length}</span> {HOME_COPY.titlesLive} {HOME_COPY.titlesAnd}{" "}
            <span className="font-site-mono text-[var(--fix)]">{productions.length}</span> {HOME_COPY.titlesProductions}
          </>
        )}
      </h2>
      <div className="mt-8 space-y-5 sm:space-y-7">
        <VelocityMarquee
          items={all}
          itemClassName="whitespace-nowrap font-display text-[44px] font-bold uppercase leading-[1.1] tracking-[-0.04em] sm:text-[84px]"
        />
        <VelocityMarquee
          reverse
          separator={false}
          baseSpeed={28}
          items={[...all].reverse()}
          itemClassName="mr-3 whitespace-nowrap rounded-full border border-[var(--site-border)] bg-white/[0.04] px-5 py-2 font-display text-[17px] font-medium tracking-[-0.01em] text-[var(--site-muted)] sm:mr-4 sm:px-7 sm:py-3 sm:text-[24px]"
        />
      </div>
    </section>
  );
}

/** Every experience metric drawn as a field of squares, plus the live day count. */
export function RecordSection() {
  const metrics = EXPERIENCES.flatMap((e) =>
    (e.metrics ?? []).map((m) => ({ key: `${e.id}-${m.label}`, value: m.value, suffix: m.suffix, label: m.label, where: e.company.split(" (")[0].replace(/ Games India Private Limited$/, "") }))
  );
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8 md:py-32">
      <div className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
        <div>
          <SplitReveal as="h2" by="words" className="text-[44px] font-bold leading-[0.95] tracking-[-0.045em] sm:text-[88px]">
            {HOME_COPY.recordTitle}
          </SplitReveal>
          <SplitReveal className="mt-6 max-w-lg text-[17px] leading-relaxed text-[var(--site-muted)]">{HOME_COPY.recordLead}</SplitReveal>
        </div>
        <p className="md:text-right">
          <span className="block font-site-mono text-[40px] leading-none text-[var(--fix)] sm:text-[56px]">
            <LiveDays />
          </span>
          <span className="mt-3 block text-[15px] text-[var(--site-muted)]">{HOME_COPY.daysLabel}</span>
        </p>
      </div>
      <MetricWall metrics={metrics} />
      <Link href={SITE_ROUTES.about} className="site-link mt-20 inline-flex min-h-[44px] items-center gap-2 text-[16px] font-medium">
        Full experience <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}

export function ToolsList() {
  const featured = PRODUCTS.slice(0, 4);
  if (featured.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8 md:py-32">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <SplitReveal as="h2" by="words" className="text-[44px] font-bold leading-[0.95] tracking-[-0.045em] sm:text-[88px]">
          {HOME_COPY.toolsTitle}
        </SplitReveal>
        <Link href={SITE_ROUTES.projects} className="site-link inline-flex min-h-[44px] shrink-0 items-center gap-2 text-[16px] text-[var(--site-muted)] hover:text-[var(--site-text)]">
          {HOME_COPY.toolsLink} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ToolRows products={featured} />
    </section>
  );
}

export function ClosingCta() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-5 py-28 sm:px-8 md:py-44">
        <SplitReveal as="h2" by="words" className="max-w-5xl text-[48px] font-bold leading-[0.95] tracking-[-0.05em] sm:text-[104px]">
          {HOME_COPY.ctaTitle}
        </SplitReveal>
        <SplitReveal className="mt-8 max-w-xl text-[18px] text-[var(--site-muted)]">{HOME_COPY.ctaBody}</SplitReveal>
        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-5">
          <Magnetic>
            <Link href={SITE_ROUTES.contact} className="site-btn site-btn--solid inline-flex min-h-[56px] items-center gap-2 rounded-full bg-[var(--site-accent)] px-8 text-[17px] font-semibold text-[#0b0c0e]">
              Contact me <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Magnetic>
          <a href={`mailto:${PERSONAL_INFO.email}`} data-scramble-host className="site-link inline-flex min-h-[44px] items-center font-site-mono text-[16px] text-[var(--site-muted)] hover:text-[var(--site-text)]">
            <Scramble text={PERSONAL_INFO.email} trigger="hover" duration={0.7} />
          </a>
        </div>
      </div>
    </section>
  );
}
