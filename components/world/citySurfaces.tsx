"use client";

/**
 * Realistic Central Block surfaces: building facades, road, sidewalks and curbs.
 *
 * - Textures are Poly Haven CC0 PBR sets (public/textures/city), built by
 *   scripts/build-city-props.mjs.
 * - Geometry UVs are rewritten in METRES (metricBoxGeometry / metricUv), so every building
 *   and road segment gets the same real-world texel density regardless of its size, while the
 *   BUILDINGS / road layout data stays untouched.
 * - Facade windows are drawn in the shader from those metric UVs: per-floor bays, a glazed
 *   storefront at street level, a solid parapet band at the top, metal frames, reflective glass.
 *   Lit windows use the LOCKED window palette (AGENTS.md rule: >= 7:1 window contrast) and are
 *   anti-aliased with screen-space derivatives, fading to average coverage when sub-pixel so
 *   the grid never shimmers (WORLD_RULES rule 1).
 * - One material per surface kind; kinds never share materials (WORLD_RULES rule 1).
 */

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import { envIntensityFor, usePropEnvMap } from "./cityProps";

const TEX = "/textures/city";
type PbrSet = { map: string; normalMap: string; arm: string };
const set = (name: string): PbrSet => ({
  map: `${TEX}/${name}_diff.webp`,
  normalMap: `${TEX}/${name}_nor.webp`,
  arm: `${TEX}/${name}_arm.webp`,
});

// Real-world tile size of each texture set in metres (from Poly Haven metadata)
export const CITY_SURFACE_SETS = {
  facade: [
    // gain = linear albedo multiplier, calibrated from each texture's measured average colour
    { pbr: set("rectangular_facade_tiles_02"), tileM: 2.1, gain: 1.15 }, // variant 0: warm terracotta tiles
    { pbr: set("concrete_wall_004"), tileM: 4.0, gain: 1.0 }, //             variant 1: light precast panels
    { pbr: set("concrete_tile_facade"), tileM: 2.1, gain: 2.2 }, //          variant 2: dark ribbed cladding (avg 54,56,60)
  ],
  asphalt: { pbr: set("asphalt_04"), tileM: 4.0 },
  paving: { pbr: set("rectangular_paving"), tileM: 2.0 },
  curb: { pbr: set("brushed_concrete"), tileM: 1.5 },
} as const;

// ---------------------------------------------------------------------------
// Metric-UV geometry helpers
// ---------------------------------------------------------------------------

/**
 * BoxGeometry whose UVs are in metres on every face, plus an `aFace` attribute
 * (faceWidth, faceHeight, isWall) used by the facade shader to lay out windows.
 * Face order matches THREE.BoxGeometry: +x, -x, +y, -y, +z, -z (4 vertices each).
 */
export function metricBoxGeometry(w: number, h: number, d: number): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number, number][] = [
    [d, h, 1], [d, h, 1], // +x, -x walls
    [w, d, 0], [w, d, 0], // +y roof, -y floor
    [w, h, 1], [w, h, 1], // +z, -z walls
  ];
  const face = new Float32Array(uv.count * 3);
  for (let f = 0; f < 6; f++) {
    const [fw, fh, wall] = dims[f];
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * fw, uv.getY(i) * fh);
      face.set([fw, fh, wall], i * 3);
    }
  }
  uv.needsUpdate = true;
  g.setAttribute("aFace", new THREE.BufferAttribute(face, 3));
  return g;
}

/** Scales a 0..1 UV set (plane, circle) to metres. */
export function metricUv<T extends THREE.BufferGeometry>(g: T, sizeU: number, sizeV: number): T {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sizeU, uv.getY(i) * sizeV);
  uv.needsUpdate = true;
  return g;
}

// ---------------------------------------------------------------------------
// Texture loading (clones per surface kind so tiling never conflicts with props)
// ---------------------------------------------------------------------------
function usePbr(pbr: PbrSet, tileM: number) {
  // Pass the stable module-level set: drei memoizes on input identity, so a fresh object
  // literal here would rebuild textures, materials and shaders on every render.
  const loaded = useTexture(pbr);
  return useMemo(() => {
    const prep = (t: THREE.Texture, srgb = false) => {
      const c = t.clone(); // shares the image source (single GPU upload), own repeat
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(1 / tileM, 1 / tileM);
      c.anisotropy = 8;
      if (srgb) c.colorSpace = THREE.SRGBColorSpace;
      c.needsUpdate = true;
      return c;
    };
    return { map: prep(loaded.map, true), normalMap: prep(loaded.normalMap), arm: prep(loaded.arm) };
  }, [loaded, tileM]);
}

function pbrMaterial(
  name: string,
  tex: { map: THREE.Texture; normalMap: THREE.Texture; arm: THREE.Texture },
  extra: THREE.MeshStandardMaterialParameters = {}
) {
  return new THREE.MeshStandardMaterial({
    name,
    map: tex.map,
    normalMap: tex.normalMap,
    aoMap: tex.arm,
    roughnessMap: tex.arm,
    metalnessMap: tex.arm,
    roughness: 1,
    metalness: 1,
    ...extra,
  });
}

