"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export interface DistrictSkyConfig {
  cloudCoverage: number;
  skyTint: string;
  fogNearDay: number;
  fogFarDay: number;
  fogNearNight: number;
  fogFarNight: number;
}

export const SKY_DISTRICT_CONFIGS: Record<string, DistrictSkyConfig> = {
  "green-valley": {
    cloudCoverage: 0.35,
    skyTint: "#ffffff",
    fogNearDay: 85,
    fogFarDay: 240,
    fogNearNight: 65,
    fogFarNight: 200,
  },
  valley: {
    cloudCoverage: 0.35,
    skyTint: "#ffffff",
    fogNearDay: 85,
    fogFarDay: 240,
    fogNearNight: 65,
    fogFarNight: 200,
  },
  city: {
    cloudCoverage: 0.30,
    skyTint: "#fef3c7", // Warm urban atmosphere wash
    fogNearDay: 75,
    fogFarDay: 230,
    fogNearNight: 60,
    fogFarNight: 195,
  },
  arcade: {
    cloudCoverage: 0.25,
    skyTint: "#38bdf8", // Subtle cyan cyber glow
    fogNearDay: 65,
    fogFarDay: 200,
    fogNearNight: 55,
    fogFarNight: 180,
  },
  skills: {
    cloudCoverage: 0.28,
    skyTint: "#e2e8f0", // Clean industrial steel tint
    fogNearDay: 75,
    fogFarDay: 220,
    fogNearNight: 60,
    fogFarNight: 190,
  },
  contact: {
    cloudCoverage: 0.32,
    skyTint: "#fbcfe8", // Transmission twilight blush
    fogNearDay: 80,
    fogFarDay: 240,
    fogNearNight: 65,
    fogFarNight: 210,
  },
};

// =========================================================================
// BAKED PROCEDURAL ASSETS (Generated ONCE at load time, 0 per-frame noise)
// =========================================================================
let CACHED_CLOUD_TEX: THREE.CanvasTexture | null = null;
let CACHED_MOON_TEX: THREE.CanvasTexture | null = null;

