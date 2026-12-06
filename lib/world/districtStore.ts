/**
 * lib/world/districtStore.ts
 *
 * Single Source of Truth for currentDistrict (WORLD_RULES.md Rule 5 & District Lifecycle).
 * Owns the active district identifier, transition events, and coordinates with the central
 * InteractionManager so that on unmount/mount all interactables and state are cleanly synchronized.
 */

import { useState, useEffect } from "react";
import { interactionManager } from "./interactionManager";

export type CanonicalDistrictId = "city" | "arcade" | "skills" | "contact" | "green-valley";

/**
 * Normalizes any district string or alias into its canonical ID.
 */
export function normalizeDistrictId(raw?: string | null): CanonicalDistrictId {
  if (!raw) return "city";
  const lower = raw.toLowerCase().trim();
  if (lower === "tech-foundry" || lower === "skills" || lower === "foundry") return "skills";
  if (lower === "comms-tower" || lower === "contact" || lower === "comms") return "contact";
  if (lower === "green-valley" || lower === "valley") return "green-valley";
  if (lower === "arcade") return "arcade";
  if (lower === "city" || lower === "central-block" || lower === "cityblock") return "city";
  return "city";
}

export function isCityDistrict(d?: string | null): boolean {
  return normalizeDistrictId(d) === "city";
}

export function isArcadeDistrict(d?: string | null): boolean {
  return normalizeDistrictId(d) === "arcade";
}

export function isTechFoundryDistrict(d?: string | null): boolean {
  return normalizeDistrictId(d) === "skills";
}

export function isCommsTowerDistrict(d?: string | null): boolean {
  return normalizeDistrictId(d) === "contact";
}

export function isGreenValleyDistrict(d?: string | null): boolean {
  return normalizeDistrictId(d) === "green-valley";
}

export function getDistrictDisplayName(d?: string | null): string {
  const id = normalizeDistrictId(d);
  switch (id) {
    case "city":
      return "Central Block";
    case "arcade":
      return "Arcade District";
    case "skills":
      return "Tech Foundry";
    case "contact":
      return "Comms Tower";
    case "green-valley":
      return "Green Valley";
  }
}

export function getDistrictMapTitle(d?: string | null): string {
  const id = normalizeDistrictId(d);
  switch (id) {
    case "city":
      return "CITY MAP";
    case "arcade":
      return "ARCADE MAP";
    case "skills":
      return "FOUNDRY MAP";
    case "contact":
      return "COMMS MAP";
    case "green-valley":
      return "VALLEY MAP";
  }
}

type DistrictListener = (newDistrict: CanonicalDistrictId, prevDistrict: CanonicalDistrictId) => void;

class DistrictStore {
  private current: CanonicalDistrictId = "city";
  private listeners = new Set<DistrictListener>();
  private isDebug: boolean = false;

  constructor() {
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);
        this.isDebug =
          params.get("debug") === "district" ||
          params.has("district") ||
          params.get("debug") === "all";

        const zone = params.get("zone");
        if (zone) {
          this.current = normalizeDistrictId(zone);
        }
      } catch {
        // Ignore in non-browser env
      }
    }
  }

  public getDistrict(): CanonicalDistrictId {
    return this.current;
  }

  public setDistrict(rawDistrict: string, reason: string = "unknown"): void {
    const next = normalizeDistrictId(rawDistrict);
    const prev = this.current;

    if (this.isDebug) {
      console.log(
        `%c[?debug=district] District Switch: "${prev}" -> "${next}" (reason: ${reason})`,
        "color: #38bdf8; font-weight: bold;"
      );
    }

    this.current = next;

    // Immediately restore interaction availability on district transition
    interactionManager.setPanelOpen(false);

    // Synchronize global telemetry
    if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
      (window as unknown as { __currentDistrict?: string }).__currentDistrict = next;
    }

    this.listeners.forEach((fn) => {
      try {
        fn(next, prev);
      } catch (err) {
        console.error("[DistrictStore] Error in listener:", err);
      }
    });
  }

  public subscribe(listener: DistrictListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public logMount(districtId: string, count: number): void {
    if (this.isDebug || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"))) {
      console.log(
        `%c[?debug=district] MOUNT: "${districtId}" | ${count} interactables registered`,
        "color: #4ade80; font-weight: bold;"
      );
    }
  }

  public logUnmount(districtId: string): void {
    if (this.isDebug || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"))) {
      console.log(
        `%c[?debug=district] UNMOUNT: "${districtId}" | unregistering interactables`,
        "color: #f87171; font-weight: bold;"
      );
    }
  }
}

export const districtStore = new DistrictStore();

if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
  (window as unknown as { __districtStore?: DistrictStore }).__districtStore = districtStore;
  (window as unknown as { __currentDistrict?: string }).__currentDistrict = districtStore.getDistrict();
}

/**
 * React hook to subscribe to the single source of truth currentDistrict.
 */
export function useCurrentDistrict(): CanonicalDistrictId {
  const [district, setDistrict] = useState<CanonicalDistrictId>(districtStore.getDistrict());

  useEffect(() => {
    setDistrict(districtStore.getDistrict());
    return districtStore.subscribe((newDist) => {
      setDistrict(newDist);
    });
  }, []);

  return district;
}
