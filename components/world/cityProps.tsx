"use client";

/**
 * Realistic Central Block street furniture (semi-realistic PBR pilot).
 *
 * - Bench and barrier: Poly Haven CC0 photoscans, simplified + meshopt/WebP compressed
 *   by scripts/build-city-props.mjs (public/models/city/*.glb).
 * - Lamp, bin and planter: modern shapes built here, finished with Poly Haven CC0
 *   PBR texture sets (public/textures/city/*.webp).
 * - Lighting: a Poly Haven HDRI used ONLY as envMap on these prop materials (never as the
 *   scene background or scene.environment), dimmed with dayFactor so night stays night.
 *
 * Geometry and materials are created once and shared by every instance of a prop kind.
 * Prop kinds never share materials with each other (WORLD_RULES rule 1).
 */

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useGLTF, useTexture } from "@react-three/drei";
import { useLoader } from "@react-three/fiber";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three-stdlib";

export const CITY_PROP_ASSETS = {
  bench: "/models/city/bench.glb",
  barrier: "/models/city/barrier.glb",
  hdri: "/hdri/potsdamer_platz_1k.hdr",
  concrete: {
    map: "/textures/city/brushed_concrete_diff.webp",
    normalMap: "/textures/city/brushed_concrete_nor.webp",
    arm: "/textures/city/brushed_concrete_arm.webp",
  },
  metal: {
    map: "/textures/city/metal_plate_diff.webp",
    normalMap: "/textures/city/metal_plate_nor.webp",
    arm: "/textures/city/metal_plate_arm.webp",
  },
} as const;

/** Env reflections: subtle at night, full by day. */
export function envIntensityFor(dayFactor: number): number {
  return THREE.MathUtils.lerp(0.18, 1.0, THREE.MathUtils.clamp(dayFactor, 0, 1));
}

export function usePropEnvMap(): THREE.Texture {
  const hdr = useLoader(RGBELoader, CITY_PROP_ASSETS.hdri);
  useMemo(() => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
  }, [hdr]);
  return hdr;
}

export function applyEnv(materials: THREE.Material[], env: THREE.Texture, dayFactor: number) {
  const intensity = envIntensityFor(dayFactor);
  for (const m of materials) {
    const sm = m as THREE.MeshStandardMaterial;
    if (!sm.isMeshStandardMaterial) continue;
    if (sm.envMap !== env) {
      sm.envMap = env;
      sm.needsUpdate = true;
    }
    sm.envMapIntensity = intensity;
  }
}

/** Loads one PBR set (diffuse / normal / packed AO-rough-metal) with real-world tiling. */
export function usePbrSet(
  set: { map: string; normalMap: string; arm: string },
  repeat: [number, number]
) {
  // Stable module-level input: drei memoizes on input identity (a fresh literal would
  // rebuild materials and recompile shaders on every render).
  const tex = useTexture(set);
  // Clone per prop kind: shares the image (single GPU upload) but keeps its own tiling,
  // so e.g. lamp and bin can tile the same metal set differently.
  return useMemo(() => {
    const prep = (t: THREE.Texture, srgb = false) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repeat[0], repeat[1]);
      c.anisotropy = 4;
      if (srgb) c.colorSpace = THREE.SRGBColorSpace;
      c.needsUpdate = true;
      return c;
    };
    return { map: prep(tex.map, true), normalMap: prep(tex.normalMap), arm: prep(tex.arm) };
  }, [tex, repeat]);
}

