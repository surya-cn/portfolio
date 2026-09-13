"use client";

import { useRef, useState, useEffect } from "react";
import { Game } from "@/app/actions/games";
import { motion, useMotionValue, useTransform, useAnimationFrame, animate } from "framer-motion";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import StarRating from "@/components/ui/StarRating";

interface GamesCarouselProps {
  games: Game[];
  overlayUrls: Record<string, string>;
}

const wrap = (min: number, max: number, v: number) => {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
};

export default function GamesCarousel({ games, overlayUrls }: GamesCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const singleListRef = useRef<HTMLDivElement>(null);
  const hoverTimeout = useRef<NodeJS.Timeout | null>(null);
  const pointerDownInfo = useRef<{x: number, y: number, time: number} | null>(null);
  const isDraggingRef = useRef(false);
  
  const [repeats, setRepeats] = useState(8); // Start with safe default
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const baseX = useMotionValue(0);
  const listWidth = useMotionValue(0);

  // Derive layout-perfect x position with a permanent left-side buffer
  const x = useTransform(() => {
    const lw = listWidth.get();
    const v = baseX.get();
    if (lw === 0) return v;
    
    // By shifting the modulo evaluation by half a list-width (lw / 2), 
    // we ensure v=0 sits safely in the continuous center of the modulo period, preventing first-frame jumps.
    // Subtracting lw / 2 from the result permanently offsets the entire track left by one full list-width.
    // This brilliantly forces `rep-0` to act as an indestructible off-screen left buffer, 
    // ensuring cards sliding off the left edge never abruptly vanish when the loop wraps.
    return wrap(-lw, 0, v - lw / 2) - lw / 2;
  });

  // Measure precisely using bounding rect to capture subpixel width
  useEffect(() => {
    const measure = () => {
      if (singleListRef.current && containerRef.current) {
        const lw = singleListRef.current.getBoundingClientRect().width;
        const cw = containerRef.current.getBoundingClientRect().width || window.innerWidth;
        if (lw > 0) {
          listWidth.set(lw);
          // Calculate needed repeats to comfortably span > 2x the container width
          const neededRepeats = Math.max(6, Math.ceil((cw * 2.5) / lw));
          // Always grow the repeat count if needed, never shrink, to maintain buffer
          setRepeats(prev => (neededRepeats > prev ? neededRepeats : prev));
        }
      }
    };

    measure();

    const observer = new ResizeObserver(measure);
    if (singleListRef.current) observer.observe(singleListRef.current);
    if (containerRef.current) observer.observe(containerRef.current);
    
    return () => observer.disconnect();
  }, [games, listWidth]);

  // Auto-flip back after 10 seconds of inactivity
  useEffect(() => {
    if (flippedId === null) return;
    const timer = setTimeout(() => {
      setFlippedId(null);
    }, 10000);
    return () => clearTimeout(timer);
  }, [flippedId]);

  // Continuous auto-scroll loop
  useAnimationFrame((time, delta) => {
    const lw = listWidth.get();
    if (isHovered || isDragging || isJumping || lw === 0 || flippedId !== null) return;
    // Keep speed physically consistent regardless of items.
    const speed = lw / (games.length * 6 * 1000); 
    baseX.set(baseX.get() - speed * delta);
  });

  const handlePause = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    setIsHovered(true);
  };

  const handleResume = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    hoverTimeout.current = setTimeout(() => setIsHovered(false), 150);
  };

  const handleJump = (direction: 'left' | 'right') => {
    const lw = listWidth.get();
    if (lw === 0 || isJumping) return;
    const jumpDist = (lw / games.length) * 3;
    
    setIsJumping(true);
    animate(baseX, baseX.get() + (direction === 'left' ? jumpDist : -jumpDist), {
      type: 'spring',
      bounce: 0,
      duration: 0.6,
      onComplete: () => setIsJumping(false)
    });
  };

  const getStatusOverlay = (status: string) => {
    if (overlayUrls && overlayUrls[status]) return overlayUrls[status];
    switch (status) {
      case "completed": return "/assets/game-status/completed.png";
      case "playing": return "/assets/game-status/playing_currently.png";
      case "wishlist": return "/assets/game-status/in_wishlist.png";
      default: return null;
    }
  };

  const renderCard = (game: Game, i: number, keyPrefix: string) => {
    const isFlipped = flippedId === game.id;
    const uniqueCardId = `${keyPrefix}-${game.id}-${i}`;
    const isCardHovered = hoveredId === uniqueCardId;

    return (
      <div key={uniqueCardId} className="pr-8 flex-shrink-0">
        <motion.div
          className="relative w-64 md:w-72 aspect-[3/4] origin-center"
          
          onPointerEnter={() => {
            if (!isDraggingRef.current) {
              setHoveredId(uniqueCardId);
              handlePause();
            }
          }}
          onPointerLeave={() => {
            if (hoveredId === uniqueCardId) {
              setHoveredId(null);
            }
            handleResume();
          }}

          variants={{
            visible: { rotateY: 15, z: 0, scale: 0.95, opacity: 0.8, transition: { duration: 0.6, ease: "easeOut" } },
            hovered: { rotateY: 0, z: 50, scale: 1.1, opacity: 1, transition: { duration: 0.4, type: "spring", bounce: 0.3 } }
          }}
          initial="visible"
          animate={isCardHovered ? "hovered" : "visible"}
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Inner 3D Container handling the explicit flip */}
          <motion.div 
            className="relative w-full h-full cursor-pointer"
            animate={{ rotateY: isFlipped ? -180 : 0 }}
            transition={{ duration: 0.6, type: "spring", bounce: 0.2 }}
            style={{ transformStyle: "preserve-3d" }}
            onPointerDown={(e) => {
              pointerDownInfo.current = { x: e.clientX, y: e.clientY, time: Date.now() };
            }}
            onPointerUp={(e) => {
              if (!pointerDownInfo.current) return;
              const dx = e.clientX - pointerDownInfo.current.x;
              const dy = e.clientY - pointerDownInfo.current.y;
              const dt = Date.now() - pointerDownInfo.current.time;
              
              if (Math.hypot(dx, dy) < 8 && dt < 400) {
                setFlippedId(isFlipped ? null : game.id);
              }
              pointerDownInfo.current = null;
            }}
          >
            
            {/* FRONT FACE (Cover) */}
            <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}>
              <div className={`absolute inset-0 bg-white/5 dark:bg-black/20 backdrop-blur-md border-2 overflow-hidden transition-all duration-300 ${isCardHovered ? "border-[var(--accent-cyan)] shadow-pixel shadow-[var(--accent-cyan)]/50" : "border-white/20 dark:border-white/10 shadow-[8px_8px_0_rgba(0,0,0,0.5)]"}`}>
                <Image 
                  src={game.cover_image_url} 
                  alt={game.name}
                  fill
                  className={`object-cover z-0 filter transition-all duration-500 ${isCardHovered ? "brightness-100" : "brightness-75"}`}
                  sizes="(max-width: 768px) 256px, 288px"
                  draggable={false} 
                />

                {getStatusOverlay(game.status) && (
                  <div className={`absolute top-[15%] left-1/2 -translate-x-1/2 w-[60%] z-20 pointer-events-none transition-transform duration-500 flex items-center justify-center ${isCardHovered ? "rotate-[8deg]" : "rotate-[12deg]"}`}>
                    <div className="absolute inset-0 bg-black/50 blur-[8px] rounded-[100%] scale-110" />
                    <div className="relative w-full aspect-[2.5/1]">
                      <Image 
                        src={getStatusOverlay(game.status)!} 
                        alt={game.status}
                        fill
                        className="object-contain drop-shadow-[0_0_1.5px_rgba(0,0,0,0.8)] drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]"
                        draggable={false}
                      />
                    </div>
                  </div>
                )}

                <div className={`absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent transition-transform duration-300 z-10 ${isCardHovered ? "translate-y-0" : "translate-y-full"}`}>
                  <h3 className="font-heading text-sm text-white drop-shadow-md break-words leading-tight">{game.name}</h3>
                  <p className="font-mono text-xs text-[var(--accent-yellow)] uppercase mt-1 drop-shadow-md">{game.genre}</p>
                </div>
              </div>
            </div>

            {/* BACK FACE (Notes & Rating) */}
            <div 
              className="absolute inset-0 bg-[var(--bg-secondary)] border-2 border-[var(--accent-cyan)] shadow-[8px_8px_0_rgba(0,0,0,0.5)] flex flex-col p-5"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              <div className="flex justify-between items-start border-b-2 border-[var(--border)] pb-3 mb-3">
                <h3 className="font-heading text-sm text-[var(--accent-cyan)] leading-tight break-words pr-2">{game.name}</h3>
              </div>
              
              <div className="flex-1 overflow-y-auto font-mono text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap pr-2">
                {game.notes ? game.notes : <span className="text-[var(--text-secondary)] italic">No review yet.</span>}
              </div>
              
              <div className="pt-4 mt-auto border-t-2 border-[var(--border)] flex justify-center items-center">
                {game.rating ? (
                  <StarRating value={game.rating} readonly />
                ) : (
                  <span className="font-mono text-[10px] text-[var(--text-secondary)] uppercase tracking-widest">Unrated</span>
                )}
              </div>
            </div>

          </motion.div>
        </motion.div>
      </div>
    );
  };

  return (
    <div 
      ref={containerRef} 
      className="w-full relative py-12 overflow-hidden [perspective:1000px]"
      style={{
        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)',
        maskImage: 'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)'
      }}
    >
      
      {/* Prev/Next Buttons */}
      <div className="absolute top-1/2 -translate-y-1/2 left-2 md:left-8 z-30">
        <button 
          onClick={() => handleJump('left')}
          className="bg-[var(--bg-secondary)]/90 backdrop-blur-md border-2 border-[var(--border)] p-3 text-[var(--accent-yellow)] hover:bg-[var(--accent-purple)] hover:text-white transition-all shadow-pixel active:translate-y-1 hover:-translate-x-1"
          aria-label="Previous 3 games"
        >
          <ChevronLeft size={24} />
        </button>
      </div>
      
      <div className="absolute top-1/2 -translate-y-1/2 right-2 md:right-8 z-30">
        <button 
          onClick={() => handleJump('right')}
          className="bg-[var(--bg-secondary)]/90 backdrop-blur-md border-2 border-[var(--border)] p-3 text-[var(--accent-yellow)] hover:bg-[var(--accent-purple)] hover:text-white transition-all shadow-pixel active:translate-y-1 hover:translate-x-1"
          aria-label="Next 3 games"
        >
          <ChevronRight size={24} />
        </button>
      </div>

      <motion.div 
        style={{ x }}
        className="flex w-max cursor-grab active:cursor-grabbing"
        onPanStart={() => {
          setIsDragging(true);
          isDraggingRef.current = true;
          setHoveredId(null);
        }}
        onPan={(e, info) => baseX.set(baseX.get() + info.delta.x)}
        onPanEnd={() => {
          setIsDragging(false);
          // Small delay ensures we don't process a rogue pointerenter instantly on mouseup 
          // (browser events sometimes fire asynchronously after drag ends)
          setTimeout(() => {
            isDraggingRef.current = false;
          }, 50);
        }}
      >
        {Array.from({ length: repeats }).map((_, repIndex) => (
          <div 
            key={`rep-block-${repIndex}`}
            ref={repIndex === 0 ? singleListRef : null} 
            className="flex flex-shrink-0"
          >
            {games.map((game, i) => renderCard(game, i, `rep-${repIndex}`))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
