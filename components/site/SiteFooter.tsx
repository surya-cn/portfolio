import Link from "next/link";
import { FaLinkedin, FaGithub } from "react-icons/fa";
import { Mail } from "lucide-react";
import { PERSONAL_INFO, SOCIAL_LINKS } from "@/lib/content";
import { SITE_NAV, ROUTES } from "@/lib/routes";

const SOCIAL_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  linkedin: FaLinkedin,
  github: FaGithub,
};

export default function SiteFooter() {
  return (
    <footer className="relative border-t border-white/[0.08] bg-[rgba(8,10,13,0.62)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="text-[17px] font-semibold tracking-tight">{PERSONAL_INFO.name}</p>
          <p className="mt-2 max-w-sm text-[15px] text-[var(--site-muted)]">{PERSONAL_INFO.title}</p>
          <p className="mt-1 text-[15px] text-[var(--site-faint)]">{PERSONAL_INFO.location}</p>
        </div>

        <nav aria-label="Site map">
          <p className="text-[14px] font-medium uppercase tracking-[0.14em] text-[var(--site-faint)]">Site Map</p>
          <ul className="mt-4 space-y-1">
            {SITE_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-[36px] items-center text-[15px] text-[var(--site-muted)] hover:text-[var(--site-text)]">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={ROUTES.gate} className="inline-flex min-h-[36px] items-center text-[15px] text-[var(--site-muted)] hover:text-[var(--site-text)]">
                Interactive version
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <p className="text-[14px] font-medium uppercase tracking-[0.14em] text-[var(--site-faint)]">Connect</p>
          <ul className="mt-4 space-y-1">
            <li>
              <a href={`mailto:${PERSONAL_INFO.email}`} className="inline-flex min-h-[36px] items-center gap-2 text-[15px] text-[var(--site-muted)] hover:text-[var(--site-text)]">
                <Mail className="h-4 w-4" aria-hidden />
                {PERSONAL_INFO.email}
              </a>
            </li>
            {SOCIAL_LINKS.map((s) => {
              const Icon = SOCIAL_ICON[s.id];
              return (
                <li key={s.id}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[36px] items-center gap-2 text-[15px] text-[var(--site-muted)] hover:text-[var(--site-text)]">
                    {Icon && <Icon className="h-4 w-4" />}
                    {s.name}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--site-border)]">
        <p className="mx-auto max-w-6xl px-5 py-6 text-[14px] text-[var(--site-faint)] sm:px-8">
          © {new Date().getFullYear()} {PERSONAL_INFO.name}
        </p>
      </div>
    </footer>
  );
}
