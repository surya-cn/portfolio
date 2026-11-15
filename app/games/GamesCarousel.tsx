"use client";

import { useRef, useState, useEffect } from "react";
import { Game } from "@/app/actions/games";
import { motion, useMotionValue, useTransform, useAnimationFrame, animate, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import StarRating from "@/components/ui/StarRating";

interface GamesCarouselProps {
  games: Game[];
  overlayUrls: Record<string, string>;
}

// ============================================================================
// APPLE DESIGN MOTION CONFIGURATION (Tuning Parameters)
// ============================================================================
export const MOTION_CONFIG = {
  // Momentum projection deceleration rate (Apple standard: 0.998 normal, 0.99 snappy)
  decelerationRate: 0.995,

  // Minimum release velocity (px/s) to trigger momentum glide
  minFlickVelocity: 60,

  // Momentum glide spring (critically damped, no bounce)
  momentumSpring: {
    type: "spring" as const,
    bounce: 0,
    duration: 0.8,
  },

  // 3-Card arrow jump spring (Apple standard: response 0.35s-0.45s, damping 1.0)
  jumpSpring: {
    type: "spring" as const,
    bounce: 0,
    duration: 0.45,
  },

  // Pointer-down card compression feedback (Apple: instant response on press)
  cardPressScale: 0.97,

  // Card 3D flip spring (Apple standard: damping ~0.85, response ~0.5s)
  flipSpring: {
    type: "spring" as const,
    bounce: 0.15,
    duration: 0.5,
  },
};

// Apple's exponential decay projection formula (from WWDC Designing Fluid Interfaces)
function project(initialVelocity: number, decelerationRate = MOTION_CONFIG.decelerationRate) {
  return (initialVelocity / 1000) * decelerationRate / (1 - decelerationRate);
}

const wrap = (min: number, max: number, v: number) => {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
};

export default function GamesCarousel({ games, overlayUrls }: GamesCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const singleListRef = useRef<HTMLDivElement>(null);
  const hoverTimeout = useRef<NodeJS.Timeout | null>(null);
  const pointerDownInfo = useRef<{ x: number; y: number; time: number } | null>(null);
  const isDraggingRef = useRef(false);
  const activeAnimation = useRef<{ stop: () => void } | null>(null);

  // Accessibility: detect OS preference for reduced motion
  const shouldReduceMotion = useReducedMotion();

  const [repeats, setRepeats] = useState(8);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pressedCardId, setPressedCardId] = useState<string | null>(null);

  const baseX = useMotionValue(0);
  const listWidth = useMotionValue(0);

  // Stop any in-flight spring animation cleanly (momentum or arrow jumps)
  const stopActiveAnimation = () => {
    if (activeAnimation.current) {
      activeAnimation.current.stop();
      activeAnimation.current = null;
    }
    setIsAnimating(false);
  };

  // Derive layout-perfect x position with permanent left-side buffer
  const x = useTransform(() => {
    const lw = listWidth.get();
    const v = baseX.get();
    if (lw === 0) return v;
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
          const neededRepeats = Math.max(6, Math.ceil((cw * 2.5) / lw));
          setRepeats((prev) => (neededRepeats > prev ? neededRepeats : prev));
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

  // Continuous auto-scroll loop (disabled in reduced-motion, pauses on hover/drag/animate/flip)
  useAnimationFrame((time, delta) => {
    const lw = listWidth.get();
    if (
      shouldReduceMotion ||
      isHovered ||
      isDragging ||
      isAnimating ||
      lw === 0 ||
      flippedId !== null
    ) {
      return;
    }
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

  // Interruptible arrow jumps starting from live current position
  const handleJump = (direction: "left" | "right") => {
    const lw = listWidth.get();
    if (lw === 0) return;
    const jumpDist = (lw / games.length) * 3;
    const offset = direction === "left" ? jumpDist : -jumpDist;

    // Interrupt any active movement and read live presentation value
    stopActiveAnimation();
    const currentX = baseX.get();
    const targetX = currentX + offset;

    if (shouldReduceMotion) {
      baseX.set(targetX);
      return;
    }

    setIsAnimating(true);
    activeAnimation.current = animate(baseX, targetX, {
      ...MOTION_CONFIG.jumpSpring,
      onComplete: () => {
        setIsAnimating(false);
        activeAnimation.current = null;
      },
    });
  };

  const getStatusOverlay = (status: string) => {
    if (overlayUrls && overlayUrls[status]) return overlayUrls[status];
    switch (status) {
      case "completed":
        return "/assets/game-status/completed.png";
      case "playing":
        return "/assets/game-status/playing_currently.png";
      case "wishlist":
        return "/assets/game-status/in_wishlist.png";
      default:
        return null;
    }
  };

  const renderCard = (game: Game, i: number, keyPrefix: string) => {
    const isFlipped = flippedId === game.id;
    const uniqueCardId = `${keyPrefix}-${game.id}-${i}`;
    const isCardHovered = hoveredId === uniqueCardId;
    const isCardPressed = pressedCardId === uniqueCardId;

    return (
      <div key={uniqueCardId} className="pr-8 flex-shrink-0">
        <motion.div
          className="relative w-64 md:w-72 aspect-[3/4] origin-center select-none"
          onPointerEnter={() => {
            if (!isDraggingRef.current && !isDragging) {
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
            visible: shouldReduceMotion
              ? { rotateY: 0, z: 0, scale: 1, opacity: 0.85 }
              : { rotateY: 15, z: 0, scale: 0.95, opacity: 0.8, transition: { duration: 0.6, ease: "easeOut" } },
            hovered: shouldReduceMotion
              ? { rotateY: 0, z: 0, scale: 1.02, opacity: 1, transition: { duration: 0.2 } }
              : { rotateY: 0, z: 50, scale: 1.1, opacity: 1, transition: { duration: 0.4, type: "spring", bounce: 0.3 } },
          }}
          initial="visible"
          animate={isCardHovered ? "hovered" : "visible"}
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Inner Card Container: handles instant pointer-down scale and interruptible flip */}
          <motion.div
            className="relative w-full h-full cursor-pointer"
            animate={
              shouldReduceMotion
                ? { scale: isCardPressed ? MOTION_CONFIG.cardPressScale : 1 }
                : {
                    rotateY: isFlipped ? -180 : 0,
                    scale: isCardPressed ? MOTION_CONFIG.cardPressScale : 1,
                  }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.15 }
                : MOTION_CONFIG.flipSpring
            }
            style={{ transformStyle: "preserve-3d" }}
            onPointerDown={(e) => {
              pointerDownInfo.current = { x: e.clientX, y: e.clientY, time: Date.now() };
              setPressedCardId(uniqueCardId);
            }}
            onPointerUp={(e) => {
              setPressedCardId(null);
              if (!pointerDownInfo.current) return;
              const dx = e.clientX - pointerDownInfo.current.x;
              const dy = e.clientY - pointerDownInfo.current.y;
              const dt = Date.now() - pointerDownInfo.current.time;

              // Disambiguate drag from tap: movement < 10px and duration < 500ms
              if (Math.hypot(dx, dy) < 10 && dt < 500) {
                // Clicking mid-flip reverses immediately to opposite state
                setFlippedId(isFlipped ? null : game.id);
              }
              pointerDownInfo.current = null;
            }}
            onPointerCancel={() => {
              setPressedCardId(null);
              pointerDownInfo.current = null;
            }}
          >
            {/* FRONT FACE (Cover) */}
            <motion.div
              className="absolute inset-0"
              animate={
                shouldReduceMotion
                  ? { opacity: isFlipped ? 0 : 1 }
                  : undefined
              }
              transition={{ duration: 0.2 }}
              style={{
                backfaceVisibility: shouldReduceMotion ? "visible" : "hidden",
                pointerEvents: shouldReduceMotion && isFlipped ? "none" : "auto",
              }}
            >
              <div
                className={`absolute inset-0 bg-white/5 dark:bg-black/20 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none [@media(prefers-reduced-transparency:reduce)]:bg-[var(--bg-secondary)] [@media(prefers-contrast:more)]:border-[3px] [@media(prefers-contrast:more)]:border-white border-2 overflow-hidden transition-all duration-300 ${
                  isCardHovered
                    ? "border-[var(--accent-cyan)] shadow-pixel shadow-[var(--accent-cyan)]/50"
                    : "border-white/20 dark:border-white/10 shadow-[8px_8px_0_rgba(0,0,0,0.5)]"
                }`}
              >
                <Image
                  src={game.cover_image_url}
                  alt={game.name}
                  fill
                  className="object-cover z-0 transition-all duration-500"
                  sizes="(max-width: 768px) 256px, 288px"
                  draggable={false}
                />

                {/* Dark dimming overlay on hover */}
                <div
                  className={`absolute inset-0 bg-black/70 pointer-events-none transition-opacity duration-500 z-10 ${
                    isCardHovered ? "opacity-100" : "opacity-0"
                  }`}
                />

                {getStatusOverlay(game.status) && (
                  <div
                    className={`absolute bottom-[25%] left-1/2 -translate-x-1/2 w-[90%] z-30 pointer-events-none transition-all duration-500 ease-out flex items-center justify-center ${
                      isCardHovered
                        ? "scale-100 -rotate-[10deg] opacity-100"
                        : "scale-[0.4] rotate-[5deg] translate-y-[40%] opacity-90"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getStatusOverlay(game.status)!}
                      alt={game.status}
                      className="w-full h-auto object-contain drop-shadow-[2px_6px_8px_rgba(0,0,0,0.9)]"
                      draggable={false}
                    />
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 p-4 pt-16 bg-gradient-to-t from-black/90 via-black/60 to-transparent z-20 pointer-events-none">
                  <h3 className="font-heading text-sm text-white drop-shadow-[0_2px_4px_rgba(0,0,0,1)] break-words leading-tight">
                    {game.name}
                  </h3>
                </div>
              </div>
            </motion.div>

            {/* BACK FACE (Notes & Rating) */}
            <motion.div
              className="absolute inset-0 bg-[var(--bg-secondary)] border-2 border-[var(--accent-cyan)] [@media(prefers-contrast:more)]:border-[3px] [@media(prefers-contrast:more)]:border-white shadow-[8px_8px_0_rgba(0,0,0,0.5)] flex flex-col p-5"
              animate={
                shouldReduceMotion
                  ? { opacity: isFlipped ? 1 : 0 }
                  : undefined
              }
              transition={{ duration: 0.2 }}
              style={{
                backfaceVisibility: shouldReduceMotion ? "visible" : "hidden",
                transform: shouldReduceMotion ? "none" : "rotateY(180deg)",
                pointerEvents: shouldReduceMotion && !isFlipped ? "none" : "auto",
              }}
            >
              <div className="flex justify-between items-start border-b-2 border-[var(--border)] pb-3 mb-3">
                <h3 className="font-heading text-sm text-[var(--accent-cyan)] leading-tight break-words pr-2">
                  {game.name}
                </h3>
              </div>

              <div className="flex-1 overflow-y-auto font-mono text-[14px] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap pr-2">
                {game.notes ? (
                  game.notes
                ) : (
                  <span className="text-[var(--text-secondary)] italic">No review yet.</span>
                )}
              </div>

              <div className="pt-4 mt-auto border-t-2 border-[var(--border)] flex justify-center items-center">
                {game.rating ? (
                  <StarRating value={game.rating} readonly />
                ) : (
                  <span className="font-mono text-[14px] text-[var(--text-secondary)] uppercase tracking-widest">
                    Unrated
                  </span>
                )}
              </div>
            </motion.div>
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
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
        maskImage:
          "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
      }}
    >
      {/* Prev/Next Buttons */}
      <div className="absolute top-1/2 -translate-y-1/2 left-2 md:left-8 z-30">
        <button
          onClick={() => handleJump("left")}
          className="bg-[var(--bg-secondary)]/90 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none [@media(prefers-reduced-transparency:reduce)]:bg-[var(--bg-secondary)] [@media(prefers-contrast:more)]:border-[3px] [@media(prefers-contrast:more)]:border-white border-2 border-[var(--border)] p-3 text-[var(--accent-yellow)] hover:bg-[var(--accent-purple)] hover:text-white transition-all shadow-pixel active:translate-y-1 hover:-translate-x-1"
          aria-label="Previous 3 games"
        >
          <ChevronLeft size={24} />
        </button>
      </div>

      <div className="absolute top-1/2 -translate-y-1/2 right-2 md:right-8 z-30">
        <button
          onClick={() => handleJump("right")}
          className="bg-[var(--bg-secondary)]/90 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none [@media(prefers-reduced-transparency:reduce)]:bg-[var(--bg-secondary)] [@media(prefers-contrast:more)]:border-[3px] [@media(prefers-contrast:more)]:border-white border-2 border-[var(--border)] p-3 text-[var(--accent-yellow)] hover:bg-[var(--accent-purple)] hover:text-white transition-all shadow-pixel active:translate-y-1 hover:translate-x-1"
          aria-label="Next 3 games"
        >
          <ChevronRight size={24} />
        </button>
      </div>

      <motion.div
        style={{ x }}
        className="flex w-max cursor-grab active:cursor-grabbing"
        onPanStart={() => {
          // Interrupt any active spring immediately so the user grabs live position
          stopActiveAnimation();
          setIsDragging(true);
          isDraggingRef.current = true;
          setHoveredId(null);
          setPressedCardId(null);
        }}
        onPan={(e, info) => {
          // 1:1 direct manipulation tracking
          baseX.set(baseX.get() + info.delta.x);
        }}
        onPanEnd={(e, info) => {
          setIsDragging(false);

          // Small delay to prevent rogue hover flash right at drag release
          setTimeout(() => {
            isDraggingRef.current = false;
          }, 80);

          if (shouldReduceMotion) return;

          // Apple Velocity handoff (§5) + Momentum projection (§6)
          const velocityX = info.velocity.x;
          if (Math.abs(velocityX) >= MOTION_CONFIG.minFlickVelocity) {
            const projectedDistance = project(velocityX, MOTION_CONFIG.decelerationRate);
            const targetX = baseX.get() + projectedDistance;

            setIsAnimating(true);
            activeAnimation.current = animate(baseX, targetX, {
              ...MOTION_CONFIG.momentumSpring,
              velocity: velocityX,
              onComplete: () => {
                setIsAnimating(false);
                activeAnimation.current = null;
              },
            });
          }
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
