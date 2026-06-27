import type { Metadata } from "next";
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

export const metadata: Metadata = {
  metadataBase: new URL('https://www.thelazygeniusxd.com'),
  title: "Surya CN | The Lazy Genius XD — QA Engineer & Anti-Cheat Specialist",
  description: "Surya CN, also known as The Lazy Genius (XD), is a Senior QA Engineer and Anti-Cheat Specialist specializing in kernel-level security validation and PlayStation compliance for major gaming franchises.",
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: "/assets/favicon.ico",
  }
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Surya CN",
  "alternateName": ["The Lazy Genius", "TheLazyGenius", "LazyGenius", "The Lazy Genius XD", "TheLazyGeniusXD", "Surya C N"],
  "url": "https://www.thelazygeniusxd.com/",
  "jobTitle": "Senior QA Engineer & Anti-Cheat Specialist",
  "worksFor": {
    "@type": "Organization",
    "name": "Electronic Arts"
  },
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Hyderabad",
    "addressCountry": "IN"
  },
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
