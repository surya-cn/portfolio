"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const CHARS = "!<>-_\\\\/[]{}—=+*^?#________";

interface ScrambleTextProps {
  text: string;
  className?: string;
  delay?: number;
}

export default function ScrambleText({ text, className = "", delay = 0 }: ScrambleTextProps) {
  const [displayText, setDisplayText] = useState("");
  const [isScrambling, setIsScrambling] = useState(false);

  useEffect(() => {
    // Start scrambling after delay
    const timeout = setTimeout(() => {
      setIsScrambling(true);
      
      let frame = 0;
      const length = text.length;
      
      const interval = setInterval(() => {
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
          setDisplayText(text);
          setIsScrambling(false);
        }
      }, 20);
      
      return () => clearInterval(interval);
    }, delay * 1000);

    return () => clearTimeout(timeout);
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
