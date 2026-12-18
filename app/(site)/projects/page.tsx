import type { Metadata } from "next";
import { ArrowDown } from "lucide-react";
import PageIntro, { SiteSection } from "@/components/site/PageIntro";
import ToolShowcase from "@/components/site/projects/ToolShowcase";
import { CountUp } from "@/components/site/fx/motion";
import { Redacted, RevealList } from "@/components/site/fx/reveal";
import { SpotlightCard } from "@/components/site/fx/surfaces";
import { codename, parseRange, monthsBetween, formatSpan } from "@/components/site/dates";
import { PROJECTS, PRODUCTS, PROJECTS_COPY, PERSONAL_INFO } from "@/lib/content";
import { SITE_ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Projects",
  description: PROJECTS_COPY.lead,
  alternates: { canonical: SITE_ROUTES.projects },
  openGraph: {
    title: `Projects | ${PERSONAL_INFO.name}`,
    description: PROJECTS_COPY.lead,
    url: SITE_ROUTES.projects,
    siteName: PERSONAL_INFO.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Projects | ${PERSONAL_INFO.name}`,
    description: PROJECTS_COPY.lead,
  },
};


export default function ProjectsPage() {
  // the page's own index: one row per non-empty section, linking down to it
  const index = [
    { id: "productions", title: PROJECTS_COPY.productionsTitle, count: PROJECTS.length },
    { id: "tools", title: PROJECTS_COPY.toolsTitle, count: PRODUCTS.length },
  ].filter((r) => r.count > 0);

  return (
    <>
      <PageIntro title={PROJECTS_COPY.title} lead={PROJECTS_COPY.lead}>
        {index.length > 0 && (
          <nav aria-label={PROJECTS_COPY.indexLabel} className="mt-14 border-t border-[var(--site-border)] lg:mt-20">
            <ul>
              {index.map((r) => (
                <li key={r.id} className="border-b border-[var(--site-border)]">
                  <a href={`#${r.id}`} className="row-sweep group grid grid-cols-[1fr_auto] items-center gap-4 py-6 sm:gap-8 sm:px-2 lg:py-8">
                    <span className="font-display text-[clamp(24px,3.4vw,44px)] font-semibold leading-none tracking-[-0.035em] transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover:translate-x-2">
                      {r.title}
                    </span>
                    <ArrowDown
                      className="hidden h-6 w-6 text-[var(--site-faint)] transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover:translate-y-1 group-hover:text-[var(--fix)] sm:block"
                      aria-hidden
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </PageIntro>

      {PROJECTS.length > 0 && (
        <SiteSection id="productions" title={PROJECTS_COPY.productionsTitle} note={PROJECTS_COPY.productionsNote}>
          <div className="space-y-6">
            {PROJECTS.map((p) => {
              const r = parseRange(p.duration);
              const span = r ? formatSpan(monthsBetween(r.start, r.end ?? new Date())) : null;
              const name = codename(p.name);
              return (
                <SpotlightCard key={p.id} as="article" className="overflow-hidden">
                  <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
                    <div className="min-w-0 lg:col-span-7">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
                        {p.company && <span className="font-medium text-[var(--site-text)]">{p.company}</span>}
                        {p.company && <span aria-hidden className="h-1 w-1 rounded-full bg-[var(--site-faint)]" />}
                        <span className="text-[var(--site-faint)]">{p.subtitle}</span>
                      </p>
                      <h3
                        className="mt-4 font-display font-extrabold uppercase leading-[0.84] tracking-[-0.06em]"
                        // long names scale down so any codename fits its column
                        style={{ fontSize: `clamp(44px, ${Math.min(11, 64 / name.length).toFixed(2)}vw, ${Math.min(160, Math.round(1000 / name.length))}px)` }}
                      >
                        <span className="sr-only">{p.name}</span>
                        <span aria-hidden>{p.confidential ? <Redacted>{name}</Redacted> : name}</span>
                      </h3>
                      <RevealList className="mt-10 space-y-4">
                        {p.description.map((d) => (
                          <p key={d} className="max-w-2xl text-[17px] leading-relaxed text-[var(--site-muted)] sm:text-[18px]">
                            {d}
                          </p>
                        ))}
                      </RevealList>
                    </div>

                    <div className="flex flex-col gap-10 lg:col-span-5">
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--site-border)] pt-6 text-[15px]">
                        <div className="flex flex-col-reverse">
                          <dt className="mt-1 text-[var(--site-faint)]">Timeline</dt>
                          <dd className="font-site-mono text-[var(--site-text)]">{p.duration}</dd>
                        </div>
                        {span && (
                          <div className="flex flex-col-reverse">
                            <dt className="mt-1 text-[var(--site-faint)]">Duration</dt>
                            <dd className="font-site-mono text-[var(--fix)]">{span}</dd>
                          </div>
                        )}
                        {p.tags.length > 0 && (
                          <div className="col-span-2 flex flex-col-reverse">
                            <dt className="mt-1 text-[var(--site-faint)]">Coverage</dt>
                            <dd className="font-site-mono text-[var(--signal)]">{p.tags.join("  /  ")}</dd>
                          </div>
                        )}
                      </dl>
                      {p.metrics && p.metrics.length > 0 && (
                        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--site-border)] bg-[var(--site-border)]">
                          {p.metrics.map((m, i) => (
                            <div
                              key={m.label}
                              className={`flex flex-col-reverse justify-end bg-[rgba(9,10,12,0.9)] p-5 sm:p-6 ${p.metrics!.length % 2 === 1 && i === p.metrics!.length - 1 ? "col-span-2" : ""}`}
                            >
                              <dt className="mt-2 text-[14px] text-[var(--site-muted)]">{m.label}</dt>
                              <dd className="font-display text-[clamp(40px,4.4vw,60px)] font-bold leading-none tracking-[-0.05em]">
                                <CountUp value={m.value} suffix={m.suffix ?? ""} />
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </SiteSection>
      )}

      {PRODUCTS.length > 0 && (
        <SiteSection id="tools" title={PROJECTS_COPY.toolsTitle}>
          <ToolShowcase products={PRODUCTS} />
        </SiteSection>
      )}
    </>
  );
}
