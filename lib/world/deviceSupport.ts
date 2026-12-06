"use client";

import { useEffect, useState } from "react";

/** Narrowest viewport the 3D world is offered on. */
export const WORLD_MIN_WIDTH = 900;

/**
 * The 3D world needs a mouse and keyboard and is asset heavy, so phones and touch-only tablets
 * never load it. Supported = a fine pointer (mouse / trackpad) is present and the viewport is wide.
 */
export function isWorldSupported(): boolean {
  if (typeof window === "undefined") return false;
  const fine = window.matchMedia("(any-pointer: fine)").matches;
  return fine && window.innerWidth >= WORLD_MIN_WIDTH;
}

/** null until checked on the client (render nothing heavy meanwhile), then true / false. */
export function useWorldSupported(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const check = () => setOk(isWorldSupported());
    check();
    const mq = window.matchMedia("(any-pointer: fine)");
    mq.addEventListener("change", check);
    window.addEventListener("resize", check);
    return () => {
      mq.removeEventListener("change", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  return ok;
}
