"use client";

import { motion, useReducedMotion } from "framer-motion";

export const TEMPLATE_MOTION_CONFIG = {
  enterSpring: {
    type: "spring" as const,
    bounce: 0, // Critically damped (no overshoot)
    duration: 0.35,
  },
  reducedMotionDuration: 0.15,
};

export default function Template({ children }: { children: React.ReactNode }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className="page-transition"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: TEMPLATE_MOTION_CONFIG.reducedMotionDuration }
          : TEMPLATE_MOTION_CONFIG.enterSpring
      }
    >
      {children}
    </motion.div>
  );
}
