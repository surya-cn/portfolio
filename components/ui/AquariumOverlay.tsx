"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRetroAudio } from "@/hooks/useRetroAudio";

const FISH_FRAMES = [
  // Frame 0: Neutral
  [
    "....................",
    "........1...........",
    ".......111..........",
    "......11111.........",
    "...1111111111.......",
    ".1111111111111..11..",
    "11011111111111111111",
    "111111111111111111..",
    "11111111111111111111",
    ".1111111111111..11..",
    "...1111111111.......",
    "......11............"
  ],
  // Frame 1: Up
  [
    "....................",
    "........1...........",
    ".......111..........",
    "......11111.........",
    "...1111111111...11..",
    ".1111111111111111111",
    "110111111111111111..",
    "11111111111111111111",
    "11111111111111..11..",
    ".1111111111111......",
    "...1111111111.......",
    "......11............"
  ],
  // Frame 2: Down
  [
    "....................",
    "........1...........",
    ".......111..........",
    "......11111.........",
    "...1111111111.......",
    ".1111111111111......",
    "11011111111111..11..",
    "11111111111111111111",
    "111111111111111111..",
    ".1111111111111111111",
    "...1111111111...11..",
    "......11............"
  ]
];

const PLANT_SPRITE = [
  "...1...",
  "..111..",
  "..11...",
  "...11..",
  "...11..",
  "..11...",
  ".111...",
  ".11....",
  "..11...",
  "..111..",
  "...11.."
];

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  wobble: number;
  wobbleSpeed: number;
  wobbleOffset: number;
  opacity: number;
}

interface Fish {
  x: number;
  y: number;
  baseY: number;
  amplitude: number;
  frequency: number;
  speed: number;
  scale: number;
  color: string;
  opacity?: number;
  direction: 1 | -1; // 1 = moving right, -1 = moving left
  frameOffset: number;
}

interface Plant {
  x: number;
  scale: number;
  phase: number;
  speed: number;
}

interface Food {
  x: number;
  y: number;
  vy: number;
}

