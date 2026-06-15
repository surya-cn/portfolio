"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface AnimatedTextProps {
  texts: string[];
  className?: string;
  interval?: number;
}

export default function AnimatedText({ texts, className = "", interval = 3000 }: AnimatedTextProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % texts.length);
    }, interval);
    return () => clearInterval(timer);
  }, [texts.length, interval]);

  return (
    <div className={`relative overflow-hidden inline-flex items-center ${className}`}>
      <AnimatePresence mode="wait">
        <motion.span
          key={index}
          initial={{ y: 20, opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: -20, opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.4, ease: "backOut" }}
          className="absolute left-0 whitespace-nowrap"
        >
          {texts[index]}
        </motion.span>
      </AnimatePresence>
      {/* Invisible spacer to maintain height/width of longest text */}
      <span className="opacity-0 pointer-events-none whitespace-nowrap" aria-hidden="true">
        {texts.reduce((a, b) => (a.length > b.length ? a : b))}
      </span>
    </div>
  );
}
