import { getGames, getOverlayUrls } from "@/app/actions/games";
import GamesClient from "./GamesClient";
import ScrambleText from "@/components/ui/ScrambleText";

export const metadata = {
  title: "Games | Surya CN",
  description: "Games I've completed, am currently playing, or have wishlisted.",
};

export const dynamic = "force-dynamic";

export default async function GamesPage() {
  // Fetch games on the server (bypassing the client-side for initial load)
  const games = await getGames();
  const overlayUrls = await getOverlayUrls();

  return (
    <main className="relative min-h-[100dvh] pt-12 pb-16 flex flex-col items-center overflow-hidden select-none">
      
      {/* Animated Background specific to this page: Subtle scanline / starfield effect */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
        <div className="absolute inset-0 bg-[url('/assets/grid.svg')] bg-[length:32px_32px] opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--accent-purple)]/5 to-transparent animate-pulse duration-[10s]" />
      </div>

      <div className="relative z-10 w-full max-w-[1600px] mx-auto px-6 md:px-12 mb-2 md:mb-4 flex flex-col items-start">
        <div className="text-[var(--accent-cyan)] font-mono text-sm uppercase tracking-widest mb-2 flex items-center gap-2">
          <span className="w-2 h-2 bg-[var(--accent-cyan)] animate-pulse" />
          <ScrambleText text="> PLAYER_RECORDS.dat" />
        </div>
        <h1 className="text-4xl md:text-6xl font-heading font-bold text-[var(--text-primary)] uppercase drop-shadow-[4px_4px_0_var(--accent-purple)]">
          Game Log
        </h1>
        <p className="font-mono text-[var(--text-secondary)] max-w-2xl mt-6 text-sm md:text-base leading-relaxed">
          Tracking the pixels I&apos;ve conquered, the worlds I&apos;m currently exploring, and the backlog I swear I&apos;ll get to someday.
        </p>
      </div>

      <GamesClient games={games} overlayUrls={overlayUrls} />
      
    </main>
  );
}
