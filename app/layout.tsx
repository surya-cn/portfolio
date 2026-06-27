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
  title: "Surya CN | QA Engineer",
  description: "Portfolio of Surya CN - Senior QA Engineer & Anti-Cheat Specialist",
  icons: {
    icon: "/assets/favicon.ico",
  }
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
