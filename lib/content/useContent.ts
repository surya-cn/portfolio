"use client";

import { useState, useEffect } from "react";
import { ContentSnapshot, CANONICAL_SNAPSHOT, FIXTURE_MAP } from "./fixtures";

// Active fixture key (default "canonical")
let currentFixtureKey = "canonical";
const listeners = new Set<() => void>();

export function getActiveFixtureName(): string {
  return currentFixtureKey;
}

export function setActiveFixture(name: string) {
  if (FIXTURE_MAP[name]) {
    currentFixtureKey = name;
    listeners.forEach((cb) => cb());
  }
}

export function getActiveContent(): ContentSnapshot {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
    const params = new URLSearchParams(window.location.search);
    const urlFixture = params.get("fixture");
    if (urlFixture && FIXTURE_MAP[urlFixture]) {
      return FIXTURE_MAP[urlFixture];
    }
  }
  return FIXTURE_MAP[currentFixtureKey] || CANONICAL_SNAPSHOT;
}

if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
  (window as unknown as { __setContentFixture?: (name: string) => void }).__setContentFixture = (
    name: string
  ) => {
    setActiveFixture(name);
  };
}

/**
 * React hook to consume data-driven content that automatically reacts
 * to fixture changes in test environments without code changes.
 */
export function useContent(): ContentSnapshot {
  const [snapshot, setSnapshot] = useState<ContentSnapshot>(getActiveContent);

  useEffect(() => {
    const handleChange = () => {
      setSnapshot(getActiveContent());
    };
    listeners.add(handleChange);
    return () => {
      listeners.delete(handleChange);
    };
  }, []);

  return snapshot;
}
