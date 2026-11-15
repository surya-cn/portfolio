"use client";

import { useRef, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import SkillsOrbitSystem from "@/components/world/SkillsOrbitSystem";

export default function Skills3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false);
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
    setShouldReduceMotion(motionMedia.matches);

    const handler = (e: MediaQueryListEvent) => setShouldReduceMotion(e.matches);
    motionMedia.addEventListener?.("change", handler);

    // Pause WebGL rendering loop when scrolled off-screen
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
      motionMedia.removeEventListener?.("change", handler);
    };
  }, []);

  return (
    <div ref={containerRef} className="w-full h-[600px] relative z-0">
      <Canvas
        frameloop={isInView ? "always" : "never"}
        camera={{ position: [0, 5, 12], fov: 45 }}
        gl={{ antialias: false, powerPreference: "low-power" }}
      >
        <fog attach="fog" args={["#050508", 10, 25]} />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate={isInView && !shouldReduceMotion}
          autoRotateSpeed={0.5}
        />
        <SkillsOrbitSystem shouldReduceMotion={shouldReduceMotion} isWorldScene={false} />
      </Canvas>
    </div>
  );
}