// ---------------------------------------------------------------------------
// Shared materials (one per prop kind, created lazily, reused by every instance)
// ---------------------------------------------------------------------------
function useLampMaterials() {
  const metal = usePbrSet(CITY_PROP_ASSETS.metal, LAMP_REPEAT);
  return useMemo(() => {
    const body = new THREE.MeshStandardMaterial({
      name: "city_lamp_metal",
      // Painted steel: even paint colour; the scan supplies surface normals, roughness and AO.
      // (The metal_plate albedo is a dark rusty brown, so it is not used as colour.)
      color: "#5f6875",
      normalMap: metal.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      aoMap: metal.arm,
      roughnessMap: metal.arm,
      roughness: 0.75,
      metalness: 0.35,
    });
    const lens = new THREE.MeshStandardMaterial({
      name: "city_lamp_lens",
      color: "#fff4d6",
      emissive: "#fef3c7",
      emissiveIntensity: 0.05,
      roughness: 0.25,
      metalness: 0,
    });
    return { body, lens };
  }, [metal]);
}
const LAMP_REPEAT: [number, number] = [1, 3];

function useBinMaterial() {
  const metal = usePbrSet(CITY_PROP_ASSETS.metal, BIN_REPEAT);
  return useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        name: "city_bin_metal",
        color: "#4d5866",
        normalMap: metal.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        aoMap: metal.arm,
        roughnessMap: metal.arm,
        roughness: 0.8,
        metalness: 0.3,
      }),
    [metal]
  );
}
const BIN_REPEAT: [number, number] = [2, 1];

function usePlanterMaterials() {
  const concrete = usePbrSet(CITY_PROP_ASSETS.concrete, PLANTER_REPEAT);
  return useMemo(() => {
    const box = new THREE.MeshStandardMaterial({
      name: "city_planter_concrete",
      color: "#c9c5bd",
      map: concrete.map,
      normalMap: concrete.normalMap,
      aoMap: concrete.arm,
      roughnessMap: concrete.arm,
      metalnessMap: concrete.arm,
      roughness: 1,
      metalness: 0,
    });
    const foliage = new THREE.MeshStandardMaterial({
      name: "city_planter_foliage",
      color: "#2f5a2c",
      roughness: 0.95,
      metalness: 0,
    });
    return { box, foliage };
  }, [concrete]);
}
const PLANTER_REPEAT: [number, number] = [1, 1];

// ---------------------------------------------------------------------------
// Shared geometry (module-level singletons; built once per session)
// ---------------------------------------------------------------------------
let LAMP_GEOMETRY: { body: THREE.BufferGeometry; lens: THREE.BufferGeometry } | null = null;
function getLampGeometry() {
  if (LAMP_GEOMETRY) return LAMP_GEOMETRY;
  const parts: THREE.BufferGeometry[] = [];

  // Ground flange plate + base sleeve
  parts.push(new THREE.CylinderGeometry(0.17, 0.18, 0.04, 24).translate(0, 0.02, 0));
  parts.push(new THREE.CylinderGeometry(0.105, 0.12, 0.55, 20).translate(0, 0.315, 0));
  // Tapered pole
  parts.push(new THREE.CylinderGeometry(0.055, 0.085, 4.5, 20).translate(0, 2.84, 0));
  // Pole top cap
  parts.push(new THREE.CylinderGeometry(0.06, 0.055, 0.06, 20).translate(0, 5.12, 0));
  // Slim arm, rising slightly toward the head
  const arm = new THREE.CylinderGeometry(0.03, 0.04, 0.82, 12);
  arm.rotateZ(Math.PI / 2 - 0.08);
  arm.translate(0.4, 5.06, 0);
  parts.push(arm);
  // Flat LED head with rounded edges
  parts.push(new RoundedBoxGeometry(0.62, 0.075, 0.26, 3, 0.03).translate(0.82, 5.1, 0));

  const body = mergeGeometries(parts.map((g) => g.toNonIndexed()), false)!;
  parts.forEach((g) => g.dispose());
  body.computeBoundingSphere();

  // Emissive LED lens on the underside of the head
  const lens = new THREE.PlaneGeometry(0.5, 0.18).rotateX(Math.PI / 2).translate(0.82, 5.06, 0);
  LAMP_GEOMETRY = { body, lens };
  return LAMP_GEOMETRY;
}

