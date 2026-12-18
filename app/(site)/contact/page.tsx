import type { Metadata } from "next";
import { ArrowUpRight, Download } from "lucide-react";
import PageIntro, { CONTAINER } from "@/components/site/PageIntro";
import ContactForm from "@/components/site/ContactForm";
import { Scramble } from "@/components/site/fx/motion";
import { RevealList } from "@/components/site/fx/reveal";
import { SpotlightCard, LocalTime, CopyButton } from "@/components/site/fx/surfaces";
import { CONTACT_COPY, HOME_COPY, PERSONAL_INFO, SOCIAL_LINKS } from "@/lib/content";
import { SITE_ROUTES, RESUME_ROUTE } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Contact",
  description: CONTACT_COPY.lead,
  alternates: { canonical: SITE_ROUTES.contact },
  openGraph: {
    title: `Contact | ${PERSONAL_INFO.name}`,
    description: CONTACT_COPY.lead,
    url: SITE_ROUTES.contact,
    siteName: PERSONAL_INFO.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Contact | ${PERSONAL_INFO.name}`,
    description: CONTACT_COPY.lead,
  },
};

export default function ContactPage() {
  return (
    <>
      <PageIntro title={CONTACT_COPY.title} lead={CONTACT_COPY.lead} />

      <section className={`${CONTAINER} pb-28 lg:pb-40`}>
        <div className="grid gap-6 lg:grid-cols-12">
          <SpotlightCard className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
            <h2 className="font-display text-[clamp(28px,3vw,40px)] font-semibold tracking-[-0.035em]">{CONTACT_COPY.formTitle}</h2>
            <p className="mt-3 max-w-md text-[16px] leading-relaxed text-[var(--site-muted)]">{HOME_COPY.ctaBody}</p>
            <div className="mt-10">
              <ContactForm />
            </div>
          </SpotlightCard>

          <aside aria-labelledby="direct-heading" className="flex flex-col gap-6 lg:col-span-5">
            <h2 id="direct-heading" className="sr-only">
              {CONTACT_COPY.directTitle}
            </h2>

            <SpotlightCard className="p-6 sm:p-8">
              <p className="text-[15px] text-[var(--site-faint)]">{CONTACT_COPY.emailLabel}</p>
              <a
                href={`mailto:${PERSONAL_INFO.email}`}
                data-scramble-host
                className="mt-3 block break-all font-display text-[clamp(22px,2.3vw,30px)] font-semibold leading-tight tracking-[-0.03em] transition-colors hover:text-[var(--fix)]"
              >
                <Scramble text={PERSONAL_INFO.email} trigger="hover" duration={0.6} />
              </a>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={RESUME_ROUTE}
                  target="_blank"
                  rel="noopener"
                  className="site-btn inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--site-text)] px-5 text-[15px] font-semibold text-[#08090b] transition-transform duration-300 [transition-timing-function:var(--ease-out)] hover:-translate-y-0.5"
                >
                  <Download className="h-4 w-4" aria-hidden />
                  {CONTACT_COPY.resumeLabel}
                </a>
                <CopyButton
                  value={PERSONAL_INFO.email}
                  label={CONTACT_COPY.copyLabel}
                  done={CONTACT_COPY.copiedLabel}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--site-border-strong)] px-5 text-[15px] font-medium transition-colors hover:border-[var(--fix)] hover:text-[var(--fix)]"
                />
              </div>
            </SpotlightCard>

            {SOCIAL_LINKS.length > 0 && (
              <SpotlightCard className="p-6 sm:p-8">
                <p className="text-[15px] text-[var(--site-faint)]">{CONTACT_COPY.elsewhereLabel}</p>
                <RevealList as="ul" className="mt-3 divide-y divide-[var(--site-border)]">
                  {SOCIAL_LINKS.map((s) => (
                    <li key={s.id}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" data-scramble-host className="group flex min-h-[72px] items-center justify-between gap-4">
                        <span className="min-w-0">
                          <span className="block font-display text-[26px] font-semibold tracking-[-0.03em]">
                            <Scramble text={s.name} trigger="hover" duration={0.6} />
                          </span>
                          {s.handle && <span className="block truncate text-[14px] text-[var(--site-faint)]">{s.handle}</span>}
                        </span>
                        <ArrowUpRight
                          className="h-6 w-6 shrink-0 text-[var(--site-faint)] transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--fix)]"
                          aria-hidden
                        />
                      </a>
                    </li>
                  ))}
                </RevealList>
              </SpotlightCard>
            )}

            <SpotlightCard className="grid grid-cols-2 gap-6 p-6 sm:p-8">
              <p className="flex flex-col-reverse">
                <span className="mt-2 block text-[15px] text-[var(--site-faint)]">{CONTACT_COPY.localTimeLabel}</span>
                <LocalTime timeZone={CONTACT_COPY.timeZone} className="block font-display text-[clamp(36px,3.6vw,48px)] font-bold leading-none tracking-[-0.04em]" />
              </p>
              <p className="flex flex-col-reverse">
                <span className="mt-2 block text-[15px] text-[var(--site-faint)]">{PERSONAL_INFO.location}</span>
                <span className="relative mt-3 block h-3 w-3" aria-hidden>
                  <span className="absolute inset-0 animate-ping rounded-full bg-[var(--fix)] opacity-60 motion-reduce:hidden" />
                  <span className="relative block h-3 w-3 rounded-full bg-[var(--fix)]" />
                </span>
              </p>
            </SpotlightCard>
          </aside>
        </div>
      </section>
    </>
  );
}
