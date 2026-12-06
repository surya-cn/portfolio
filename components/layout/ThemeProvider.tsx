"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import { ROUTES, funSubpath } from "@/lib/routes";

type Theme = "dark" | "light";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Always dark: everything outside the fun site (production portfolio, admin, privacy) and the fun gate.
// The classic site's light/dark preference applies only inside /fun.
const isAlwaysDarkGate = (p: string | null | undefined) => !p || funSubpath(p) === null || p === ROUTES.gate;
const isWorldPath = (p: string | null | undefined) => Boolean(p && p.startsWith(ROUTES.world));

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<Theme>("dark");

  // Always-dark routes: production root, the fun gate, and the 3D world
  const isGate = isAlwaysDarkGate(pathname);
  const isWorld = isWorldPath(pathname);

  // Synchronize route and user theme preference
  useEffect(() => {
    // Both landing page (/ or /#) and 3D world (/world) must always be dark at DOM root level
    // (Note: /world 3D scene daylight lighting is rendered via Three.js / dayFactor / DynamicWorldLighting)
    if (isGate || isWorld) {
      setTheme("dark");
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
      return;
    }

    // In classic mode, check explicit user preference (default: "dark")
    try {
      // Clear legacy poisoned "theme" if it was set to "light" by world without explicit classic preference
      const legacyTheme = localStorage.getItem("theme");
      if (legacyTheme === "light" && !localStorage.getItem("classic_theme")) {
        localStorage.removeItem("theme");
      }

      const storedClassicTheme = (localStorage.getItem("classic_theme") || localStorage.getItem("theme")) as Theme | null;
      const activeTheme = storedClassicTheme === "light" ? "light" : "dark";
      setTheme(activeTheme);

      if (activeTheme === "light") {
        document.documentElement.classList.add("light");
        document.documentElement.classList.remove("dark");
      } else {
        document.documentElement.classList.remove("light");
        document.documentElement.classList.add("dark");
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [pathname, isGate, isWorld]);

  const handleSetTheme = useCallback((newTheme: Theme) => {
    setTheme(newTheme);
    try {
      localStorage.setItem("classic_theme", newTheme);
      localStorage.setItem("theme", newTheme);
    } catch {
      // Ignore
    }

    // Only apply light class if not on landing page or in 3D world
    if (newTheme === "light" && typeof window !== "undefined") {
      const currentPath = window.location.pathname;
      if (!isAlwaysDarkGate(currentPath) && !isWorldPath(currentPath)) {
        document.documentElement.classList.add("light");
        document.documentElement.classList.remove("dark");
        return;
      }
    }
    document.documentElement.classList.remove("light");
    document.documentElement.classList.add("dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("classic_theme", next);
        localStorage.setItem("theme", next);
      } catch {
        // Ignore
      }
      if (next === "light" && typeof window !== "undefined") {
        const currentPath = window.location.pathname;
        if (!isAlwaysDarkGate(currentPath) && !isWorldPath(currentPath)) {
          document.documentElement.classList.add("light");
          document.documentElement.classList.remove("dark");
          return next;
        }
      }
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme: handleSetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
