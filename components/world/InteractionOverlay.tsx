"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Shield, Gamepad2, ExternalLink, Trophy, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { InteractionTarget } from "./CharacterController";

interface InteractionOverlayProps {
  target: InteractionTarget | null;
  isOpen: boolean;
  onClose: () => void;
  dayFactor?: number;
}

// =========================================================================
// EMBEDDED IN-WORLD MARIO RUNNER GAME (Real Canvas, Real LocalStorage Score)
// =========================================================================

function InWorldMarioRunner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [highScore, setHighScore] = useState<number>(0);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Load real high score from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("portfolio_mario_highscore");
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val)) setHighScore(val);
      }
    } catch {
      // Ignore
    }
  }, []);

  // Save new high score to localStorage
  const updateHighScore = useCallback((score: number) => {
    setHighScore((prev) => {
      if (score > prev) {
        try {
          localStorage.setItem("portfolio_mario_highscore", String(Math.floor(score)));
        } catch {
          // Ignore
        }
        return Math.floor(score);
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    const groundY = 195;
    const gravity = 2200;
    const jumpForce = -720;

    const state = {
      isPlaying: false,
      isGameOver: false,
      score: 0,
      speed: 300,
      activeTime: 0,
      nextSpawn: 1.2,
    };

    const player = {
      x: 45,
      y: groundY - 40,
      w: 28,
      h: 40,
      vy: 0,
      isGrounded: true,
    };

    interface Obstacle {
      x: number;
      y: number;
      w: number;
      h: number;
      speedMod: number;
    }
    const obstacles: Obstacle[] = [];

    const resetGame = () => {
      state.isPlaying = true;
      state.isGameOver = false;
      state.score = 0;
      state.speed = 300;
      state.activeTime = 0;
      state.nextSpawn = 1.0;
      player.y = groundY - player.h;
      player.vy = 0;
      player.isGrounded = true;
      obstacles.length = 0;
      setIsGameOver(false);
      setIsPlaying(true);
      setCurrentScore(0);
    };

    const jump = () => {
      if (!state.isPlaying && !state.isGameOver) {
        state.isPlaying = true;
        setIsPlaying(true);
      } else if (state.isGameOver) {
        resetGame();
      } else if (player.isGrounded) {
        player.vy = jumpForce;
        player.isGrounded = false;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        jump();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (state.isPlaying && !state.isGameOver) {
        state.activeTime += dt;
        state.score += dt * (state.speed / 20);
        state.speed = Math.min(650, 300 + state.activeTime * 12);
        setCurrentScore(Math.floor(state.score));
        updateHighScore(state.score);

        // Physics
        player.vy += gravity * dt;
        player.y += player.vy * dt;

        if (player.y >= groundY - player.h) {
          player.y = groundY - player.h;
          player.vy = 0;
          player.isGrounded = true;
        }

        // Spawn obstacles
        if (state.activeTime >= state.nextSpawn) {
          obstacles.push({
            x: canvas.width + 10,
            y: groundY - 28,
            w: 26,
            h: 28,
            speedMod: (Math.random() - 0.5) * 40,
          });
          const delay = Math.max(0.7, 1.8 - state.activeTime * 0.03 + Math.random() * 0.6);
          state.nextSpawn = state.activeTime + delay;
        }

        // Move obstacles
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.x -= (state.speed + obs.speedMod) * dt;

          // AABB Collision with forgiveness
          const pad = 4;
          if (
            player.x + pad < obs.x + obs.w &&
            player.x + player.w - pad > obs.x &&
            player.y + pad < obs.y + obs.h &&
            player.y + player.h - pad > obs.y
          ) {
            state.isGameOver = true;
            setIsGameOver(true);
            setIsPlaying(false);
          }

          if (obs.x + obs.w < -20) {
            obstacles.splice(i, 1);
          }
        }
      }

      // -------------------------------------------------------------
      // DRAW CANVAS
      // -------------------------------------------------------------
      ctx.fillStyle = "#070c16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cyber Grid Ground
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(canvas.width, groundY);
      ctx.stroke();

      // Moving ground grid ticks
      ctx.strokeStyle = "rgba(34, 211, 238, 0.25)";
      ctx.lineWidth = 1;
      const tickOffset = (state.activeTime * state.speed) % 32;
      for (let x = -tickOffset; x < canvas.width; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }

      // Draw Obstacles (Cyber Glitch Spikes)
      obstacles.forEach((obs) => {
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(obs.x + 4, obs.y + 4, 5, 5);
        ctx.fillRect(obs.x + obs.w - 9, obs.y + 4, 5, 5);
      });

      // Draw Player (Cyberpunk QA Runner)
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(player.x, player.y, player.w, player.h);
      // Visor
      ctx.fillStyle = "#0b1220";
      ctx.fillRect(player.x + 10, player.y + 6, 16, 8);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(player.x + 14, player.y + 8, 8, 4);

      // HUD overlay inside canvas
      ctx.fillStyle = "rgba(11, 18, 32, 0.85)";
      ctx.fillRect(0, 0, canvas.width, 32);
      ctx.fillStyle = "#22d3ee";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`SCORE: ${Math.floor(state.score).toString().padStart(6, "0")}`, 16, 21);

      ctx.fillStyle = "#fbbf24";
      ctx.textAlign = "right";
      ctx.fillText(`SPEED: ${Math.floor(state.speed)} PX/S`, canvas.width - 16, 21);

      // Start / Game Over message
      if (!state.isPlaying && !state.isGameOver) {
        ctx.fillStyle = "rgba(11, 18, 32, 0.75)";
        ctx.fillRect(0, 32, canvas.width, canvas.height - 32);
        ctx.fillStyle = "#f1f5f9";
        ctx.font = "900 20px monospace";
        ctx.textAlign = "center";
        ctx.fillText("MARIO RETRO RUN // READY", canvas.width / 2, 110);
        ctx.fillStyle = "#22d3ee";
        ctx.font = "bold 14px monospace";
        ctx.fillText("PRESS [SPACE] OR [↑] TO JUMP", canvas.width / 2, 140);
      } else if (state.isGameOver) {
        ctx.fillStyle = "rgba(11, 18, 32, 0.85)";
        ctx.fillRect(0, 32, canvas.width, canvas.height - 32);
        ctx.fillStyle = "#f43f5e";
        ctx.font = "900 24px monospace";
        ctx.textAlign = "center";
        ctx.fillText("CRITICAL EXCEPTION", canvas.width / 2, 95);
        ctx.fillStyle = "#f1f5f9";
        ctx.font = "bold 14px monospace";
        ctx.fillText(`FINAL SCORE: ${Math.floor(state.score)}`, canvas.width / 2, 125);
        ctx.fillStyle = "#22d3ee";
        ctx.fillText("PRESS [SPACE] TO REBOOT", canvas.width / 2, 155);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [updateHighScore]);

  return (
    <div className="flex flex-col gap-3">
      {/* CRT Display Container */}
      <div
        className="relative w-full rounded-xl overflow-hidden border-2 border-[var(--world-ui-border)] shadow-[inset_0_0_25px_rgba(0,0,0,0.9)] cursor-pointer"
        onClick={() => {
          // Trigger jump/restart on click
          window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
        }}
      >
        <canvas
          ref={canvasRef}
          width={640}
          height={240}
          className="w-full h-auto block select-none bg-[#070c16]"
        />

        {/* Subtle Scanline Overlay */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.22)_50%)] bg-[length:100%_4px] opacity-35" />
      </div>

      {/* Real High Score Bar */}
      <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--world-ui-surface)] border border-[var(--world-ui-border)] text-xs">
        <div className="flex items-center gap-2 text-[var(--world-ui-warning)] font-bold">
          <Trophy className="w-4 h-4" />
          <span>YOUR BEST SCORE: {highScore.toLocaleString()}</span>
        </div>
        <div className="text-[var(--world-ui-muted)]">
          {isPlaying ? `CURRENT: ${currentScore.toLocaleString()}` : isGameOver ? "GAME OVER" : "PRESS SPACE TO PLAY"}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// IN-DEVELOPMENT SCREEN FOR SPACE INVADERS & TETRIS
// =========================================================================

function InDevelopmentGameScreen({ gameId, gameTitle }: { gameId: string; gameTitle: string }) {
  const isTetris = gameId === "tetris-matrix";

  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full rounded-xl p-8 flex flex-col items-center justify-center text-center gap-4 bg-[#070c16] border-2 border-[var(--world-ui-border)] shadow-[inset_0_0_30px_rgba(0,0,0,0.85)] min-h-[240px]">
        {/* Subtle Scanline Overlay */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] opacity-30 rounded-xl" />

        <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-amber-950/60 border border-[var(--world-ui-warning)] text-[var(--world-ui-warning)] shadow-md">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="flex flex-col gap-1 z-10">
          <span className="text-[10px] tracking-widest uppercase font-bold text-[var(--world-ui-warning)]">
            ROM CORE // COMING SOON
          </span>
          <h4 className="text-xl font-heading font-black uppercase text-[var(--world-ui-text)]">
            {gameTitle}
          </h4>
          <p className="text-xs text-[var(--world-ui-muted)] max-w-md mt-1 leading-relaxed">
            {isTetris
              ? "The Tetris Matrix rotation logic and falling tetromino physics are currently in development. Full interactive cabin emulation will go live in the upcoming sector update."
              : "The Space Invaders 2D arcade core is currently in active development. Game sprite pipelines and collision matrices are being calibrated for the upcoming sector expansion."}
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-[var(--world-ui-surface)] border border-[var(--world-ui-border)] text-[11px] text-[var(--world-ui-muted)] z-10">
          STATUS: <span className="text-[var(--world-ui-warning)] font-bold">IN DEVELOPMENT</span> {"//"} NO INVENTED SCORES
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// REAL PROJECT POD SUMMARY DETAILS (From lib/data.ts)
// =========================================================================

interface PodDetailDef {
  organization: string;
  role: string;
  summary: string;
  tags: string[];
  linkText: string;
  linkHref: string;
}

const POD_DETAILS: Record<string, PodDetailDef> = {
  "javelin-anticheat": {
    organization: "Electronic Arts Games India Pvt. Ltd.",
    role: "QA 2 – Anti-Cheat & AdTech Validation Tester",
    summary:
      "Deep technical security analysis on EA's proprietary 'Javelin' anti-cheat system. Executed kernel-level (Ring 0) disruption tests, verified driver integrity, VM detection behavior, and third-party overlay integrations (Discord, Steam, NVIDIA). Validated Steam Depot migration across 16 live AAA titles simultaneously.",
    tags: ["Ring 0 / Kernel", "WinDbg", "Anti-Cheat", "ProcMon", "Steam Depots"],
    linkText: "View EA Experience in Career Dossier",
    linkHref: "/classic/about",
  },
  "playstation-compliance": {
    organization: "Side (Formerly Pole to Win)",
    role: "Senior Test Engineer",
    summary:
      "Directed PlayStation TRC platform compliance sweeps on physical DevKit hardware, filing 200+ certification blockers to secure platform launch approval. Managed age-rating certification checks across ESRB, PEGI, and CERO standards via PMATS, owning testing for major 3D platformers.",
    tags: ["PlayStation DevKit", "TRC Compliance", "PMATS", "JIRA", "Cross-Platform"],
    linkText: "View Platform Certification Details",
    linkHref: "/classic/about",
  },
  "adtech-pipeline": {
    organization: "Electronic Arts Games India Pvt. Ltd.",
    role: "AdTech Network Telemetry Validator",
    summary:
      "Audited real-time mobile ad pipelines (iOS/Android) via Charles Proxy and ADB logcat. Verified GDPR, CCPA, and COPPA data privacy compliance, monitored telemetry beacons, and tracked network payloads across multiple live commercial ad SDKs.",
    tags: ["Charles Proxy", "ADB Logcat", "GDPR / CCPA", "Wireshark", "ironSource"],
    linkText: "View Security & AdTech Experience",
    linkHref: "/classic/about",
  },
};

// =========================================================================
// MAIN INTERACTION OVERLAY MODAL (Locked Fixed Palette, CRT Window)
// =========================================================================

export default function InteractionOverlay({
  target,
  isOpen,
  onClose,
}: InteractionOverlayProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!target || target.type === "sign" || target.type === "kiosk") return null;

  const isCabinet = target.type === "cabinet";
  const isMario = target.id === "mario-run";
  const podData = !isCabinet ? POD_DETAILS[target.id] : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-none font-mono pointer-events-auto backdrop-blur-md bg-black/80"
        >
          {/* Main Modal Card (Using locked palette: #0b1220 at 0.96 opacity, #263349 border) */}
          <motion.div
            initial={{ scale: 0.92, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 0 60px rgba(0, 0, 0, 0.9), 0 0 25px rgba(34, 211, 238, 0.15)",
            }}
            className="relative w-full max-w-2xl rounded-2xl border-2 p-6 flex flex-col gap-5 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b pb-4 border-[var(--world-ui-border,#263349)]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                    isCabinet
                      ? "bg-cyan-950/80 border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]"
                      : "bg-emerald-950/80 border-emerald-500 text-emerald-400"
                  }`}
                >
                  {isCabinet ? <Gamepad2 className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--world-ui-accent,#22d3ee)]">
                    {isCabinet ? "ARCADE SECTOR // RETRO TERMINAL" : "PROJECT POD // SECURITY DOSSIER"}
                  </span>
                  <h3 className="text-lg font-heading tracking-wide uppercase font-black text-[var(--world-ui-text,#f1f5f9)]">
                    {target.name}
                  </h3>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="p-1.5 rounded-lg border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#aab6cb)] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Content */}
            <div className="flex flex-col gap-4 text-xs leading-relaxed">
              {isCabinet ? (
                <>
                  {isMario ? (
                    <InWorldMarioRunner />
                  ) : (
                    <InDevelopmentGameScreen gameId={target.id} gameTitle={target.name} />
                  )}

                  {/* Secondary Text Link to Classic Site (Never main action) */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[var(--world-ui-muted,#aab6cb)]">
                      Controls: <span className="text-[var(--world-ui-accent,#22d3ee)] font-bold">Space / Arrow Keys</span> to jump &amp; play
                    </span>
                    <Link
                      href="/classic#game-terminal"
                      className="text-[11px] text-[var(--world-ui-muted,#aab6cb)] hover:text-[var(--world-ui-accent,#22d3ee)] underline transition-colors"
                    >
                      Open in classic site →
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  {/* Real Project Pod Content */}
                  <p className="text-[var(--world-ui-text,#f1f5f9)] text-xs leading-relaxed">
                    {podData?.summary || "Enterprise security validation and compliance architecture."}
                  </p>

                  <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[11px]">
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted,#aab6cb)]">ORGANIZATION:</span>
                      <span className="font-bold text-[var(--world-ui-text,#f1f5f9)]">
                        {podData?.organization || "Electronic Arts"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted,#aab6cb)]">ENGINEERING ROLE:</span>
                      <span className="font-bold text-[var(--world-ui-accent,#22d3ee)]">
                        {podData?.role || "QA Engineer"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {podData?.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded text-[10px] bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-muted,#aab6cb)] font-bold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {podData && (
                    <div className="flex items-center justify-between pt-2">
                      <Link
                        href={podData.linkHref}
                        className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-[var(--world-ui-bg,#0b1220)] bg-[var(--world-ui-accent,#22d3ee)] hover:brightness-110 transition-all active:scale-95 cursor-pointer shadow-md"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{podData.linkText}</span>
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Status & Escape Hint */}
            <div className="flex items-center justify-between pt-3 border-t border-[var(--world-ui-border,#263349)] text-[10px] text-[var(--world-ui-muted,#aab6cb)]">
              <span>ACTIVE SESSION // SURYA CN 3D</span>
              <span className="px-2 py-0.5 rounded bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-text,#f1f5f9)] font-bold border border-[var(--world-ui-border,#263349)]">
                [ ESC TO CLOSE ]
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
