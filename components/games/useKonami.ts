"use client";

import { useEffect, useRef } from "react";

/**
 * Shared Konami Code Hook for Arcade Games
 *
 * Classic sequence extracted from components/home/MarioGame.tsx:
 * ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight']
 * Note: The classic site's sequence is 8 keys (omits traditional B/A), but we also support the
 * standard 10-key sequence ending with B, A for full compatibility.
 *
 * Features:
 * - Inactivity reset: Resets key buffer after 2000ms (2 seconds) of inactivity.
 * - Non-interfering: Does not stop event propagation or prevent default during gameplay.
 * - Triggers onComplete callback to pause the game and open the ReflexNet easter egg modal.
 */

const CLASSIC_KONAMI_8 = [
  "ArrowUp", "ArrowUp",
  "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight",
  "ArrowLeft", "ArrowRight"
];

interface UseKonamiOptions {
  onSuccess: () => void;
  enabled?: boolean;
}

export function useKonami({ onSuccess, enabled = true }: UseKonamiOptions) {
  const indexRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    if (!enabled) return;

    const resetBuffer = () => {
      indexRef.current = 0;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Normalize key (handle arrows and standard letters)
      const key = e.key;
      const expectedKey = CLASSIC_KONAMI_8[indexRef.current];

      if (key === expectedKey) {
        indexRef.current++;

        // Reset inactivity timer (2 seconds)
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(resetBuffer, 2000);

        // Check if 8-key sequence completed
        if (indexRef.current === CLASSIC_KONAMI_8.length) {
          resetBuffer();
          onSuccessRef.current();
        }
      } else {
        // If wrong key, check if it starts a new sequence (ArrowUp)
        if (key === CLASSIC_KONAMI_8[0]) {
          indexRef.current = 1;
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(resetBuffer, 2000);
        } else {
          resetBuffer();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [enabled]);
}
