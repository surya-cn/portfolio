"use client";

import { useState } from "react";
import { Game } from "@/app/actions/games";
import GamesCarousel from "./GamesCarousel";
import { motion, AnimatePresence } from "framer-motion";

interface GamesClientProps {
  games: Game[];
  overlayUrls: Record<string, string>;
}

const STATUSES = [
  { id: "All", label: "All Status" },
  { id: "playing", label: "Playing" },
  { id: "completed", label: "Completed" },
  { id: "wishlist", label: "Wishlist" },
];

export default function GamesClient({ games, overlayUrls }: GamesClientProps) {
  const [selectedStatus, setSelectedStatus] = useState<string>("All");

  // Filter games based on selected status
  const filteredGames = games.filter(g => {
    return selectedStatus === "All" || g.status === selectedStatus;
  });

  // Dynamic empty state message
  const getEmptyMessage = () => {
    if (selectedStatus === "playing") return "Currently in my 'what should I play?' era.";
    if (selectedStatus === "wishlist") return "Nothing's calling me to play right now.";
    if (selectedStatus === "completed") return "Haven't conquered any games in this category yet.";
    return "No games found.";
  };

  return (
    <div className="relative w-full max-w-[1600px] mx-auto min-h-[70vh] flex flex-col gap-4 px-4 md:px-8 z-10">
      
      {/* Header Row: Status Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2 md:gap-4 self-start z-40">
        {STATUSES.map((status) => (
          <button
            key={status.id}
            onClick={() => setSelectedStatus(status.id)}
            className={`px-4 py-2 font-mono text-xs md:text-sm uppercase tracking-wider border-2 transition-all ${
              selectedStatus === status.id 
                ? "bg-[var(--accent-cyan)] border-[var(--accent-cyan)] text-black font-bold shadow-[4px_4px_0_rgba(0,0,0,0.5)] translate-y-[-2px]" 
                : "bg-[var(--bg-secondary)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-secondary)]"
            }`}
          >
            {status.label}
          </button>
        ))}
      </div>

      {/* Main Carousel Area */}
      <div className="w-full flex-grow flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedStatus}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="w-full flex items-center justify-center"
          >
            {filteredGames.length > 0 ? (
              <GamesCarousel games={filteredGames} overlayUrls={overlayUrls} />
            ) : (
              <div className="font-mono text-[var(--text-secondary)] text-center p-12 border-2 border-dashed border-[var(--border)] bg-[var(--bg-secondary)]/50 backdrop-blur-sm w-full max-w-2xl mt-8">
                {getEmptyMessage()}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

    </div>
  );
}
