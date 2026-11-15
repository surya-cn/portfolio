"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Trophy, Pause, Play } from "lucide-react";
import { useKonami } from "./useKonami";
import ReflexNetModal from "./ReflexNetModal";
import GameWindow from "./GameWindow";
import { ARCADE_STORAGE_KEYS } from "./arcadeConfig";

export default function MarioRunner({ onClose }: { onClose?: () => void } = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [highScore, setHighScore] = useState<number>(0);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isKonamiOpen, setIsKonamiOpen] = useState<boolean>(false);

  // Load high score from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(ARCADE_STORAGE_KEYS.mario);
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
          localStorage.setItem(ARCADE_STORAGE_KEYS.mario, String(Math.floor(score)));
        } catch {
          // Ignore
        }
        return Math.floor(score);
      }
      return prev;
    });
  }, []);

  // Shared Konami easter egg hook
  useKonami({
    onSuccess: () => {
      setIsPaused(true);
      setIsKonamiOpen(true);
    },
    enabled: !isGameOver,
  });

  // Window blur auto-pause
  useEffect(() => {
    const handleBlur = () => {
      setIsPaused(true);
    };
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, []);

  const stateRef = useRef({
    isPlaying: false,
    isGameOver: false,
    isPaused: false,
    score: 0,
    speed: 300,
    activeTime: 0,
    nextSpawn: 1.2,
  });

  const playerRef = useRef({
    x: 45,
    y: 195 - 40,
    w: 28,
    h: 40,
    vy: 0,
    isGrounded: true,
  });

  interface Obstacle {
    x: number;
    y: number;
    w: number;
    h: number;
    speedMod: number;
  }
  const obstaclesRef = useRef<Obstacle[]>([]);

  // Sync pause state
  useEffect(() => {
    stateRef.current.isPaused = isPaused || isKonamiOpen;
  }, [isPaused, isKonamiOpen]);

  const resetGame = useCallback(() => {
    const groundY = 195;
    stateRef.current.isPlaying = true;
    stateRef.current.isGameOver = false;
    stateRef.current.isPaused = false;
    stateRef.current.score = 0;
    stateRef.current.speed = 300;
    stateRef.current.activeTime = 0;
    stateRef.current.nextSpawn = 1.0;
    playerRef.current.y = groundY - playerRef.current.h;
    playerRef.current.vy = 0;
    playerRef.current.isGrounded = true;
    obstaclesRef.current.length = 0;
    setIsGameOver(false);
    setIsPlaying(true);
    setIsPaused(false);
    setCurrentScore(0);
  }, []);

  const jump = useCallback(() => {
    const jumpForce = -720;
    const state = stateRef.current;
    const player = playerRef.current;

    if (!state.isPlaying && !state.isGameOver) {
      state.isPlaying = true;
      setIsPlaying(true);
    } else if (state.isGameOver) {
      resetGame();
    } else if (player.isGrounded && !state.isPaused) {
      player.vy = jumpForce;
      player.isGrounded = false;
    }
  }, [resetGame]);

  // Key event listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "Space" ||
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight" ||
        e.code === "KeyP"
      ) {
        e.preventDefault();
        e.stopPropagation();
      }

      if (e.code === "KeyP") {
        if (stateRef.current.isPlaying && !stateRef.current.isGameOver) {
          setIsPaused((prev) => !prev);
        }
        return;
      }

      if (e.code === "Space" || e.code === "ArrowUp") {
        jump();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [jump]);

  // Main Canvas Render & Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    const groundY = 195;
    const gravity = 2200;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const state = stateRef.current;
      const player = playerRef.current;
      const obstacles = obstaclesRef.current;

      if (state.isPlaying && !state.isGameOver && !state.isPaused) {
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

      // Start / Paused / Game Over message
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
      } else if (state.isPaused && !state.isGameOver && !isKonamiOpen) {
        ctx.fillStyle = "rgba(11, 18, 32, 0.85)";
        ctx.fillRect(0, 32, canvas.width, canvas.height - 32);
        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 20px monospace";
        ctx.textAlign = "center";
        ctx.fillText("SIMULATION PAUSED", canvas.width / 2, 110);
        ctx.fillStyle = "#22d3ee";
        ctx.font = "12px monospace";
        ctx.fillText("PRESS [P] TO RESUME", canvas.width / 2, 140);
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
    };
  }, [updateHighScore, isKonamiOpen]);

  return (
    <>
      <GameWindow
        title="Mario Retro Run"
        subtitle="Classic 8-Bit Jump & Run Platformer"
        aspectRatio={640 / 240}
        onClose={onClose || (() => {})}
        headerRight={
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-warning,#fbbf24)] text-[14px] font-bold font-mono">
              <Trophy className="w-3.5 h-3.5" />
              <span>BEST: {highScore.toLocaleString()}</span>
            </div>
          </div>
        }
        controlsHint="[SPACE / ↑] Jump / Start • [P] Pause"
        footerCenter={
          <div className="flex items-center gap-2.5">
            {isPlaying && !isGameOver && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPaused((prev) => !prev);
                }}
                className="flex items-center gap-1.5 min-h-[30px] px-2.5 py-0.5 rounded border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-accent,#22d3ee)] cursor-pointer text-[14px] font-bold font-mono transition-colors"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? "RESUME" : "PAUSE [P]"}</span>
              </button>
            )}
            <div className="text-[var(--world-ui-muted,#cbd5e1)] text-[14px] font-mono hidden sm:inline-block">
              {isPlaying
                ? isPaused
                  ? "PAUSED"
                  : `CURRENT: ${currentScore.toLocaleString()}`
                : isGameOver
                ? "GAME OVER"
                : "PRESS SPACE TO PLAY"}
            </div>
          </div>
        }
      >
        <canvas
          ref={canvasRef}
          width={640}
          height={240}
          onClick={() => jump()}
          className="w-full h-full block select-none bg-[#070c16] cursor-pointer"
          style={{ imageRendering: "pixelated" }}
        />
      </GameWindow>

      {/* ReflexNet Easter Egg Modal */}
      <ReflexNetModal
        isOpen={isKonamiOpen}
        onClose={() => {
          setIsKonamiOpen(false);
          setIsPaused(false);
        }}
      />
    </>
  );
}
