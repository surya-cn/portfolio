"use client";

import { useState, useRef, useEffect } from "react";
import { Game } from "@/app/actions/games";
import GamesCarousel from "./GamesCarousel";
import { Filter } from "lucide-react";

interface GamesClientProps {
  games: Game[];
  overlayUrls: Record<string, string>;
}

const STATUSES = [
  { id: "All", label: "All Statuses" },
  { id: "playing", label: "Currently Playing" },
  { id: "completed", label: "Completed" },
  { id: "wishlist", label: "Wishlist" },
];

export default function GamesClient({ games, overlayUrls }: GamesClientProps) {
  const [selectedGenre, setSelectedGenre] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(true);
  const filterPanelRef = useRef<HTMLDivElement>(null);

  // Auto-close initial filter panel after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsFilterPanelOpen(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  // Close filter panel on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterPanelRef.current && !filterPanelRef.current.contains(e.target as Node)) {
        setIsFilterPanelOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFilterPanelOpen(false);
    };

    if (isFilterPanelOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isFilterPanelOpen]);

  // Extract unique genres dynamically and sort them alphabetically
  const dynamicGenres = Array.from(new Set(games.map(g => g.genre))).sort();
  // Ensure "All" is always explicitly at the top
  const genres = ["All", ...dynamicGenres];

  // Filter games based on both selected genre AND selected status
  const filteredGames = games.filter(g => {
    const matchGenre = selectedGenre === "All" || g.genre === selectedGenre;
    const matchStatus = selectedStatus === "All" || g.status === selectedStatus;
    return matchGenre && matchStatus;
  });

  // Dynamic empty state message
  const getEmptyMessage = () => {
    if (selectedStatus === "playing") return "Currently in my “what should I play?” era.";
    if (selectedStatus === "wishlist") return "Nothing’s calling me to play right now.";
    if (selectedStatus === "completed") return "Haven't conquered any games in this category yet.";
    return "No games found for these filters.";
  };

  return (
    <div className="relative w-full max-w-[1600px] mx-auto min-h-[70vh] flex flex-col gap-4 px-4 md:px-8 z-10">
      
      {/* Header Row: Filters Button + Active Status Readout */}
      <div className="flex flex-wrap items-center gap-4 self-start z-40">
        
        {/* Filters Toggle Button & Panel */}
        <div className="relative" ref={filterPanelRef}>
          <button
            onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
            className="bg-[var(--bg-secondary)] border-2 border-[var(--border)] px-4 py-2 font-heading text-sm text-[var(--accent-yellow)] hover:bg-[var(--bg-primary)] hover:border-[var(--accent-cyan)] hover:shadow-[0_0_8px_var(--accent-cyan)] shadow-[4px_4px_0_rgba(0,0,0,0.5)] flex items-center gap-2 transition-all active:translate-y-1 active:shadow-none"
          >
            <Filter size={16} /> FILTERS 
            <span className="text-[10px] leading-none flex items-center justify-center -mb-[1px]">
              {isFilterPanelOpen ? "▲" : "▼"}
            </span>
          </button>

          {isFilterPanelOpen && (
          <div className="absolute top-full left-0 mt-4 w-64 md:w-80 bg-[var(--bg-secondary)] border-4 border-[var(--border)] p-6 shadow-[8px_8px_0_rgba(0,0,0,0.8)] backdrop-blur-md flex flex-col gap-8 z-50">
            
            {/* Status Filter (Custom Dropdown to prevent native OS cursor snapping) */}
            <div className="flex flex-col">
              <label className="font-heading text-lg text-[var(--accent-yellow)] mb-4 drop-shadow-[2px_2px_0_var(--accent-purple)]">
                STATUS
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full bg-[var(--bg-primary)] border-2 border-[var(--border)] px-4 py-3 font-mono text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-purple)] text-left flex justify-between items-center"
                >
                  {STATUSES.find(s => s.id === selectedStatus)?.label}
                  <span className="text-[var(--accent-purple)] font-mono text-xs">
                    {isDropdownOpen ? "▲" : "▼"}
                  </span>
                </button>

                {isDropdownOpen && (
                  <>
                    {/* Invisible overlay to close status dropdown when clicking outside */}
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsDropdownOpen(false);
                      }} 
                    />
                    <ul className="absolute left-0 right-0 top-full mt-1 bg-[var(--bg-primary)] border-2 border-[var(--border)] shadow-[4px_4px_0_rgba(0,0,0,0.5)] z-50 flex flex-col">
                      {STATUSES.map(status => (
                        <li key={status.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStatus(status.id);
                              setIsDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 font-mono text-sm transition-colors ${
                              selectedStatus === status.id 
                                ? "bg-[var(--accent-purple)] text-white" 
                                : "text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--accent-purple)]"
                            }`}
                          >
                            {status.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>

            {/* Genre Filter */}
            <div>
              <h2 className="font-heading text-lg text-[var(--accent-yellow)] mb-4 drop-shadow-[2px_2px_0_var(--accent-purple)]">
                GENRES
              </h2>
              <ul className="flex flex-col gap-3 max-h-[40vh] overflow-y-auto custom-scrollbar pr-2">
                {genres.map(genre => (
                  <li key={genre} className="flex-shrink-0">
                    <button
                      onClick={() => setSelectedGenre(genre)}
                      className={`font-mono text-sm uppercase tracking-wider text-left transition-all relative w-full ${
                        selectedGenre === genre 
                          ? "text-[var(--accent-cyan)] font-bold translate-x-2" 
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:translate-x-1"
                      }`}
                    >
                      {selectedGenre === genre && (
                        <span className="absolute -left-4 top-1/2 -translate-y-1/2 w-2 h-2 bg-[var(--accent-cyan)] shadow-[0_0_8px_var(--accent-cyan)]" />
                      )}
                      {genre}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        )}
        </div>

        {/* Active Filters Display */}
        <div className="flex items-center gap-2 font-mono text-[10px] md:text-xs xl:text-sm border-l-2 border-dotted border-[var(--border)] pl-4 py-1">
          <span className="text-[var(--text-secondary)] opacity-60">SHOWING:</span>
          <span className="text-[var(--accent-yellow)] font-bold uppercase tracking-wider">{selectedStatus}</span>
          <span className="text-[var(--border)]">•</span>
          <span className="text-[var(--accent-cyan)] font-bold uppercase tracking-wider">{selectedGenre}</span>
        </div>
      </div>

      {/* Main Carousel Area */}
      <div className="w-full flex-grow flex items-center justify-center overflow-hidden">
        {filteredGames.length > 0 ? (
          <GamesCarousel games={filteredGames} overlayUrls={overlayUrls} />
        ) : (
          <div className="font-mono text-[var(--text-secondary)] text-center p-12 border-2 border-dashed border-[var(--border)] bg-[var(--bg-secondary)]/50 backdrop-blur-sm w-full max-w-2xl mt-8">
            {getEmptyMessage()}
          </div>
        )}
      </div>

    </div>
  );
}
