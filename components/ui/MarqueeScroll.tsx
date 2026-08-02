"use client";
import { motion } from "framer-motion";

export default function MarqueeScroll() {
  return (
    <div className="relative w-[232px] h-[96px] flex items-start justify-center group cursor-default">
      <style>{`
        @keyframes marquee-chase {
          to { stroke-dashoffset: -24; }
        }
        .animate-marquee-chase {
          animation: marquee-chase 0.6s steps(3, end) infinite;
        }
      `}</style>
      
      {/* Background SVG for Border */}
      <svg 
        className="absolute inset-0 w-full h-full pointer-events-none" 
        viewBox="0 0 232 96" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        style={{ shapeRendering: "crispEdges" }}
      >
        {/* Solid Box Background */}
        <path 
          d="M4 4 H228 V56 H136 V62 H128 V70 H120 V92 H112 V70 H104 V62 H96 V56 H4 Z" 
          fill="var(--bg-secondary)" 
        />
        
        {/* Unlit Bulbs (every 8px) */}
        <path 
          d="M4 4 H228 V56 H136 V62 H128 V70 H120 V92 H112 V70 H104 V62 H96 V56 H4 Z" 
          stroke="rgba(255, 204, 0, 0.15)" 
          strokeWidth="4" 
          strokeDasharray="4 4" 
        />
        
        {/* Lit Bulbs (every 3rd bulb, chasing) */}
        <path 
          d="M4 4 H228 V56 H136 V62 H128 V70 H120 V92 H112 V70 H104 V62 H96 V56 H4 Z" 
          stroke="var(--accent-yellow)" 
          strokeWidth="4" 
          strokeDasharray="4 20" 
          className="animate-marquee-chase"
        />
      </svg>
      
      {/* Text Container (Constrained strictly to inner box dimensions) */}
      <div 
        className="absolute top-[4px] left-[4px] w-[224px] h-[52px] flex items-center justify-center overflow-hidden"
        style={{ zIndex: 10 }}
      >
        {/* Duo-tone text with pulse */}
        <motion.span 
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          className="font-mono text-[14px] sm:text-[16px] font-bold tracking-widest whitespace-nowrap uppercase"
          style={{
            color: "var(--accent-yellow)",
            textShadow: "2px 2px 0px var(--accent-purple)",
          }}
        >
          Scroll to explore
        </motion.span>
      </div>
    </div>
  );
}
