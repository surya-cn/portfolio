import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import LenisProvider from "@/components/layout/LenisProvider";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import CustomCursor from "@/components/cursor/CustomCursor";
import CommandPalette from "@/components/ui/CommandPalette";
import NoiseTexture from "@/components/effects/NoiseTexture";
import Navbar from "@/components/layout/Navbar";
import FloatingBadge from "@/components/ui/FloatingBadge";

const spaceGrotesk = Space_Grotesk({ 
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const viewport: Viewport = {
  themeColor: "#050505",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.thelazygeniusxd.com'),
  title: "Surya CN | The Lazy Genius XD — QA Engineer & Anti-Cheat Specialist",
  description: "Surya CN, also known as The Lazy Genius (XD), is a QA Engineer specializing in functionality and stability testing for Javelin, EA's anti-cheat software, currently working in anti-cheat validation at EA. Experience includes PlayStation compliance testing for major gaming franchises.",
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "Surya CN | The Lazy Genius XD — QA Engineer & Anti-Cheat Specialist",
    description: "Surya CN, also known as The Lazy Genius (XD), is a QA Engineer specializing in functionality and stability testing for Javelin, EA's anti-cheat software, currently working in anti-cheat validation at EA. Experience includes PlayStation compliance testing for major gaming franchises.",
    url: '/',
    siteName: "Surya CN | The Lazy Genius XD",
    images: [
      {
        url: "/assets/og-image.png",
        width: 1200,
        height: 630,
        alt: "Surya CN | The Lazy Genius XD",
      }
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Surya CN | The Lazy Genius XD — QA Engineer & Anti-Cheat Specialist",
    description: "Surya CN, also known as The Lazy Genius (XD), is a QA Engineer specializing in functionality and stability testing for Javelin, EA's anti-cheat software, currently working in anti-cheat validation at EA. Experience includes PlayStation compliance testing for major gaming franchises.",
    images: ["/assets/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: "/assets/favicon.ico",
  }
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Surya CN",
  "alternateName": "The Lazy Genius XD",
  "url": "https://www.thelazygeniusxd.com/",
  "jobTitle": "Anti-Cheat Validation Tester",
  "worksFor": {
    "@type": "Organization",
    "name": "Electronic Arts"
  },
  "knowsAbout": [
    "QA Methodology",
    "Javelin Anti-Cheat Testing",
    "Anti-Cheat Functionality Testing",
    "Stability Testing",
    "Regression Testing",
    "PlayStation Compliance Testing"
  ],
  "sameAs": [
    "https://www.linkedin.com/in/surya-c-n/",
    "https://github.com/surya-cn",
    "https://www.instagram.com/thelazygeniusxd/",
    "https://steamcommunity.com/id/thelazygeniusxd/"
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans antialiased overflow-x-hidden selection:bg-[var(--accent-cyan)] selection:text-black`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ThemeProvider>
          <LenisProvider>
            <NoiseTexture />
            <CustomCursor />
            <CommandPalette />
            
            <Navbar />
            <FloatingBadge />
            
            {children}
          </LenisProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