function getTileableCloudTexture(): THREE.CanvasTexture {
  if (CACHED_CLOUD_TEX) return CACHED_CLOUD_TEX;
  if (typeof document === "undefined") {
    return new THREE.CanvasTexture({} as HTMLCanvasElement);
  }

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // Periodic lattice noise: grid of 16x16 control points
  const GRID = 16;
  const randTable = new Float32Array(GRID * GRID);
  let s = 1234567;
  for (let i = 0; i < GRID * GRID; i++) {
    s = (s * 16807) % 2147483647;
    randTable[i] = s / 2147483647;
  }
  const getVal = (gx: number, gy: number) => {
    const x = ((gx % GRID) + GRID) % GRID;
    const y = ((gy % GRID) + GRID) % GRID;
    return randTable[y * GRID + x];
  };

  const smooth = (t: number) => t * t * (3 - 2 * t);

  // Fill pixels with 2 octaves of seamlessly periodic noise
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Octave 1 (period 16)
      const fx1 = (x / size) * GRID;
      const fy1 = (y / size) * GRID;
      const x0 = Math.floor(fx1), y0 = Math.floor(fy1);
      const x1 = x0 + 1, y1 = y0 + 1;
      const sx = smooth(fx1 - x0), sy = smooth(fy1 - y0);
      const n00 = getVal(x0, y0), n10 = getVal(x1, y0);
      const n01 = getVal(x0, y1), n11 = getVal(x1, y1);
      const oct1 = (1 - sy) * ((1 - sx) * n00 + sx * n10) + sy * ((1 - sx) * n01 + sx * n11);

      // Octave 2 (period 32)
      const fx2 = fx1 * 2, fy2 = fy1 * 2;
      const x0_2 = Math.floor(fx2), y0_2 = Math.floor(fy2);
      const x1_2 = x0_2 + 1, y1_2 = y0_2 + 1;
      const sx2 = smooth(fx2 - x0_2), sy2 = smooth(fy2 - y0_2);
      const n00_2 = getVal(x0_2, y0_2), n10_2 = getVal(x1_2, y0_2);
      const n01_2 = getVal(x0_2, y1_2), n11_2 = getVal(x1_2, y1_2);
      const oct2 = (1 - sy2) * ((1 - sx2) * n00_2 + sx2 * n10_2) + sy2 * ((1 - sx2) * n01_2 + sx2 * n11_2);

      const val = Math.min(255, Math.max(0, Math.floor((oct1 * 0.72 + oct2 * 0.28) * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  CACHED_CLOUD_TEX = tex;
  return tex;
}

function getBakedMoonTexture(): THREE.CanvasTexture {
  if (CACHED_MOON_TEX) return CACHED_MOON_TEX;
  if (typeof document === "undefined") {
    return new THREE.CanvasTexture({} as HTMLCanvasElement);
  }

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Base lunar reflective silvery surface
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, 128, 128);

  // Subtle darker maria patches (craters and basaltic plains)
  ctx.fillStyle = "rgba(100, 116, 139, 0.45)";
  ctx.beginPath();
  ctx.arc(46, 46, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(76, 38, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(42, 78, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(80, 72, 19, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  CACHED_MOON_TEX = tex;
  return tex;
}

// =========================================================================
// GLSL SHADER DEFINITIONS
// =========================================================================
const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDirection;

  void main() {
    vWorldDirection = position;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vWorldDirection;

  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uMoonTangent;
  uniform vec3 uMoonBitangent;

  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uDuskGlowColor;
  uniform float uTwilightFactor;
  uniform float uDayFactor;
  uniform float uTime;
  uniform float uCloudCoverage;

  uniform sampler2D uCloudTex;
  uniform sampler2D uMoonTex;

  uniform vec3 uSunDiscColor;
  uniform vec3 uSunGlowColor;
  uniform vec3 uMoonDiscColor;
  uniform vec3 uMoonGlowColor;
  uniform vec3 uCloudTopColor;
  uniform vec3 uCloudBottomColor;
  uniform vec3 uDistrictTint;

  void main() {
    vec3 v = normalize(vWorldDirection);
    float h = v.y;

    // 1. Sky Gradient (Continuous elevation-driven vertical blend)
    float hClamped = clamp((h + 0.08) / 1.08, 0.0, 1.0);
    vec3 skyGrad = mix(uHorizonColor, uZenithColor, pow(hClamped, 0.55));

    // Twilight horizon glow concentrated in sun azimuth direction
    vec3 horizDir = normalize(vec3(v.x, 0.0, v.z) + 0.0001);
    vec3 sunHorizDir = normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + 0.0001);
    float sunAzimuth = max(0.0, dot(horizDir, sunHorizDir));
    float horizonBand = exp(-abs(h) * 5.5);
    skyGrad += uDuskGlowColor * pow(sunAzimuth, 3.5) * horizonBand * uTwilightFactor;
    skyGrad = mix(skyGrad, skyGrad * uDistrictTint, 0.35);

    // Screen-space high-frequency dither to prevent 8-bit banding
    float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    skyGrad += vec3(dither);

    // 2. Sun Disc & Soft Halo (Computed in Direction Space - Zero Screen Edge Stretch!)
    float dotSun = dot(v, uSunDir);
    float cosSunR = 0.99935; // ~0.036 rad angular radius
    float sunDisc = smoothstep(cosSunR - 0.0003, cosSunR + 0.0003, dotSun);
    float sunGlow = pow(max(0.0, dotSun), 384.0) * 0.7;
    float horizonBoost = 1.0 + 2.0 * exp(-max(0.0, uSunDir.y) * 6.0);
    float sunHalo = pow(max(0.0, dotSun), 20.0) * 0.45 * horizonBoost;
    vec3 sunLight = (sunDisc * uSunDiscColor * 1.1 + (sunGlow + sunHalo) * uSunGlowColor) * smoothstep(-0.06, 0.04, uSunDir.y);

    // 3. Moon Disc, Surface Features & Soft Terminator (Direction Space)
    float dotMoon = dot(v, uMoonDir);
    float cosMoonR = 0.99915; // ~0.041 rad angular radius
    float moonDisc = smoothstep(cosMoonR - 0.0004, cosMoonR + 0.0004, dotMoon);
    float moonHalo = pow(max(0.0, dotMoon), 44.0) * 0.22 * smoothstep(-0.05, 0.05, uMoonDir.y);
    vec3 moonTotal = moonHalo * uMoonGlowColor;

    if (dotMoon > cosMoonR - 0.005) {
      float moonR = 0.041;
      float mx = dot(v - uMoonDir, uMoonTangent) / moonR;
      float my = dot(v - uMoonDir, uMoonBitangent) / moonR;
      vec2 moonUV = vec2(mx * 0.5 + 0.5, my * 0.5 + 0.5);
      vec3 moonTexCol = texture2D(uMoonTex, clamp(moonUV, 0.0, 1.0)).rgb;
      // Soft terminator for lunar phase (waxing gibbous)
      float terminator = smoothstep(-0.25, 0.25, mx * 0.8 + 0.3);
      vec3 moonSurface = moonTexCol * mix(vec3(0.18, 0.24, 0.32), uMoonDiscColor, terminator);
      moonTotal += moonDisc * moonSurface * smoothstep(-0.05, 0.05, uMoonDir.y);
    }

    vec3 skyBase = skyGrad + sunLight + moonTotal;

    // 4. Clouds (Two Layers with Planar Dome Mapping from Single Baked Texture)
    vec2 domeUV = v.xz / max(0.10, v.y + 0.16);
    vec2 uv1 = domeUV * 0.15 + vec2(uTime * 0.003, uTime * 0.0015);
    vec2 uv2 = domeUV * 0.28 - vec2(uTime * 0.002, uTime * 0.0028) + vec2(0.42, 0.58);
    float c1 = texture2D(uCloudTex, uv1).r;
    float c2 = texture2D(uCloudTex, uv2).r;
    float cloudNoise = c1 * 0.62 + c2 * 0.38;

    float threshold = 1.0 - uCloudCoverage;
    float cloudAlpha = smoothstep(threshold - 0.14, threshold + 0.16, cloudNoise);
    cloudAlpha *= smoothstep(-0.02, 0.14, v.y); // Soft fade near horizon

    float cloudLight = smoothstep(threshold, threshold + 0.25, cloudNoise);
    vec3 cloudCol = mix(uCloudBottomColor, uCloudTopColor, cloudLight);

    vec3 finalColor = mix(skyBase, cloudCol, cloudAlpha * 0.88);
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export interface NaturalSkyDomeProps {
  dayFactor: number;
  currentDistrict?: string;
  onHorizonComputed?: (horizonColor: THREE.Color, sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
}

export default function NaturalSkyDome({
  dayFactor,
  currentDistrict = "green-valley",
  onHorizonComputed,
}: NaturalSkyDomeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  // Cached Textures (1 tileable cloud, 1 tiny moon)
  const cloudTex = useMemo(() => getTileableCloudTexture(), []);
  const moonTex = useMemo(() => getBakedMoonTexture(), []);

  // Geometry: Inverted Sphere with radius 240 (fits within camera far: 260)
  const sphereGeom = useMemo(() => new THREE.SphereGeometry(240, 32, 24), []);

  // Scratch objects for zero-allocation per-frame updates
  const scratchSunDir = useRef(new THREE.Vector3());
  const scratchMoonDir = useRef(new THREE.Vector3());
  const scratchMoonTangent = useRef(new THREE.Vector3());
  const scratchMoonBitangent = useRef(new THREE.Vector3());
  const scratchZenith = useRef(new THREE.Color());
  const scratchHorizon = useRef(new THREE.Color());
  const scratchDuskGlow = useRef(new THREE.Color());
  const scratchCloudTop = useRef(new THREE.Color());
  const scratchCloudBottom = useRef(new THREE.Color());
  const scratchSunDisc = useRef(new THREE.Color());
  const scratchSunGlow = useRef(new THREE.Color());
  const scratchDistrictTint = useRef(new THREE.Color());

  // Palette Keyframes
  const PALETTE = useMemo(
    () => ({
      // Zenith
      zenithDay: new THREE.Color("#2563eb"),
      zenithSunset: new THREE.Color("#312e81"),
      zenithDusk: new THREE.Color("#1e1b4b"),
      zenithNight: new THREE.Color("#0f172a"),

      // Horizon (Night horizon satisfies >= 0.18 luminance with visible silhouette glow)
      horizonDay: new THREE.Color("#cbe0f4"),
      horizonSunset: new THREE.Color("#f97316"),
      horizonDusk: new THREE.Color("#9a3412"),
      horizonNight: new THREE.Color("#283a54"),

      // Sunset Azimuth Glow
      duskGlowWarm: new THREE.Color("#fdba74"),
      duskGlowCool: new THREE.Color("#1e293b"),

      // Sun
      sunDiscDay: new THREE.Color("#fffef0"),
      sunDiscSunset: new THREE.Color("#f97316"),
      sunGlowDay: new THREE.Color("#fef08a"),
      sunGlowSunset: new THREE.Color("#ea580c"),

      // Moon
      moonDisc: new THREE.Color("#e2e8f0"),
      moonGlow: new THREE.Color("#93c5fd"),

      // Clouds
      cloudTopDay: new THREE.Color("#ffffff"),
      cloudBottomDay: new THREE.Color("#cbd5e1"),
      cloudTopSunset: new THREE.Color("#fed7aa"),
      cloudBottomSunset: new THREE.Color("#ea580c"),
      cloudTopNight: new THREE.Color("#64748b"),
      cloudBottomNight: new THREE.Color("#334155"),
    }),
    []
  );

  const skyShaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
        uMoonTangent: { value: new THREE.Vector3(1, 0, 0) },
        uMoonBitangent: { value: new THREE.Vector3(0, 0, 1) },
        uZenithColor: { value: new THREE.Color("#2563eb") },
        uHorizonColor: { value: new THREE.Color("#cbe0f4") },
        uDuskGlowColor: { value: new THREE.Color("#fdba74") },
        uTwilightFactor: { value: 0.0 },
        uDayFactor: { value: 1.0 },
        uTime: { value: 0.0 },
        uCloudCoverage: { value: 0.35 },
        uCloudTex: { value: cloudTex },
        uMoonTex: { value: moonTex },
        uSunDiscColor: { value: new THREE.Color("#fffef0") },
        uSunGlowColor: { value: new THREE.Color("#fef08a") },
        uMoonDiscColor: { value: new THREE.Color("#e2e8f0") },
        uMoonGlowColor: { value: new THREE.Color("#93c5fd") },
        uCloudTopColor: { value: new THREE.Color("#ffffff") },
        uCloudBottomColor: { value: new THREE.Color("#cbd5e1") },
        uDistrictTint: { value: new THREE.Color("#ffffff") },
      },
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
  }, [cloudTex, moonTex]);

  useFrame((state) => {
    // 1. Follow camera POSITION only (never rotation!)
    if (meshRef.current) {
      meshRef.current.position.copy(state.camera.position);
      meshRef.current.rotation.set(0, 0, 0);
    }

    const mat = materialRef.current;
    if (!mat) return;

    const time = state.clock.getElapsedTime();
    mat.uniforms.uTime.value = time;
    mat.uniforms.uDayFactor.value = dayFactor;

    // 2. Map dayFactor (0..1) to Sun & Moon elevation
    // dayFactor 1 = +61.2 deg (high sun), 0.5 = 0 deg (horizon), 0 = -61.2 deg (night)
    const sunElevation = (dayFactor - 0.5) * (Math.PI * 0.68);
    const sunAzimuth = Math.PI * 0.25; // 45 deg diagonal orientation
    const cosEl = Math.cos(sunElevation);
    const sinEl = Math.sin(sunElevation);

    scratchSunDir.current.set(
      cosEl * Math.sin(sunAzimuth),
      sinEl,
      cosEl * Math.cos(sunAzimuth)
    ).normalize();
    mat.uniforms.uSunDir.value.copy(scratchSunDir.current);

    // Moon is directly opposite the sun
    scratchMoonDir.current.copy(scratchSunDir.current).negate();
    mat.uniforms.uMoonDir.value.copy(scratchMoonDir.current);

    // Compute moon orthonormal tangent & bitangent vectors
    const upRef = Math.abs(scratchMoonDir.current.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    scratchMoonTangent.current.crossVectors(scratchMoonDir.current, upRef).normalize();
    scratchMoonBitangent.current.crossVectors(scratchMoonTangent.current, scratchMoonDir.current).normalize();
    mat.uniforms.uMoonTangent.value.copy(scratchMoonTangent.current);
    mat.uniforms.uMoonBitangent.value.copy(scratchMoonBitangent.current);

    // 3. Twilight Factor (peaks sharply when sun is on horizon at dayFactor ~ 0.5)
    const twilightDist = Math.abs(dayFactor - 0.5) / 0.22;
    const twilightLinear = Math.max(0.0, 1.0 - twilightDist);
    const twilightSmooth = twilightLinear * twilightLinear * (3.0 - 2.0 * twilightLinear);
    mat.uniforms.uTwilightFactor.value = twilightSmooth;

    // 4. District Config
    const distConfig = SKY_DISTRICT_CONFIGS[currentDistrict] || SKY_DISTRICT_CONFIGS.valley;
    mat.uniforms.uCloudCoverage.value = distConfig.cloudCoverage;
    scratchDistrictTint.current.set(distConfig.skyTint);
    mat.uniforms.uDistrictTint.value.copy(scratchDistrictTint.current);

    // 5. Elevation-Driven Dynamic Palette Interpolation
    if (dayFactor >= 0.5) {
      // Transition between Sunset (0.5) and Day (1.0)
      const u = (dayFactor - 0.5) / 0.5;
      scratchZenith.current.lerpColors(PALETTE.zenithSunset, PALETTE.zenithDay, u);
      scratchHorizon.current.lerpColors(PALETTE.horizonSunset, PALETTE.horizonDay, u);
      scratchSunDisc.current.lerpColors(PALETTE.sunDiscSunset, PALETTE.sunDiscDay, u);
      scratchSunGlow.current.lerpColors(PALETTE.sunGlowSunset, PALETTE.sunGlowDay, u);
      scratchCloudTop.current.lerpColors(PALETTE.cloudTopSunset, PALETTE.cloudTopDay, u);
      scratchCloudBottom.current.lerpColors(PALETTE.cloudBottomSunset, PALETTE.cloudBottomDay, u);
    } else if (dayFactor >= 0.25) {
      // Transition between Dusk (0.25) and Sunset (0.5)
      const u = (dayFactor - 0.25) / 0.25;
      scratchZenith.current.lerpColors(PALETTE.zenithDusk, PALETTE.zenithSunset, u);
      scratchHorizon.current.lerpColors(PALETTE.horizonDusk, PALETTE.horizonSunset, u);
      scratchSunDisc.current.copy(PALETTE.sunDiscSunset);
      scratchSunGlow.current.copy(PALETTE.sunGlowSunset);
      scratchCloudTop.current.lerpColors(PALETTE.cloudTopNight, PALETTE.cloudTopSunset, u);
      scratchCloudBottom.current.lerpColors(PALETTE.cloudBottomNight, PALETTE.cloudBottomSunset, u);
    } else {
      // Transition between Deep Night (0.0) and Dusk (0.25)
      const u = dayFactor / 0.25;
      scratchZenith.current.lerpColors(PALETTE.zenithNight, PALETTE.zenithDusk, u);
      scratchHorizon.current.lerpColors(PALETTE.horizonNight, PALETTE.horizonDusk, u);
      scratchSunDisc.current.copy(PALETTE.sunDiscSunset);
      scratchSunGlow.current.copy(PALETTE.sunGlowSunset);
      scratchCloudTop.current.copy(PALETTE.cloudTopNight);
      scratchCloudBottom.current.copy(PALETTE.cloudBottomNight);
    }

    scratchDuskGlow.current.lerpColors(PALETTE.duskGlowCool, PALETTE.duskGlowWarm, twilightSmooth);

    mat.uniforms.uZenithColor.value.copy(scratchZenith.current);
    mat.uniforms.uHorizonColor.value.copy(scratchHorizon.current);
    mat.uniforms.uDuskGlowColor.value.copy(scratchDuskGlow.current);
    mat.uniforms.uSunDiscColor.value.copy(scratchSunDisc.current);
    mat.uniforms.uSunGlowColor.value.copy(scratchSunGlow.current);
    mat.uniforms.uMoonDiscColor.value.copy(PALETTE.moonDisc);
    mat.uniforms.uMoonGlowColor.value.copy(PALETTE.moonGlow);
    mat.uniforms.uCloudTopColor.value.copy(scratchCloudTop.current);
    mat.uniforms.uCloudBottomColor.value.copy(scratchCloudBottom.current);

    // 6. Report Computed Horizon & Direction vectors to parent (for seamless fog & lighting)
    if (onHorizonComputed) {
      onHorizonComputed(scratchHorizon.current, scratchSunDir.current, scratchMoonDir.current);
    }
  });

  return (
    <mesh
      ref={meshRef}
      name="natural-sky-dome"
      userData={{ justification: "Sky dome infinite backdrop" }}
      geometry={sphereGeom}
      material={skyShaderMaterial}
      renderOrder={-100}
      frustumCulled={false}
    >
      <primitive ref={materialRef} object={skyShaderMaterial} attach="material" />
    </mesh>
  );
}
