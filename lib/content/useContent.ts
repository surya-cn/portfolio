"use client";

import { useState, useEffect } from "react";
import { SkillCategory } from "../types";
import { ContentSnapshot, CANONICAL_SNAPSHOT, FIXTURE_MAP } from "./fixtures";

// Fixtures (?fixture=, window.__setContentFixture) are test-only: enabled solely in
// E2E builds. NEXT_PUBLIC_E2E is inlined at build time, so production bundles strip them.
const FIXTURES_ENABLED = Boolean(process.env.NEXT_PUBLIC_E2E);

// Active fixture key (default "canonical")
let currentFixtureKey = "canonical";
let customSkillsOverride: SkillCategory[] | null = null;
const listeners = new Set<() => void>();

export function getActiveFixtureName(): string {
  return currentFixtureKey;
}

export function setActiveFixture(name: string) {
  if (!FIXTURES_ENABLED) return;
  if (FIXTURE_MAP[name]) {
    currentFixtureKey = name;
    customSkillsOverride = null;
    listeners.forEach((cb) => cb());
  }
}

export function setCustomSkillsFixture(skills: SkillCategory[] | null) {
  if (!FIXTURES_ENABLED) return;
  customSkillsOverride = skills;
  listeners.forEach((cb) => cb());
}

export function getActiveContent(): ContentSnapshot {
  if (!FIXTURES_ENABLED) return CANONICAL_SNAPSHOT;
  let base: ContentSnapshot = CANONICAL_SNAPSHOT;
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const urlFixture = params.get("fixture");
    if (urlFixture && FIXTURE_MAP[urlFixture]) {
      base = FIXTURE_MAP[urlFixture];
    } else if (FIXTURE_MAP[currentFixtureKey]) {
      base = FIXTURE_MAP[currentFixtureKey];
    }
  } else if (FIXTURE_MAP[currentFixtureKey]) {
    base = FIXTURE_MAP[currentFixtureKey];
  }

  if (customSkillsOverride) {
    return { ...base, skills: customSkillsOverride };
  }
  return base;
}

if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
  (window as unknown as { __setContentFixture?: (name: string) => void }).__setContentFixture = (
    name: string
  ) => {
    setActiveFixture(name);
  };
  (window as unknown as { __setCustomSkillsFixture?: (skills: SkillCategory[] | null) => void }).__setCustomSkillsFixture = (
    skills: SkillCategory[] | null
  ) => {
    setCustomSkillsFixture(skills);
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
