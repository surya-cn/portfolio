"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Compass, Sparkles, Lock, RotateCw, Clock, ArrowRight } from "lucide-react";
import { PortalState, normalizePortalState } from "./portalState";
import { getAvailableDestinations, getDistrict } from "@/lib/world/districts";
import { travelLogger } from "@/lib/world/travelLogger";

interface FastTravelOverlayProps {
  isOpen: boolean;
  onClose: (reason?: "esc" | "gesture") => void;
  currentDistrictId: string;
  onOpenPortal: (districtId: string) => void;
  activePortalId?: string | null;
  portalState?: PortalState;
  countdownSeconds?: number;
  dayFactor?: number;
}

export default function FastTravelOverlay({
  isOpen,
  onClose,
  currentDistrictId,
  onOpenPortal,
  activePortalId = null,
  portalState = "OFFLINE",
  countdownSeconds = 60,
}: FastTravelOverlayProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const normState = normalizePortalState(portalState);
  const currentDistrict = useMemo(() => getDistrict(currentDistrictId), [currentDistrictId]);

  // Destination list: generated from registry, excludes current district (adapts to 1..N entries)
  const destinations = useMemo(() => {
    return getAvailableDestinations(currentDistrictId);
  }, [currentDistrictId]);

  // Reset selectedIndex to 0 whenever the console opens
  useEffect(() => {
    if (isOpen) {
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Clamp selectedIndex when destinations change
  useEffect(() => {
    if (selectedIndex >= destinations.length) {
      setSelectedIndex(Math.max(0, destinations.length - 1));
    }
  }, [destinations.length, selectedIndex]);

  // Keyboard navigation: Up/Down to navigate, Enter/Space, number keys 1..N, Esc and E to close
  // Must NOT exit pointer lock in LOOK mode
  useEffect(() => {
    if (!isOpen) return;
    const openTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape" || e.key === "Escape") {
        e.preventDefault();
        onClose("esc");
        return;
      }

      if (e.code === "KeyE" || e.key === "e" || e.key === "E") {
        if (Date.now() - openTime < 200) return; // Prevent immediate close from the same KeyE that opened the kiosk
        e.preventDefault();
        onClose("gesture");
        return;
      }

      if (e.code === "ArrowDown" || e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % destinations.length);
        return;
      }

      if (e.code === "ArrowUp" || e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + destinations.length) % destinations.length);
        return;
      }

      if (e.code === "Enter" || e.key === "Enter" || e.code === "Space" || e.key === " ") {
        e.preventDefault();
        const selected = destinations[selectedIndex];
        if (selected && selected.isActive) {
          travelLogger.logKioskSelect({
            index: selectedIndex,
            id: selected.id,
            source: "key_arrows_enter",
          });
          onOpenPortal(selected.id);
        }
        return;
      }

      // Check number keys 1 to N
      const digitMatch = e.code.match(/Digit([1-9])/) || e.code.match(/Numpad([1-9])/);
      if (digitMatch) {
        const num = parseInt(digitMatch[1], 10);
        const targetIndex = num - 1;
        if (targetIndex >= 0 && targetIndex < destinations.length) {
          e.preventDefault();
          setSelectedIndex(targetIndex);
          const selected = destinations[targetIndex];
          if (selected && selected.isActive) {
            travelLogger.logKioskSelect({
              index: targetIndex,
              id: selected.id,
              source: "key_digit",
            });
            onOpenPortal(selected.id);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, onOpenPortal, destinations, selectedIndex]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 select-none font-sans pointer-events-auto backdrop-blur-md bg-black/85"
        >
          {/* Modal Container: Compact panel cap max min(720px, 90vw) by 70vh at 1080p (756px) */}
          <motion.div
            role="dialog"
            data-testid="travel-kiosk-panel"
            data-panel="true"
            aria-modal="true"
            aria-label="District Transit Console"
            initial={{ scale: 0.95, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(12, 16, 28, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #ffffff)",
              boxShadow: "0 0 50px rgba(0, 0, 0, 0.95), 0 0 25px rgba(34, 211, 238, 0.18)",
            }}
            className="relative w-[min(720px,90vw)] max-h-[min(756px,82vh)] rounded-2xl border-2 p-3 sm:p-4 flex flex-col gap-2 overflow-hidden text-left"
          >
            {/* Header: Title capped at 24px, "You are here: <name>" */}
            <div className="flex items-center justify-between gap-3 border-b pb-2 border-[var(--world-ui-border,#263349)] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[14px] font-sans font-medium text-[var(--world-ui-accent,#22d3ee)] leading-tight">
                    You are here: {currentDistrict.name}
                  </span>
                  <h3 className="text-[20px] sm:text-[22px] max-w-full font-heading tracking-wide uppercase font-black text-[var(--world-ui-text,#ffffff)] leading-tight">
                    TRAVEL KIOSK
                  </h3>
                </div>
              </div>

              <button
                onClick={() => onClose("gesture")}
                aria-label="Close transit console"
                className="p-1 rounded-lg border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#cbd5e1)] hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Portal Global Status Line */}
            <div className="flex items-center justify-between px-2.5 py-1 rounded-lg border bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-border,#263349)] shrink-0 text-[14px]">
              <div className="flex items-center gap-2 font-bold">
                <span className="text-[var(--world-ui-muted,#cbd5e1)]">PORTAL:</span>
                {normState === "OFFLINE" && (
                  <span className="px-2 py-0.5 rounded text-[14px] bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#cbd5e1)]">
                    OFFLINE (UNDERGROUND)
                  </span>
                )}
                {normState === "RISING" && (
                  <span className="px-2 py-0.5 rounded text-[14px] bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-warning,#fbbf24)] text-[var(--world-ui-warning,#fbbf24)] flex items-center gap-1 animate-pulse">
                    <RotateCw className="w-3.5 h-3.5 animate-spin" /> RISING (~1.8s)
                  </span>
                )}
                {normState === "ONLINE" && (
                  <span className="px-2 py-0.5 rounded text-[14px] bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> ONLINE & BOOTED
                  </span>
                )}
                {normState === "SINKING" && (
                  <span className="px-2 py-0.5 rounded text-[14px] bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-warning,#fbbf24)] text-[var(--world-ui-warning,#fbbf24)]">
                    SINKING (SHUTTING DOWN)
                  </span>
                )}
              </div>

              {normState === "ONLINE" && (
                <div className="flex items-center gap-1 text-[var(--world-ui-warning,#fbbf24)] font-bold text-[14px]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>SHUTDOWN IN {countdownSeconds}S</span>
                </div>
              )}
            </div>

            {/* Destination Rows List (One row per destination, 56-64px height, no scroll up to 6 entries) */}
            <div
              ref={scrollContainerRef}
              data-panel-scroll="true"
              onWheel={(e) => e.stopPropagation()}
              className="flex flex-col gap-1 overflow-y-auto overscroll-contain pr-1 flex-1"
            >
              {destinations.map((district, index) => {
                const keyNum = index + 1;
                const isDormant = !district.isActive;
                const isTargeted = activePortalId === district.id;
                const isSelected = index === selectedIndex;

                let rowStatus: "ONLINE" | "RISING" | "SINKING" | "OFFLINE" | "COMING_SOON" = "OFFLINE";
                if (isDormant) rowStatus = "COMING_SOON";
                else if (isTargeted) {
                  if (normState === "ONLINE") rowStatus = "ONLINE";
                  else if (normState === "RISING") rowStatus = "RISING";
                  else if (normState === "SINKING") rowStatus = "SINKING";
                  else rowStatus = "OFFLINE";
                }

                return (
                  <div
                    key={district.id}
                    data-district-id={district.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedIndex(index);
                      if (district.isActive) {
                        travelLogger.logKioskSelect({
                          index,
                          id: district.id,
                          source: "click",
                        });
                        onOpenPortal(district.id);
                      }
                    }}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex flex-col rounded-xl border px-3 py-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? "ring-2 ring-[var(--world-ui-accent,#22d3ee)] bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)] shadow-[0_0_20px_rgba(34,211,238,0.2)]"
                        : isTargeted && rowStatus === "ONLINE"
                        ? "bg-[var(--world-ui-surface,#131c2e)] border-[var(--world-ui-accent,#22d3ee)]"
                        : !isDormant
                        ? "bg-[var(--world-ui-surface,#131c2e)]/70 border-[var(--world-ui-border,#263349)] hover:border-[var(--world-ui-accent,#22d3ee)]"
                        : "bg-[var(--world-ui-bg,#0b1220)] border-[var(--world-ui-border,#263349)] opacity-60"
                    }`}
                  >
                    {/* Top Row Header Line (~36px) */}
                    <div className="flex items-center justify-between gap-2.5 min-h-[34px]">
                      {/* Left: number key badge, name, one-line subtitle */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center text-[14px] font-black bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-accent,#22d3ee)] shrink-0">
                          {keyNum}
                        </span>
                        <div className="flex items-baseline gap-2 min-w-0 truncate">
                          <span className="text-[15px] font-bold uppercase text-[var(--world-ui-text,#ffffff)] font-sans shrink-0">
                            {district.name}
                          </span>
                          <span
                            style={{ color: district.color || "var(--world-ui-muted,#cbd5e1)" }}
                            className="text-[14px] font-sans font-medium truncate hidden sm:inline"
                          >
                            — {district.subtitle}
                          </span>
                        </div>
                      </div>

                      {/* Right: status chip & action button */}
                      <div className="flex items-center gap-2 shrink-0">
                        {rowStatus === "COMING_SOON" && (
                          <span className="text-[14px] px-2.5 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#cbd5e1)] font-bold flex items-center gap-1.5 font-sans">
                            <Lock className="w-3.5 h-3.5" /> COMING SOON
                          </span>
                        )}
                        {rowStatus === "ONLINE" && (
                          <span className="text-[14px] px-2.5 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] font-bold flex items-center gap-1.5 animate-pulse font-sans">
                            <Sparkles className="w-3.5 h-3.5" /> ONLINE [{countdownSeconds}s]
                          </span>
                        )}
                        {rowStatus === "RISING" && (
                          <span className="text-[14px] px-2.5 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-warning,#fbbf24)] text-[var(--world-ui-warning,#fbbf24)] font-bold flex items-center gap-1.5 animate-pulse font-sans">
                            <RotateCw className="w-3.5 h-3.5 animate-spin" /> RISING
                          </span>
                        )}
                        {rowStatus === "OFFLINE" && (
                          <span className="text-[14px] px-2.5 py-0.5 rounded-full bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#cbd5e1)] font-bold flex items-center gap-1.5 font-sans">
                            STANDBY
                          </span>
                        )}

                        {/* Action CTA */}
                        {!isDormant && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              travelLogger.logKioskSelect({
                                index,
                                id: district.id,
                                source: "click",
                              });
                              onOpenPortal(district.id);
                            }}
                            className={`h-[30px] px-2.5 rounded-lg text-[14px] font-bold flex items-center gap-1.5 transition-all ${
                              rowStatus === "ONLINE"
                                ? "bg-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-bg,#0b1220)] hover:brightness-110"
                                : normState === "ONLINE"
                                ? "bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] hover:bg-[var(--world-ui-accent,#22d3ee)] hover:text-[var(--world-ui-bg,#0b1220)]"
                                : "bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] hover:border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]"
                            }`}
                          >
                            <span>
                              {rowStatus === "ONLINE"
                                ? "WALK IN"
                                : normState === "ONLINE"
                                ? "RE-TARGET"
                                : rowStatus === "RISING"
                                ? "RISING..."
                                : "ELEVATE"}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Longer description only for the selected row, wrapped fully, NEVER cut with "..." */}
                    {isSelected && (
                      <div className="mt-1.5 pt-1.5 border-t border-[var(--world-ui-border,#263349)]/70">
                        <span
                          style={{ color: district.color || "var(--world-ui-accent,#22d3ee)" }}
                          className="text-[14px] font-sans font-medium block sm:hidden mb-1"
                        >
                          {district.subtitle}
                        </span>
                        <p className="text-[14px] sm:text-[15px] text-[var(--world-ui-muted,#cbd5e1)] leading-[1.45] font-sans whitespace-normal break-words">
                          {district.description}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer with Keyboard Helper Text (Never mention ESC as way to leave while locked) */}
            <div className="flex items-center justify-between pt-2 border-t border-[var(--world-ui-border,#263349)] text-[14px] text-[var(--world-ui-muted,#cbd5e1)] shrink-0 font-sans">
              <span className="hidden sm:inline">TRANSIT MATRIX // ONE PORTAL PER DISTRICT</span>
              <span className="px-3 py-1 rounded-lg bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-text,#ffffff)] font-bold border border-[var(--world-ui-border,#263349)] ml-auto">
                [1-{destinations.length}] SELECT • [↑↓ / ENTER] CHOOSE • [E] CLOSE
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