// ---------------------------------------------------------------------------
// Facade shader (windows from metric UVs)
// ---------------------------------------------------------------------------
const FACADE_VERTEX_PARS = /* glsl */ `
attribute vec3 aFace;
varying vec2 vMetric;
varying vec3 vFace;
`;
const FACADE_VERTEX_MAIN = /* glsl */ `
vMetric = uv;
vFace = aFace;
`;

const FACADE_FRAGMENT_PARS = /* glsl */ `
varying vec2 vMetric;
varying vec3 vFace;
uniform float uSeed;
float gFacadeFade; // sub-pixel fade, computed once in facadeWindows() and reused for emission

float fHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453);
}
// Anti-aliased "inside [a,b]" along one axis
float fBand(float x, float a, float b) {
  float w = fwidth(x) * 0.75 + 1e-4;
  return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x));
}

// Window layout constants (metres)
const float SIDE_MARGIN = 0.6;
const float BAY_TARGET = 2.2;
const float GROUND_H = 4.4;
const float FLOOR_H = 3.4;
const float PARAPET = 1.4;
const float SILL = 0.9;
const float WIN_H = 1.9;
const float FRAME = 0.07;

// Returns: x = glass mask, y = frame mask, z = lit (0/1), w = palette index
vec4 facadeWindows() {
  gFacadeFade = 0.0;
  if (vFace.z < 0.5) return vec4(0.0);
  float W = vFace.x;
  float H = vFace.y;
  float u = vMetric.x - SIDE_MARGIN;
  float v = vMetric.y;
  float usable = W - 2.0 * SIDE_MARGIN;
  if (usable < 1.0) return vec4(0.0);

  float nb = max(1.0, floor(usable / BAY_TARGET));
  float bayW = usable / nb;
  float bay = floor(u / bayW);
  float bu = u - bay * bayW;
  float inBays = fBand(u, 0.0, usable);

  // Upper floors
  float fv = v - GROUND_H;
  float floorIdx = floor(fv / FLOOR_H);
  float fy = fv - floorIdx * FLOOR_H;
  float floorTop = GROUND_H + floorIdx * FLOOR_H + SILL + WIN_H;
  float hasUpper = step(0.0, fv) * step(floorTop, H - PARAPET);
  float winW = bayW * 0.62;
  float x0 = (bayW - winW) * 0.5;
  float upGlass = fBand(bu, x0, x0 + winW) * fBand(fy, SILL, SILL + WIN_H) * hasUpper;
  float upOuter = fBand(bu, x0 - FRAME, x0 + winW + FRAME) * fBand(fy, SILL - FRAME, SILL + WIN_H + FRAME) * hasUpper;

  // Street-level storefront glazing
  float isGround = 1.0 - step(GROUND_H, v);
  float sx0 = bayW * 0.07;
  float stGlass = fBand(bu, sx0, bayW - sx0) * fBand(v, 0.45, 3.65) * isGround;
  float stOuter = fBand(bu, sx0 - FRAME, bayW - sx0 + FRAME) * fBand(v, 0.45 - FRAME, 3.65 + FRAME) * isGround;

  float glass = max(upGlass, stGlass) * inBays;
  float frame = clamp(max(upOuter, stOuter) * inBays - glass, 0.0, 1.0);

  // Sub-pixel fade: when a window cell spans < ~2 px, blend toward average coverage
  float px = max(fwidth(vMetric.x), fwidth(vMetric.y));
  float fade = smoothstep(0.35, 1.2, px);
  gFacadeFade = fade;
  glass = mix(glass, 0.3 * inBays, fade);
  frame = mix(frame, 0.08, fade);

  float cellY = (isGround > 0.5) ? -1.0 : floorIdx;
  float h = fHash(vec2(bay, cellY) + vec2(floor(W * 7.0), floor(H * 3.0)));
  // Sub-pixel cells: lit state fades to the average lit fraction so distant facades never flicker
  float lit = mix(step(0.35, h), 0.65, fade);
  float paletteIdx = floor(h * 5.0);
  return vec4(glass, frame, lit, paletteIdx);
}

// LOCKED window palette (same as the original city windows)
vec3 windowPalette(float idx) {
  if (idx < 0.5) return vec3(0.996, 0.988, 0.910); // #fefce8
  if (idx < 1.5) return vec3(0.996, 0.941, 0.541); // #fef08a
  if (idx < 2.5) return vec3(0.878, 0.949, 0.996); // #e0f2fe
  if (idx < 3.5) return vec3(0.992, 0.878, 0.278); // #fde047
  return vec3(0.796, 0.835, 0.882);                 // #cbd5e1
}
`;

