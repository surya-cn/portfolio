import type { Metadata } from "next";
import { PRIVACY_CONTENT } from "@/lib/content/privacy";

export const metadata: Metadata = {
  title: "Privacy Policy | Surya CN",
  description: "Privacy Policy for Surya CN's portfolio website, Stream Clippy, and personal developer utilities.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
    },
  },
};

export default function PrivacyPage() {
  const { lastUpdated, contactEmail, siteName, intro, projects, sections } = PRIVACY_CONTENT;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono selection:bg-[var(--accent-yellow)] selection:text-black py-12 px-4 sm:px-6 lg:px-8 print:bg-white print:text-black">
      <article className="max-w-[72ch] mx-auto flex flex-col gap-10">
        {/* Minimal Header */}
        <header className="border-b-2 border-[var(--border)] pb-8 flex flex-col gap-3">
          <div className="text-[14px] uppercase tracking-widest text-[var(--text-secondary)] font-bold">
            {siteName}
          </div>
          <h1 className="text-3xl sm:text-4xl font-heading font-black tracking-wide text-[var(--text-primary)] leading-tight">
            Privacy Policy
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-[14px] text-[var(--text-secondary)]">
            <span>Last Updated: {lastUpdated}</span>
            <span>•</span>
            <span>Contact: {contactEmail}</span>
          </div>
        </header>

        {/* Intro */}
        <section className="text-[17px] leading-[1.65] text-[var(--text-primary)] bg-[var(--bg-secondary)] p-6 rounded-lg border border-[var(--border)] print:border-none print:p-0">
          <p>{intro}</p>
        </section>

        {/* In-Page Contents Navigation */}
        <nav aria-label="Privacy policy table of contents" className="bg-[var(--bg-secondary)] p-6 rounded-lg border border-[var(--border)] text-[15px] flex flex-col gap-3 print:hidden">
          <span className="font-heading text-[14px] uppercase tracking-wider font-bold text-[var(--text-primary)]">
            Contents
          </span>
          <ul className="list-none flex flex-col gap-1.5 text-[var(--text-secondary)]">
            {sections.map((sec) => (
              <li key={sec.id}>
                <a
                  href={`#${sec.id}`}
                  className="hover:text-[var(--accent-yellow)] hover:underline transition-colors"
                >
                  {sec.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* General Policy Sections */}
        <div className="flex flex-col gap-10">
          {sections.map((sec) => (
            <section
              key={sec.id}
              id={sec.id}
              className="flex flex-col gap-4 pt-6 border-t border-[var(--border)] scroll-mt-6"
            >
              <h2 className="text-2xl font-heading font-bold text-[var(--text-primary)] tracking-wide">
                {sec.title}
              </h2>

              {sec.paragraphs && sec.paragraphs.length > 0 && (
                <div className="flex flex-col gap-3 text-[16px] leading-[1.65] text-[var(--text-primary)]">
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              )}

              {/* Special nested rendering for Section 3: Information by Project */}
              {sec.id === "information-by-project" && (
                <div className="flex flex-col gap-8 pt-2">
                  {projects.map((proj) => (
                    <div
                      key={proj.id}
                      id={`project-${proj.id}`}
                      className="p-6 rounded-lg border-2 border-[var(--border)] bg-[var(--bg-secondary)] flex flex-col gap-4 print:border-black scroll-mt-6"
                    >
                      <div className="flex flex-col gap-1">
                        <h3 className="text-xl font-heading font-bold text-[var(--text-primary)]">
                          {proj.name}
                        </h3>
                        <span className="text-[14px] text-[var(--text-secondary)] uppercase tracking-wider font-bold">
                          {proj.kind}
                        </span>
                      </div>

                      <p className="text-[16px] leading-[1.6] text-[var(--text-primary)]">
                        {proj.summary}
                      </p>

                      {/* Data Collected */}
                      <div className="flex flex-col gap-2 pt-2">
                        <span className="text-[14px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                          Data Collected:
                        </span>
                        <ul className="list-disc list-inside flex flex-col gap-1.5 text-[15px] leading-[1.6] text-[var(--text-secondary)] pl-2">
                          {proj.dataCollected.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Purposes */}
                      <div className="flex flex-col gap-2 pt-2">
                        <span className="text-[14px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                          Purposes:
                        </span>
                        <ul className="list-disc list-inside flex flex-col gap-1.5 text-[15px] leading-[1.6] text-[var(--text-secondary)] pl-2">
                          {proj.purposes.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Where Stored & Retention */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-[15px] leading-[1.6]">
                        <div className="flex flex-col gap-1">
                          <span className="text-[14px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                            Storage Location:
                          </span>
                          <span className="text-[var(--text-secondary)]">{proj.whereStored}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[14px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                            Retention Period:
                          </span>
                          <span className="text-[var(--text-secondary)]">{proj.retention}</span>
                        </div>
                      </div>

                      {/* Third Parties */}
                      <div className="flex flex-col gap-2 pt-2">
                        <span className="text-[14px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                          Service Providers:
                        </span>
                        <ul className="list-disc list-inside flex flex-col gap-1 text-[15px] leading-[1.6] text-[var(--text-secondary)] pl-2">
                          {proj.thirdParties.map((tp, idx) => (
                            <li key={idx}>{tp}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Your Choices */}
                      <div className="flex flex-col gap-2 pt-2">
                        <span className="text-[14px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                          Your Choices & Controls:
                        </span>
                        <ul className="list-disc list-inside flex flex-col gap-1 text-[15px] leading-[1.6] text-[var(--text-secondary)] pl-2">
                          {proj.yourChoices.map((choice, idx) => (
                            <li key={idx}>{choice}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="list-disc list-inside flex flex-col gap-2.5 text-[15px] leading-[1.6] text-[var(--text-secondary)] pl-2">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx} className="break-words">
                      {b.includes("http") ? (
                        // Render hyperlinks safely for platform terms
                        b.split(/(https?:\/\/[^\s)]+)/g).map((chunk, cIdx) =>
                          chunk.startsWith("http") ? (
                            <a
                              key={cIdx}
                              href={chunk}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[var(--accent-yellow)] underline hover:opacity-80 break-all"
                            >
                              {chunk}
                            </a>
                          ) : (
                            <span key={cIdx}>{chunk}</span>
                          )
                        )
                      ) : (
                        b
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {sec.subsections && sec.subsections.length > 0 && (
                <div className="flex flex-col gap-6 pl-2 sm:pl-4 pt-2">
                  {sec.subsections.map((sub) => (
                    <div key={sub.id} id={sub.id} className="flex flex-col gap-2.5">
                      <h3 className="text-lg font-heading font-bold text-[var(--text-primary)]">
                        {sub.title}
                      </h3>
                      {sub.paragraphs && sub.paragraphs.map((sp, spIdx) => (
                        <p key={spIdx} className="text-[16px] leading-[1.6] text-[var(--text-primary)]">
                          {sp}
                        </p>
                      ))}
                      {sub.bullets && (
                        <ul className="list-disc list-inside flex flex-col gap-2 text-[15px] leading-[1.6] text-[var(--text-secondary)] pl-2">
                          {sub.bullets.map((sb, sbIdx) => (
                            <li key={sbIdx}>{sb}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Minimal Footer */}
        <footer className="border-t-2 border-[var(--border)] pt-8 pb-16 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[14px] text-[var(--text-secondary)]">
          <span>Surya CN • {lastUpdated}</span>
          <span>Inquiries: {contactEmail}</span>
        </footer>
      </article>
    </div>
  );
}
