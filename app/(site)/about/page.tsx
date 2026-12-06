import type { Metadata } from "next";
import { Shield, Dog, Target, Gamepad2, Sparkles, Waves, Cpu } from "lucide-react";
import PageIntro, { SiteSection, StatGrid, CONTAINER } from "@/components/site/PageIntro";
import { YearsAndMonths, LiveDays } from "@/components/site/LiveExperience";
import { SplitReveal, ProximityWords, CountUp } from "@/components/site/fx/motion";
import { RevealList, Redacted, DrawLine } from "@/components/site/fx/reveal";
import { SpotlightCard, ScrollWords } from "@/components/site/fx/surfaces";
import CareerTimeline from "@/components/site/about/CareerTimeline";
import { codename } from "@/components/site/dates";
import { ABOUT_COPY, HOME_COPY, EXPERIENCES, PROJECTS, SKILL_CATEGORIES, EDUCATION, AWARD, LANGUAGES, INTERESTS, PERSONAL_INFO } from "@/lib/content";
import { SITE_ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "About",
  description: PERSONAL_INFO.summary,
  alternates: { canonical: SITE_ROUTES.about },
};

/** "Anti-cheat validation: stability..." -> ["Anti-cheat validation", "stability..."] */
function splitLead(bullet: string): [string | null, string] {
  const i = bullet.indexOf(":");
  return i > 0 && i < 48 ? [bullet.slice(0, i), bullet.slice(i + 1).trim()] : [null, bullet];
}
const INTEREST_ICON: Record<string, React.ComponentType<{ className?: string }>> = { Shield, Dog, Target, Gamepad2, Sparkles, Waves, Cpu };