export default function AquariumOverlay() {
  const [isActive, setIsActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const foodsRef = useRef<Food[]>([]);
  
  const { playBubble } = useRetroAudio();

  // Easter egg trigger logic
  useEffect(() => {
    const triggerEasterEgg = () => {
      setIsActive(true);
    };
    window.addEventListener("trigger-aquarium", triggerEasterEgg);
    return () => window.removeEventListener("trigger-aquarium", triggerEasterEgg);
  }, []);

  // Manage Active State & Food Clicks
  useEffect(() => {
    if (!isActive) {
      foodsRef.current = [];
      return;
    }

    if (playBubble) {
      setTimeout(playBubble, 100);
      setTimeout(playBubble, 400);
      setTimeout(playBubble, 800);
    }

    const resetOverlayTimeout = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setIsActive(false), 6000);
    };

    resetOverlayTimeout();

    const handleGlobalClick = (e: MouseEvent) => {
      foodsRef.current.push({
        x: e.clientX,
        y: e.clientY,
        vy: 1.5 + Math.random() * 1
      });
      resetOverlayTimeout(); // Extend the overlay duration!
    };

    window.addEventListener("click", handleGlobalClick);

    return () => {
      window.removeEventListener("click", handleGlobalClick);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isActive, playBubble]);

  // Canvas rendering logic
  useEffect(() => {
    if (!isActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Initialize entities
    const particles: Particle[] = Array.from({ length: 50 }, () => ({
      x: Math.random() * canvas.width,
      y: canvas.height + Math.random() * 200,
      size: Math.random() * 6 + 2, // 2 to 8
      speed: Math.random() * 2 + 1,
      wobble: Math.random() * 4 + 2,
      wobbleSpeed: Math.random() * 0.05 + 0.02,
      wobbleOffset: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.5 + 0.2
    }));

    // Large Centerpiece Fish
    const centerFishes: Fish[] = [
      {
        x: canvas.width + 400, // Starts off-screen right
        y: canvas.height * 0.7,
        baseY: canvas.height * 0.7,
        amplitude: 50,
        frequency: 0.01,
        speed: 2,
        scale: 6,
        color: "#fb8500", // Orange/Gold
        opacity: 1,
        direction: -1,
        frameOffset: 0
      },
      {
        x: -400, // Starts off-screen left
        y: canvas.height * 0.4,
        baseY: canvas.height * 0.4,
        amplitude: 80,
        frequency: 0.005,
        speed: 1.2,
        scale: 4,
        color: "#ffb703", // Yellow/Gold
        opacity: 1,
        direction: 1,
        frameOffset: 5
      }
    ];

    // Background School of Fish
    const schoolFishes: Fish[] = Array.from({ length: 15 }, () => {
      const dir = Math.random() > 0.5 ? 1 : -1;
      return {
        x: dir === -1 ? canvas.width + Math.random() * 800 + 100 : -(Math.random() * 800 + 100),
        y: canvas.height * Math.random() * 0.8 + canvas.height * 0.1,
        baseY: canvas.height * Math.random() * 0.8 + canvas.height * 0.1,
        amplitude: Math.random() * 30 + 10,
        frequency: Math.random() * 0.02 + 0.01,
        speed: Math.random() * 2 + 2,
        scale: Math.random() > 0.5 ? 2 : 1.5,
        color: "#0077b6", // Dark silhouette blue
        opacity: 0.6,
        direction: dir,
        frameOffset: Math.floor(Math.random() * 40)
      };
    });

    const fishes = [...schoolFishes, ...centerFishes];

    const plants: Plant[] = Array.from({ length: 3 }, (_, i) => ({
      x: canvas.width * 0.2 + (i * canvas.width * 0.3),
      scale: Math.random() * 2 + 3,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.02 + 0.01
    }));

    const drawSprite = (sprite: string[], x: number, y: number, scale: number, color: string, rotation: number = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      
      const width = sprite[0].length * scale;
      const height = sprite.length * scale;
      ctx.translate(-width/2, -height); // Anchor at bottom center for rotation

      ctx.fillStyle = color;
      for (let r = 0; r < sprite.length; r++) {
        for (let c = 0; c < sprite[r].length; c++) {
          if (sprite[r][c] !== ".") {
            ctx.fillStyle = sprite[r][c] === "0" ? "#0a0f0a" : color;
            ctx.globalAlpha = sprite[r][c] === "0" ? 1 : 0.85;
            ctx.fillRect(c * scale, r * scale, scale, scale);
          }
        }
      }
      ctx.restore();
    };

    let time = 0;
    
    const render = () => {
      time++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw water surface shimmer
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let x = 0; x < canvas.width; x += 20) {
          const y = canvas.height * 0.05 + i * 20 + Math.sin(time * 0.02 + x * 0.01 + i) * 10;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Draw plants
      plants.forEach(p => {
        const rotation = Math.sin(time * p.speed + p.phase) * 0.1; // ±0.1 rad sway
        drawSprite(PLANT_SPRITE, p.x, canvas.height + 10, p.scale, "rgba(45, 106, 79, 0.6)", rotation);
      });

      // Draw bubbles
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      particles.forEach(p => {
        const currentX = p.x + Math.sin(time * p.wobbleSpeed + p.wobbleOffset) * p.wobble;
        ctx.globalAlpha = p.opacity;
        ctx.fillRect(currentX, p.y, p.size, p.size);
        
        p.y -= p.speed;
        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
      });
      ctx.globalAlpha = 1;

      // Draw food
      ctx.fillStyle = "#e29578"; // Flake color
      const foods = foodsRef.current;
      foods.forEach(food => {
        ctx.fillRect(food.x, food.y, 6, 6);
        food.y += food.vy;
      });
      // Remove offscreen food
      foodsRef.current = foods.filter(f => f.y < canvas.height + 20);

      // Draw fishes
      fishes.forEach(f => {
        let targetFood: Food | null = null;
        let minD = Infinity;
        for (const food of foodsRef.current) {
          const d = Math.hypot(food.x - f.x, food.y - f.y);
          if (d < minD) {
            minD = d;
            targetFood = food;
          }
        }

        let rotation = 0;
        
        // Steering behavior if food is nearby
        if (targetFood && minD < 800) {
          const dx = targetFood.x - f.x;
          const dy = targetFood.y - f.y;
          
          if (minD < f.scale * 6) { // Eaten
            foodsRef.current.splice(foodsRef.current.indexOf(targetFood), 1);
            f.baseY = f.y - Math.sin(f.x * f.frequency) * f.amplitude;
            
            // Resume normal movement for this frame
            f.x += f.speed * f.direction;
            f.y = f.baseY + Math.sin(f.x * f.frequency) * f.amplitude;
            const stepDx = f.speed * f.direction;
            const stepDy = Math.cos(f.x * f.frequency) * f.amplitude * f.frequency * stepDx;
            rotation = Math.atan2(-stepDy, Math.abs(stepDx));
          } else {
            // Sprint towards food
            const vx = (dx / minD) * f.speed * 1.5;
            const vy = (dy / minD) * f.speed * 1.5;
            f.x += vx;
            f.y += vy;
            f.direction = vx >= 0 ? 1 : -1;
            f.baseY = f.y - Math.sin(f.x * f.frequency) * f.amplitude;
            rotation = Math.atan2(-vy, Math.abs(vx));
          }
        } else {
          // Normal sine wave movement
          f.x += f.speed * f.direction;
          f.y = f.baseY + Math.sin(f.x * f.frequency) * f.amplitude;
          const stepDx = f.speed * f.direction;
          const stepDy = Math.cos(f.x * f.frequency) * f.amplitude * f.frequency * stepDx;
          rotation = Math.atan2(-stepDy, Math.abs(stepDx));
        }

        // Screen wrap (so they don't get lost forever if they chased food off screen)
        if (f.x > canvas.width + 500 && f.direction === 1) f.x = -400;
        if (f.x < -500 && f.direction === -1) f.x = canvas.width + 400;
        
        // Draw the fish, anchoring it correctly
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.scale(-f.direction, 1); // Flip horizontally if swimming right
        ctx.rotate(rotation);
        
        // Animation frame selection
        const animationSequence = [0, 1, 2, 1]; // neutral, up, down, up
        const ticksPerFrame = 8; // approx 130ms at 60fps
        const currentFrameIdx = Math.floor((time + f.frameOffset) / ticksPerFrame) % 4;
        const frame = FISH_FRAMES[animationSequence[currentFrameIdx]];
        
        const width = frame[0].length * f.scale;
        const height = frame.length * f.scale;
        ctx.translate(-width/2, -height/2); // Center anchor for fish

        for (let r = 0; r < frame.length; r++) {
          for (let c = 0; c < frame[r].length; c++) {
            if (frame[r][c] !== ".") {
              ctx.fillStyle = frame[r][c] === "0" ? "#0a0f0a" : f.color;
              ctx.globalAlpha = frame[r][c] === "0" ? 1 : (f.opacity || 0.85);
              ctx.fillRect(c * f.scale, r * f.scale, f.scale, f.scale);
            }
          }
        }
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isActive]);

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="fixed inset-0 pointer-events-none z-[100] bg-gradient-to-t from-[rgba(0,180,216,0.12)] to-[rgba(0,180,216,0.05)]"
        >
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
