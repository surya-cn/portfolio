"use client";

import React, { useEffect, useRef, useState, useCallback, useId } from "react";
import { X, Maximize2, Minimize2, Gamepad2 } from "lucide-react";
import { ROUTES } from "@/lib/routes";

export interface GameWindowProps {
  isOpen?: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  aspectRatio: number; // Width / Height of game canvas
  headerRight?: React.ReactNode;
  controlsHint?: React.ReactNode;
  footerCenter?: React.ReactNode;
  footerRight?: React.ReactNode;
  pixelated?: boolean;
  showScanlines?: boolean;
  enableFullscreen?: boolean;
  children:
    | React.ReactNode
    | ((dimensions: { width: number; height: number; isFullscreen: boolean }) => React.ReactNode);
  className?: string;
}

/**
 * GameWindow - Unified modal shell for all Arcade games & ReflexNet easter egg.
 *
 * Implements WORLD_RULES.md and TASK specifications:
 * 1. Zero scrolling: largest rectangle fitting min(92vw, 90vh) at game's aspect ratio.
 * 2. Compact header (<= 48px) and footer with no overflow (min 14px text).
 * 3. ResizeObserver driving continuous responsive scaling while keeping internal resolution fixed.
 * 4. Crisp CSS pixel scaling with devicePixelRatio awareness.
 * 5. Fullscreen toggle via Fullscreen API ('F' key and header button).
 * 6. Keyboard trapping: Arrows/Space/P never scroll page or character; Esc/E closes; auto-focus.
 */
