"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface CharacterModelProps {
  isMoving: boolean;
  speedRatio?: number; // 0 to 1
  isSitting?: boolean;
  opacity?: number; // 0 (hidden) to 1 (fully visible)
  opacityRef?: React.MutableRefObject<number>;
  materialiseProgress?: number; // 0 (dissolved) to 1 (fully materialised from feet up)
  arrivalStartTimeRef?: React.MutableRefObject<number>;
}

export default function CharacterModel({
  isMoving,
  speedRatio = 1,
  isSitting = false,
  opacity = 1.0,
  opacityRef,
  materialiseProgress = 1.0,
  arrivalStartTimeRef,
}: CharacterModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  // Rig references
  const hipsRef = useRef<THREE.Group>(null);
  const spineRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  // Animation blend state
  const blendRef = useRef(0);
  const sitBlendRef = useRef(0);
  const strideRef = useRef(0);

  useFrame((_, delta) => {
    // Smoothly blend sitting state (0 = standing, 1 = sitting)
    sitBlendRef.current = THREE.MathUtils.lerp(sitBlendRef.current, isSitting ? 1.0 : 0.0, delta * 5);
    const sitBlend = sitBlendRef.current;

    // Smoothly blend idle (0) to jog (1) - disabled when sitting
    const targetBlend = isMoving && !isSitting ? Math.min(Math.max(speedRatio, 0.2), 1.0) : 0.0;
    blendRef.current = THREE.MathUtils.lerp(blendRef.current, targetBlend, delta * 12);
    const blend = blendRef.current;

    // Advance stride time (faster when running, slow breathing pace when idle/sitting)
    const strideSpeed = isMoving && !isSitting ? 11 * blend : 2.0;
    strideRef.current += delta * strideSpeed;
    const t = strideRef.current;

    // 1. Hips Bobbing & Roll
    if (hipsRef.current) {
      // Idle breathing bob vs Jog vertical bounce
      const idleHipY = Math.sin(t) * 0.015;
      const jogHipY = Math.abs(Math.sin(t)) * 0.06;
      const activeHipY = THREE.MathUtils.lerp(idleHipY, jogHipY, blend);
      
      // Base standing hip height is 0.90. When sitting, lower hips down to 0.28 (pelvis on ground)
      const standingHipY = 0.90 + activeHipY;
      const sittingHipY = 0.28;
      hipsRef.current.position.y = THREE.MathUtils.lerp(standingHipY, sittingHipY, sitBlend);

      // Hip sway
      hipsRef.current.rotation.z = Math.sin(t) * 0.05 * blend * (1 - sitBlend);
      hipsRef.current.rotation.y = Math.sin(t) * 0.06 * blend * (1 - sitBlend);
    }

    // 2. Torso / Spine
    if (spineRef.current) {
      // Forward lean during jog vs relaxed posture during sitting
      const standingSpineX = THREE.MathUtils.lerp(0.02, 0.18, blend);
      spineRef.current.rotation.x = THREE.MathUtils.lerp(standingSpineX, 0.12, sitBlend);
      // Counter-twist to hips
      spineRef.current.rotation.y = -Math.sin(t) * 0.08 * blend * (1 - sitBlend);
    }

    // 3. Head
    if (headRef.current) {
      const standingHeadX = THREE.MathUtils.lerp(0.0, -0.08, blend);
      // Head tilts down peacefully when sleeping/sitting
      headRef.current.rotation.x = THREE.MathUtils.lerp(standingHeadX, 0.26, sitBlend);
    }

    // 4. Legs (Swing in counter-phase when running, fold forward when sitting)
    const legSwing = Math.sin(t) * 0.65 * blend;
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(legSwing, -1.45, sitBlend);
      leftLegRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.1, sitBlend);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(-legSwing, -1.45, sitBlend);
      rightLegRef.current.rotation.z = THREE.MathUtils.lerp(0, 0.1, sitBlend);
    }

    // Knees (Flex on back-swing when running, bent 90 degrees when sitting)
    if (leftKneeRef.current) {
      const leftFlex = Math.max(0, -Math.sin(t)) * 0.8 * blend;
      leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftFlex, 1.45, sitBlend);
    }
    if (rightKneeRef.current) {
      const rightFlex = Math.max(0, Math.sin(t)) * 0.8 * blend;
      rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightFlex, 1.45, sitBlend);
    }

    // 5. Arms (Swing opposite to legs when running, rest comfortably on knees when sitting)
    if (leftArmRef.current) {
      const idleArmX = Math.sin(t) * 0.04;
      const jogArmX = -Math.sin(t) * 0.6 * blend;
      const standingArmX = THREE.MathUtils.lerp(idleArmX, jogArmX, blend);
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(standingArmX, -0.45, sitBlend);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(0.12, 0.18, sitBlend);
    }
    if (rightArmRef.current) {
      const idleArmX = -Math.sin(t) * 0.04;
      const jogArmX = Math.sin(t) * 0.6 * blend;
      const standingArmX = THREE.MathUtils.lerp(idleArmX, jogArmX, blend);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(standingArmX, -0.45, sitBlend);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(-0.12, -0.18, sitBlend);
    }

    // 6. Materialisation from feet up (0 to 1) & Camera Proximity Fading
    const currentProgress = arrivalStartTimeRef
      ? Math.min(1.0, Math.max(0.0, ((performance.now() - arrivalStartTimeRef.current) / 1000 - 0.35) / 0.8))
      : (typeof materialiseProgress === "number" ? materialiseProgress : 1.0);
    const curOpacity = opacityRef ? opacityRef.current : opacity;
    const effectiveOpacity = curOpacity * (currentProgress > 0.01 ? 1.0 : 0.0);
    if (rootRef.current) {
      if (effectiveOpacity <= 0.02) {
        rootRef.current.visible = false;
      } else {
        rootRef.current.visible = true;

        // Reveal body segments progressively from feet up
        if (currentProgress < 0.99) {
          const sFeet = THREE.MathUtils.clamp((currentProgress - 0.0) / 0.25, 0.01, 1.0);
          const sKnees = THREE.MathUtils.clamp((currentProgress - 0.20) / 0.25, 0.01, 1.0);
          const sHips = THREE.MathUtils.clamp((currentProgress - 0.40) / 0.25, 0.01, 1.0);
          const sTorso = THREE.MathUtils.clamp((currentProgress - 0.60) / 0.25, 0.01, 1.0);
          const sHead = THREE.MathUtils.clamp((currentProgress - 0.75) / 0.25, 0.01, 1.0);

          if (leftLegRef.current) leftLegRef.current.scale.set(sFeet, sFeet, sFeet);
          if (rightLegRef.current) rightLegRef.current.scale.set(sFeet, sFeet, sFeet);
          if (leftKneeRef.current) leftKneeRef.current.scale.set(sKnees, sKnees, sKnees);
          if (rightKneeRef.current) rightKneeRef.current.scale.set(sKnees, sKnees, sKnees);
          if (hipsRef.current) hipsRef.current.scale.set(sHips, sHips, sHips);
          if (spineRef.current) spineRef.current.scale.set(sTorso, sTorso, sTorso);
          if (headRef.current) headRef.current.scale.set(sHead, sHead, sHead);
        } else {
          // Reset all segment scales to 1.0
          if (leftLegRef.current) leftLegRef.current.scale.set(1, 1, 1);
          if (rightLegRef.current) rightLegRef.current.scale.set(1, 1, 1);
          if (leftKneeRef.current) leftKneeRef.current.scale.set(1, 1, 1);
          if (rightKneeRef.current) rightKneeRef.current.scale.set(1, 1, 1);
          if (hipsRef.current) hipsRef.current.scale.set(1, 1, 1);
          if (spineRef.current) spineRef.current.scale.set(1, 1, 1);
          if (headRef.current) headRef.current.scale.set(1, 1, 1);
        }

        rootRef.current.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mat = (child as THREE.Mesh).material as THREE.Material;
            if (mat) {
              const needsTrans = effectiveOpacity < 0.99;
              if (mat.transparent !== needsTrans) {
                mat.transparent = needsTrans;
                mat.needsUpdate = true;
              }
              mat.opacity = effectiveOpacity;
            }
          }
        });
      }
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.90, 0]}>
      {/* Root Hips / Pelvis */}
      <group ref={hipsRef} position={[0, 0.9, 0]}>
        {/* Pelvis Mesh */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.38, 0.18, 0.26]} />
          <meshStandardMaterial color="#18181b" roughness={0.7} />
        </mesh>

        {/* Spine / Torso */}
        <group ref={spineRef} position={[0, 0.09, 0]}>
          {/* Cyber Jacket / Upper Body */}
          <mesh position={[0, 0.26, 0]} castShadow>
            <boxGeometry args={[0.46, 0.44, 0.28]} />
            <meshStandardMaterial color="#09090b" roughness={0.5} metalness={0.6} />
          </mesh>

          {/* Accent chest trim */}
          <mesh position={[0, 0.28, 0.15]}>
            <boxGeometry args={[0.22, 0.28, 0.02]} />
            <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.6} />
          </mesh>

          {/* Neck & Head */}
          <group ref={headRef} position={[0, 0.54, 0]}>
            {/* Neck */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.08, 0.09, 0.12, 12]} />
              <meshStandardMaterial color="#27272a" />
            </mesh>

            {/* Head Helmet / Visor */}
            <mesh position={[0, 0.18, 0]} castShadow>
              <sphereGeometry args={[0.18, 20, 20]} />
              <meshStandardMaterial color="#18181b" roughness={0.3} metalness={0.8} />
            </mesh>

            {/* Glowing Visor */}
            <mesh position={[0, 0.19, 0.13]}>
              <boxGeometry args={[0.26, 0.09, 0.12]} />
              <meshStandardMaterial
                color="#06b6d4"
                emissive="#06b6d4"
                emissiveIntensity={1.4}
                roughness={0.1}
              />
            </mesh>
          </group>

          {/* Left Arm */}
          <group ref={leftArmRef} position={[-0.29, 0.44, 0]}>
            <mesh position={[0, -0.16, 0]}>
              <capsuleGeometry args={[0.07, 0.22, 8, 12]} />
              <meshStandardMaterial color="#09090b" roughness={0.6} />
            </mesh>
            {/* Hand */}
            <mesh position={[0, -0.34, 0]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color="#10b981" roughness={0.5} />
            </mesh>
          </group>

          {/* Right Arm */}
          <group ref={rightArmRef} position={[0.29, 0.44, 0]}>
            <mesh position={[0, -0.16, 0]}>
              <capsuleGeometry args={[0.07, 0.22, 8, 12]} />
              <meshStandardMaterial color="#09090b" roughness={0.6} />
            </mesh>
            {/* Hand */}
            <mesh position={[0, -0.34, 0]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color="#10b981" roughness={0.5} />
            </mesh>
          </group>
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.14, -0.08, 0]}>
          {/* Thigh */}
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.085, 0.24, 8, 12]} />
            <meshStandardMaterial color="#18181b" roughness={0.7} />
          </mesh>

          {/* Knee joint & Calf */}
          <group ref={leftKneeRef} position={[0, -0.36, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.24, 8, 12]} />
              <meshStandardMaterial color="#27272a" roughness={0.6} />
            </mesh>
            {/* Shoe / Sneaker */}
            <mesh position={[0, -0.38, 0.05]} castShadow>
              <boxGeometry args={[0.13, 0.1, 0.24]} />
              <meshStandardMaterial
                color="#06b6d4"
                emissive="#06b6d4"
                emissiveIntensity={0.4}
                roughness={0.4}
              />
            </mesh>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.14, -0.08, 0]}>
          {/* Thigh */}
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.085, 0.24, 8, 12]} />
            <meshStandardMaterial color="#18181b" roughness={0.7} />
          </mesh>

          {/* Knee joint & Calf */}
          <group ref={rightKneeRef} position={[0, -0.36, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.24, 8, 12]} />
              <meshStandardMaterial color="#27272a" roughness={0.6} />
            </mesh>
            {/* Shoe / Sneaker */}
            <mesh position={[0, -0.38, 0.05]} castShadow>
              <boxGeometry args={[0.13, 0.1, 0.24]} />
              <meshStandardMaterial
                color="#06b6d4"
                emissive="#06b6d4"
                emissiveIntensity={0.4}
                roughness={0.4}
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
