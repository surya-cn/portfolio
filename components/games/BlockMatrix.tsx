"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Trophy, Pause, Play } from "lucide-react";
import { useKonami } from "./useKonami";
import ReflexNetModal from "./ReflexNetModal";
import GameWindow from "./GameWindow";
import { ARCADE_STORAGE_KEYS } from "./arcadeConfig";

// =========================================================================
// TETROMINO DEFINITIONS & 10x20 MATRIX LOGIC
// =========================================================================

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 16; // Canvas board height = 20 * 16 = 320px, board width = 10 * 16 = 160px

type TetrominoType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

interface PieceShape {
  type: TetrominoType;
  color: string;
  ghostColor: string;
  matrix: number[][];
}

const PIECES: Record<TetrominoType, PieceShape> = {
  I: {
    type: "I",
    color: "#22d3ee", // Cyan
    ghostColor: "rgba(34, 211, 238, 0.28)",
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  },
  O: {
    type: "O",
    color: "#fbbf24", // Yellow
    ghostColor: "rgba(251, 191, 36, 0.28)",
    matrix: [
      [1, 1],
      [1, 1],
    ],
  },
  T: {
    type: "T",
    color: "#c084fc", // Purple
    ghostColor: "rgba(192, 132, 252, 0.28)",
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  S: {
    type: "S",
    color: "#4ade80", // Green
    ghostColor: "rgba(74, 222, 128, 0.28)",
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
  },
  Z: {
    type: "Z",
    color: "#f87171", // Red
    ghostColor: "rgba(248, 113, 113, 0.28)",
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
  },
  J: {
    type: "J",
    color: "#60a5fa", // Blue
    ghostColor: "rgba(96, 165, 250, 0.28)",
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  L: {
    type: "L",
    color: "#fb923c", // Orange
    ghostColor: "rgba(251, 146, 60, 0.28)",
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
};

const PIECE_TYPES: TetrominoType[] = ["I", "O", "T", "S", "Z", "J", "L"];

function getRandomPiece(): PieceShape {
  const t = PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
  return PIECES[t];
}

function rotateMatrix(mat: number[][]): number[][] {
  const n = mat.length;
  const res: number[][] = [];
  for (let r = 0; r < n; r++) {
    res[r] = [];
    for (let c = 0; c < n; c++) {
      res[r][c] = mat[n - 1 - c][r];
    }
  }
  return res;
}

export default function BlockMatrix({ onClose }: { onClose?: () => void } = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isKonamiOpen, setIsKonamiOpen] = useState(false);

  // Load high score from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(ARCADE_STORAGE_KEYS.matrix);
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
          localStorage.setItem(ARCADE_STORAGE_KEYS.matrix, String(Math.floor(newScore)));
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

  // Game board ref state (runs inside requestAnimationFrame loop)
  const gameRef = useRef({
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(0 as string | number)),
    curPiece: getRandomPiece(),
    curX: 3,
    curY: 0,
    nextPiece: getRandomPiece(),
    dropCounter: 0,
    dropInterval: 0.8, // seconds
    score: 0,
    lines: 0,
    level: 1,
    isPaused: false,
    isGameOver: false,
    lineClearFlash: [] as number[],
  });

  // Sync pause state to ref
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

  // Reset / restart game
  const restartGame = useCallback(() => {
    gameRef.current = {
      board: Array.from({ length: ROWS }, () => Array(COLS).fill(0 as string | number)),
      curPiece: getRandomPiece(),
      curX: 3,
      curY: 0,
      nextPiece: getRandomPiece(),
      dropCounter: 0,
      dropInterval: 0.8,
      score: 0,
      lines: 0,
      level: 1,
      isPaused: false,
      isGameOver: false,
      lineClearFlash: [],
    };
    setScore(0);
    setLines(0);
    setLevel(1);
    setIsGameOver(false);
    setIsPaused(false);
  }, []);

  // Collision detection
  const checkCollision = useCallback((mat: number[][], offsetX: number, offsetY: number, board: (string | number)[][]) => {
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat[r].length; c++) {
        if (mat[r][c] !== 0) {
          const newX = offsetX + c;
          const newY = offsetY + r;
          if (newX < 0 || newX >= COLS || newY >= ROWS) {
            return true;
          }
          if (newY >= 0 && board[newY][newX] !== 0) {
            return true;
          }
        }
      }
    }
    return false;
  }, []);

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent page scroll or 3D movement
      if (
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight" ||
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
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

      // Move Left
      if (e.code === "ArrowLeft") {
        if (!checkCollision(g.curPiece.matrix, g.curX - 1, g.curY, g.board)) {
          g.curX -= 1;
        }
      }
      // Move Right
      else if (e.code === "ArrowRight") {
        if (!checkCollision(g.curPiece.matrix, g.curX + 1, g.curY, g.board)) {
          g.curX += 1;
        }
      }
      // Rotate with Wall Kicks
      else if (e.code === "ArrowUp") {
        const rotated = rotateMatrix(g.curPiece.matrix);
        // Try standard position
        if (!checkCollision(rotated, g.curX, g.curY, g.board)) {
          g.curPiece.matrix = rotated;
        }
        // Kick right +1
        else if (!checkCollision(rotated, g.curX + 1, g.curY, g.board)) {
          g.curPiece.matrix = rotated;
          g.curX += 1;
        }
        // Kick left -1
        else if (!checkCollision(rotated, g.curX - 1, g.curY, g.board)) {
          g.curPiece.matrix = rotated;
          g.curX -= 1;
        }
        // Kick right +2 (for I piece)
        else if (!checkCollision(rotated, g.curX + 2, g.curY, g.board)) {
          g.curPiece.matrix = rotated;
          g.curX += 2;
        }
        // Kick left -2 (for I piece)
        else if (!checkCollision(rotated, g.curX - 2, g.curY, g.board)) {
          g.curPiece.matrix = rotated;
          g.curX -= 2;
        }
        // Kick up -1
        else if (!checkCollision(rotated, g.curX, g.curY - 1, g.board)) {
          g.curPiece.matrix = rotated;
          g.curY -= 1;
        }
      }
      // Soft Drop
      else if (e.code === "ArrowDown") {
        if (!checkCollision(g.curPiece.matrix, g.curX, g.curY + 1, g.board)) {
          g.curY += 1;
          g.score += 1;
          setScore(g.score);
          saveHighScore(g.score);
        }
      }
      // Hard Drop
      else if (e.code === "Space") {
        let dropRows = 0;
        while (!checkCollision(g.curPiece.matrix, g.curX, g.curY + 1, g.board)) {
          g.curY += 1;
          dropRows++;
        }
        g.score += dropRows * 2;
        setScore(g.score);
        saveHighScore(g.score);
        g.dropCounter = g.dropInterval; // Force immediate lock next frame
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [checkCollision, isKonamiOpen, restartGame, saveHighScore]);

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
        g.dropCounter += dt;
        if (g.dropCounter >= g.dropInterval) {
          g.dropCounter = 0;

          // Try moving piece down
          if (!checkCollision(g.curPiece.matrix, g.curX, g.curY + 1, g.board)) {
            g.curY += 1;
          } else {
            // Lock piece into board
            for (let r = 0; r < g.curPiece.matrix.length; r++) {
              for (let c = 0; c < g.curPiece.matrix[r].length; c++) {
                if (g.curPiece.matrix[r][c] !== 0) {
                  const bY = g.curY + r;
                  const bX = g.curX + c;
                  if (bY >= 0 && bY < ROWS && bX >= 0 && bX < COLS) {
                    g.board[bY][bX] = g.curPiece.color;
                  }
                }
              }
            }

            // Check line clears
            let linesCleared = 0;
            for (let r = ROWS - 1; r >= 0; r--) {
              if (g.board[r].every((cell) => cell !== 0)) {
                linesCleared++;
                g.board.splice(r, 1);
                g.board.unshift(Array(COLS).fill(0));
                r++; // Recheck same row index after shift
              }
            }

            if (linesCleared > 0) {
              const points = [0, 100, 300, 500, 800][linesCleared] * g.level;
              g.score += points;
              g.lines += linesCleared;
              g.level = 1 + Math.floor(g.lines / 10);
              g.dropInterval = Math.max(0.08, 0.8 - (g.level - 1) * 0.07);

              setScore(g.score);
              setLines(g.lines);
              setLevel(g.level);
              saveHighScore(g.score);
            }

            // Spawn next piece
            g.curPiece = g.nextPiece;
            g.nextPiece = getRandomPiece();
            g.curX = 3;
            g.curY = 0;

            // Check Game Over on spawn
            if (checkCollision(g.curPiece.matrix, g.curX, g.curY, g.board)) {
              g.isGameOver = true;
              setIsGameOver(true);
            }
          }
        }
      }

      // -------------------------------------------------------------
      // 2. CANVAS DRAW
      // -------------------------------------------------------------
      // Clear background
      ctx.fillStyle = "#070c16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const boardX = 40;
      const boardY = 20;
      const boardW = COLS * BLOCK_SIZE; // 160px
      const boardH = ROWS * BLOCK_SIZE; // 320px

      // Matrix Background & Border
      ctx.fillStyle = "#0b1220";
      ctx.fillRect(boardX, boardY, boardW, boardH);

      // Subtle Grid lines
      ctx.strokeStyle = "rgba(38, 51, 73, 0.4)";
      ctx.lineWidth = 1;
      for (let c = 0; c <= COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(boardX + c * BLOCK_SIZE, boardY);
        ctx.lineTo(boardX + c * BLOCK_SIZE, boardY + boardH);
        ctx.stroke();
      }
      for (let r = 0; r <= ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(boardX, boardY + r * BLOCK_SIZE);
        ctx.lineTo(boardX + boardW, boardY + r * BLOCK_SIZE);
        ctx.stroke();
      }

      // Draw locked board blocks
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const color = g.board[r][c];
          if (color !== 0 && typeof color === "string") {
            ctx.fillStyle = color;
            ctx.fillRect(boardX + c * BLOCK_SIZE + 1, boardY + r * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
            // Highlight shine
            ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
            ctx.fillRect(boardX + c * BLOCK_SIZE + 2, boardY + r * BLOCK_SIZE + 2, BLOCK_SIZE - 4, 2);
          }
        }
      }

      // Draw Ghost Piece
      if (!g.isGameOver && !g.isPaused) {
        let ghostY = g.curY;
        while (!checkCollision(g.curPiece.matrix, g.curX, ghostY + 1, g.board)) {
          ghostY += 1;
        }

        ctx.fillStyle = g.curPiece.ghostColor;
        ctx.strokeStyle = g.curPiece.color;
        ctx.lineWidth = 1;
        for (let r = 0; r < g.curPiece.matrix.length; r++) {
          for (let c = 0; c < g.curPiece.matrix[r].length; c++) {
            if (g.curPiece.matrix[r][c] !== 0) {
              const gx = boardX + (g.curX + c) * BLOCK_SIZE;
              const gy = boardY + (ghostY + r) * BLOCK_SIZE;
              ctx.fillRect(gx + 1, gy + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
              ctx.strokeRect(gx + 1.5, gy + 1.5, BLOCK_SIZE - 3, BLOCK_SIZE - 3);
            }
          }
        }
      }

      // Draw Active Falling Piece
      if (!g.isGameOver) {
        ctx.fillStyle = g.curPiece.color;
        for (let r = 0; r < g.curPiece.matrix.length; r++) {
          for (let c = 0; c < g.curPiece.matrix[r].length; c++) {
            if (g.curPiece.matrix[r][c] !== 0) {
              const px = boardX + (g.curX + c) * BLOCK_SIZE;
              const py = boardY + (g.curY + r) * BLOCK_SIZE;
              ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
              // Highlight shine
              ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
              ctx.fillRect(px + 2, py + 2, BLOCK_SIZE - 4, 3);
              ctx.fillStyle = g.curPiece.color;
            }
          }
        }
      }

      // Matrix Border Outline
      ctx.strokeStyle = "#263349";
      ctx.lineWidth = 2;
      ctx.strokeRect(boardX, boardY, boardW, boardH);

      // -------------------------------------------------------------
      // 3. RIGHT SIDEBAR HUD (Next Piece, Score, Lines, Level)
      // -------------------------------------------------------------
      const sideX = boardX + boardW + 36;
      const sideY = boardY;

      // Next Piece Box
      ctx.fillStyle = "#0b1220";
      ctx.fillRect(sideX, sideY, 110, 80);
      ctx.strokeStyle = "#263349";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sideX, sideY, 110, 80);

      ctx.fillStyle = "#22d3ee";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("NEXT PIECE", sideX + 8, sideY + 16);

      // Draw Next Piece
      const nextMat = g.nextPiece.matrix;
      const nextColor = g.nextPiece.color;
      ctx.fillStyle = nextColor;
      const previewBlockSize = 13;
      const pOffsetX = sideX + (110 - nextMat[0].length * previewBlockSize) / 2;
      const pOffsetY = sideY + 28;
      for (let r = 0; r < nextMat.length; r++) {
        for (let c = 0; c < nextMat[r].length; c++) {
          if (nextMat[r][c] !== 0) {
            ctx.fillRect(
              pOffsetX + c * previewBlockSize + 1,
              pOffsetY + r * previewBlockSize + 1,
              previewBlockSize - 2,
              previewBlockSize - 2
            );
          }
        }
      }

      // Score, Lines, Level Stats
      ctx.fillStyle = "#aab6cb";
      ctx.font = "10px monospace";
      ctx.fillText("SCORE", sideX, sideY + 115);
      ctx.fillStyle = "#22d3ee";
      ctx.font = "bold 15px monospace";
      ctx.fillText(Math.floor(g.score).toLocaleString(), sideX, sideY + 135);

      ctx.fillStyle = "#aab6cb";
      ctx.font = "10px monospace";
      ctx.fillText("LINES CLEARED", sideX, sideY + 165);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 15px monospace";
      ctx.fillText(String(g.lines), sideX, sideY + 185);

      ctx.fillStyle = "#aab6cb";
      ctx.font = "10px monospace";
      ctx.fillText("SECTOR LEVEL", sideX, sideY + 215);
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 15px monospace";
      ctx.fillText(`LVL ${g.level}`, sideX, sideY + 235);

      // Controls Reference
      ctx.fillStyle = "#64748b";
      ctx.font = "9px monospace";
      ctx.fillText("← / → : MOVE", sideX, sideY + 270);
      ctx.fillText("↑ : ROTATE", sideX, sideY + 284);
      ctx.fillText("↓ : SOFT DROP", sideX, sideY + 298);
      ctx.fillText("SPACE : HARD DROP", sideX, sideY + 312);

      // -------------------------------------------------------------
      // 4. OVERLAYS (Paused / Game Over)
      // -------------------------------------------------------------
      if (g.isPaused && !g.isGameOver && !isKonamiOpen) {
        ctx.fillStyle = "rgba(7, 12, 22, 0.85)";
        ctx.fillRect(boardX, boardY, boardW, boardH);

        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 18px monospace";
        ctx.textAlign = "center";
        ctx.fillText("PAUSED", boardX + boardW / 2, boardY + boardH / 2 - 10);
        ctx.fillStyle = "#22d3ee";
        ctx.font = "11px monospace";
        ctx.fillText("PRESS [P] TO RESUME", boardX + boardW / 2, boardY + boardH / 2 + 15);
      } else if (g.isGameOver) {
        ctx.fillStyle = "rgba(7, 12, 22, 0.90)";
        ctx.fillRect(boardX, boardY, boardW, boardH);

        ctx.fillStyle = "#f43f5e";
        ctx.font = "900 18px monospace";
        ctx.textAlign = "center";
        ctx.fillText("MATRIX OVERFLOW", boardX + boardW / 2, boardY + boardH / 2 - 25);

        ctx.fillStyle = "#f1f5f9";
        ctx.font = "bold 12px monospace";
        ctx.fillText(`SCORE: ${g.score}`, boardX + boardW / 2, boardY + boardH / 2 + 5);

        ctx.fillStyle = "#22d3ee";
        ctx.font = "bold 11px monospace";
        ctx.fillText("PRESS [SPACE] TO RESTART", boardX + boardW / 2, boardY + boardH / 2 + 35);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [checkCollision, isKonamiOpen, saveHighScore]);

  return (
    <>
      <GameWindow
        title="Block Matrix"
        subtitle="Falling Polyominoes Puzzle"
        aspectRatio={400 / 360}
        onClose={onClose || (() => {})}
        headerRight={
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-warning,#fbbf24)] text-[14px] font-bold font-mono">
              <Trophy className="w-3.5 h-3.5" />
              <span>BEST: {highScore.toLocaleString()}</span>
            </div>
            <div className="hidden md:flex items-center px-2 py-1 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-amber-400 text-[14px] font-bold font-mono">
              LINES: {lines}
            </div>
            <div className="hidden md:flex items-center px-2 py-1 rounded bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-emerald-400 text-[14px] font-bold font-mono">
              LVL {level}
            </div>
          </div>
        }
        controlsHint="[←/→] Move • [↑] Rotate • [↓] Drop • [SPACE] Hard Drop • [P] Pause"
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
              {isGameOver ? "MATRIX OVERFLOW" : `SCORE: ${score.toLocaleString()}`}
            </div>
          </div>
        }
      >
        <canvas
          ref={canvasRef}
          width={400}
          height={360}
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