let BIN_GEOMETRY: THREE.BufferGeometry | null = null;
function getBinGeometry() {
  if (BIN_GEOMETRY) return BIN_GEOMETRY;
  const parts = [
    new THREE.CylinderGeometry(0.26, 0.24, 0.82, 28).translate(0, 0.43, 0), // body
    new THREE.CylinderGeometry(0.255, 0.255, 0.03, 28).translate(0, 0.035, 0), // kick ring
    new THREE.CylinderGeometry(0.285, 0.275, 0.08, 28).translate(0, 0.88, 0), // lid rim
    new THREE.SphereGeometry(0.27, 28, 8, 0, Math.PI * 2, 0, Math.PI / 6).scale(1, 0.35, 1).translate(0, 0.89, 0), // domed lid
  ];
  BIN_GEOMETRY = mergeGeometries(parts.map((g) => g.toNonIndexed()), false)!;
  parts.forEach((g) => g.dispose());
  BIN_GEOMETRY.computeBoundingSphere();
  return BIN_GEOMETRY;
}

let PLANTER_GEOMETRY: { box: THREE.BufferGeometry; foliage: THREE.BufferGeometry } | null = null;
function getPlanterGeometry() {
  if (PLANTER_GEOMETRY) return PLANTER_GEOMETRY;
  const box = new RoundedBoxGeometry(1.4, 0.7, 1.4, 3, 0.05).translate(0, 0.35, 0);

  // Clipped shrub mass: three overlapping lumpy domes with deterministic jitter
  const domes: THREE.BufferGeometry[] = [];
  const seeds: [number, number, number, number][] = [
    [0, 0.9, 0, 0.62],
    [-0.28, 0.82, 0.22, 0.42],
    [0.3, 0.84, -0.18, 0.44],
  ];
  seeds.forEach(([x, y, z, r], si) => {
    // Weld the icosphere so jitter keeps the surface closed and normals shade smoothly
    const raw = new THREE.IcosahedronGeometry(r, 3);
    raw.deleteAttribute("normal");
    raw.deleteAttribute("uv");
    const g = mergeVertices(raw);
    raw.dispose();
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const n = Math.sin(i * 12.9898 + si * 78.233) * 43758.5453;
      const jitter = 1 + ((n - Math.floor(n)) - 0.5) * 0.12;
      pos.setXYZ(i, pos.getX(i) * jitter, pos.getY(i) * jitter * 0.8, pos.getZ(i) * jitter);
    }
    g.computeVertexNormals();
    g.translate(x, y, z);
    domes.push(g);
  });
  const foliage = mergeGeometries(domes, false)!;
  domes.forEach((g) => g.dispose());
  PLANTER_GEOMETRY = { box, foliage };
  return PLANTER_GEOMETRY;
}

// ---------------------------------------------------------------------------
// Prop visuals (colliders stay in CityBlock so layout and physics are unchanged)
// ---------------------------------------------------------------------------
export function LampVisual({ dayFactor, lit }: { dayFactor: number; lit: boolean }) {
  const env = usePropEnvMap();
  const geo = getLampGeometry();
  const mats = useLampMaterials();
  useEffect(() => applyEnv([mats.body], env, dayFactor), [mats, env, dayFactor]);
  useEffect(() => {
    mats.lens.emissiveIntensity = lit ? 2.2 : 0.05;
  }, [mats, lit]);
  return (
    <>
      <mesh geometry={geo.body} material={mats.body} receiveShadow />
      <mesh geometry={geo.lens} material={mats.lens} />
    </>
  );
}

export function BinVisual({ dayFactor }: { dayFactor: number }) {
  const env = usePropEnvMap();
  const mat = useBinMaterial();
  useEffect(() => applyEnv([mat], env, dayFactor), [mat, env, dayFactor]);
  return <mesh geometry={getBinGeometry()} material={mat} receiveShadow />;
}

