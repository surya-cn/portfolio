"use client";

import { useMemo, useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  commsTransmissionStore,
} from "@/lib/world/commsTransmissionStore";
import {
  COMMS_CINEMATIC_SPECS,
  COMMS_CINEMATIC_COLORS,
} from "@/lib/world/commsTransmissionConfig";

interface CommsTransmissionSequenceProps {
  dayFactor: number;
  towerRef?: React.RefObject<THREE.Group | null>;
  onModulateTowerLighting?: (intensity: number, emissiveColor: string) => void;
}

// Generate a 1D/2D soft gradient glow texture for additive ribbons and cylinders
let CACHED_GLOW_TEXTURE: THREE.Texture | null = null;
function getGlowTexture(): THREE.Texture {
  if (!CACHED_GLOW_TEXTURE && typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
      grad.addColorStop(0.2, "rgba(56, 189, 248, 0.85)");
      grad.addColorStop(0.5, "rgba(236, 72, 153, 0.4)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    CACHED_GLOW_TEXTURE = tex;
  }
  return CACHED_GLOW_TEXTURE || new THREE.Texture();
}

let CACHED_ARC_TEXTURE: THREE.Texture | null = null;
function getArcTexture(): THREE.Texture {
  if (!CACHED_ARC_TEXTURE && typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 64, 0);
      grad.addColorStop(0, "rgba(255, 255, 255, 0)");
      grad.addColorStop(0.35, "rgba(56, 189, 248, 0.6)");
      grad.addColorStop(0.5, "rgba(255, 255, 255, 1.0)");
      grad.addColorStop(0.65, "rgba(56, 189, 248, 0.6)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    CACHED_ARC_TEXTURE = tex;
  }
  return CACHED_ARC_TEXTURE || new THREE.Texture();
}

export default function CommsTransmissionSequence({
  dayFactor,
  towerRef,
  onModulateTowerLighting,
}: CommsTransmissionSequenceProps) {
  const { camera } = useThree();

  // Root group positioned at Tower Anchor
  const rootRef = useRef<THREE.Group>(null);

  // Mesh Refs
  const arcMeshRef = useRef<THREE.Mesh>(null);
  const beamCoreRef = useRef<THREE.Mesh>(null);
  const beamGlowRef = useRef<THREE.Mesh>(null);
  const ringsMeshRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const flashMeshRef = useRef<THREE.Mesh>(null);

  // Textures
  const glowTex = useMemo(() => getGlowTexture(), []);
  const arcTex = useMemo(() => getArcTexture(), []);

  // Palette by dayFactor
  const palette = dayFactor >= 0.5 ? COMMS_CINEMATIC_COLORS.DAY : COMMS_CINEMATIC_COLORS.NIGHT;

  // -------------------------------------------------------------------------
  // 1. ELECTRIC ARCS RIBBONS BUFFER (Draw Call 1)
  // Jittered polylines updated at 20-30Hz on CPU into a pre-allocated BufferGeometry
  // -------------------------------------------------------------------------
  const arcGeo = useMemo(() => {
    const numArcs = COMMS_CINEMATIC_SPECS.ARC_RIBBON_COUNT;
    const segs = COMMS_CINEMATIC_SPECS.ARC_SEGMENTS;
    const numVerts = numArcs * segs * 2;
    const positions = new Float32Array(numVerts * 3);
    const uvs = new Float32Array(numVerts * 2);
    const indices = new Uint16Array(numArcs * (segs - 1) * 6);

    let idx = 0;
    for (let a = 0; a < numArcs; a++) {
      const baseV = a * segs * 2;
      for (let s = 0; s < segs - 1; s++) {
        const i0 = baseV + s * 2;
        const i1 = i0 + 1;
        const i2 = i0 + 2;
        const i3 = i0 + 3;

        indices[idx++] = i0;
        indices[idx++] = i1;
        indices[idx++] = i2;
        indices[idx++] = i2;
        indices[idx++] = i1;
        indices[idx++] = i3;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    // Populate UVs for ribbons (U: 0 at left edge, 1 at right edge; V: 0 to 1 along length)
    let uvIdx = 0;
    for (let a = 0; a < numArcs; a++) {
      for (let s = 0; s < segs; s++) {
        const v = s / (segs - 1);
        uvs[uvIdx++] = 0;
        uvs[uvIdx++] = v;
        uvs[uvIdx++] = 1;
        uvs[uvIdx++] = v;
      }
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 100);
    return geo;
  }, []);

  const arcMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: arcTex,
        color: palette.arcColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [arcTex, palette.arcColor]
  );

  // -------------------------------------------------------------------------
  // 2. BEAM GEOMETRIES & MATERIALS (Draw Calls 2 & 3)
  // Additive open cylinders with gradient falloff and scrolling noise UV
  // -------------------------------------------------------------------------
  const beamCoreGeo = useMemo(
    () => new THREE.CylinderGeometry(COMMS_CINEMATIC_SPECS.BEAM_CORE_RADIUS, COMMS_CINEMATIC_SPECS.BEAM_CORE_RADIUS * 1.5, 1.0, 16, 1, true),
    []
  );
  const beamGlowGeo = useMemo(
    () => new THREE.CylinderGeometry(COMMS_CINEMATIC_SPECS.BEAM_GLOW_RADIUS, COMMS_CINEMATIC_SPECS.BEAM_GLOW_RADIUS * 2.2, 1.0, 16, 1, true),
    []
  );

  const beamCoreMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: palette.coreColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [palette.coreColor]
  );

  const beamGlowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: palette.glowColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [palette.glowColor]
  );

  // -------------------------------------------------------------------------
  // 3. TRAVELLING RING PULSES (Draw Call 4 - InstancedMesh)
  // -------------------------------------------------------------------------
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.8, 1.3, 32), []);
  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: palette.ringColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [palette.ringColor]
  );

  // -------------------------------------------------------------------------
  // 4. RISING PARTICLES (Draw Call 5 - THREE.Points)
  // -------------------------------------------------------------------------
  const particleCount = COMMS_CINEMATIC_SPECS.PARTICLE_COUNT;
  const particleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const r = Math.random() * 2.5;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = Math.random() * COMMS_CINEMATIC_SPECS.BEAM_HEIGHT;
      pos[i * 3 + 2] = Math.sin(theta) * r;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, [particleCount]);

  const particleMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: palette.particleColor,
        size: 0.8,
        map: glowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [palette.particleColor, glowTex]
  );

  // Flash Billboard Mesh at tip
  const flashMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: palette.flashColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [palette.flashColor, glowTex]
  );

  // -------------------------------------------------------------------------
  // REUSABLE CPU SCRATCH ARRAYS & VECTORS (Zero allocation in useFrame)
  // -------------------------------------------------------------------------
  const lastArcUpdateRef = useRef(0);
  const ringScratchMat = useMemo(() => new THREE.Matrix4(), []);
  const dummyVec = useMemo(() => new THREE.Vector3(), []);
  const camRight = useMemo(() => new THREE.Vector3(), []);

  // Clean disposal on unmount
  useEffect(() => {
    return () => {
      arcGeo.dispose();
      arcMat.dispose();
      beamCoreGeo.dispose();
      beamCoreMat.dispose();
      beamGlowGeo.dispose();
      beamGlowMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      flashMat.dispose();
      commsTransmissionStore.abortCinematic();
    };
  }, [
    arcGeo,
    arcMat,
    beamCoreGeo,
    beamCoreMat,
    beamGlowGeo,
    beamGlowMat,
    ringGeo,
    ringMat,
    particleGeo,
    particleMat,
    flashMat,
  ]);

  // Read Anchor Points dynamically from Tower Object if available
  const towerAnchor = useMemo(() => {
    if (towerRef?.current) {
      return towerRef.current.position.toArray() as [number, number, number];
    }
    return COMMS_CINEMATIC_SPECS.TOWER_POS;
  }, [towerRef]);

  // -------------------------------------------------------------------------
  // FRAME ANIMATION LOOP (Runs with 0 React per-frame overhead)
  // -------------------------------------------------------------------------
  useFrame((_, delta) => {
    // 1. Advance timeline store state
    commsTransmissionStore.update(delta);
    const comms = commsTransmissionStore.getState();

    if (!comms.isActive) {
      if (rootRef.current && rootRef.current.visible) {
        rootRef.current.visible = false;
      }
      return;
    }

    if (rootRef.current && !rootRef.current.visible) {
      rootRef.current.visible = true;
    }

    const t = performance.now() * 0.001;

    // 2. Modulate existing tower lighting and band emissives with energy
    if (onModulateTowerLighting) {
      const lightBoost = comms.energy * 4.5 * palette.intensityMultiplier + comms.flashIntensity * 8.0;
      onModulateTowerLighting(lightBoost, palette.glowColor);
    }

    // -----------------------------------------------------------------------
    // A. UPDATE ELECTRIC ARCS (24Hz CPU polyline jitter)
    // -----------------------------------------------------------------------
    if (arcMeshRef.current && comms.energy > 0.01) {
      arcMat.opacity = Math.min(1.0, comms.energy * 1.35 * palette.intensityMultiplier);
      const now = performance.now();
      const updateInterval = 1000 / COMMS_CINEMATIC_SPECS.ARC_UPDATE_FPS;

      if (now - lastArcUpdateRef.current >= updateInterval) {
        lastArcUpdateRef.current = now;

        // Camera right vector for ribbon orientation
        camera.getWorldDirection(dummyVec);
        camRight.crossVectors(dummyVec, camera.up).normalize();

        const posAttr = arcGeo.attributes.position as THREE.BufferAttribute;
        const posArray = posAttr.array as Float32Array;
        const numArcs = COMMS_CINEMATIC_SPECS.ARC_RIBBON_COUNT;
        const segs = COMMS_CINEMATIC_SPECS.ARC_SEGMENTS;
        const activeCount = Math.min(numArcs, Math.floor(comms.energy * numArcs * 1.2) + 2);

        const ringsY = COMMS_CINEMATIC_SPECS.TOWER_RINGS_Y;
        const tipY = COMMS_CINEMATIC_SPECS.TOWER_TIP_Y;
        const ribbonWidth = 0.28 * Math.max(0.6, comms.energy);

        for (let a = 0; a < numArcs; a++) {
          const vBase = a * segs * 2 * 3;
          if (a >= activeCount) {
            // Hide inactive arcs by collapsing vertices
            for (let s = 0; s < segs * 2 * 3; s++) {
              posArray[vBase + s] = 0;
            }
            continue;
          }

          // Pick random anchors along tower
          const startRingIdx = a % (ringsY.length + 1);
          const startY = startRingIdx === 0 ? 0.3 : ringsY[startRingIdx - 1];
          const endY = Math.min(tipY, startY + (a % 2 === 0 ? 7.0 : 14.0));
          const angle = (a / numArcs) * Math.PI * 2 + (now * 0.002);
          const radius = (1.0 - (startY / tipY) * 0.75) * 3.6;

          const startX = Math.cos(angle) * radius;
          const startZ = Math.sin(angle) * radius;
          const endRadius = (1.0 - (endY / tipY) * 0.75) * 3.6;
          const endX = Math.cos(angle + (Math.random() - 0.5) * 0.8) * endRadius;
          const endZ = Math.sin(angle + (Math.random() - 0.5) * 0.8) * endRadius;

          const jitterScale = 0.95 * comms.energy;

          for (let s = 0; s < segs; s++) {
            const frac = s / (segs - 1);
            let px = startX + (endX - startX) * frac;
            let py = startY + (endY - startY) * frac;
            let pz = startZ + (endZ - startZ) * frac;

            if (s > 0 && s < segs - 1) {
              px += (Math.random() - 0.5) * jitterScale;
              py += (Math.random() - 0.5) * jitterScale * 0.5;
              pz += (Math.random() - 0.5) * jitterScale;
            }

            const pIdx = vBase + s * 2 * 3;
            // Left vertex
            posArray[pIdx] = px - camRight.x * ribbonWidth;
            posArray[pIdx + 1] = py - camRight.y * ribbonWidth;
            posArray[pIdx + 2] = pz - camRight.z * ribbonWidth;

            // Right vertex
            posArray[pIdx + 3] = px + camRight.x * ribbonWidth;
            posArray[pIdx + 4] = py + camRight.y * ribbonWidth;
            posArray[pIdx + 5] = pz + camRight.z * ribbonWidth;
          }
        }
        posAttr.needsUpdate = true;
      }
    } else if (arcMat.opacity > 0) {
      arcMat.opacity = 0;
    }

    // -----------------------------------------------------------------------
    // B. UPDATE TRANSMISSION BEAM (Core & Glow)
    // -----------------------------------------------------------------------
    const tipY = COMMS_CINEMATIC_SPECS.TOWER_BEACON_Y;
    if (comms.beamHeight > 0.1 && comms.beamOpacity > 0.01) {
      const halfH = comms.beamHeight / 2;
      const centerY = tipY + halfH;

      if (beamCoreRef.current) {
        beamCoreRef.current.position.set(0, centerY, 0);
        beamCoreRef.current.scale.set(1, comms.beamHeight, 1);
        beamCoreMat.opacity = comms.beamOpacity * palette.intensityMultiplier;
      }
      if (beamGlowRef.current) {
        beamGlowRef.current.position.set(0, centerY, 0);
        beamGlowRef.current.scale.set(1, comms.beamHeight, 1);
        beamGlowMat.opacity = comms.beamOpacity * 0.65 * palette.intensityMultiplier;
      }
    } else {
      beamCoreMat.opacity = 0;
      beamGlowMat.opacity = 0;
    }

    // -----------------------------------------------------------------------
    // C. UPDATE DISCHARGE FLASH BILLBOARD
    // -----------------------------------------------------------------------
    if (flashMeshRef.current) {
      if (comms.flashIntensity > 0.01) {
        flashMeshRef.current.position.set(0, tipY + 1.2, 0);
        const flashScale = (1.5 + comms.flashIntensity * 3.5) * palette.intensityMultiplier;
        flashMeshRef.current.scale.set(flashScale, flashScale, flashScale);
        flashMeshRef.current.lookAt(camera.position);
        flashMat.opacity = comms.flashIntensity;
        flashMeshRef.current.visible = true;
      } else {
        flashMeshRef.current.visible = false;
        flashMat.opacity = 0;
      }
    }

    // -----------------------------------------------------------------------
    // D. UPDATE INSTANCED TRAVELLING RINGS
    // -----------------------------------------------------------------------
    if (ringsMeshRef.current && comms.beamHeight > 5.0) {
      const ringCount = COMMS_CINEMATIC_SPECS.RING_COUNT;
      ringMat.opacity = comms.beamOpacity * 0.75 * palette.intensityMultiplier;
      const speed = 28.0; // units/sec upward

      for (let i = 0; i < ringCount; i++) {
        const ringProgress = (t * speed + (i / ringCount) * COMMS_CINEMATIC_SPECS.BEAM_HEIGHT) % COMMS_CINEMATIC_SPECS.BEAM_HEIGHT;
        if (ringProgress <= comms.beamHeight) {
          const ry = tipY + ringProgress;
          const rScale = 1.0 + (ringProgress / COMMS_CINEMATIC_SPECS.BEAM_HEIGHT) * 2.8;

          ringScratchMat.makeRotationX(-Math.PI / 2);
          ringScratchMat.setPosition(0, ry, 0);
          ringScratchMat.scale(dummyVec.set(rScale, rScale, rScale));
          ringsMeshRef.current.setMatrixAt(i, ringScratchMat);
        } else {
          ringScratchMat.makeScale(0, 0, 0);
          ringsMeshRef.current.setMatrixAt(i, ringScratchMat);
        }
      }
      ringsMeshRef.current.instanceMatrix.needsUpdate = true;
    } else {
      ringMat.opacity = 0;
    }

    // -----------------------------------------------------------------------
    // E. UPDATE RISING ENERGY PARTICLES
    // -----------------------------------------------------------------------
    if (particlesRef.current && comms.beamHeight > 5.0) {
      particleMat.opacity = comms.beamOpacity * 0.9 * palette.intensityMultiplier;
      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      const posArray = posAttr.array as Float32Array;
      const pSpeed = 22.0;

      for (let i = 0; i < particleCount; i++) {
        let py = posArray[i * 3 + 1] + delta * pSpeed;
        if (py > comms.beamHeight) {
          py = 0;
          const theta = Math.random() * Math.PI * 2;
          const r = Math.random() * 2.0;
          posArray[i * 3] = Math.cos(theta) * r;
          posArray[i * 3 + 2] = Math.sin(theta) * r;
        }
        posArray[i * 3 + 1] = py;
      }
      posAttr.needsUpdate = true;
      particlesRef.current.position.set(0, tipY, 0);
    } else {
      particleMat.opacity = 0;
    }
  });

  return (
    <group ref={rootRef} position={towerAnchor} visible={false}>
      {/* 1. Electric Arcs Ribbons (1 Draw Call) */}
      <mesh ref={arcMeshRef} geometry={arcGeo} material={arcMat} renderOrder={100} frustumCulled={false} />

      {/* 2. Beam Core Cylinder (1 Draw Call) */}
      <mesh ref={beamCoreRef} geometry={beamCoreGeo} material={beamCoreMat} renderOrder={98} frustumCulled={false} />

      {/* 3. Beam Outer Glow Cylinder (1 Draw Call) */}
      <mesh ref={beamGlowRef} geometry={beamGlowGeo} material={beamGlowMat} renderOrder={97} frustumCulled={false} />

      {/* 4. Discharge Flash Billboard (Draw Call) */}
      <mesh ref={flashMeshRef} visible={false} renderOrder={101} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <primitive object={flashMat} attach="material" />
      </mesh>

      {/* 5. Travelling Ring Pulses (1 Draw Call - InstancedMesh) */}
      <instancedMesh
        ref={ringsMeshRef}
        args={[ringGeo, ringMat, COMMS_CINEMATIC_SPECS.RING_COUNT]}
        renderOrder={99}
        frustumCulled={false}
      />

      {/* 6. Rising Energy Particles (1 Draw Call - Points) */}
      <points ref={particlesRef} args={[particleGeo, particleMat]} renderOrder={99} frustumCulled={false} />
    </group>
  );
}
