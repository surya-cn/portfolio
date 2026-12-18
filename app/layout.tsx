import type { Metadata, Viewport } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { PERSONAL_INFO } from "@/lib/content/personal";
import { getSiteUrl } from "@/lib/seo";

const pressStart = Press_Start_2P({ 
  weight: "400",
  subsets: ["latin"],
  variable: "--font-press-start",
});

const vt323 = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-vt323",
});

export const viewport: Viewport = {
  themeColor: "#0b0c0e",
};

const defaultTitle = `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}`;
const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: defaultTitle,
  description: PERSONAL_INFO.summary,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: defaultTitle,
    description: PERSONAL_INFO.summary,
    url: "/",
    siteName: PERSONAL_INFO.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: PERSONAL_INFO.summary,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/assets/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${pressStart.variable} ${vt323.variable} bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono text-xl leading-loose antialiased overflow-x-hidden selection:bg-[var(--accent-yellow)] selection:text-black`}
      >
        {/* ReflexOS chrome (terminal, retro background, dock, cursor, eggs) lives in app/fun/layout.tsx */}
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
