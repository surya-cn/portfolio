import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import LenisProvider from "@/components/layout/LenisProvider";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import CustomCursor from "@/components/cursor/CustomCursor";
import CommandPalette from "@/components/ui/CommandPalette";
import NoiseTexture from "@/components/effects/NoiseTexture";
import Navbar from "@/components/layout/Navbar";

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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans antialiased overflow-x-hidden selection:bg-[var(--accent-cyan)] selection:text-black`}
      >
        <ThemeProvider>
          <LenisProvider>
            <NoiseTexture />
            <CustomCursor />
            <CommandPalette />
            
            {/* Global Command Hint Pill */}
            <div className="hidden md:flex fixed top-4 right-4 z-50 px-3 py-1.5 rounded-full glass-card border border-[var(--border)] shadow-[0_0_15px_rgba(0,0,0,0.5)] items-center justify-center opacity-80 hover:opacity-100 transition-opacity">
              <span className="font-mono text-xs text-[var(--text-secondary)] flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-cyan)] animate-pulse" />
                [ Ctrl + K ]
              </span>
            </div>

            <Navbar />
            
            {children}
          </LenisProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