function applyFacadeShader(material: THREE.MeshStandardMaterial, seed: number) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSeed = { value: seed };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${FACADE_VERTEX_PARS}`)
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n${FACADE_VERTEX_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FACADE_FRAGMENT_PARS}`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec4 fw = facadeWindows();
        // Tinted glass; lit interiors come through emission (subtle by day, strong at night)
        vec3 winColor = mix(vec3(0.030, 0.040, 0.055), windowPalette(fw.w) * 0.10, fw.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.18, 0.21), fw.y);    // aluminium frames
        diffuseColor.rgb = mix(diffuseColor.rgb, winColor, fw.x);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.45, fw.y);
        roughnessFactor = mix(roughnessFactor, 0.12, fw.x);`
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.7, fw.y);
        metalnessFactor = mix(metalnessFactor, 0.55, fw.x);`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, max(fw.x, fw.y)));`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 litColor = mix(windowPalette(fw.w), vec3(0.93, 0.92, 0.78), gFacadeFade); // average palette
        totalEmissiveRadiance *= litColor * fw.z * fw.x;`
      );
  };
  // All facade variants share one compiled program; uSeed differs per material
  material.customProgramCacheKey = () => "city-facade-v1";
}

// ---------------------------------------------------------------------------
// Public hooks
// ---------------------------------------------------------------------------

/** Three facade materials (one per BuildingDef.variant) with shader windows. */
export function useFacadeMaterials(dayFactor: number): THREE.MeshStandardMaterial[] {
  const env = usePropEnvMap();
  const t0 = usePbr(CITY_SURFACE_SETS.facade[0].pbr, CITY_SURFACE_SETS.facade[0].tileM);
  const t1 = usePbr(CITY_SURFACE_SETS.facade[1].pbr, CITY_SURFACE_SETS.facade[1].tileM);
  const t2 = usePbr(CITY_SURFACE_SETS.facade[2].pbr, CITY_SURFACE_SETS.facade[2].tileM);
  const mats = useMemo(
    () =>
      [t0, t1, t2].map((t, i) => {
        const m = pbrMaterial(`city_facade_${i}`, t, {
          color: new THREE.Color().setRGB(
            CITY_SURFACE_SETS.facade[i].gain,
            CITY_SURFACE_SETS.facade[i].gain,
            CITY_SURFACE_SETS.facade[i].gain
          ),
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: 0.35,
          envMap: env,
        });
        applyFacadeShader(m, 101 + i * 101);
        return m;
      }),
    [t0, t1, t2, env]
  );
  useEffect(() => {
    // Night glow matches the original city windows; daylight interiors are dimmer behind glass
    const glow = THREE.MathUtils.lerp(0.85, 0.035, dayFactor);
    const envI = envIntensityFor(dayFactor);
    mats.forEach((m) => {
      m.emissiveIntensity = glow;
      m.envMapIntensity = envI;
    });
  }, [mats, dayFactor]);
  return mats;
}

/** Asphalt, sidewalk paving and curb concrete. Tints keep night readable (WORLD_RULES rule 2). */
export function useGroundMaterials(dayFactor: number) {
  const env = usePropEnvMap();
  const a = usePbr(CITY_SURFACE_SETS.asphalt.pbr, CITY_SURFACE_SETS.asphalt.tileM);
  const p = usePbr(CITY_SURFACE_SETS.paving.pbr, CITY_SURFACE_SETS.paving.tileM);
  const c = usePbr(CITY_SURFACE_SETS.curb.pbr, CITY_SURFACE_SETS.curb.tileM);
  const mats = useMemo(() => {
    const offset = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    return {
      asphalt: pbrMaterial("city_asphalt", a, { envMap: env, ...offset }),
      paving: pbrMaterial("city_paving", p, { envMap: env, ...offset }),
      curb: pbrMaterial("city_curb", c, { envMap: env }),
    };
  }, [a, p, c, env]);
  useEffect(() => {
    const envI = envIntensityFor(dayFactor) * 0.6;
    mats.asphalt.color.lerpColors(new THREE.Color("#7285a6"), new THREE.Color("#94a1b2"), dayFactor);
    mats.paving.color.lerpColors(new THREE.Color("#8f99a8"), new THREE.Color("#f4f1ec"), dayFactor);
    mats.curb.color.lerpColors(new THREE.Color("#959eab"), new THREE.Color("#ffffff"), dayFactor);
    for (const m of [mats.asphalt, mats.paving, mats.curb]) m.envMapIntensity = envI;
  }, [mats, dayFactor]);
  return mats;
}

// Start downloading surface textures as soon as the world bundle loads (during the loading screen)
if (typeof window !== "undefined") {
  const all = [
    ...CITY_SURFACE_SETS.facade.map((f) => f.pbr),
    CITY_SURFACE_SETS.asphalt.pbr,
    CITY_SURFACE_SETS.paving.pbr,
    CITY_SURFACE_SETS.curb.pbr,
  ];
  for (const p of all) useTexture.preload([p.map, p.normalMap, p.arm]);
}
