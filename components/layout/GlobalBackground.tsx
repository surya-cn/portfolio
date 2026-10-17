"use client";

import { useEffect, useRef } from "react";


const pacmanGrid = [
  "....11111....",
  "..111111111..",
  ".11111111111.",
  "1111111111111",
  "..11111111111",
  "....111111111",
  "......1111111",
  "....111111111",
  "..11111111111",
  "1111111111111",
  ".11111111111.",
  "..111111111..",
  "....11111...."
];

const ghostGrid = [
  "....11111....",
  "..111111111..",
  ".11111111111.",
  "111....1....1",
  "11......1...1",
  "111....1....1",
  "1111111111111",
  "1111111111111",
  "1111111111111",
  "1111111111111",
  "11.111.111.11",
  "1...1...1...1"
];

const invaderGrid = [
  "..1.....1..",
  "...1...1...",
  "..1111111..",
  ".11.111.11.",
  "11111111111",
  "1.1111111.1",
  "1.1.....1.1",
  "...11.11..."
];

const shipGrid = [
  ".....1.....",
  "....111....",
  "...11111...",
  ".111111111.",
  "11111111111"
];

const contraSpreadGrid = [
  "...............",
  "..1............",
  ".111...........",
  "..1............",
  "...............",
  "......1........",
  ".....111.......",
  "......1....1...",
  "..........111..",
  "......1....1...",
  ".....111.......",
  "......1........",
  "...............",
  "..1............",
  ".111...........",
  "..1............"
];

const tetrisShapes = [
  [
    "1111"
  ],
  [
    "11",
    "11"
  ],
  [
    ".1.",
    "111"
  ],
  [
    "1..",
    "111"
  ],
  [
    "..1",
    "111"
  ],
  [
    ".11",
    "11."
  ],
  [
    "11.",
    ".11"
  ]
];

