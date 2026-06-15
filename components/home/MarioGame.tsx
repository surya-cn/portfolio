"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MonitorX } from "lucide-react";
import { useKonamiCode } from "@/hooks/useKonamiCode";
import ScrambleText from "@/components/ui/ScrambleText";

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
}

export default function MarioGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reqRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  
  const { isKonamiActive } = useKonamiCode();
  
  const [showToast, setShowToast] = useState(false);
  const toastTriggered = useRef(false);

  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  const [gameStatus, setGameStatus] = useState<'IDLE' | 'PLAYING' | 'GAMEOVER'>('IDLE');

  useEffect(() => {
    const checkDevice = () => {
      setIsDesktop(window.innerWidth >= 1024 && navigator.maxTouchPoints === 0);
    };
    checkDevice();
    window.addEventListener("resize", checkDevice);
    return () => window.removeEventListener("resize", checkDevice);
  }, []);

  const stateRef = useRef({
    isPlaying: false,
    isGameOver: false,
    score: 0,
    speed: 300, // initial speed pixels/sec
    activeTime: 0,
  });

  const playerRef = useRef({
    x: 50,
    y: 0,
    w: 30,
    h: 40,
    vy: 0,
    isGrounded: false
  });

  const obstaclesRef = useRef<Obstacle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const gravity = 2500;
    const jumpForce = -800;
    const groundY = 250;

    // Reset game state
    const resetGame = () => {
      stateRef.current = {
        isPlaying: true,
        isGameOver: false,
        score: 0,
        speed: 300,
        activeTime: 0,
      };
      setGameStatus('PLAYING');
      playerRef.current.y = groundY - playerRef.current.h;
      playerRef.current.vy = 0;
      obstaclesRef.current = [];
      
      // Reset toast if they replay
      setShowToast(false);
      toastTriggered.current = false;
    };

    playerRef.current.y = groundY - playerRef.current.h;

    const handleKeyDown = (e: KeyboardEvent) => {
      const state = stateRef.current;
      const isFocused = document.activeElement === canvasRef.current;
      
      // Only capture input if canvas is focused or game is actively playing
      if (!isFocused && !state.isPlaying) return;

      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault(); // STRICT FIX: prevent browser scroll

        if (!state.isPlaying && !state.isGameOver) {
          state.isPlaying = true;
          setGameStatus('PLAYING');
          return;
        }
        if (state.isGameOver) {
          resetGame();
          return;
        }

        if (playerRef.current.isGrounded && !state.isGameOver && !isKonamiActive) {
          playerRef.current.vy = jumpForce;
          playerRef.current.isGrounded = false;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const update = (dt: number) => {
      const state = stateRef.current;
      if (!state.isPlaying || state.isGameOver || isKonamiActive) return;

      const p = playerRef.current;

      // Accelerate speed and track time
      state.activeTime += dt;
      state.speed += dt * 5; // gradually increase speed
      state.score += dt * 10;

      // Toast Logic (15 seconds)
      if (state.activeTime >= 15 && !toastTriggered.current) {
        toastTriggered.current = true;
        setShowToast(true);
        setTimeout(() => setShowToast(false), 5000); // hide after 5s
      }

      // Player Physics
      p.vy += gravity * dt;
      p.y += p.vy * dt;

      if (p.y >= groundY - p.h) {
        p.y = groundY - p.h;
        p.vy = 0;
        p.isGrounded = true;
      }

      // Spawn Obstacles
      if (Math.random() < 0.01 + (state.speed / 10000)) {
        const lastObstacle = obstaclesRef.current[obstaclesRef.current.length - 1];
        if (!lastObstacle || canvas.width - lastObstacle.x > 250) {
          obstaclesRef.current.push({
            x: canvas.width,
            y: groundY - 30,
            w: 30,
            h: 30
          });
        }
      }

      // Move & Cleanup Obstacles
      obstaclesRef.current.forEach(obs => {
        obs.x -= state.speed * dt;
      });
      obstaclesRef.current = obstaclesRef.current.filter(obs => obs.x + obs.w > 0);

      // Collision Detection (AABB)
      const hitTolerance = 4; // make hitbox slightly forgiving
      obstaclesRef.current.forEach(obs => {
        if (
          p.x + hitTolerance < obs.x + obs.w &&
          p.x + p.w - hitTolerance > obs.x &&
          p.y + hitTolerance < obs.y + obs.h &&
          p.y + p.h - hitTolerance > obs.y
        ) {
          if (!state.isGameOver) {
            state.isGameOver = true;
            setGameStatus('GAMEOVER');
          }
        }
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const state = stateRef.current;

      // Draw Ground
      ctx.fillStyle = "#0a0a12";
      ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
      ctx.strokeStyle = "#00ffcc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(canvas.width, groundY);
      ctx.stroke();

      // Draw Grid on Ground (moving with speed)
      ctx.fillStyle = "rgba(0, 255, 204, 0.1)";
      const offset = (state.activeTime * state.speed) % 40;
      for (let i = 0; i < canvas.width + 40; i += 40) {
        ctx.fillRect(i - offset, groundY, 1, canvas.height - groundY);
      }

      // Draw Obstacles (Bugs)
      obstaclesRef.current.forEach(obs => {
        ctx.fillStyle = "#ff3366";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        
        // Glitchy legs
        ctx.fillStyle = "#000";
        ctx.fillRect(obs.x - 2, obs.y + 8, 4, 2);
        ctx.fillRect(obs.x + obs.w - 2, obs.y + 8, 4, 2);
        
        // Eyes
        ctx.fillStyle = "#fff";
        ctx.fillRect(obs.x + 4, obs.y + 4, 4, 4);
      });

      // Draw Player (Cyberpunk QA Bot)
      const p = playerRef.current;
      ctx.fillStyle = "#00ff88"; // neon green body
      ctx.fillRect(p.x, p.y, p.w, p.h);
      
      // Visor
      ctx.fillStyle = "#050508"; 
      ctx.fillRect(p.x + 12, p.y + 4, 14, 8);
      // Eye glow
      ctx.fillStyle = "#ffaa00"; 
      ctx.fillRect(p.x + 14, p.y + 6, 4, 4);

      // HUD
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillRect(0, 0, canvas.width, 40);
      ctx.fillStyle = "#00ffcc";
      ctx.font = "14px 'JetBrains Mono', monospace";
      ctx.fillText(`SCORE: ${Math.floor(state.score).toString().padStart(6, '0')}`, 20, 25);
      ctx.fillText(`SPEED: ${Math.floor(state.speed)}`, 150, 25);

      if (state.isGameOver) {
        ctx.fillStyle = "rgba(0,0,0,0.8)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ff3366";
        ctx.font = "30px 'Space Grotesk', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("CRITICAL EXCEPTION", canvas.width / 2, canvas.height / 2 - 20);
        ctx.fillStyle = "#ffaa00";
        ctx.font = "16px 'Space Grotesk', sans-serif";
        ctx.fillText("PRESS SPACE TO REBOOT", canvas.width / 2, canvas.height / 2 + 20);
        ctx.textAlign = "left"; // reset
      }
    };

    const loop = (time: number) => {
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = time;
      
      update(dt);
      draw();
      
      reqRef.current = requestAnimationFrame(loop);
    };

    reqRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(reqRef.current);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isKonamiActive]);

  // Click handler for mobile/mouse jumps
  const handleCanvasClick = () => {
    canvasRef.current?.focus();
    const state = stateRef.current;
    if (!state.isPlaying && !state.isGameOver) {
      state.isPlaying = true;
      setGameStatus('PLAYING');
      return;
    }
    if (state.isGameOver) {
      // Force reset from click
      state.isPlaying = true;
      state.isGameOver = false;
      state.score = 0;
      state.speed = 300;
      state.activeTime = 0;
      setGameStatus('PLAYING');
      playerRef.current.y = 250 - playerRef.current.h;
      playerRef.current.vy = 0;
      obstaclesRef.current = [];
      setShowToast(false);
      toastTriggered.current = false;
      return;
    }

    if (playerRef.current.isGrounded && !state.isGameOver && !isKonamiActive) {
      playerRef.current.vy = -800; // jumpForce
      playerRef.current.isGrounded = false;
    }
  };

  return (
    <section id="game" className="relative w-full py-24 flex flex-col items-center justify-center bg-[var(--bg-primary)] border-t border-[var(--border)]">
      <div className="w-full max-w-5xl mx-auto px-6 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="text-[var(--accent-purple)] font-mono text-sm uppercase tracking-widest">
            <ScrambleText text="// QA_INFINITE_RUNNER.exe" />
          </div>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-[var(--text-primary)]">
            QA Sandbox Simulator
          </h2>
        </div>

        <div className="relative w-full overflow-hidden rounded-xl neon-border bg-black shadow-[0_0_30px_rgba(0,255,204,0.1)]">
          
          {/* Konami Hint Toast */}
          <AnimatePresence>
            {showToast && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="absolute top-12 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-black border border-[var(--accent-amber)] rounded text-[var(--accent-amber)] font-mono text-xs uppercase tracking-widest shadow-[0_0_15px_var(--accent-amber)] pointer-events-none whitespace-nowrap"
              >
                SYSTEM OVERRIDE HINT: ↑↑↓↓←→←→BA
              </motion.div>
            )}
          </AnimatePresence>

          {/* Title Bar */}
          <div className="w-full h-8 bg-[var(--bg-secondary)] border-b border-[var(--border)] flex items-center px-4">
            <span className="text-[10px] text-[var(--text-secondary)] font-mono">
              Terminal // ENDLESS_RUN.exe
            </span>
          </div>

          {isDesktop === null ? (
            <div className="relative w-full aspect-video md:aspect-[21/9] bg-[#050508] animate-pulse" />
          ) : isDesktop === false ? (
            <div className="relative w-full aspect-video md:aspect-[21/9] bg-[#050508] flex flex-col items-center justify-center p-6 text-center border-t border-[var(--border)]">
              <MonitorX size={48} className="text-[var(--accent-red)] mb-4" />
              <h3 className="text-[var(--accent-red)] font-mono font-bold text-lg mb-2">
                {`// SYSTEM_WARNING: INCOMPATIBLE_HARDWARE`}
              </h3>
              <p className="text-[var(--text-secondary)] font-sans max-w-md">
                This QA Sandbox requires a full desktop environment and physical keyboard interface. Please access this terminal from a PC browser for the full interactive experience.
              </p>
            </div>
          ) : (
            <div className="relative w-full aspect-video md:aspect-[21/9] bg-[#050508]" onClick={handleCanvasClick}>
              {gameStatus === 'IDLE' && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
                  <button
                    onClick={handleCanvasClick}
                    className="px-8 py-4 bg-[var(--bg-card)] border border-[var(--accent-cyan)] text-[var(--accent-cyan)] font-mono font-bold uppercase hover:bg-[var(--accent-cyan)] hover:text-black transition-all shadow-[0_0_15px_var(--border-glow)]"
                  >
                    START GAME
                  </button>
                </div>
              )}
              <canvas 
                ref={canvasRef} 
                tabIndex={0}
                width={800} 
                height={300}
                className="w-full h-full object-contain outline-none focus:ring-2 focus:ring-[var(--accent-cyan)] focus:ring-inset cursor-pointer"
              />

              {/* Anti-Cheat Overlay via Konami */}
              <AnimatePresence>
                {isKonamiActive && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-50 bg-red-900/90 backdrop-blur-sm flex flex-col items-center justify-center border-4 border-red-500"
                  >
                    <div className="w-24 h-24 mb-6 rounded-full bg-black flex items-center justify-center border-2 border-red-500 animate-pulse">
                      <span className="text-red-500 font-bold text-4xl">!</span>
                    </div>
                    <h3 className="text-white font-heading text-3xl font-bold mb-2 uppercase tracking-widest">Anti-Cheat Violation</h3>
                    <p className="text-red-200 font-mono text-center max-w-md">
                      UNAUTHORIZED KERNEL ACCESS DETECTED.<br/>
                      CODE INJECTION BLOCKED.
                    </p>
                    <div className="mt-8 px-6 py-2 bg-black border border-red-500 text-red-500 font-mono text-sm">
                      ERROR_CODE: 0x0000EA04
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
        
        {/* Controls Info */}
        {isDesktop === true && (
          <div className="flex justify-between items-center px-4">
            <p className="text-[var(--text-secondary)] font-mono text-xs">
              [SPACE] / [TAP] to jump over incoming bugs
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
