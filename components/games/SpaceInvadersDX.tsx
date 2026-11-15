"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Trophy, Pause, Play } from "lucide-react";
import { useKonami } from "./useKonami";
import ReflexNetModal from "./ReflexNetModal";
import GameWindow from "./GameWindow";
import { ARCADE_STORAGE_KEYS } from "./arcadeConfig";

interface Alien {
  x: number;
  y: number;
  w: number;
  h: number;
  row: number;
  col: number;
  points: number;
  alive: boolean;
}

interface Bullet {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export default function SpaceInvadersDX({ onClose }: { onClose?: () => void } = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isKonamiOpen, setIsKonamiOpen] = useState(false);

  // Load high score from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(ARCADE_STORAGE_KEYS.invaders);
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val)) setHighScore(val);
      }
    } catch {
      // Ignore
    }
  }, []);

  const saveHighScore = useCallback((newScore: number) => {
    setHighScore((prev) => {
      if (newScore > prev) {
        try {
          localStorage.setItem(ARCADE_STORAGE_KEYS.invaders, String(Math.floor(newScore)));
        } catch {
          // Ignore
        }
        return Math.floor(newScore);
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

  const keysRef = useRef({
    left: false,
    right: false,
    fire: false,
  });

  // Game internal state ref
  const gameRef = useRef({
    player: {
      x: 280,
      y: 315,
      w: 30,
      h: 18,
      speed: 280,
      lives: 3,
      invulnTimer: 0,
    },
    aliens: [] as Alien[],
    alienDir: 1, // 1 = right, -1 = left
    alienStepTimer: 0,
    alienStepInterval: 0.65, // seconds per step, decreases as aliens die
    alienAnimFrame: 0, // 0 or 1
    playerBullets: [] as Bullet[],
    alienBullets: [] as Bullet[],
    particles: [] as Particle[],
    alienDropCooldown: 1.2,
    score: 0,
    wave: 1,
    isPaused: false,
    isGameOver: false,
  });

  // Sync pause state
  useEffect(() => {
    gameRef.current.isPaused = isPaused || isKonamiOpen;
  }, [isPaused, isKonamiOpen]);

  // Window blur auto-pause
  useEffect(() => {
    const handleBlur = () => {
      setIsPaused(true);
      gameRef.current.isPaused = true;
    };
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, []);

  // Create alien armada (4 rows x 8 columns = 32 aliens)
  const initAliens = useCallback((waveNum: number) => {
    const aliens: Alien[] = [];
    const rows = 4;
    const cols = 8;
    const spacingX = 42;
    const spacingY = 28;
    const startX = 60;
    const startY = Math.min(80, 45 + (waveNum - 1) * 6);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let points = 10;
        if (r === 0) points = 30; // Top row Squid
        else if (r === 1 || r === 2) points = 20; // Middle rows Crab
        else points = 10; // Bottom row Octopus

        aliens.push({
          x: startX + c * spacingX,
          y: startY + r * spacingY,
          w: 26,
          h: 18,
          row: r,
          col: c,
          points,
          alive: true,
        });
      }
    }
    return aliens;
  }, []);

  // Restart game
  const restartGame = useCallback(() => {
    const g = gameRef.current;
    g.player = {
      x: 280,
      y: 315,
      w: 30,
      h: 18,
      speed: 280,
      lives: 3,
      invulnTimer: 0,
    };
    g.aliens = initAliens(1);
    g.alienDir = 1;
    g.alienStepTimer = 0;
    g.alienStepInterval = 0.65;
    g.alienAnimFrame = 0;
    g.playerBullets = [];
    g.alienBullets = [];
    g.particles = [];
    g.alienDropCooldown = 1.0;
    g.score = 0;
    g.wave = 1;
    g.isPaused = false;
    g.isGameOver = false;

    setScore(0);
    setLives(3);
    setWave(1);
    setIsGameOver(false);
    setIsPaused(false);
  }, [initAliens]);

  // Initial alien spawn on mount
  useEffect(() => {
    gameRef.current.aliens = initAliens(1);
  }, [initAliens]);

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight" ||
        e.code === "KeyA" ||
        e.code === "KeyD" ||
        e.code === "Space" ||
        e.code === "KeyP"
      ) {
        e.preventDefault();
        e.stopPropagation();
      }

      const g = gameRef.current;
      if (g.isGameOver) {
        if (e.code === "Space" || e.code === "Enter") {
          restartGame();
        }
        return;
      }

      if (e.code === "KeyP") {
        setIsPaused((prev) => !prev);
        return;
      }

      if (g.isPaused || isKonamiOpen) return;

      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        keysRef.current.left = true;
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        keysRef.current.right = true;
      }
      if (e.code === "Space") {
        // Fire player laser (limit 2 concurrent bullets on screen)
        if (g.playerBullets.length < 2) {
          g.playerBullets.push({
            x: g.player.x + g.player.w / 2 - 2,
            y: g.player.y - 6,
            w: 4,
            h: 10,
            vy: -480,
          });
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        keysRef.current.left = false;
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        keysRef.current.right = false;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isKonamiOpen, restartGame]);

  // Main Canvas Render & Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      const g = gameRef.current;

      // -------------------------------------------------------------
      // 1. GAME UPDATE TICK
      // -------------------------------------------------------------
      if (!g.isPaused && !g.isGameOver) {
        // Player Movement
        if (keysRef.current.left) {
          g.player.x = Math.max(16, g.player.x - g.player.speed * dt);
        }
        if (keysRef.current.right) {
          g.player.x = Math.min(canvas.width - g.player.w - 16, g.player.x + g.player.speed * dt);
        }

        if (g.player.invulnTimer > 0) {
          g.player.invulnTimer -= dt;
        }

        // Alien Movement Cadence (Step-based, speeds up as aliens die)
        const aliveAliens = g.aliens.filter((a) => a.alive);
        const aliveRatio = aliveAliens.length / 32;
        g.alienStepInterval = Math.max(0.04, 0.65 * aliveRatio);

        g.alienStepTimer += dt;
        if (g.alienStepTimer >= g.alienStepInterval) {
          g.alienStepTimer = 0;
          g.alienAnimFrame = 1 - g.alienAnimFrame;

          // Check if fleet hits boundary
          let hitEdge = false;
          for (const a of aliveAliens) {
            if (g.alienDir === 1 && a.x + a.w >= canvas.width - 24) {
              hitEdge = true;
              break;
            } else if (g.alienDir === -1 && a.x <= 24) {
              hitEdge = true;
              break;
            }
          }

          if (hitEdge) {
            // Drop row and reverse direction
            g.alienDir *= -1;
            for (const a of aliveAliens) {
              a.y += 14;
              // Check if alien breached player defense line
              if (a.y + a.h >= g.player.y) {
                g.isGameOver = true;
                setIsGameOver(true);
              }
            }
          } else {
            // March horizontally
            const stepDist = 8;
            for (const a of aliveAliens) {
              a.x += g.alienDir * stepDist;
            }
          }
        }

        // Alien Bomb Drops
        g.alienDropCooldown -= dt;
        if (g.alienDropCooldown <= 0 && aliveAliens.length > 0) {
          g.alienDropCooldown = Math.max(0.5, 1.4 - g.wave * 0.15 + Math.random() * 0.6);

          // Find lowest alien in random column
          const randomAlien = aliveAliens[Math.floor(Math.random() * aliveAliens.length)];
          g.alienBullets.push({
            x: randomAlien.x + randomAlien.w / 2 - 1.5,
            y: randomAlien.y + randomAlien.h + 2,
            w: 3,
            h: 8,
            vy: 220 + g.wave * 20,
          });
        }

        // Move Player Bullets
        for (let i = g.playerBullets.length - 1; i >= 0; i--) {
          const b = g.playerBullets[i];
          b.y += b.vy * dt;

          // Check collision with alive aliens
          let bulletRemoved = false;
          for (const a of aliveAliens) {
            if (b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y) {
              a.alive = false;
              g.score += a.points;
              setScore(g.score);
              saveHighScore(g.score);

              // Spawn particles
              for (let p = 0; p < 8; p++) {
                const angle = Math.random() * Math.PI * 2;
                const spd = 50 + Math.random() * 120;
                g.particles.push({
                  x: a.x + a.w / 2,
                  y: a.y + a.h / 2,
                  vx: Math.cos(angle) * spd,
                  vy: Math.sin(angle) * spd,
                  life: 0.35,
                  color: "#22d3ee",
                });
              }

              g.playerBullets.splice(i, 1);
              bulletRemoved = true;
              break;
            }
          }

          if (!bulletRemoved && b.y < 0) {
            g.playerBullets.splice(i, 1);
          }
        }

        // Move Alien Bullets & Check Player Collision
        for (let i = g.alienBullets.length - 1; i >= 0; i--) {
          const ab = g.alienBullets[i];
          ab.y += ab.vy * dt;

          // Hit player
          if (
            g.player.invulnTimer <= 0 &&
            ab.x < g.player.x + g.player.w &&
            ab.x + ab.w > g.player.x &&
            ab.y < g.player.y + g.player.h &&
            ab.y + ab.h > g.player.y
          ) {
            g.player.lives -= 1;
            g.player.invulnTimer = 1.8;
            setLives(g.player.lives);
            g.alienBullets.splice(i, 1);

            // Explosion particles
            for (let p = 0; p < 12; p++) {
              const angle = Math.random() * Math.PI * 2;
              const spd = 60 + Math.random() * 140;
              g.particles.push({
                x: g.player.x + g.player.w / 2,
                y: g.player.y + g.player.h / 2,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                life: 0.45,
                color: "#f43f5e",
              });
            }

            if (g.player.lives <= 0) {
              g.isGameOver = true;
              setIsGameOver(true);
            }
            continue;
          }

          if (ab.y > canvas.height) {
            g.alienBullets.splice(i, 1);
          }
        }

        // Update Particles
        for (let i = g.particles.length - 1; i >= 0; i--) {
          const pt = g.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) {
            g.particles.splice(i, 1);
          }
        }

        // Wave Completion Check
        if (aliveAliens.length === 0) {
          g.wave += 1;
          g.score += 500;
          setScore(g.score);
          setWave(g.wave);
          saveHighScore(g.score);
          g.aliens = initAliens(g.wave);
          g.alienBullets = [];
          g.alienDir = 1;
        }
      }

      // -------------------------------------------------------------
      // 2. CANVAS DRAW
      // -------------------------------------------------------------
      ctx.fillStyle = "#070c16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Distant Stars
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      for (let s = 0; s < 40; s++) {
        const sx = ((s * 97) % canvas.width);
        const sy = ((s * 63 + (time * 12)) % canvas.height);
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Defense Bunker / Line
      ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(16, canvas.height - 24);
      ctx.lineTo(canvas.width - 16, canvas.height - 24);
      ctx.stroke();

      // Draw Aliens
      g.aliens.forEach((a) => {
        if (!a.alive) return;

        let col = "#22d3ee"; // Top row Squid
        if (a.row === 1) col = "#c084fc"; // Crab
        if (a.row === 2) col = "#fbbf24"; // Crab
        if (a.row === 3) col = "#4ade80"; // Octopus

        ctx.fillStyle = col;

        // Retro Pixel Alien Shapes
        if (a.row === 0) {
          // Squid Shape
          ctx.fillRect(a.x + 8, a.y, 10, 4);
          ctx.fillRect(a.x + 4, a.y + 4, 18, 6);
          // Eyes
          ctx.fillStyle = "#070c16";
          ctx.fillRect(a.x + 6, a.y + 6, 3, 3);
          ctx.fillRect(a.x + 17, a.y + 6, 3, 3);
          ctx.fillStyle = col;
          // Tentacles animation
          if (g.alienAnimFrame === 0) {
            ctx.fillRect(a.x + 2, a.y + 10, 4, 6);
            ctx.fillRect(a.x + 10, a.y + 10, 6, 6);
            ctx.fillRect(a.x + 20, a.y + 10, 4, 6);
          } else {
            ctx.fillRect(a.x + 6, a.y + 10, 4, 6);
            ctx.fillRect(a.x + 10, a.y + 10, 6, 6);
            ctx.fillRect(a.x + 16, a.y + 10, 4, 6);
          }
        } else if (a.row === 1 || a.row === 2) {
          // Crab Shape
          ctx.fillRect(a.x + 4, a.y + 2, 18, 8);
          ctx.fillRect(a.x, a.y + 4, 4, 4);
          ctx.fillRect(a.x + 22, a.y + 4, 4, 4);
          // Eyes
          ctx.fillStyle = "#070c16";
          ctx.fillRect(a.x + 7, a.y + 4, 3, 3);
          ctx.fillRect(a.x + 16, a.y + 4, 3, 3);
          ctx.fillStyle = col;
          // Claws animation
          if (g.alienAnimFrame === 0) {
            ctx.fillRect(a.x + 2, a.y + 10, 6, 5);
            ctx.fillRect(a.x + 18, a.y + 10, 6, 5);
          } else {
            ctx.fillRect(a.x, a.y + 10, 4, 5);
            ctx.fillRect(a.x + 22, a.y + 10, 4, 5);
          }
        } else {
          // Octopus Shape
          ctx.fillRect(a.x + 6, a.y, 14, 10);
          ctx.fillRect(a.x + 2, a.y + 4, 22, 6);
          // Eyes
          ctx.fillStyle = "#070c16";
          ctx.fillRect(a.x + 6, a.y + 4, 3, 3);
          ctx.fillRect(a.x + 17, a.y + 4, 3, 3);
          ctx.fillStyle = col;
          // Legs
          if (g.alienAnimFrame === 0) {
            ctx.fillRect(a.x + 2, a.y + 10, 4, 6);
            ctx.fillRect(a.x + 8, a.y + 10, 3, 4);
            ctx.fillRect(a.x + 15, a.y + 10, 3, 4);
            ctx.fillRect(a.x + 20, a.y + 10, 4, 6);
          } else {
            ctx.fillRect(a.x + 5, a.y + 10, 4, 6);
            ctx.fillRect(a.x + 17, a.y + 10, 4, 6);
          }
        }
      });

      // Draw Player Ship (Flash if invulnerable)
      if (g.player.invulnTimer <= 0 || Math.floor(time * 16) % 2 === 0) {
        ctx.fillStyle = "#22d3ee";
        // Cannon barrel
        ctx.fillRect(g.player.x + 13, g.player.y, 4, 6);
        // Mid body
        ctx.fillRect(g.player.x + 8, g.player.y + 6, 14, 5);
        // Base wings
        ctx.fillRect(g.player.x, g.player.y + 11, g.player.w, 7);
        // Engine glow
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(g.player.x + 6, g.player.y + 16, 6, 2);
        ctx.fillRect(g.player.x + 18, g.player.y + 16, 6, 2);
      }

      // Draw Player Lasers
      ctx.fillStyle = "#22d3ee";
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 8;
      g.playerBullets.forEach((b) => {
        ctx.fillRect(b.x, b.y, b.w, b.h);
      });
      ctx.shadowBlur = 0;

      // Draw Alien Bombs
      ctx.fillStyle = "#f43f5e";
      ctx.shadowColor = "#f43f5e";
      ctx.shadowBlur = 6;
      g.alienBullets.forEach((ab) => {
        ctx.fillRect(ab.x, ab.y, ab.w, ab.h);
      });
      ctx.shadowBlur = 0;

      // Draw Particles
      g.particles.forEach((pt) => {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 2.5, 2.5);
      });

      // Top HUD inside canvas
      ctx.fillStyle = "#22d3ee";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`SCORE: ${Math.floor(g.score).toString().padStart(5, "0")}`, 16, 18);

      ctx.fillStyle = "#fbbf24";
      ctx.textAlign = "center";
      ctx.fillText(`WAVE: ${g.wave}`, canvas.width / 2, 18);

      ctx.fillStyle = "#f43f5e";
      ctx.textAlign = "right";
      ctx.fillText(`LIVES: ${"▲ ".repeat(Math.max(0, g.player.lives))}`, canvas.width - 16, 18);

      // Overlays (Paused / Game Over)
      if (g.isPaused && !g.isGameOver && !isKonamiOpen) {
        ctx.fillStyle = "rgba(7, 12, 22, 0.85)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 20px monospace";
        ctx.textAlign = "center";
        ctx.fillText("RADAR PAUSED", canvas.width / 2, canvas.height / 2 - 12);
        ctx.fillStyle = "#22d3ee";
        ctx.font = "12px monospace";
        ctx.fillText("PRESS [P] TO RESUME", canvas.width / 2, canvas.height / 2 + 16);
      } else if (g.isGameOver) {
        ctx.fillStyle = "rgba(7, 12, 22, 0.90)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#f43f5e";
        ctx.font = "900 22px monospace";
        ctx.textAlign = "center";
        ctx.fillText("EARTH DEFENSE COLLAPSED", canvas.width / 2, canvas.height / 2 - 25);

        ctx.fillStyle = "#f1f5f9";
        ctx.font = "bold 13px monospace";
        ctx.fillText(`FINAL SCORE: ${g.score}`, canvas.width / 2, canvas.height / 2 + 6);

        ctx.fillStyle = "#22d3ee";
        ctx.font = "bold 12px monospace";
        ctx.fillText("PRESS [SPACE] TO RESTART", canvas.width / 2, canvas.height / 2 + 36);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [initAliens, isKonamiOpen, saveHighScore]);

  return (
    <>
      <GameWindow
        title="Space Invaders DX"
        subtitle="Arcade Retro Alien Defence"
        aspectRatio={600 / 350}
        onClose={onClose || (() => {})}
        headerRight={
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-warning,#fbbf24)] text-[14px] font-bold font-mono">
              <Trophy className="w-3.5 h-3.5" />
              <span>BEST: {highScore.toLocaleString()}</span>
            </div>
            <div className="hidden md:flex items-center px-2 py-1 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-cyan-400 text-[14px] font-bold font-mono">
              WAVE {wave}
            </div>
            <div className="hidden md:flex items-center px-2 py-1 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-emerald-400 text-[14px] font-bold font-mono">
              LIVES: {lives}
            </div>
          </div>
        }
        controlsHint="[←/→ / A/D] Move • [SPACE] Fire Laser • [P] Pause"
        footerCenter={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              className="flex items-center gap-1.5 min-h-[30px] px-2.5 py-0.5 rounded border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-accent,#22d3ee)] cursor-pointer text-[14px] font-bold font-mono transition-colors"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? "RESUME" : "PAUSE [P]"}</span>
            </button>
            <div className="text-[var(--world-ui-muted,#cbd5e1)] text-[14px] font-mono hidden sm:inline-block">
              {isGameOver ? "DEFENCE COMPROMISED" : `SCORE: ${score.toLocaleString()}`}
            </div>
          </div>
        }
      >
        <canvas
          ref={canvasRef}
          width={600}
          height={350}
          onClick={() => {
            if (isGameOver) restartGame();
          }}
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