export function PlanterVisual({ dayFactor }: { dayFactor: number }) {
  const env = usePropEnvMap();
  const geo = getPlanterGeometry();
  const mats = usePlanterMaterials();
  useEffect(() => applyEnv([mats.box], env, dayFactor), [mats, env, dayFactor]);
  return (
    <>
      <mesh geometry={geo.box} material={mats.box} receiveShadow />
      <mesh geometry={geo.foliage} material={mats.foliage} />
    </>
  );
}

function useSharedGltfScene(url: string, dayFactor: number) {
  const env = usePropEnvMap();
  const { scene } = useGLTF(url);
  const materials = useMemo(() => {
    const list: THREE.Material[] = [];
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.receiveShadow = true;
        const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        ms.forEach((m) => !list.includes(m) && list.push(m));
      }
    });
    return list;
  }, [scene]);
  useEffect(() => applyEnv(materials, env, dayFactor), [materials, env, dayFactor]);
  // Shallow clone: shares geometry + materials across instances (no extra GPU memory)
  return useMemo(() => scene.clone(), [scene]);
}

export function BenchVisual({ dayFactor }: { dayFactor: number }) {
  const obj = useSharedGltfScene(CITY_PROP_ASSETS.bench, dayFactor);
  return <primitive object={obj} />;
}

export function BarrierVisual({ dayFactor, scale = 1 }: { dayFactor: number; scale?: number }) {
  const obj = useSharedGltfScene(CITY_PROP_ASSETS.barrier, dayFactor);
  return <primitive object={obj} scale={scale} />;
}

useGLTF.preload(CITY_PROP_ASSETS.bench);
useGLTF.preload(CITY_PROP_ASSETS.barrier);
if (typeof window !== "undefined") {
  useLoader.preload(RGBELoader, CITY_PROP_ASSETS.hdri);
  useTexture.preload([CITY_PROP_ASSETS.concrete.map, CITY_PROP_ASSETS.concrete.normalMap, CITY_PROP_ASSETS.concrete.arm]);
  useTexture.preload([CITY_PROP_ASSETS.metal.normalMap, CITY_PROP_ASSETS.metal.arm]);
}

// ---------------------------------------------------------------------------
// Street tree: tapered trunk + branches (CC0 bark) and an alpha-cutout crown of
// leaf-cluster cards (composited from CC0 photographed leaves by
// scripts/build-city-trees.mjs). ~3 shared shape variants; 2 draw calls per tree.
// ---------------------------------------------------------------------------
export const CITY_TREE_ASSETS = {
  leaves: "/textures/city/tree_leaves.webp",
  bark: {
    map: "/textures/city/tree_bark_diff.webp",
    normalMap: "/textures/city/tree_bark_nor.webp",
    arm: "/textures/city/tree_bark_arm.webp",
  },
} as const;

// Crown kept within a 1.4 m radius so it never clips the facades at |x| = 11 m
const TREE_CROWN = { centerY: 4.35, rx: 1.35, ry: 1.55, cards: 95, cardMin: 0.95, cardMax: 1.35 };