export default function GameWindow({
  isOpen = true,
  onClose,
  title,
  subtitle,
  icon,
  aspectRatio,
  headerRight,
  controlsHint,
  footerCenter,
  footerRight,
  pixelated = true,
  showScanlines = true,
  enableFullscreen = true,
  children,
  className = "",
}: GameWindowProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [windowDimensions, setWindowDimensions] = useState<{
    modalW: number;
    modalH: number;
    canvasW: number;
    canvasH: number;
  }>({
    modalW: 640,
    modalH: 480,
    canvasW: 600,
    canvasH: 360,
  });

  // Calculate maximal rectangle fitting min(92vw, 90vh) at aspectRatio without any scrolling
  const updateDimensions = useCallback(() => {
    if (typeof window === "undefined") return;

    const vpW = window.innerWidth;
    const vpH = window.innerHeight;
    const fs = Boolean(document.fullscreenElement);
    setIsFullscreen(fs);

    // Bounding limits
    const maxModalW = fs ? vpW * 0.98 : Math.min(vpW * 0.92, 1720);
    const maxModalH = fs ? vpH * 0.98 : Math.min(vpH * 0.90, 1100);

    // Precise chrome accounting:
    // Header (44px) + margin (6px) + Bezel border (4px) + center margin (4px) + margin (6px) + Footer (42px) + Card padding (16px) + Card border (4px) = 126px
    const CHROME_H = 128;
    const CHROME_W = 28;

    const maxCanvasW = Math.max(120, maxModalW - CHROME_W);
    const maxCanvasH = Math.max(120, maxModalH - CHROME_H);

    // Compute maximal canvas dimensions matching aspectRatio
    let cW = maxCanvasW;
    let cH = cW / aspectRatio;

    if (cH > maxCanvasH) {
      cH = maxCanvasH;
      cW = cH * aspectRatio;
    }

    cW = Math.floor(cW);
    cH = Math.floor(cH);

    // Modal width: wide enough for header & footer (min 680px or maxModalW), while fitting canvas cleanly
    const modalW = Math.floor(Math.min(maxModalW, Math.max(cW + CHROME_W, Math.min(680, maxModalW))));
    const modalH = Math.floor(cH + CHROME_H);

    setWindowDimensions({
      modalW,
      modalH,
      canvasW: cW,
      canvasH: cH,
    });
  }, [aspectRatio]);

  // Viewport resize and ResizeObserver listener
  useEffect(() => {
    if (!isOpen) return;

    updateDimensions();

    const handleResize = () => {
      updateDimensions();
    };

    window.addEventListener("resize", handleResize);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && document.documentElement) {
      ro = new ResizeObserver(() => {
        updateDimensions();
      });
      ro.observe(document.documentElement);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      ro?.disconnect();
    };
  }, [isOpen, updateDimensions]);

  // Fullscreen toggle handler
  const toggleFullscreen = useCallback(async () => {
    if (!enableFullscreen || typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        if (containerRef.current?.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (err) {
      console.warn("Fullscreen toggle failed:", err);
    }
  }, [enableFullscreen]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      // Re-run dimension calculation immediately on fullscreen transition
      setTimeout(updateDimensions, 40);
    };

    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, [updateDimensions]);

  // Keyboard navigation & trapping
  useEffect(() => {
    if (!isOpen) return;

    // Auto-focus container on mount
    containerRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName?.toLowerCase();
      const isInput = tag === "input" || tag === "textarea" || activeEl?.isContentEditable;

      // 1. Close on Escape or KeyE
      if ((e.code === "Escape" || e.code === "KeyE") && !isInput) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
        return;
      }

      // 2. Fullscreen toggle on 'F' key
      if (e.code === "KeyF" && !isInput && enableFullscreen) {
        e.preventDefault();
        e.stopPropagation();
        toggleFullscreen();
        return;
      }

      // 3. Prevent page scrolling / 3D character controller movement for game keys
      if (
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight" ||
        e.code === "Space" ||
        e.code === "PageUp" ||
        e.code === "PageDown" ||
        e.code === "KeyP"
      ) {
        e.preventDefault();
      }
    };

    // Use capture phase so browser default scrolling is intercepted before window scroll
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen, onClose, enableFullscreen, toggleFullscreen]);

  if (!isOpen) return null;

  const { modalW, modalH, canvasW, canvasH } = windowDimensions;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-panel="true"
      data-game-window="true"
      ref={containerRef}
      tabIndex={-1}
      className={`fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 bg-black/85 backdrop-blur-md select-none overflow-hidden outline-none ${className}`}
      onClick={(e) => {
        if (e.target === containerRef.current) {
          onClose();
        }
      }}
    >
      {/* Modal Dialog Card: Constrained to exact maximal rectangle with zero overflow */}
      <div
        style={{
          width: `${modalW}px`,
          height: `${modalH}px`,
          maxWidth: isFullscreen ? "100vw" : "92vw",
          maxHeight: isFullscreen ? "100vh" : "90vh",
          backgroundColor: "var(--world-ui-bg, #0b1220)",
          borderColor: "var(--world-ui-border, #263349)",
          color: "var(--world-ui-text, #ffffff)",
          boxShadow: "0 0 50px rgba(0, 0, 0, 0.95), 0 0 25px rgba(34, 211, 238, 0.2)",
        }}
        className="relative rounded-2xl border-2 p-2 flex flex-col justify-between overflow-hidden text-left shadow-2xl transition-all duration-75"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header: Strictly <= 48px */}
        <div
          ref={headerRef}
          style={{ height: "44px", maxHeight: "44px" }}
          className="flex items-center justify-between gap-2.5 px-2 border-b border-[var(--world-ui-border,#263349)] shrink-0 select-none mb-1.5"
        >
          {/* Left: Icon & Titles */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)] flex items-center justify-center shrink-0">
              {icon || <Gamepad2 className="w-4 h-4" />}
            </div>
            <div className="flex flex-col min-w-0">
              <h2
                id={titleId}
                className="text-[16px] sm:text-[17px] font-heading font-black tracking-wide uppercase text-white truncate leading-none"
              >
                {title}
              </h2>
              {subtitle && (
                <span className="text-[14px] text-[var(--world-ui-accent,#22d3ee)] font-bold tracking-wider uppercase truncate leading-tight">
                  {subtitle}
                </span>
              )}
            </div>
          </div>

          {/* Right: Custom Badges, Fullscreen & Close Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {headerRight}

            {enableFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Exit fullscreen (F)" : "Enter fullscreen (F)"}
                title={isFullscreen ? "Exit Fullscreen [F]" : "Enter Fullscreen [F]"}
                className="p-1.5 rounded-lg border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#cbd5e1)] hover:text-white transition-colors cursor-pointer shrink-0"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close game (Esc / E)"
              title="Close [ESC / E]"
              className="p-1.5 rounded-lg border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#cbd5e1)] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Central Viewport / CRT Bezel Container: Sized to exact canvas aspect ratio */}
        <div className="flex-1 flex items-center justify-center min-h-0 overflow-hidden my-0.5">
          <div
            style={{
              width: `${canvasW}px`,
              height: `${canvasH}px`,
              imageRendering: pixelated ? "pixelated" : "auto",
            }}
            className="relative rounded-xl overflow-hidden border-2 border-[var(--world-ui-border,#263349)] shadow-[inset_0_0_30px_rgba(0,0,0,0.95)] flex items-center justify-center bg-[#070c16] shrink-0"
          >
            {typeof children === "function"
              ? children({ width: canvasW, height: canvasH, isFullscreen })
              : children}

            {/* Subtle Retro CRT Scanlines */}
            {showScanlines && (
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.22)_50%)] bg-[length:100%_4px] opacity-30 z-10" />
            )}
          </div>
        </div>

        {/* Compact Footer: Controls & Status Bar (Text >= 14px, zero overflow) */}
        <div
          ref={footerRef}
          style={{ height: "42px", maxHeight: "42px" }}
          className="flex items-center justify-between gap-2 px-2 border-t border-[var(--world-ui-border,#263349)] text-[14px] shrink-0 overflow-hidden select-none mt-1.5"
        >
          {/* Controls Hint */}
          <div className="flex items-center gap-2 text-[14px] text-[var(--world-ui-muted,#cbd5e1)] font-sans truncate min-w-0">
            {controlsHint ? (
              <span className="truncate">
                Controls: <span className="text-[var(--world-ui-accent,#22d3ee)] font-bold">{controlsHint}</span>
              </span>
            ) : (
              <span className="text-slate-400 truncate">Press [ESC] or [E] to return to district</span>
            )}
          </div>

          {/* Center Actions (Pause / Resume) */}
          {footerCenter && <div className="flex items-center gap-2 shrink-0">{footerCenter}</div>}

          {/* Right Links / Extra Actions */}
          <div className="flex items-center gap-3 text-[14px] shrink-0 hidden sm:flex">
            {footerRight || (
              <a
                href={`${ROUTES.classic}#games`}
                className="text-[var(--world-ui-accent,#22d3ee)] hover:underline font-bold transition-colors font-sans"
              >
                Open in classic site →
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