export default function AboutPage() {
  // headline figures: the live counters, then the first distinct metrics across all roles
  const metrics = EXPERIENCES.flatMap((e) => e.metrics ?? []).filter((m, i, all) => all.findIndex((o) => o.label === m.label) === i);
  const stats = [
    { key: "years", value: <YearsAndMonths stacked />, label: ABOUT_COPY.yearsLabel, accent: true, wide: true },
    { key: "days", value: <LiveDays />, label: HOME_COPY.daysLabel },
    ...metrics.slice(0, 2).map((m) => ({ key: m.label, value: <CountUp value={m.value} suffix={m.suffix ?? ""} />, label: m.label })),
  ];
  // the award lives with the role it came from; show it under credentials only when no role claims it
  const awardInRole = EXPERIENCES.some((e) => e.awards?.some((a) => a.title === AWARD.title));

  return (
    <>
      <PageIntro title={ABOUT_COPY.title} lead={ABOUT_COPY.lead}>
        <StatGrid items={stats} />
      </PageIntro>

      <section className={`${CONTAINER} pb-8 pt-4 lg:pb-16`}>
        <ScrollWords
          text={PERSONAL_INFO.summary}
          className="max-w-[1100px] font-display text-[clamp(24px,3.2vw,44px)] font-semibold leading-[1.18] tracking-[-0.03em]"
        />
      </section>

      {EXPERIENCES.length > 0 && (
        <SiteSection title={ABOUT_COPY.experienceTitle}>
          <h3 className="sr-only">{ABOUT_COPY.timelineTitle}</h3>
          <CareerTimeline experiences={EXPERIENCES} />

          <div className="mt-24 space-y-28 lg:mt-36 lg:space-y-40">
            {EXPERIENCES.map((e) => {
              const split = e.bullets.map(splitLead);
              // bold leads only when every bullet in the role has one, so the list reads evenly
              const allLeads = split.length > 0 && split.every(([lead]) => lead !== null);
              return (
                <article key={e.id} className="grid gap-10 lg:grid-cols-12 lg:gap-12">
                  <header className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
                    <p className="font-site-mono text-[14px] text-[var(--fix)]">{e.duration}</p>
                    <SplitReveal as="h3" by="words" className="mt-4 text-[clamp(34px,4.4vw,60px)] font-bold leading-[0.98] tracking-[-0.045em]">
                      {e.role}
                    </SplitReveal>
                    <p className="mt-4 text-[17px] text-[var(--site-muted)]">
                      {e.company} · {e.location}
                    </p>
                    {e.metrics && e.metrics.length > 0 && (
                      <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-[var(--site-border)] pt-8">
                        {e.metrics.map((m) => (
                          <div key={m.label} className="flex flex-col-reverse">
                            <dt className="mt-2 text-[14px] text-[var(--site-muted)]">{m.label}</dt>
                            <dd className="font-display text-[clamp(36px,3.6vw,52px)] font-bold leading-none tracking-[-0.045em]">
                              <CountUp value={m.value} suffix={m.suffix ?? ""} />
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </header>

                  <div className="min-w-0 lg:col-span-7">
                    <div className="relative">
                      <DrawLine className="absolute inset-y-0 left-0 w-px bg-[linear-gradient(var(--fix),rgba(92,255,157,0.04))]" />
                      <RevealList as="ol" className="divide-y divide-[var(--site-border)] pl-6 sm:pl-8">
                        {split.map(([lead, text], i) => (
                          <li key={e.bullets[i]} className="py-6 first:pt-0">
                            <div>
                              {allLeads && lead && <p className="font-display text-[20px] font-semibold leading-snug tracking-[-0.02em] sm:text-[22px]">{lead}</p>}
                              <p className={`${allLeads ? "mt-2" : ""} text-[16px] leading-relaxed text-[var(--site-muted)] sm:text-[17px]`}>
                                {allLeads ? text : e.bullets[i]}
                              </p>
                            </div>
                          </li>
                        ))}
                      </RevealList>
                    </div>

                    {e.projects && e.projects.length > 0 && (
                      <div className="mt-16">
                        <p className="font-site-mono text-[14px] text-[var(--site-faint)]">{ABOUT_COPY.projectsLabel}</p>
                        <RevealList className="mt-5 grid gap-4">
                          {e.projects.map((p, k) => (
                            <SpotlightCard key={p.id} as="article" className="flex h-full flex-col p-6 sm:p-7">
                              <p className="text-[14px] text-[var(--site-faint)]">{p.subtitle}</p>
                              <h4 className="mt-3 font-display text-[clamp(34px,4.4vw,56px)] font-extrabold uppercase leading-none tracking-[-0.05em]">
                                <span className="sr-only">{p.name}: </span>
                                <span aria-hidden>
                                  {PROJECTS.find((x) => x.id === p.id)?.confidential === false ? (
                                    codename(p.name)
                                  ) : (
                                    <Redacted delay={k * 0.15}>{codename(p.name)}</Redacted>
                                  )}
                                </span>
                              </h4>
                              <p className="mt-4 flex-1 text-[15px] leading-relaxed text-[var(--site-muted)] sm:text-[16px]">{p.bullets.join(" ")}</p>
                              <p className="mt-6 border-t border-[var(--site-border)] pt-4 font-site-mono text-[13px] text-[var(--site-faint)]">{p.duration}</p>
                            </SpotlightCard>
                          ))}
                        </RevealList>
                      </div>
                    )}

                    {e.awards?.map((a) => (
                      <div key={a.title} className="mt-16 border-t border-[var(--site-border)] pt-8">
                        <p className="font-site-mono text-[14px] text-[var(--site-faint)]">
                          {ABOUT_COPY.awardLabel} · {a.org}
                        </p>
                        <p className="shiny mt-3 font-display text-[clamp(30px,3.4vw,44px)] font-bold leading-tight tracking-[-0.035em]">{a.title}</p>
                        <p className="mt-2 max-w-xl text-[16px] text-[var(--site-muted)]">{a.description}</p>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </SiteSection>
      )}

      {SKILL_CATEGORIES.length > 0 && (
        <SiteSection title={ABOUT_COPY.skillsTitle} note={ABOUT_COPY.skillsNote}>
          <div className="divide-y divide-[var(--site-border)]">
            {SKILL_CATEGORIES.map((c) => (
              <div key={c.id} className="grid gap-4 py-8 first:pt-0 lg:grid-cols-12 lg:gap-12">
                <h3 className="pt-2 text-[15px] font-medium text-[var(--site-faint)] lg:col-span-3">
                  {c.name}
                </h3>
                <ProximityWords
                  words={c.skills}
                  className="flex flex-wrap gap-x-6 gap-y-1 lg:col-span-9"
                  wordClassName="font-display text-[clamp(22px,2.8vw,38px)] leading-tight tracking-[-0.03em] text-[var(--site-muted)]"
                />
              </div>
            ))}
          </div>
        </SiteSection>
      )}

      <SiteSection title={ABOUT_COPY.credentialsTitle}>
        <RevealList className="grid gap-4 md:grid-cols-2">
          <SpotlightCard className="p-7 sm:p-9">
            <p className="font-site-mono text-[14px] text-[var(--site-faint)]">{EDUCATION.duration}</p>
            <p className="mt-4 font-display text-[clamp(24px,2.4vw,32px)] font-semibold leading-tight tracking-[-0.03em]">{EDUCATION.degree}</p>
            <p className="mt-2 text-[16px] text-[var(--site-muted)]">
              {EDUCATION.institution}, {EDUCATION.location}
            </p>
            <p className="mt-8 font-site-mono text-[18px] text-[var(--fix)]">{EDUCATION.grade}</p>
          </SpotlightCard>
          {!awardInRole && (
            <SpotlightCard className="p-7 sm:p-9">
              <p className="font-site-mono text-[14px] text-[var(--site-faint)]">{AWARD.org}</p>
              <p className="shiny mt-4 font-display text-[clamp(24px,2.4vw,32px)] font-semibold leading-tight tracking-[-0.03em]">{AWARD.title}</p>
              <p className="mt-2 text-[16px] text-[var(--site-muted)]">{AWARD.description}</p>
            </SpotlightCard>
          )}
          {LANGUAGES.length > 0 && (
            <SpotlightCard className="p-7 sm:p-9">
              <p className="font-site-mono text-[14px] text-[var(--site-faint)]">{ABOUT_COPY.languagesLabel}</p>
              <ul className="mt-4 space-y-1">
                {LANGUAGES.map((l) => (
                  <li key={l} className="font-display text-[clamp(24px,2.4vw,32px)] font-semibold leading-tight tracking-[-0.03em]">
                    {l}
                  </li>
                ))}
              </ul>
            </SpotlightCard>
          )}
        </RevealList>
      </SiteSection>

      {INTERESTS.length > 0 && (
        <SiteSection title={ABOUT_COPY.interestsTitle}>
          <RevealList as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INTERESTS.map((it) => {
              const Icon = INTEREST_ICON[it.icon] ?? Sparkles;
              return (
                <li key={it.id} className="h-full">
                  <SpotlightCard className="group h-full p-7">
                    <Icon
                      className="h-8 w-8 text-[var(--signal)] transition-transform duration-500 [transition-timing-function:var(--ease-out)] group-hover:-rotate-12 group-hover:scale-110"
                      aria-hidden
                    />
                    <p className="mt-6 font-display text-[22px] font-semibold tracking-[-0.02em]">{it.name}</p>
                    <p className="mt-2 text-[16px] leading-relaxed text-[var(--site-muted)]">{it.description}</p>
                  </SpotlightCard>
                </li>
              );
            })}
          </RevealList>
        </SiteSection>
      )}
    </>
  );
}