function seededRandom(seed: number) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const TREE_GEOMETRY: { bark: THREE.BufferGeometry; leaves: THREE.BufferGeometry }[] = [];
function getTreeGeometry(variant: number) {
  if (TREE_GEOMETRY[variant]) return TREE_GEOMETRY[variant];
  const rnd = seededRandom(17 + variant * 131);

  // Trunk + branches
  const parts: THREE.BufferGeometry[] = [];
  const trunkH = 2.9 + rnd() * 0.3;
  const trunk = new THREE.CylinderGeometry(0.1, 0.16, trunkH, 12, 4);
  trunk.translate(0, trunkH / 2, 0);
  parts.push(trunk);
  const branchCount = 5;
  for (let i = 0; i < branchCount; i++) {
    const len = 1.1 + rnd() * 0.5;
    const b = new THREE.CylinderGeometry(0.025, 0.07, len, 8);
    b.translate(0, len / 2, 0);
    const tilt = 0.55 + rnd() * 0.35;
    const yaw = (i / branchCount) * Math.PI * 2 + rnd() * 0.6;
    b.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, "YXZ")));
    b.translate(0, trunkH - 0.35 - rnd() * 0.4, 0);
    parts.push(b);
  }
  const bark = mergeGeometries(parts.map((g) => g.toNonIndexed()), false)!;
  parts.forEach((g) => g.dispose());
  bark.computeBoundingSphere();

  // Crown cards
  const center = new THREE.Vector3(0, TREE_CROWN.centerY, 0);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const quad = [0, 1, 2, 0, 2, 3];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let c = 0; c < TREE_CROWN.cards; c++) {
    // Point inside the ellipsoid, biased toward the shell
    const u = rnd() * 2 - 1;
    const th = rnd() * Math.PI * 2;
    const r = Math.pow(rnd(), 0.35);
    const s = Math.sqrt(1 - u * u);
    const p = new THREE.Vector3(
      s * Math.cos(th) * TREE_CROWN.rx * r,
      u * TREE_CROWN.ry * r,
      s * Math.sin(th) * TREE_CROWN.rx * r
    ).add(center);
    const size = TREE_CROWN.cardMin + rnd() * (TREE_CROWN.cardMax - TREE_CROWN.cardMin);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * Math.PI, rnd() * Math.PI * 2, rnd() * Math.PI));
    for (const k of quad) {
      const [cx, cy] = corners[k];
      v.set(cx * size, cy * size, 0).applyQuaternion(q).add(p);
      pos.push(v.x, v.y, v.z);
      // Spherical "crown" normals: shade the canopy as one soft volume
      n.copy(v).sub(center).multiply(new THREE.Vector3(1 / TREE_CROWN.rx, 1 / TREE_CROWN.ry, 1 / TREE_CROWN.rx)).normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(cx + 0.5, cy + 0.5);
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  leaves.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  leaves.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  leaves.computeBoundingSphere();

  TREE_GEOMETRY[variant] = { bark, leaves };
  return TREE_GEOMETRY[variant];
}

function useTreeMaterials() {
  const bark = usePbrSet(CITY_TREE_ASSETS.bark, TREE_BARK_REPEAT);
  const leafTex = useTexture(CITY_TREE_ASSETS.leaves);
  return useMemo(() => {
    const t = leafTex.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    const trunk = new THREE.MeshStandardMaterial({
      name: "city_tree_bark",
      color: "#c9c3bb",
      map: bark.map,
      normalMap: bark.normalMap,
      aoMap: bark.arm,
      roughnessMap: bark.arm,
      roughness: 1,
      metalness: 0,
    });
    const leaves = new THREE.MeshStandardMaterial({
      name: "city_tree_leaves",
      map: t,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0,
      color: "#b9c9a8",
    });
    return { trunk, leaves };
  }, [bark, leafTex]);
}
const TREE_BARK_REPEAT: [number, number] = [1, 2.5];

export function TreeVisual({ variant, dayFactor }: { variant: number; dayFactor: number }) {
  const env = usePropEnvMap();
  const geo = getTreeGeometry(((variant % 3) + 3) % 3);
  const mats = useTreeMaterials();
  useEffect(() => applyEnv([mats.trunk, mats.leaves], env, dayFactor * 0.6), [mats, env, dayFactor]);
  return (
    <>
      <mesh geometry={geo.bark} material={mats.trunk} receiveShadow />
      <mesh geometry={geo.leaves} material={mats.leaves} />
    </>
  );
}

if (typeof window !== "undefined") {
  useTexture.preload(CITY_TREE_ASSETS.leaves);
  useTexture.preload([CITY_TREE_ASSETS.bark.map, CITY_TREE_ASSETS.bark.normalMap, CITY_TREE_ASSETS.bark.arm]);
}
