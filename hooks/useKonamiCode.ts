"use client";

import { useEffect, useState } from "react";

export function useKonamiCode() {
  const [isKonamiActive, setIsKonamiActive] = useState(false);

  useEffect(() => {
    // Up, Up, Down, Down, Left, Right, Left, Right, B, A
    const konamiSequence = [
      "ArrowUp", "ArrowUp",
      "ArrowDown", "ArrowDown",
      "ArrowLeft", "ArrowRight",
      "ArrowLeft", "ArrowRight",
      "b", "a"
    ];
    let konamiIndex = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow lowercase b and a
      const key = e.key === "B" ? "b" : e.key === "A" ? "a" : e.key;

      if (key === konamiSequence[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiSequence.length) {
          setIsKonamiActive(true);
          konamiIndex = 0; // reset
        }
      } else {
        konamiIndex = 0; // reset on wrong key
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return { isKonamiActive, setIsKonamiActive };
}
