"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Lenis from "@studio-freight/lenis";

export default function LenisProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Neutralize/disable smooth scroll if user prefers reduced motion
    if (motionMedia.matches) {
      return;
    }

    const lenisInstance = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      // Do not intercept native touch inertia on touch devices
      touchMultiplier: 0,
      syncTouch: false,
    });

    setLenis(lenisInstance);

    let animationFrameId: number;

    function raf(time: number) {
      lenisInstance.raf(time);
      animationFrameId = requestAnimationFrame(raf);
    }

    animationFrameId = requestAnimationFrame(raf);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        cancelAnimationFrame(animationFrameId);
        lenisInstance.destroy();
        setLenis(null);
      }
    };

    motionMedia.addEventListener?.("change", handleMotionChange);

    return () => {
      cancelAnimationFrame(animationFrameId);
      motionMedia.removeEventListener?.("change", handleMotionChange);
      lenisInstance.destroy();
      setLenis(null);
    };
  }, []);

  useEffect(() => {
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, lenis]);

  return <>{children}</>;
}
