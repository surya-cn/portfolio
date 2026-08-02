"use client";

import { motion } from "framer-motion";

export default function BreakOverlay() {
  return (
    <motion.div 
      initial={{ opacity: 1, backgroundColor: "rgba(255,255,255,0.9)" }}
      animate={{ opacity: 1, backgroundColor: "rgba(0,0,0,0.6)" }}
      transition={{ duration: 0.15 }}
      className="absolute inset-0 z-50 pointer-events-none mix-blend-normal overflow-hidden"
    >
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" className="opacity-90">
        {/* Radiating primary cracks from center (30, 40) */}
        <path d="M 30,40 L 0,10 M 30,40 L 5,60 M 30,40 L 15,90 M 30,40 L 50,100 M 30,40 L 80,85 M 30,40 L 100,50 M 30,40 L 85,15 M 30,40 L 50,0 M 30,40 L 15,0" 
              stroke="rgba(255,255,255,0.6)" strokeWidth="0.8" fill="none" 
              style={{ shapeRendering: "crispEdges" }} />
        {/* Secondary branching cracks */}
        <path d="M 15,25 L 20,15 L 10,5 M 10,50 L 5,45 M 25,65 L 15,75 M 40,70 L 45,90 M 55,60 L 70,75 L 85,70 M 65,45 L 85,55 M 55,25 L 75,30 M 40,20 L 55,10"
              stroke="rgba(255,255,255,0.4)" strokeWidth="0.4" fill="none" 
              style={{ shapeRendering: "crispEdges" }} />
        {/* Concentric spiderweb links */}
        <path d="M 15,25 L 10,50 L 25,65 L 40,70 L 55,60 L 65,45 L 55,25 L 40,20 Z"
              stroke="rgba(255,255,255,0.3)" strokeWidth="0.2" fill="none" 
              style={{ shapeRendering: "crispEdges" }} />
        <path d="M 20,15 L 5,45 L 15,75 L 45,90 L 70,75 L 85,55 L 75,30 L 55,10 Z"
              stroke="rgba(255,255,255,0.2)" strokeWidth="0.1" fill="none" 
              style={{ shapeRendering: "crispEdges" }} />
      </svg>
    </motion.div>
  );
}
