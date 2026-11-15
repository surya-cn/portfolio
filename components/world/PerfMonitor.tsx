"use client";

import { useEffect, useRef, useState } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { Stats } from "@react-three/drei";
import * as THREE from "three";

interface PerfStats {
  calls: number;
  triangles: number;
  textures: number;
  geometries: number;
  lights: {
    dir: number;
    hemi: number;
    point: number;
    spot: number;
    total: number;
  };
}

export function PerfHUD({ isDebugPerf }: { isDebugPerf: boolean }) {
  const [stats, setStats] = useState<PerfStats | null>(null);

  useEffect(() => {
    if (!isDebugPerf) return;

    const handleUpdate = (e: Event) => {
      const customEvt = e as CustomEvent<PerfStats>;
      if (customEvt.detail) {
        setStats(customEvt.detail);
      }
    };

    window.addEventListener("world-perf-update", handleUpdate);
    return () => {
      window.removeEventListener("world-perf-update", handleUpdate);
    };
  }, [isDebugPerf]);

  if (!isDebugPerf || !stats) return null;

  return (
    <>
      <style>{`
        div:has(> canvas[width="80"][height="48"]) {
          top: auto !important;
          bottom: 16px !important;
          left: 16px !important;
        }
      `}</style>
      <div className="fixed top-4 right-4 sm:top-5 sm:right-6 z-[100] p-3.5 rounded-xl bg-black/85 border border-emerald-500/60 text-white font-mono text-[14px] backdrop-blur-md shadow-[0_0_25px_rgba(0,0,0,0.8)] pointer-events-none select-none space-y-1.5">
      <div className="text-emerald-400 font-bold border-b border-zinc-800 pb-1 flex items-center justify-between gap-4">
        <span>PERF MONITOR (?debug=perf)</span>
        <span className="text-[14px] text-zinc-400">Fixed 60Hz</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 pt-1">
        <div>
          <span className="text-zinc-400">Draw Calls: </span>
          <span className="font-bold text-cyan-300">{stats.calls}</span>
        </div>
        <div>
          <span className="text-zinc-400">Triangles: </span>
          <span className="font-bold text-cyan-300">{(stats.triangles / 1000).toFixed(1)}k</span>
        </div>
        <div>
          <span className="text-zinc-400">Geometries: </span>
          <span className="font-bold text-zinc-200">{stats.geometries}</span>
        </div>
        <div>
          <span className="text-zinc-400">Textures: </span>
          <span className="font-bold text-zinc-200">{stats.textures}</span>
        </div>
      </div>
      <div className="pt-1 border-t border-zinc-800 text-[14px] text-zinc-400">
        <span>Active Lights: </span>
        <span className="text-amber-300 font-bold">{stats.lights.total}</span>
        <span className="text-zinc-500"> (Dir: {stats.lights.dir}, Hemi: {stats.lights.hemi}, Pt: {stats.lights.point}, Spot: {stats.lights.spot})</span>
      </div>
    </div>
    </>
  );
}

export function PerfReporter({ isDebugPerf }: { isDebugPerf: boolean }) {
  const { gl, scene } = useThree();
  const lastLogTime = useRef(0);
  const frameCalls = useRef(0);
  const frameTris = useRef(0);

  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);

  // Priority -1000: runs after all render passes and postprocessing to capture true counts
  useFrame(() => {
    frameCalls.current = gl.info.render.calls;
    frameTris.current = gl.info.render.triangles;
    gl.info.reset();
  }, -1000);

  useEffect(() => {
    (window as unknown as { __threeScene?: THREE.Scene }).__threeScene = scene;
    if (process.env.NEXT_PUBLIC_E2E) {
      (window as unknown as { __getRenderInfo?: () => unknown }).__getRenderInfo = () => ({
        calls: frameCalls.current,
        triangles: frameTris.current,
        textures: gl.info.memory.textures,
        geometries: gl.info.memory.geometries,
      });
    }
  }, [gl, scene]);

  useFrame((state) => {
    if (!isDebugPerf) return;

    const now = state.clock.getElapsedTime();
    if (now - lastLogTime.current < 1.0) return;
    lastLogTime.current = now;

    let dirCount = 0;
    let hemiCount = 0;
    let pointCount = 0;
    let spotCount = 0;

    scene.traverse((obj) => {
      if (obj instanceof THREE.DirectionalLight) dirCount++;
      else if (obj instanceof THREE.HemisphereLight) hemiCount++;
      else if (obj instanceof THREE.PointLight) pointCount++;
      else if (obj instanceof THREE.SpotLight) spotCount++;
    });

    const meshTypes: Record<string, number> = {};
    let meshCount = 0;
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Sprite).isSprite) {
        meshCount++;
        const key = obj.name || (obj as THREE.Mesh).geometry?.type || "unknown";
        meshTypes[key] = (meshTypes[key] || 0) + 1;
      }
    });

    const perfData: PerfStats & { meshTypes?: Record<string, number>; meshCount?: number } = {
      calls: frameCalls.current,
      triangles: frameTris.current,
      textures: gl.info.memory.textures,
      geometries: gl.info.memory.geometries,
      meshCount,
      meshTypes,
      lights: {
        dir: dirCount,
        hemi: hemiCount,
        point: pointCount,
        spot: spotCount,
        total: dirCount + hemiCount + pointCount + spotCount,
      },
    };

    console.log(
      `[PERF] Calls: ${perfData.calls} | Tris: ${perfData.triangles} | Lights: ${perfData.lights.total} (Dir: ${dirCount}, Hemi: ${hemiCount}, Pt: ${pointCount}, Spot: ${spotCount}) | Geoms: ${perfData.geometries} | Textures: ${perfData.textures}`
    );

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("world-perf-update", { detail: perfData }));
    }
  });

  if (!isDebugPerf) return null;

  return <Stats className="!fixed !left-4 !bottom-4 !z-[150]" />;
}
