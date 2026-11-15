"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MonitorX } from "lucide-react";
import ScrambleText from "@/components/ui/ScrambleText";

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  speedModifier?: number;
}

export default function MarioGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reqRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  
  const [showToast, setShowToast] = useState(false);
  const toastTriggered = useRef(false);

  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  const [gameStatus, setGameStatus] = useState<'IDLE' | 'PLAYING' | 'GAMEOVER'>('IDLE');
  const [easterEggStage, setEasterEggStage] = useState<'idle' | 'violation' | 'promo'>('idle');

  useEffect(() => {
    const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];
    let konamiIndex = 0;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
          setEasterEggStage('violation');
          konamiIndex = 0;
          const gameElement = document.getElementById('game-terminal');
          if (gameElement) {
            gameElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      } else {
        konamiIndex = 0;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (easterEggStage === 'violation') {
      const timer = setTimeout(() => {
        setEasterEggStage('promo');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [easterEggStage]);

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
    nextSpawnAt: 1000,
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
    if (!canvas) {
      console.log("Canvas Ref not found yet...");
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      console.log("Failed to get 2d context!");
      return;
    }
    console.log("Canvas Context Initialization Successful:", ctx);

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
        nextSpawnAt: 1000,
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
      // Ignore key events if the user is typing in an input field (like the Terminal)
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const state = stateRef.current;
      const isFocused = document.activeElement === canvasRef.current;
      
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      // Only capture input if canvas is focused or game is actively playing
      if (!isFocused && !state.isPlaying) return;

      if (e.code === "Space") {
        if (!state.isPlaying && !state.isGameOver) {
          state.isPlaying = true;
          setGameStatus('PLAYING');
          return;
        }
        if (state.isGameOver) {
          resetGame();
          return;
        }
      }

      if (e.code === "Space" || e.code === "ArrowUp") {
        if (state.isPlaying && playerRef.current.isGrounded && !state.isGameOver) {
          playerRef.current.vy = jumpForce;
          playerRef.current.isGrounded = false;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const update = (dt: number) => {
      const state = stateRef.current;
      if (!state.isPlaying || state.isGameOver) return;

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
      if (state.activeTime * 1000 >= state.nextSpawnAt) {
        const baseSpeed = state.speed;
        const randomSpeed = baseSpeed + (Math.random() * 2.5);
        const baseSpawnInterval = Math.max(600, 1500 - (state.speed / 2));
        const nextSpawnDelay = baseSpawnInterval + (Math.random() * 1200 - 600);
        
        obstaclesRef.current.push({
          x: canvas.width,
          y: groundY - 30,
          w: 30,
          h: 30,
          speedModifier: randomSpeed - baseSpeed
        });
        
        state.nextSpawnAt = state.activeTime * 1000 + nextSpawnDelay;
      }

      // Move & Cleanup Obstacles
      obstaclesRef.current.forEach(obs => {
        obs.x -= (state.speed + (obs.speedModifier || 0)) * dt;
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
      if (!lastTimeRef.current) {
        console.log("Rendering first frame...");
        lastTimeRef.current = time;
      }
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
  }, [isDesktop]);

  // Click handler for mobile/mouse jumps
  const handleCanvasClick = () => {
    setTimeout(() => canvasRef.current?.focus(), 10);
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

    if (playerRef.current.isGrounded && !state.isGameOver) {
      playerRef.current.vy = -800; // jumpForce
      playerRef.current.isGrounded = false;
    }
  };

  return (
    <section id="game-terminal" className="relative w-full py-24 flex flex-col items-center justify-center bg-[var(--bg-primary)] border-t border-[var(--border)]">
      <div className="w-full max-w-5xl mx-auto px-6 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="text-[var(--accent-purple)] font-mono text-sm uppercase tracking-widest">
            <ScrambleText text="// GAME.exe" />
          </div>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-[var(--text-primary)]">
            . INFINITE_RUNNER SIMULATOR
          </h2>
        </div>

        <div className="relative w-full overflow-hidden bg-[var(--bg-primary)] border-4 border-[var(--border)] shadow-pixel">
          
          {/* Konami Hint Toast */}
          <AnimatePresence>
            {showToast && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="absolute top-12 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-black border border-[var(--accent-amber)] rounded text-[var(--accent-amber)] font-mono text-[14px] uppercase tracking-widest shadow-[0_0_15px_var(--accent-amber)] pointer-events-none whitespace-nowrap"
              >
                SYSTEM OVERRIDE HINT: ↑↑↓↓←→←→
              </motion.div>
            )}
            
            {easterEggStage === 'violation' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 bg-red-900/90 backdrop-blur-sm flex flex-col items-center justify-center border-4 border-red-500"
              >
                <div className="w-24 h-24 mb-6 bg-black flex items-center justify-center border-4 border-red-500 shadow-pixel animate-pulse">
                  <span className="text-red-500 font-bold text-4xl">!</span>
                </div>
                <h3 className="text-white font-heading text-3xl font-bold mb-2 uppercase tracking-widest glitch-active" data-text="ANTI-CHEAT VIOLATION">ANTI-CHEAT VIOLATION</h3>
                <p className="text-red-200 font-mono text-center max-w-md glitch-active" data-text="UNAUTHORIZED KERNEL ACCESS DETECTED. CODE INJECTION BLOCKED.">
                  UNAUTHORIZED KERNEL ACCESS DETECTED.<br/>
                  CODE INJECTION BLOCKED.
                </p>
                <div className="mt-8 px-6 py-2 bg-black border border-red-500 text-red-500 font-mono text-sm glitch-active" data-text="ERROR_CODE: 0x0000EA04">
                  ERROR_CODE: 0x0000EA04
                </div>
              </motion.div>
            )}

            {easterEggStage === 'promo' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 p-6 text-center backdrop-blur-md"
              >
                <div className="relative max-w-lg w-full bg-[var(--bg-secondary)] border-4 border-[var(--border)] p-8 text-center shadow-pixel overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
                  
                  <button 
                    onClick={() => setEasterEggStage('idle')}
                    className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-red-400 font-mono transition-colors text-sm p-1.5 border-2 border-transparent hover:border-red-400 shadow-none hover:shadow-pixel"
                  >
                    X
                  </button>

                  <div className="text-[14px] font-mono tracking-widest text-emerald-400 uppercase mb-3 animate-pulse">
                    {`// SYSTEM_UNLOCK: SUCCESS`}
                  </div>
                  
                  <h3 className="text-xl font-bold text-zinc-100 font-mono mb-4">
                    You&apos;ve Discovered an Easter Egg!
                  </h3>
                  
                  <p className="text-[15px] text-[var(--text-secondary)] leading-relaxed font-sans bg-[var(--bg-primary)] border-4 border-[var(--border)] p-4 mb-6 shadow-[4px_4px_0_0_rgba(0,0,0,0.5)]">
                    Check out my new project <span className="text-cyan-400 font-semibold font-mono">&quot;ReflexNet&quot;</span> — An AI aim trainer that analyzes your gameplay and suggests in-game sensitivity.
                  </p>

                  <a 
                    href="https://reflexnet.thelazygeniusxd.com/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center w-full py-3.5 px-6 font-mono font-bold text-[14px] text-[var(--bg-primary)] dark:text-[#0a0612] bg-[var(--accent-yellow)] border-4 border-[var(--border)] shadow-pixel transition-all duration-300 transform hover:-translate-y-1 hover:shadow-pixel-hover group"
                  >
                    TAKE ME THERE
                    <span className="ml-2 transform group-hover:translate-x-1 transition-transform duration-200">→</span>
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Title Bar */}
          <div className="w-full h-8 bg-[var(--bg-secondary)] border-b border-[var(--border)] flex items-center px-4">
            <span className="text-[14px] text-[var(--text-secondary)] font-mono">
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

            </div>
          )}
        </div>
        
        {/* Controls Info */}
        {isDesktop === true && (
          <div className="flex justify-between items-center px-4">
            <p className="text-[var(--text-secondary)] font-mono text-[14px]">
              [SPACE] / [TAP] to jump over incoming bugs
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
