"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PcTower, Controller, Ps5Console, XboxSeriesX, Smartphone } from "./models";
import type { DeviceKind } from "@/lib/content";
import { applyScan, createScanUniforms, type ScanUniforms } from "./scanShader";
import { fixAt, travelAt, assemblyAt } from "./storyMath";
import { AssemblyProvider, type AssemblyState } from "./assembly";

const MODEL: Record<DeviceKind, React.ComponentType<{ accent: string }>> = {
  pc: PcTower,
  controller: Controller,
  ps5: Ps5Console,
  xbox: XboxSeriesX,
  phone: Smartphone,
};

// Per-model resting pose: a flattering three-quarter view for each silhouette
const REST: Record<DeviceKind, { rx: number; ry: number; scale: number }> = {
  pc: { rx: 0.08, ry: 0.62, scale: 0.95 },
  controller: { rx: -0.55, ry: -0.25, scale: 1.0 },
  ps5: { rx: 0.03, ry: -0.55, scale: 1.0 },
  xbox: { rx: 0.34, ry: 0.6, scale: 0.92 },
  phone: { rx: 0.04, ry: -0.35, scale: 1.05 },
};

export interface StageDevice {
  device: DeviceKind;
  accent: string;
}

/** Colour of the inspection seam that runs down each device */
const FIX_COLOR = "#5cff9d";

/** Studio reflections from a procedural room (no HDRI download). */
function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

const damp = THREE.MathUtils.damp;

/**
 * Choreography as a function of story progress p (one device on stage at a time): device i's kit
 * rises in exploded, its parts fly in and lock together while it holds centre stage, the green
 * seam inspects the finished device, then it lifts out before the next kit arrives.
 */
function Devices({ devices, progress, wide, reduce }: { devices: StageDevice[]; progress: React.MutableRefObject<number>; wide: boolean; reduce: boolean }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const uniforms = useMemo<ScanUniforms[]>(() => devices.map(() => createScanUniforms(FIX_COLOR)), [devices]);
  const assembly = useMemo(() => devices.map(() => ({ current: { value: 0, spread: 1 } as AssemblyState })), [devices]);
  const shown = useRef(progress.current);
  const box = useMemo(() => new THREE.Box3(), []);
  const ENTER = 3.4; // just below the frame when travel = -1
  const EXIT = 3.4; //  just above the frame when travel = 1
  const X = wide ? 0.95 : 0;
  // Phones: the caption occupies the lower part of the screen, so the device sits higher
  const BASE_Y = wide ? 0 : 0.72;

  useEffect(() => {
    devices.forEach((_, i) => {
      const g = groups.current[i];
      if (g) applyScan(g, uniforms[i]);
    });
  }, [devices, uniforms]);

  useFrame((state, dt) => {
    shown.current = damp(shown.current, progress.current, 8, Math.min(dt, 0.05));
    const p = shown.current;
    const t = state.clock.elapsedTime;
    devices.forEach((d, i) => {
      const g = groups.current[i];
      if (!g) return;
      const rest = REST[d.device];
      const off = p - i;
      const tr = travelAt(off);
      g.visible = tr > -1.1 && tr < 1.1;
      if (!g.visible) return;
      const asm = reduce ? 1 : assemblyAt(off);
      assembly[i].current.value = asm;
      assembly[i].current.spread = wide ? 1.4 : 0.5;
      const y = tr < 0 ? tr * ENTER : tr * EXIT;
      // exploded kits sit a touch smaller so every part stays in frame
      const s = (wide ? 1.0 : 0.66) * rest.scale * (0.8 + 0.2 * asm);
      g.position.set(X, BASE_Y + y + Math.sin(t * 0.8 + i) * 0.025 * (1 - Math.min(Math.abs(tr), 1)), 0);
      g.scale.setScalar(s);
      // a slow turn through the whole chapter shows the build from more than one side
      g.rotation.set(rest.rx - tr * 0.12, rest.ry + off * 0.7 + Math.sin(t * 0.3 + i) * 0.04, 0);

      const fix = reduce ? 1 : fixAt(off);
      const u = uniforms[i];
      if (fix > 0.001 && fix < 0.999) {
        g.updateMatrixWorld(true);
        box.setFromObject(g);
        u.uSweep.value = THREE.MathUtils.lerp(box.max.y + 0.05, box.min.y - 0.05, fix);
        u.uFlash.value = 1;
      } else u.uFlash.value = 0;
    });
  });

  return (
    <>
      {devices.map((d, i) => {
        const Model = MODEL[d.device];
        return (
          <group key={`${d.device}-${i}`} ref={(g) => { groups.current[i] = g; }} visible={false}>
            <AssemblyProvider value={assembly[i]}>
              <Model accent={d.accent} />
            </AssemblyProvider>
          </group>
        );
      })}
    </>
  );
}

export default function DeviceStage({
  devices,
  progress,
  active,
}: {
  devices: StageDevice[];
  progress: React.MutableRefObject<number>;
  /** false when the story section is off-screen: rendering pauses */
  active: boolean;
}) {
  const wide = useWideViewport();
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const camera = useMemo(() => ({ position: [0, 0.15, 7.2] as [number, number, number], fov: 32, near: 0.1, far: 50 }), []);
  return (
    <Canvas
      camera={camera}
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden
    >
      <StudioEnvironment />
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} />
      <directionalLight position={[-5, 2, -4]} intensity={0.9} color="#9fb7ff" />
      <Devices devices={devices} progress={progress} wide={wide} reduce={reduce} />
    </Canvas>
  );
}

function useWideViewport() {
  const [wide, setWide] = useState(() => (typeof window !== "undefined" ? window.innerWidth >= 900 : true));
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [setWide]);
  return wide;
}