export default function GlobalBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let pageHeight = document.documentElement.scrollHeight;

    const setSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pageHeight = document.documentElement.scrollHeight;
      canvas.width = width;
      canvas.height = height;
    };
    setSize();
    window.addEventListener("resize", setSize);
    
    // We can also poll pageHeight every few seconds in case content loads dynamically
    const pollInterval = setInterval(() => {
      const newPH = document.documentElement.scrollHeight;
      if (newPH !== pageHeight) {
        pageHeight = newPH;
        initClusters();
      }
    }, 2000);

    const isDark = document.documentElement.classList.contains("dark");
    const baseColor = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.06)";
    const dotColor = isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.03)";

    const cacheSprite = (grid: string[], pixelSize: number, color: string, isTetris = false) => {
      const w = grid[0].length * pixelSize;
      const h = grid.length * pixelSize;
      const offCanvas = document.createElement("canvas");
      offCanvas.width = w;
      offCanvas.height = h;
      const offCtx = offCanvas.getContext("2d");
      if (offCtx) {
        offCtx.fillStyle = color;
        const fillSize = isTetris ? pixelSize - 1 : pixelSize;
        for (let r = 0; r < grid.length; r++) {
          for (let c = 0; c < grid[r].length; c++) {
            if (grid[r][c] === '1') {
              offCtx.fillRect(c * pixelSize, r * pixelSize, fillSize, fillSize);
            }
          }
        }
      }
      return offCanvas;
    };

    const PS = 2; // pixel size scale
    const sprites = {
      pacman: cacheSprite(pacmanGrid, PS, baseColor),
      ghost: cacheSprite(ghostGrid, PS, baseColor),
      invader: cacheSprite(invaderGrid, Math.floor(PS * 1.5), baseColor),
      ship: cacheSprite(shipGrid, Math.floor(PS * 1.5), baseColor),
      spread: cacheSprite(contraSpreadGrid, PS * 1.5, baseColor),
      tetris: tetrisShapes.map(s => cacheSprite(s, 16, baseColor, true)) // strictly 16px per block for tetris
    };

    const FPS = 15;
    const frameDelay = 1000 / FPS;
    let lastTime = Date.now();

    // Classes for Entities
    class TetrisBoard {
      board: number[][];
      activePiece: { r: number, c: number, shapeIdx: number, shape: string[] } | null;
      x: number;
      y: number;
      targetC: number;

      constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
        this.board = Array(20).fill(null).map(() => Array(10).fill(0));
        this.activePiece = null;
        this.targetC = 4;
        this.spawn();
      }

      spawn() {
        const shapeIdx = Math.floor(Math.random() * tetrisShapes.length);
        this.activePiece = { r: 0, c: 4, shapeIdx, shape: tetrisShapes[shapeIdx] };
        this.targetC = Math.floor(Math.random() * 7); // Pick random column target for AI
      }

      rotateShape(shape: string[]) {
        const r = shape.length;
        const c = shape[0].length;
        const newShape: string[] = [];
        for (let i = 0; i < c; i++) {
          let row = '';
          for (let j = r - 1; j >= 0; j--) {
            row += shape[j][i];
          }
          newShape.push(row);
        }
        return newShape;
      }

      collides(testR: number, testC: number) {
        if (!this.activePiece) return false;
        const shape = this.activePiece.shape;
        for (let r = 0; r < shape.length; r++) {
          for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c] === '1') {
              const br = testR + r;
              const bc = testC + c;
              if (br >= 20 || bc < 0 || bc >= 10 || (br >= 0 && this.board[br][bc] === 1)) {
                return true;
              }
            }
          }
        }
        return false;
      }

      update() {
        if (!this.activePiece) return;

        // Random horizontal AI movement
        if (Math.random() < 0.2) {
          const targetDiff = this.targetC - this.activePiece.c;
          if (targetDiff !== 0) {
            const dir = Math.sign(targetDiff);
            if (!this.collides(this.activePiece.r, this.activePiece.c + dir)) {
              this.activePiece.c += dir;
            } else {
              // Pick new target if blocked
              this.targetC = Math.floor(Math.random() * 7);
            }
          }
        }

        // Random rotation AI
        if (Math.random() < 0.05) {
          const oldShape = this.activePiece.shape;
          const rotated = this.rotateShape(oldShape);
          this.activePiece.shape = rotated;
          if (this.collides(this.activePiece.r, this.activePiece.c)) {
            this.activePiece.shape = oldShape; // revert if collision
          }
        }

        // Falling
        if (Math.random() < 0.4) {
          if (this.collides(this.activePiece.r + 1, this.activePiece.c)) {
            // Lock piece
            const shape = this.activePiece.shape;
            for (let r = 0; r < shape.length; r++) {
              for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c] === '1') {
                  const br = this.activePiece.r + r;
                  const bc = this.activePiece.c + c;
                  if (br >= 0 && br < 20 && bc >= 0 && bc < 10) {
                    this.board[br][bc] = 1;
                  }
                }
              }
            }
            this.activePiece = null;

            // Clear rows
            for (let r = 19; r >= 0; r--) {
              if (this.board[r].every(cell => cell === 1)) {
                this.board.splice(r, 1);
                this.board.unshift(Array(10).fill(0));
                r++; // Recheck the same row index which is now the shifted row
              }
            }

            // check top out
            if (this.board[0].some(cell => cell === 1)) {
              this.board = Array(20).fill(null).map(() => Array(10).fill(0));
            }

            this.spawn();
          } else {
            this.activePiece.r += 1;
          }
        }
      }

      render(cx: CanvasRenderingContext2D) {
        cx.save();
        cx.translate(this.x, this.y);
        const TS = 16;

        // Draw locked blocks
        cx.fillStyle = baseColor;
        for (let r = 0; r < 20; r++) {
          for (let c = 0; c < 10; c++) {
            if (this.board[r][c]) {
              cx.fillRect(c * TS, r * TS, TS - 1, TS - 1);
            }
          }
        }

        // Draw active piece
        if (this.activePiece) {
          cx.fillStyle = baseColor;
          const shape = this.activePiece.shape;
          for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
              if (shape[r][c] === '1') {
                cx.fillRect((this.activePiece.c + c) * TS, (this.activePiece.r + r) * TS, TS - 1, TS - 1);
              }
            }
          }
        }

        // Draw bounding box / dotted grid for aesthetic
        cx.strokeStyle = dotColor;
        cx.strokeRect(0, 0, 10 * TS, 20 * TS);
        cx.restore();
      }
    }

    class PacMan {
      x: number;
      y: number;
      vx: number;
      vy: number;
      history: {x:number, y:number}[];
      dots: {x:number, y:number, eaten:boolean}[];
      startX: number;
      startY: number;
      boundsW: number;
      boundsH: number;

      constructor(x: number, y: number, w: number, h: number) {
        this.startX = x;
        this.startY = y;
        this.boundsW = w;
        this.boundsH = h;
        this.x = x + w / 2;
        this.y = y + h / 2;
        this.vx = 4;
        this.vy = 0;
        this.history = [];
        this.dots = [];
        this.generateDots();
      }

      generateDots() {
        this.dots = [];
        for (let ix = this.startX; ix < this.startX + this.boundsW; ix += 30) {
          for (let iy = this.startY; iy < this.startY + this.boundsH; iy += 30) {
            this.dots.push({x: ix, y: iy, eaten: false});
          }
        }
      }

      update() {
        // Save history
        this.history.push({x: this.x, y: this.y});
        if (this.history.length > 20) this.history.shift();

        // Movement
        this.x += this.vx;
        this.y += this.vy;

        // Grid-aligned turns
        if (this.x % 30 < Math.abs(this.vx) && this.y % 30 < Math.abs(this.vy === 0 ? 4 : this.vy)) {
          if (Math.random() < 0.2) {
            if (this.vx !== 0) {
              this.vy = Math.random() < 0.5 ? 4 : -4;
              this.vx = 0;
            } else {
              this.vx = Math.random() < 0.5 ? 4 : -4;
              this.vy = 0;
            }
          }
        }

        // Bounds bounce
        if (this.x < this.startX) { this.x = this.startX; this.vx = 4; this.vy = 0; }
        if (this.x > this.startX + this.boundsW) { this.x = this.startX + this.boundsW; this.vx = -4; this.vy = 0; }
        if (this.y < this.startY) { this.y = this.startY; this.vy = 4; this.vx = 0; }
        if (this.y > this.startY + this.boundsH) { this.y = this.startY + this.boundsH; this.vy = -4; this.vx = 0; }

        // Eat dots
        this.dots.forEach(d => {
          if (!d.eaten && Math.abs(this.x - d.x) < 15 && Math.abs(this.y - d.y) < 15) {
            d.eaten = true;
          }
        });
        
        if (this.dots.every(d => d.eaten)) {
          this.generateDots();
        }
      }

      render(cx: CanvasRenderingContext2D) {
        cx.save();
        
        // Draw dots
        cx.fillStyle = dotColor;
        this.dots.forEach(d => {
          if (!d.eaten) cx.fillRect(d.x, d.y, 4, 4);
        });

        // Draw Pacman
        cx.save();
        cx.translate(this.x, this.y);
        
        // Pacman sprite faces LEFT natively.
        // If moving right (vx > 0), scale(-1, 1). 
        // If moving up/down, we can rotate.
        if (this.vx > 0) {
          cx.scale(-1, 1);
          cx.translate(-26, 0); // width is 13 * 2 = 26
        } else if (this.vy < 0) {
          // up
          cx.rotate(Math.PI / 2);
          cx.translate(0, -26);
        } else if (this.vy > 0) {
          // down
          cx.rotate(-Math.PI / 2);
          cx.translate(-26, 0);
        }

        cx.drawImage(sprites.pacman, 0, 0);
        cx.restore();

        // Draw ghost trailing
        if (this.history.length > 15) {
          const past = this.history[0];
          cx.drawImage(sprites.ghost, past.x, past.y);
        }

        cx.restore();
      }
    }

    class SpaceInvaders {
      x: number;
      y: number;
      w: number;
      h: number;
      fleetX: number;
      fleetY: number;
      fleetDir: number;
      aliens: {r: number, c: number, alive: boolean, w: number, h: number}[];
      shipX: number;
      bullets: {x: number, y: number}[];

      constructor(x: number, y: number, w: number, h: number) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.fleetX = 0;
        this.fleetY = 0;
        this.fleetDir = 1;
        this.shipX = w / 2;
        this.bullets = [];
        this.aliens = [];
        this.resetFleet();
      }

      resetFleet() {
        this.aliens = [];
        const alienW = 11 * Math.floor(PS * 1.5);
        const alienH = 8 * Math.floor(PS * 1.5);
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 5; c++) {
            this.aliens.push({ r, c, alive: true, w: alienW, h: alienH });
          }
        }
        this.fleetX = 0;
        this.fleetY = 0;
        this.bullets = [];
      }

      update() {
        // Fleet movement
        this.fleetX += 3 * this.fleetDir;
        const fleetWidth = 5 * 35; // 5 columns, 35 spacing
        if (this.fleetX > this.w - fleetWidth || this.fleetX < 0) {
          this.fleetDir *= -1;
          this.fleetY += 20;
        }

        // Ship movement
        if (Math.random() < 0.1) this.shipX += (Math.random() > 0.5 ? 25 : -25);
        this.shipX = Math.max(0, Math.min(this.shipX, this.w - 30));

        // Shoot
        if (Math.random() < 0.08) {
          this.bullets.push({ x: this.shipX + 15, y: this.h - 20 });
        }

        // Bullets & True Collision
        for (let i = this.bullets.length - 1; i >= 0; i--) {
          const b = this.bullets[i];
          b.y -= 10;
          let hit = false;
          
          for (const a of this.aliens) {
            if (a.alive) {
              const ax = this.fleetX + a.c * 35;
              const ay = this.fleetY + a.r * 35;
              // AABB collision
              if (b.x > ax && b.x < ax + a.w && b.y > ay && b.y < ay + a.h) {
                a.alive = false;
                hit = true;
                break;
              }
            }
          }

          if (hit || b.y < 0) {
            this.bullets.splice(i, 1);
          }
        }

        if (this.aliens.every(a => !a.alive) || this.fleetY > this.h - 60) {
          this.resetFleet();
        }
      }

      render(cx: CanvasRenderingContext2D) {
        cx.save();
        cx.translate(this.x, this.y);
        
        // Aliens
        this.aliens.forEach(a => {
          if (a.alive) {
            cx.drawImage(sprites.invader, this.fleetX + a.c * 35, this.fleetY + a.r * 35);
          }
        });

        // Ship
        cx.drawImage(sprites.ship, this.shipX, this.h - 20);

        // Bullets
        cx.fillStyle = baseColor;
        this.bullets.forEach(b => {
          cx.fillRect(b.x, b.y, 4, 10);
        });

        cx.restore();
      }
    }

    let clusters: { pac: PacMan, inv: SpaceInvaders, tet: TetrisBoard }[] = [];
    
    const initClusters = () => {
      clusters = [];
      const count = Math.max(1, Math.ceil(pageHeight / 800));
      const margin25 = width * 0.25;

      for (let i = 0; i < count; i++) {
        const yOffset = i * 800;
        
        // Alternate margins per cluster
        const isLeftPac = i % 2 === 0;
        
        const pacX = isLeftPac ? 20 : width - margin25 + 20;
        const invX = isLeftPac ? 20 : width - margin25 + 20;
        
        const tetX = isLeftPac ? width - margin25 + 40 : 40;
        
        clusters.push({
          pac: new PacMan(pacX, yOffset + 400, margin25 - 40, 300),
          inv: new SpaceInvaders(invX, yOffset + 20, margin25 - 40, 350),
          tet: new TetrisBoard(tetX, yOffset + 50)
        });
      }
    };
    initClusters();

    let animationFrameId: number | null = null;
    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

    const renderFrame = (updatePhysics = true) => {
      ctx.clearRect(0, 0, width, height);
      const sy = window.scrollY;

      ctx.save();
      ctx.translate(0, -sy);

      clusters.forEach(c => {
        if (updatePhysics) {
          c.pac.update();
          c.inv.update();
          c.tet.update();
        }

        c.pac.render(ctx);
        c.inv.render(ctx);
        c.tet.render(ctx);
      });

      ctx.restore();
    };

    const startLoop = () => {
      if (animationFrameId !== null || motionMedia.matches || document.hidden) return;

      const render = () => {
        animationFrameId = requestAnimationFrame(render);
        const now = Date.now();
        const dt = now - lastTime;
        if (dt < frameDelay) return;
        lastTime = now - (dt % frameDelay);

        renderFrame(true);
      };

      animationFrameId = requestAnimationFrame(render);
    };

    const stopLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    if (motionMedia.matches) {
      // Under reduced motion: render one static snapshot and do not loop
      renderFrame(false);
    } else {
      startLoop();
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (!motionMedia.matches) {
        lastTime = Date.now();
        startLoop();
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        stopLoop();
        renderFrame(false);
      } else {
        startLoop();
      }
    };

    // Keep static frame updated if user scrolls under reduced motion
    const handleScrollStatic = () => {
      if (motionMedia.matches) {
        renderFrame(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionMedia.addEventListener?.("change", handleMotionChange);
    window.addEventListener("scroll", handleScrollStatic, { passive: true });

    return () => {
      window.removeEventListener("resize", setSize);
      window.removeEventListener("scroll", handleScrollStatic);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionMedia.removeEventListener?.("change", handleMotionChange);
      clearInterval(pollInterval);
      stopLoop();
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[-1]" style={{ display: "block" }} />;
}
