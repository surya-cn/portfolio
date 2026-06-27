"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "framer-motion";

interface SineWaveLineProps {
  containerRef: React.RefObject<HTMLElement>;
}

export default function SineWaveLine({ containerRef }: SineWaveLineProps) {
  const [pathData, setPathData] = useState("");
  const [svgHeight, setSvgHeight] = useState(1000);
  const shouldReduceMotion = useReducedMotion();

  // Calculate sine wave path based on container height
  useEffect(() => {
    if (!containerRef.current) return;
    
    const updatePath = () => {
      const height = containerRef.current?.scrollHeight || 1000;
      setSvgHeight(height);
      
      const width = 100; // Total width of SVG viewbox
      const amplitude = 40; // How far it swings left/right
      const frequency = 0.005; // Adjust this to match card spacing
      
      let d = `M ${width / 2} 0 `;
      
      for (let y = 0; y <= height; y += 10) {
        // Sine wave formula: x = center + amplitude * sin(y * frequency)
        const x = width / 2 + amplitude * Math.sin(y * frequency);
        d += `L ${x} ${y} `;
      }
      
      setPathData(d);
    };

    updatePath();
    window.addEventListener("resize", updatePath);
    return () => window.removeEventListener("resize", updatePath);
  }, [containerRef]);

  // Scroll animation
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end end"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // If reduced motion is on, fully draw it immediately. Otherwise, animate it based on scroll.
  const pathLength = useTransform(smoothProgress, [0, 1], [0, 1]);

  return (
    <div className="absolute left-1/2 top-0 -translate-x-1/2 h-full w-[100px] pointer-events-none z-0 hidden md:block opacity-30">
      <svg 
        width="100" 
        height={svgHeight} 
        viewBox={`0 0 100 ${svgHeight}`} 
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        {/* Background track (dim) */}
        <path
          d={pathData}
          fill="transparent"
          stroke="var(--border)"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        
        {/* Glowing animated path */}
        <motion.path
          d={pathData}
          fill="transparent"
          stroke="var(--accent-cyan)"
          strokeWidth="4"
          style={{ 
            pathLength: shouldReduceMotion ? 1 : pathLength,
            filter: "drop-shadow(0 0 8px var(--accent-cyan))"
          }}
        />
      </svg>
    </div>
  );
}
