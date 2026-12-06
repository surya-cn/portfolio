"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const CHARS = "!<>-_\\\\/[]{}—=+*^?#________";

interface ScrambleTextProps {
  text: string;
  className?: string;
  delay?: number;
}

/** texts that have already decrypted during this page load; they render plainly afterwards */
const PLAYED = new Set<string>();

export default function ScrambleText({ text, className = "", delay = 0 }: ScrambleTextProps) {
  const [displayText, setDisplayText] = useState(() => (PLAYED.has(text) ? text : ""));
  const [isScrambling, setIsScrambling] = useState(false);

  useEffect(() => {
    if (PLAYED.has(text)) {
      setDisplayText(text);
      return;
    }
    let interval: ReturnType<typeof setInterval> | undefined;
    // Start scrambling after delay
    const timeout = setTimeout(() => {
      setIsScrambling(true);
      
      let frame = 0;
      const length = text.length;
      
      interval = setInterval(() => {
        let result = "";
        for (let i = 0; i < length; i++) {
          if (frame >= i) {
            result += text[i];
          } else {
            result += CHARS[Math.floor(Math.random() * CHARS.length)];
          }
        }
        
        setDisplayText(result);
        const step = length > 100 ? 5 : 1;
        frame += step;
        
        if (frame >= length) {
          clearInterval(interval);
          PLAYED.add(text);
          setDisplayText(text);
          setIsScrambling(false);
        }
      }, 20);
    }, delay * 1000);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [text, delay]);

  return (
    <motion.span 
      className={`inline-block ${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.1, delay }}
    >
      {displayText}
      {isScrambling && <span className="animate-pulse bg-[var(--accent-cyan)] w-2 h-5 inline-block ml-1 align-middle" />}
    </motion.span>
  );
}
