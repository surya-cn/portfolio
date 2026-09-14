const fs = require("fs");

const adminGamesList = `"use client";

import { useState } from "react";
import { Game } from "@/app/actions/games";
import GameAdminCard from "./GameAdminCard";

interface AdminGamesListProps {
  games: Game[];
}

export default function AdminGamesList({ games }: AdminGamesListProps) {
  const [filter, setFilter] = useState<string>("All");

  const filteredGames = games.filter(g => filter === "All" || g.status === filter);

  return (
    <div className="lg:col-span-2 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
        <h2 className="font-heading text-xl text-[var(--text-primary)]">
          Existing Entries ({filteredGames.length})
        </h2>
        
        <div className="flex flex-wrap gap-2">
          {["All", "playing", "completed", "wishlist"].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={\`px-3 py-1 font-mono text-xs uppercase border transition-colors \${
                filter === status 
                  ? "bg-[var(--accent-purple)] text-white border-[var(--accent-purple)]" 
                  : "bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:text-white hover:border-[var(--accent-purple)]"
              }\`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>
      
      {filteredGames.length === 0 ? (
        <p className="font-mono text-[var(--text-secondary)] italic border-2 border-dashed border-[var(--border)] p-8 text-center">
          No games found.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGames.map(game => (
            <GameAdminCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
`;

fs.writeFileSync("app/sys-override/games/AdminGamesList.tsx", adminGamesList);

