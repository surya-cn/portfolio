"use client";

import { useEffect, useRef } from "react";

export default function ContactBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const gridSize = 50;
    const packets: Packet[] = [];
    const maxPackets = Math.floor((width * height) / 15000); // Density of packets

    class Packet {
      x: number;
      y: number;
      vx: number;
      vy: number;
      speed: number;
      length: number;
      color: string;

      constructor() {
        this.speed = 1.5 + Math.random() * 2; // Pixel speed per frame
        this.length = 15 + Math.random() * 40;
        
        // Randomly pick horizontal or vertical start
        const isHorizontal = Math.random() > 0.5;
        if (isHorizontal) {
          this.y = Math.floor(Math.random() * (height / gridSize)) * gridSize;
          this.x = Math.random() * width;
          this.vx = (Math.random() > 0.5 ? 1 : -1) * this.speed;
          this.vy = 0;
        } else {
          this.x = Math.floor(Math.random() * (width / gridSize)) * gridSize;
          this.y = Math.random() * height;
          this.vx = 0;
          this.vy = (Math.random() > 0.5 ? 1 : -1) * this.speed;
        }

        // Use a mix of purple (accent-purple) and cyan
        this.color = Math.random() > 0.4 ? "rgba(168, 85, 247, 0.9)" : "rgba(6, 182, 212, 0.9)"; 
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;

        // Turn at intersections
        // We detect an intersection when the packet is very close to a grid line multiple
        if (Math.abs(this.x % gridSize) < this.speed && Math.abs(this.y % gridSize) < this.speed) {
          // 15% chance to turn at any intersection
          if (Math.random() < 0.15) {
            // Snap to grid exactly to avoid drifting off the lines
            this.x = Math.round(this.x / gridSize) * gridSize;
            this.y = Math.round(this.y / gridSize) * gridSize;

            if (this.vx !== 0) { // If moving horizontally, turn vertically
              this.vx = 0;
              this.vy = (Math.random() > 0.5 ? 1 : -1) * this.speed;
            } else { // If moving vertically, turn horizontally
              this.vy = 0;
              this.vx = (Math.random() > 0.5 ? 1 : -1) * this.speed;
            }
          }
        }

        // Reset if out of bounds (with some buffer)
        if (this.x < -100 || this.x > width + 100 || this.y < -100 || this.y > height + 100) {
           this.reset();
        }
      }

      reset() {
        this.speed = 1.5 + Math.random() * 2;
        this.length = 15 + Math.random() * 40;
        const isHorizontal = Math.random() > 0.5;
        if (isHorizontal) {
          this.y = Math.floor(Math.random() * (height / gridSize)) * gridSize;
          this.x = Math.random() > 0.5 ? -50 : width + 50;
          this.vx = (this.x < 0 ? 1 : -1) * this.speed;
          this.vy = 0;
        } else {
          this.x = Math.floor(Math.random() * (width / gridSize)) * gridSize;
          this.y = Math.random() > 0.5 ? -50 : height + 50;
          this.vx = 0;
          this.vy = (this.y < 0 ? 1 : -1) * this.speed;
        }
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.moveTo(this.x, this.y);
        // Draw the tail of the packet opposite to velocity
        if (this.vx !== 0) {
          ctx.lineTo(this.x - (this.vx > 0 ? this.length : -this.length), this.y);
        } else {
          ctx.lineTo(this.x, this.y - (this.vy > 0 ? this.length : -this.length));
        }
        ctx.stroke();
        
        // Draw a glowing head
        ctx.beginPath();
        ctx.fillStyle = this.color; // Use packet color instead of white for light mode contrast
        ctx.arc(this.x, this.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Add glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.stroke();
        ctx.shadowBlur = 0; // reset
      }
    }

    for (let i = 0; i < maxPackets; i++) {
      packets.push(new Packet());
    }

    let animationFrameId: number;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw faint structural grid representing the network
      ctx.beginPath();
      ctx.strokeStyle = "rgba(168, 85, 247, 0.04)"; // very faint purple
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Update and draw packets
      packets.forEach(p => {
        p.update();
        p.draw();
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[var(--bg-primary)]">
      {/* Add a central vignette / gradient mask to fade the edges into the dark bg */}
      <div 
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at center, transparent 30%, var(--bg-primary) 90%)'
        }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full opacity-80"
      />
    </div>
  );
}
