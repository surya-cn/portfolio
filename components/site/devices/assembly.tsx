"use client";

import { createContext, useContext, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { smooth } from "./storyMath";

/** Per-device assembly state, written by the stage every frame. */
export interface AssemblyState {
  /** 0 = exploded, 1 = assembled */
  value: number;
  /** how far parts spread when exploded (smaller on narrow screens) */
  spread: number;
}

const AssemblyContext = createContext<React.MutableRefObject<AssemblyState> | null>(null);
export const AssemblyProvider = AssemblyContext.Provider;

type V3 = [number, number, number];

/**
 * One removable part of a device. Assembled it sits exactly where its children were modelled;
 * exploded it floats at `offset` (model units), turned by `spin`. Parts lock in one after another
 * by `order` (0 = first, 1 = last), each over its own slice of the assembly.
 */
export function Part({
  offset,
  spin = [0, 0, 0],
  order = 0,
  pivot = [0, 0, 0],
  children,
}: {
  offset: V3;
  spin?: V3;
  order?: number;
  /** the part's own centre in model space, so it turns in place rather than around the device */
  pivot?: V3;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const state = useContext(AssemblyContext);
  const seed = useRef(Math.random() * 6.28);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g || !state) return;
    const a = state.current.value;
    const start = order * 0.55;
    const k = smooth(start, start + 0.45, a);
    const e = 1 - k;
    const s = state.current.spread * e;
    const bob = Math.sin(clock.elapsedTime * 0.9 + seed.current) * 0.03 * e;
    g.position.set(pivot[0] + offset[0] * s, pivot[1] + offset[1] * s + bob, pivot[2] + offset[2] * s);
    g.rotation.set(spin[0] * e, spin[1] * e, spin[2] * e);
  });
  return (
    <group ref={ref} position={pivot}>
      <group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
    </group>
  );
}
