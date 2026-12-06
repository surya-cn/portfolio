"use client";

import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import GLBCharacterModel from "./GLBCharacterModel";
import { characterAttachManager } from "@/lib/world/characterAttachPoints";
import { USE_GLB_CHARACTER } from "./worldConfig";

interface CharacterModelProps {
  isMoving?: boolean;
  speedRatio?: number; // 0 to 1
  horizontalSpeedRef?: React.MutableRefObject<number>;
  animationStateRef?: React.MutableRefObject<{
    state: "idle" | "jog" | "sit";
    blend: number;
    strideTime: number;
    speedRatio: number;
  }>;
  isSitting?: boolean;
  opacity?: number; // 0 (hidden) to 1 (fully visible)
  opacityRef?: React.MutableRefObject<number>;
  materialiseProgress?: number; // 0 (dissolved) to 1 (fully materialised from feet up)
  arrivalStartTimeRef?: React.MutableRefObject<number>;
  targetHeight?: number;
}

/**
 * Creates a PBR material with an elegant, subtle Fresnel rim highlight.
 * Keeps dark materials (#18181b, #09090b, #27272a) perfectly readable against both
 * pitch-black night skies and bright sunlit streets without adding point lights or post passes.
 */
function createRimMaterial(
  colorHex: string,
  roughness = 0.6,
  metalness = 0.2,
  rimColorHex = "#06b6d4",
  rimPower = 3.2,
  rimIntensity = 0.32
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness,
    metalness,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: new THREE.Color(rimColorHex) };
    shader.uniforms.uRimPower = { value: rimPower };
    shader.uniforms.uRimIntensity = { value: rimIntensity };

    shader.fragmentShader = `
      uniform vec3 uRimColor;
      uniform float uRimPower;
      uniform float uRimIntensity;
    ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `
      #include <dithering_fragment>
      vec3 rimViewDir = normalize(vViewPosition);
      vec3 rimNormal = normalize(vNormal);
      float fresnel = 1.0 - max(dot(rimViewDir, rimNormal), 0.0);
      float rim = pow(fresnel, uRimPower) * uRimIntensity;
      gl_FragColor.rgb += uRimColor * rim;
      `
    );
  };

  return mat;
}

export default function CharacterModel({
  isMoving = false,
  speedRatio = 1,
  horizontalSpeedRef,
  animationStateRef,
  isSitting = false,
  opacity = 1.0,
  opacityRef,
  materialiseProgress = 1.0,
  arrivalStartTimeRef,
  targetHeight = 1.75,
}: CharacterModelProps) {
  // GLB Model Loading & Swap State
  const [glbState, setGlbState] = useState<"disabled" | "checking" | "loading" | "ready" | "fallback">("checking");
  const [isSwapComplete, setIsSwapComplete] = useState(false);
  const swapFadeRef = useRef(0); // 0 (100% procedural) -> 1 (100% GLB)
  const isGlbMounted = glbState === "loading" || glbState === "ready";

  // Procedural Rig references
  const rootRef = useRef<THREE.Group>(null);
  const hipsRef = useRef<THREE.Group>(null);
  const spineRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  // Attach Point Anchors for Procedural Rig
  const rightHandAttachRef = useRef<THREE.Group>(null);
  const leftHandAttachRef = useRef<THREE.Group>(null);
  const headAttachRef = useRef<THREE.Group>(null);

  // Animation blend state & hysteresis tracker
  const blendRef = useRef(0);
  const sitBlendRef = useRef(0);
  const strideRef = useRef(0);
  const isJoggingRef = useRef(false);

  // ---------------------------------------------------------------------------
  // RESTORED ORIGINAL CYBERNETIC HUMAN PALETTE (Commit ede739e + Subtle Fresnel Rim)
  // Dark zinc/jacket tones (#18181b, #09090b, #27272a) with emerald & cyan accents.
  // ---------------------------------------------------------------------------
  const materials = useMemo(() => {
    return {
      pelvis: createRimMaterial("#18181b", 0.7, 0.2, "#06b6d4", 3.5, 0.25),
      torso: createRimMaterial("#09090b", 0.5, 0.5, "#06b6d4", 3.2, 0.35),
      trim: new THREE.MeshStandardMaterial({
        color: new THREE.Color("#10b981"),
        emissive: new THREE.Color("#10b981"),
        emissiveIntensity: 0.6,
        roughness: 0.3,
        transparent: false,
        opacity: 1.0,
        depthWrite: true,
      }),
      neck: createRimMaterial("#27272a", 0.7, 0.2, "#06b6d4", 3.5, 0.25),
      head: createRimMaterial("#18181b", 0.3, 0.7, "#06b6d4", 3.0, 0.38),
      visor: new THREE.MeshStandardMaterial({
        color: new THREE.Color("#06b6d4"),
        emissive: new THREE.Color("#06b6d4"),
        emissiveIntensity: 1.4,
        roughness: 0.1,
        transparent: false,
        opacity: 1.0,
        depthWrite: true,
      }),
      arm: createRimMaterial("#09090b", 0.6, 0.3, "#06b6d4", 3.2, 0.30),
      hand: new THREE.MeshStandardMaterial({
        color: new THREE.Color("#10b981"),
        roughness: 0.5,
        metalness: 0.2,
        transparent: false,
        opacity: 1.0,
        depthWrite: true,
      }),
      thigh: createRimMaterial("#18181b", 0.7, 0.2, "#06b6d4", 3.5, 0.28),
      calf: createRimMaterial("#27272a", 0.6, 0.2, "#06b6d4", 3.5, 0.28),
      shoe: new THREE.MeshStandardMaterial({
        color: new THREE.Color("#06b6d4"),
        emissive: new THREE.Color("#06b6d4"),
        emissiveIntensity: 0.4,
        roughness: 0.4,
        transparent: false,
        opacity: 1.0,
        depthWrite: true,
      }),
    };
  }, []);

  // Check if GLB model is present and gated by USE_GLB_CHARACTER config
  useEffect(() => {
    let active = true;

    async function probeGLB() {
      // 1. Config Gate: default FALSE
      const isGlbEnabled =
        USE_GLB_CHARACTER ||
        (typeof window !== "undefined" &&
          (new URLSearchParams(window.location.search).get("glb") === "true" ||
            Boolean(process.env.NEXT_PUBLIC_E2E && (window as unknown as { __forceGlbCharacter?: boolean }).__forceGlbCharacter)));

      if (!isGlbEnabled) {
        if (active) setGlbState("fallback");
        return;
      }

      // 2. Check for low-GPU / lite override
      if (typeof window !== "undefined") {
        const isLite =
          Boolean(process.env.NEXT_PUBLIC_E2E && (window as unknown as { __liteMode?: boolean }).__liteMode) ||
          new URLSearchParams(window.location.search).get("mode") === "lite";
        if (isLite) {
          console.log("[CharacterModel] Lite / Low-GPU mode active: retaining procedural character rig.");
          if (active) setGlbState("fallback");
          return;
        }
      }

      try {
        const res = await fetch("/models/character.glb", { method: "HEAD" });
        if (!active) return;
        if (res.ok) {
          console.log("[CharacterModel] /models/character.glb detected & USE_GLB_CHARACTER=true. Initializing asynchronous GLB loader...");
          setGlbState("loading");
        } else {
          console.log(`[CharacterModel] /models/character.glb not found (HTTP ${res.status}). Active fallback: procedural humanoid rig.`);
          setGlbState("fallback");
        }
      } catch (err) {
        if (!active) return;
        console.log(`[CharacterModel] GLB probe error: ${(err as Error).message}. Active fallback: procedural humanoid rig.`);
        setGlbState("fallback");
      }
    }

    probeGLB();

    return () => {
      active = false;
    };
  }, []);

  // Register Attach Points for Fallback Rig
  useEffect(() => {
    if (glbState !== "ready") {
      if (rightHandAttachRef.current) {
        characterAttachManager.register("rightHand", rightHandAttachRef.current);
      }
      if (leftHandAttachRef.current) {
        characterAttachManager.register("leftHand", leftHandAttachRef.current);
      }
      if (headAttachRef.current) {
        characterAttachManager.register("head", headAttachRef.current);
      }
      if (rootRef.current) {
        characterAttachManager.register("root", rootRef.current);
      }
    }

    return () => {
      if (glbState !== "ready") {
        characterAttachManager.unregister("rightHand", rightHandAttachRef.current || undefined);
        characterAttachManager.unregister("leftHand", leftHandAttachRef.current || undefined);
        characterAttachManager.unregister("head", headAttachRef.current || undefined);
      }
    };
  }, [glbState]);

  const handleGlbReady = useCallback(() => {
    console.log("[CharacterModel] GLB Humanoid Rig validated and ready. Swapping rigs...");
    setGlbState("ready");
    setIsSwapComplete(true);
    swapFadeRef.current = 1.0;
    if (rootRef.current) {
      rootRef.current.visible = false;
    }
  }, []);

  const handleGlbError = useCallback((err: Error) => {
    console.warn(`[CharacterModel] GLB rejected/failed: ${err.message}. Retaining procedural character rig.`);
    setGlbState("fallback");
    setIsSwapComplete(false);
    swapFadeRef.current = 0;
    if (rootRef.current) {
      rootRef.current.visible = true;
    }
  }, []);

  useFrame((_, delta) => {
    // 0. Update swap crossfade
    if (glbState === "ready") {
      swapFadeRef.current = 1.0;
      if (!isSwapComplete) {
        setIsSwapComplete(true);
      }
      if (rootRef.current) {
        rootRef.current.visible = false;
      }
    } else {
      swapFadeRef.current = 0;
      if (isSwapComplete) setIsSwapComplete(false);
    }
    const swapFade = swapFadeRef.current;

    // Smoothly blend sitting state (0 = standing, 1 = sitting)
    sitBlendRef.current = THREE.MathUtils.lerp(sitBlendRef.current, isSitting ? 1.0 : 0.0, delta * 5);
    const sitBlend = sitBlendRef.current;

    // Use synchronous animation state from CharacterController
    const animState = animationStateRef?.current;
    let blend = animState ? animState.blend : blendRef.current;
    let t = animState ? animState.strideTime : strideRef.current;

    if (!animState) {
      const realSpeed = horizontalSpeedRef ? horizontalSpeedRef.current : (isMoving ? 7.0 * speedRatio : 0.0);
      if (isJoggingRef.current) {
        if (realSpeed < 0.20 || isSitting) isJoggingRef.current = false;
      } else {
        if (realSpeed >= 0.35 && !isSitting) {
          isJoggingRef.current = true;
          blendRef.current = Math.max(0.35, blendRef.current);
        }
      }
      const targetBlend = isJoggingRef.current ? Math.min(1.0, Math.max(0.35, realSpeed / 7.0)) : 0.0;
      blendRef.current = THREE.MathUtils.damp(blendRef.current, targetBlend, 24, delta);
      blend = blendRef.current;
      if (blend > 0.01) {
        strideRef.current += delta * Math.max(4.0, realSpeed * 1.6) * blend;
      }
      t = strideRef.current;
    }

    // 1. Procedural Hips Bob & Stride
    if (hipsRef.current) {
      const naturalBob = Math.sin(t * 2) * 0.05 * blend;
      const baseHipsY = THREE.MathUtils.lerp(0.9, 0.48, sitBlend);
      hipsRef.current.position.y = baseHipsY + naturalBob * (1 - sitBlend);
      hipsRef.current.position.z = THREE.MathUtils.lerp(0, -0.08, sitBlend);

      hipsRef.current.rotation.y = Math.sin(t) * 0.08 * blend * (1 - sitBlend);
      hipsRef.current.rotation.z = Math.cos(t) * 0.04 * blend * (1 - sitBlend);
      const standingTilt = THREE.MathUtils.lerp(0.0, 0.12, blend);
      hipsRef.current.rotation.x = THREE.MathUtils.lerp(standingTilt, 0.18, sitBlend);
    }

    // 2. Spine & Chest
    if (spineRef.current) {
      const breathingMotion = (1 - blend) * (1 - sitBlend) * Math.sin(t * 1.5) * 0.005;
      const standingSpineX = THREE.MathUtils.lerp(0.02, 0.18, blend) + breathingMotion;
      spineRef.current.rotation.x = THREE.MathUtils.lerp(standingSpineX, 0.12, sitBlend);
      spineRef.current.rotation.y = -Math.sin(t) * 0.08 * blend * (1 - sitBlend);
    }

    // 3. Head
    if (headRef.current) {
      const standingHeadX = THREE.MathUtils.lerp(0.0, -0.08, blend);
      headRef.current.rotation.x = THREE.MathUtils.lerp(standingHeadX, 0.26, sitBlend);
    }

    // 4. Legs
    const legSwing = Math.sin(t) * 0.65 * blend;
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(legSwing, -1.45, sitBlend);
      leftLegRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.1, sitBlend);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(-legSwing, -1.45, sitBlend);
      rightLegRef.current.rotation.z = THREE.MathUtils.lerp(0, 0.1, sitBlend);
    }

    if (leftKneeRef.current) {
      const leftFlex = Math.max(0, -Math.sin(t)) * 0.8 * blend;
      leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftFlex, 1.45, sitBlend);
    }
    if (rightKneeRef.current) {
      const rightFlex = Math.max(0, Math.sin(t)) * 0.8 * blend;
      rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightFlex, 1.45, sitBlend);
    }

    // 5. Arms
    if (leftArmRef.current) {
      const idleArmX = Math.sin(t) * 0.04;
      const jogArmX = -Math.sin(t) * 0.6 * blend;
      const standingArmX = THREE.MathUtils.lerp(idleArmX, jogArmX, blend);
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(standingArmX, -1.35, sitBlend);
      leftArmRef.current.rotation.y = 0;
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(0.12, 0.18, sitBlend);
    }
    if (rightArmRef.current) {
      const idleArmX = -Math.sin(t) * 0.04;
      const jogArmX = Math.sin(t) * 0.6 * blend;
      const standingArmX = THREE.MathUtils.lerp(idleArmX, jogArmX, blend);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(standingArmX, -1.35, sitBlend);
      rightArmRef.current.rotation.y = 0;
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(-0.12, -0.18, sitBlend);
    }

    // 6. Materialisation & Camera Proximity Fading
    const currentProgress = arrivalStartTimeRef
      ? Math.min(1.0, Math.max(0.0, ((performance.now() - arrivalStartTimeRef.current) / 1000 - 0.35) / 0.8))
      : (typeof materialiseProgress === "number" ? materialiseProgress : 1.0);
    const curOpacity = opacityRef ? opacityRef.current : opacity;
    const baseEffectiveOpacity = curOpacity * (currentProgress > 0.01 ? 1.0 : 0.0);

    // Procedural rig fades out only as GLB swap progress advances
    const proceduralEffectiveOpacity = baseEffectiveOpacity * (1.0 - swapFade);

    if (rootRef.current) {
      if (glbState === "ready" || isSwapComplete || proceduralEffectiveOpacity <= 0.02) {
        rootRef.current.visible = false;
        return;
      } else {
        rootRef.current.visible = true;

        if (currentProgress < 0.99) {
          const sFeet = THREE.MathUtils.clamp((currentProgress - 0.0) / 0.25, 0.01, 1.0);
          const sKnees = THREE.MathUtils.clamp((currentProgress - 0.20) / 0.25, 0.01, 1.0);
          const sHips = THREE.MathUtils.clamp((currentProgress - 0.38) / 0.28, 0.01, 1.0);
          const sTorso = THREE.MathUtils.clamp((currentProgress - 0.46) / 0.28, 0.01, 1.0);
          const sHead = THREE.MathUtils.clamp((currentProgress - 0.75) / 0.25, 0.01, 1.0);

          if (leftLegRef.current) leftLegRef.current.scale.set(sFeet, sFeet, sFeet);
          if (rightLegRef.current) rightLegRef.current.scale.set(sFeet, sFeet, sFeet);
          if (leftKneeRef.current) leftKneeRef.current.scale.set(sKnees, sKnees, sKnees);
          if (rightKneeRef.current) rightKneeRef.current.scale.set(sKnees, sKnees, sKnees);
          if (hipsRef.current) hipsRef.current.scale.set(sHips, sHips, sHips);
          if (spineRef.current) spineRef.current.scale.set(sTorso, sTorso, sTorso);
          if (headRef.current) headRef.current.scale.set(sHead, sHead, sHead);
        } else {
          if (leftLegRef.current) leftLegRef.current.scale.set(1, 1, 1);
          if (rightLegRef.current) rightLegRef.current.scale.set(1, 1, 1);
          if (leftKneeRef.current) leftKneeRef.current.scale.set(1, 1, 1);
          if (rightKneeRef.current) rightKneeRef.current.scale.set(1, 1, 1);
          if (hipsRef.current) hipsRef.current.scale.set(1, 1, 1);
          if (spineRef.current) spineRef.current.scale.set(1, 1, 1);
          if (headRef.current) headRef.current.scale.set(1, 1, 1);
        }

        // Manage material transparency & depth write
        const needsTrans = proceduralEffectiveOpacity < 0.99;
        rootRef.current.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mat = (child as THREE.Mesh).material as THREE.Material;
            if (mat) {
              if (mat.transparent !== needsTrans) {
                mat.transparent = needsTrans;
                mat.needsUpdate = true;
              }
              mat.opacity = proceduralEffectiveOpacity;
              mat.depthWrite = !needsTrans;
            }
          }
        });
      }
    }
  });

  const isGlbReady = glbState === "ready";
  const showProcedural = !isGlbReady || !isSwapComplete;

  return (
    <>
      {/* 1. Asynchronously Loaded GLB Humanoid Rig (Only when USE_GLB_CHARACTER=true & Validated) */}
      {isGlbMounted && (
        <GLBCharacterModel
          url="/models/character.glb"
          targetHeight={targetHeight}
          horizontalSpeedRef={horizontalSpeedRef}
          animationStateRef={animationStateRef}
          isSitting={isSitting}
          opacityRef={opacityRef}
          materialiseProgress={materialiseProgress}
          arrivalStartTimeRef={arrivalStartTimeRef}
          onReady={handleGlbReady}
          onError={handleGlbError}
        />
      )}

      {/* 2. Restored Procedural Rig (Commit ede739e proportions & palette + Subtle Fresnel Rim) */}
      {showProcedural && (
        <group
          ref={rootRef}
          name="player-character-root"
          userData={{ kind: "character" }}
          position={[0, -0.875, 0]}
        >
          {/* Root Hips / Pelvis */}
          <group ref={hipsRef} position={[0, 0.9, 0]}>
            {/* Pelvis Mesh */}
            <mesh position={[0, 0, 0]} material={materials.pelvis}>
              <boxGeometry args={[0.38, 0.18, 0.26]} />
            </mesh>

            {/* Spine / Torso */}
            <group ref={spineRef} position={[0, 0.09, 0]}>
              {/* Cyber Jacket / Upper Body */}
              <mesh position={[0, 0.26, 0]} castShadow material={materials.torso}>
                <boxGeometry args={[0.46, 0.44, 0.28]} />
              </mesh>

              {/* Accent chest trim */}
              <mesh position={[0, 0.28, 0.15]} material={materials.trim}>
                <boxGeometry args={[0.22, 0.28, 0.02]} />
              </mesh>

              {/* Neck & Head */}
              <group ref={headRef} position={[0, 0.54, 0]}>
                {/* Neck */}
                <mesh
                  name="player-rig-neck"
                  userData={{ rigPart: "neck" }}
                  position={[0, 0, 0]}
                  material={materials.neck}
                >
                  <cylinderGeometry args={[0.08, 0.09, 0.12, 12]} />
                </mesh>

                {/* Head Helmet / Visor */}
                <mesh position={[0, 0.18, 0]} castShadow material={materials.head}>
                  <sphereGeometry args={[0.18, 20, 20]} />
                </mesh>

                {/* Glowing Visor */}
                <mesh position={[0, 0.19, 0.13]} material={materials.visor}>
                  <boxGeometry args={[0.26, 0.09, 0.12]} />
                </mesh>

                {/* Named Attach Point: Head */}
                <group ref={headAttachRef} position={[0, 0.28, 0]} />
              </group>

              {/* Left Arm */}
              <group ref={leftArmRef} position={[-0.29, 0.44, 0]}>
                <mesh
                  name="player-rig-left-arm"
                  userData={{ rigPart: "arm" }}
                  position={[0, -0.16, 0]}
                  material={materials.arm}
                >
                  <capsuleGeometry args={[0.07, 0.22, 8, 12]} />
                </mesh>
                {/* Hand */}
                <mesh position={[0, -0.34, 0]} material={materials.hand}>
                  <sphereGeometry args={[0.06, 12, 12]} />
                </mesh>
                {/* Named Attach Point: Left Hand */}
                <group ref={leftHandAttachRef} position={[0, -0.34, 0]} />
              </group>

              {/* Right Arm */}
              <group ref={rightArmRef} position={[0.29, 0.44, 0]}>
                <mesh
                  name="player-rig-right-arm"
                  userData={{ rigPart: "arm" }}
                  position={[0, -0.16, 0]}
                  material={materials.arm}
                >
                  <capsuleGeometry args={[0.07, 0.22, 8, 12]} />
                </mesh>
                {/* Hand */}
                <mesh position={[0, -0.34, 0]} material={materials.hand}>
                  <sphereGeometry args={[0.06, 12, 12]} />
                </mesh>
                {/* Named Attach Point: Right Hand */}
                <group ref={rightHandAttachRef} position={[0, -0.34, 0]} />
              </group>
            </group>

            {/* Left Leg */}
            <group ref={leftLegRef} position={[-0.14, -0.08, 0]}>
              {/* Thigh */}
              <mesh
                name="player-rig-left-thigh"
                userData={{ rigPart: "thigh" }}
                position={[0, -0.2, 0]}
                castShadow
                material={materials.thigh}
              >
                <capsuleGeometry args={[0.085, 0.24, 8, 12]} />
              </mesh>

              {/* Knee joint & Calf */}
              <group ref={leftKneeRef} position={[0, -0.36, 0]}>
                <mesh
                  name="player-rig-left-calf"
                  userData={{ rigPart: "calf" }}
                  position={[0, -0.2, 0]}
                  castShadow
                  material={materials.calf}
                >
                  <capsuleGeometry args={[0.075, 0.24, 8, 12]} />
                </mesh>
                {/* Shoe / Sneaker */}
                <mesh position={[0, -0.38, 0.05]} castShadow material={materials.shoe}>
                  <boxGeometry args={[0.13, 0.1, 0.24]} />
                </mesh>
              </group>
            </group>

            {/* Right Leg */}
            <group ref={rightLegRef} position={[0.14, -0.08, 0]}>
              {/* Thigh */}
              <mesh
                name="player-rig-right-thigh"
                userData={{ rigPart: "thigh" }}
                position={[0, -0.2, 0]}
                castShadow
                material={materials.thigh}
              >
                <capsuleGeometry args={[0.085, 0.24, 8, 12]} />
              </mesh>

              {/* Knee joint & Calf */}
              <group ref={rightKneeRef} position={[0, -0.36, 0]}>
                <mesh
                  name="player-rig-right-calf"
                  userData={{ rigPart: "calf" }}
                  position={[0, -0.2, 0]}
                  castShadow
                  material={materials.calf}
                >
                  <capsuleGeometry args={[0.075, 0.24, 8, 12]} />
                </mesh>
                {/* Shoe / Sneaker */}
                <mesh position={[0, -0.38, 0.05]} castShadow material={materials.shoe}>
                  <boxGeometry args={[0.13, 0.1, 0.24]} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      )}
    </>
  );
}
