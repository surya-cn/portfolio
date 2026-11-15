"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { resolveHumanoidBones } from "@/lib/world/characterBoneMap";
import { characterAttachManager } from "@/lib/world/characterAttachPoints";
import { validateCharacterModel } from "@/lib/world/characterValidation";

export interface GLBCharacterModelProps {
  url?: string;
  targetHeight?: number; // Default 1.75m
  horizontalSpeedRef?: React.MutableRefObject<number>;
  animationStateRef?: React.MutableRefObject<{
    state: "idle" | "jog" | "sit";
    blend: number;
    strideTime: number;
    speedRatio: number;
  }>;
  isSitting?: boolean;
  opacityRef?: React.MutableRefObject<number>;
  materialiseProgress?: number;
  arrivalStartTimeRef?: React.MutableRefObject<number>;
  onReady?: () => void;
  onError?: (err: Error) => void;
}

export default function GLBCharacterModel({
  url = "/models/character.glb",
  targetHeight = 1.75,
  horizontalSpeedRef,
  isSitting = false,
  opacityRef,
  materialiseProgress = 1.0,
  arrivalStartTimeRef,
  onReady,
  onError,
}: GLBCharacterModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<{
    idle?: THREE.AnimationAction;
    walk?: THREE.AnimationAction;
    jog?: THREE.AnimationAction;
  }>({});

  const [loadedScene, setLoadedScene] = useState<THREE.Group | null>(null);
  const clonedMaterialsRef = useRef<THREE.Material[]>([]);
  const internalTeethRef = useRef<THREE.Object3D[]>([]);

  // Hysteresis & stride state
  const isJoggingRef = useRef(false);
  const blendRef = useRef(0);

  // Attach point dummy references attached to skeleton
  const rightHandAttachRef = useRef<THREE.Group>(new THREE.Group());
  const leftHandAttachRef = useRef<THREE.Group>(new THREE.Group());
  const headAttachRef = useRef<THREE.Group>(new THREE.Group());
  const hasRenderedFrameRef = useRef(false);

  useEffect(() => {
    let isCancelled = false;

    async function loadCharacter() {
      try {
        // Probe whether URL is accessible
        const headCheck = await fetch(url, { method: "HEAD" });
        if (!headCheck.ok) {
          throw new Error(`GLB asset not found at ${url} (status: ${headCheck.status})`);
        }
        const clHeader = headCheck.headers.get("content-length");
        const fileSizeBytes = clHeader ? parseInt(clHeader, 10) : undefined;

        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");

        const loader = new GLTFLoader();
        loader.setDRACOLoader(dracoLoader);

        loader.load(
          url,
          async (gltf) => {
            if (isCancelled) return;

            const root = gltf.scene;

            // Runtime Character Realism & Invariant Validation
            const parserBytes = (gltf.parser as unknown as { data?: { byteLength?: number } })?.data?.byteLength;
            const validation = validateCharacterModel(root, { fileSizeBytes: parserBytes || fileSizeBytes });
            if (!validation.valid) {
              const errMsg = `GLB model validation failed:\n${validation.errors.map((e) => `  - ${e}`).join("\n")}`;
              console.warn(`[GLBCharacterModel] ${errMsg}`);
              if (onError) onError(new Error(errMsg));
              return;
            }

            const clonedMats: THREE.Material[] = [];
            const teethParts: THREE.Object3D[] = [];

            // 1. Clone Materials & Enforce Lighting / Luminance Rules
            root.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = false;

                const nameLower = (mesh.name || "").toLowerCase();
                // Hide any cornea shell so it never covers or whitens the textured eyeballs
                if (nameLower.includes("cornea")) {
                  mesh.visible = false;
                  return;
                }

                if (nameLower.includes("teeth")) {
                  teethParts.push(mesh);
                }

                if (mesh.material) {
                  if (Array.isArray(mesh.material)) {
                    mesh.material = mesh.material.map((m) => {
                      const cloned = m.clone();
                      tuneMaterial(cloned);
                      clonedMats.push(cloned);
                      return cloned;
                    });
                  } else {
                    const cloned = mesh.material.clone();
                    tuneMaterial(cloned);
                    clonedMats.push(cloned);
                    mesh.material = cloned;
                  }
                }
              }
            });
            internalTeethRef.current = teethParts;
            clonedMaterialsRef.current = clonedMats;

            // 2. Normalize Scale to targetHeight (1.75m) and align feet to y = 0
            root.updateMatrixWorld(true);
            const bbox = new THREE.Box3().setFromObject(root);
            const currentHeight = bbox.max.y - bbox.min.y;
            const scale = targetHeight / Math.max(0.1, currentHeight);
            root.scale.setScalar(scale);

            // Recompute bounding box after scale
            root.updateMatrixWorld(true);
            const scaledBbox = new THREE.Box3().setFromObject(root);
            root.position.y = -scaledBbox.min.y;

            // 3. Resolve Humanoid Bone Map & Attach Points
            const boneMap = resolveHumanoidBones(root);
            const rHandBone = boneMap.get("rightHand");
            const lHandBone = boneMap.get("leftHand");
            const headBone = boneMap.get("head");

            // Level eye bones so pupils are centered and look straight ahead
            const leftEyeBone = root.getObjectByName("LeftEye");
            const rightEyeBone = root.getObjectByName("RightEye");
            if (leftEyeBone) leftEyeBone.rotation.set(0, 0, 0);
            if (rightEyeBone) rightEyeBone.rotation.set(0, 0, 0);

            if (rHandBone) {
              rHandBone.add(rightHandAttachRef.current);
              characterAttachManager.register("rightHand", rightHandAttachRef.current);
            }
            if (lHandBone) {
              lHandBone.add(leftHandAttachRef.current);
              characterAttachManager.register("leftHand", leftHandAttachRef.current);
            }
            if (headBone) {
              headBone.add(headAttachRef.current);
              characterAttachManager.register("head", headAttachRef.current);
            }
            if (groupRef.current) {
              characterAttachManager.register("root", groupRef.current);
            }

            // 4. Setup Animation Mixer & Clips
            const mixer = new THREE.AnimationMixer(root);
            mixerRef.current = mixer;

            let idleClip: THREE.AnimationClip | null = null;
            let walkClip: THREE.AnimationClip | null = null;

            // Check embedded clips
            for (const clip of gltf.animations || []) {
              const name = clip.name.toLowerCase();
              if (name.includes("walk") || name.includes("jog") || name.includes("run")) {
                walkClip = clip;
              } else if (name.includes("idle") || name.includes("stand")) {
                idleClip = clip;
              }
            }

            if (!idleClip && gltf.animations && gltf.animations.length > 0) {
              idleClip = gltf.animations[0];
            }
            if (!walkClip && gltf.animations && gltf.animations.length > 1) {
              walkClip = gltf.animations[1];
            }

            // Create actions
            if (idleClip) {
              const action = mixer.clipAction(idleClip);
              action.setEffectiveWeight(1.0);
              action.play();
              actionsRef.current.idle = action;
            }
            if (walkClip) {
              const action = mixer.clipAction(walkClip);
              action.setEffectiveWeight(0.0);
              action.play();
              actionsRef.current.walk = action;
              actionsRef.current.jog = action;
            }

            setLoadedScene(root);
          },
          undefined,
          (err) => {
            if (onError) onError(err as Error);
          }
        );
      } catch (err) {
        if (onError) onError(err as Error);
      }
    }

    loadCharacter();

    return () => {
      isCancelled = true;
      hasRenderedFrameRef.current = false;
      // Restore all material opacities in a finally/cleanup path
      try {
        for (const mat of clonedMaterialsRef.current) {
          mat.transparent = false;
          mat.opacity = 1.0;
          mat.depthWrite = true;
        }
      } catch {}
      characterAttachManager.unregister("rightHand", rightHandAttachRef.current);
      characterAttachManager.unregister("leftHand", leftHandAttachRef.current);
      characterAttachManager.unregister("head", headAttachRef.current);
      characterAttachManager.unregister("root", groupRef.current || undefined);
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
        mixerRef.current = null;
      }
    };
  }, [url, targetHeight, onError]);

  // Animation & Rendering Loop
  useFrame((_, delta) => {
    // Notify onReady only after the validated GLB scene has actually mounted and rendered a frame
    if (!hasRenderedFrameRef.current && loadedScene) {
      hasRenderedFrameRef.current = true;
      if (onReady) onReady();
    }

    const mixer = mixerRef.current;
    if (!mixer) return;

    // 1. Advance Animation Mixer
    mixer.update(delta);

    // 2. Horizontal Speed with Hysteresis
    const realSpeed = horizontalSpeedRef ? horizontalSpeedRef.current : 0;
    if (isJoggingRef.current) {
      if (realSpeed < 0.20 || isSitting) isJoggingRef.current = false;
    } else {
      if (realSpeed >= 0.35 && !isSitting) isJoggingRef.current = true;
    }

    const targetBlend = isJoggingRef.current ? Math.min(1.0, Math.max(0.35, realSpeed / 7.0)) : 0.0;
    blendRef.current = THREE.MathUtils.damp(blendRef.current, targetBlend, 16, delta);
    const blend = blendRef.current;

    // 3. Smooth Action Crossfade & Stride Speed Matching
    const actions = actionsRef.current;
    const moveAction = actions.walk || actions.jog;
    if (actions.idle && moveAction) {
      actions.idle.setEffectiveWeight(1.0 - blend);
      moveAction.setEffectiveWeight(blend);

      // Scale walk playback rate with speed to eliminate foot sliding
      const playbackRate = THREE.MathUtils.clamp(realSpeed / 2.2, 0.65, 1.6);
      moveAction.timeScale = playbackRate;
    }

    // 4. Material Opacity & Portal/Arrival Dissolve Effect
    const currentProgress = arrivalStartTimeRef
      ? Math.min(1.0, Math.max(0.0, ((performance.now() - arrivalStartTimeRef.current) / 1000 - 0.35) / 0.8))
      : (typeof materialiseProgress === "number" ? materialiseProgress : 1.0);
    const curOpacity = opacityRef ? opacityRef.current : 1.0;
    const effectiveOpacity = curOpacity * (currentProgress > 0.01 ? 1.0 : 0.0);

    // If fully faded out, hide entire model
    if (groupRef.current) {
      groupRef.current.visible = effectiveOpacity > 0.02;
    }

    // Never render internal teeth when semi-transparent to prevent see-through organs/teeth
    for (const teeth of internalTeethRef.current) {
      teeth.visible = effectiveOpacity >= 0.99;
    }

    for (const mat of clonedMaterialsRef.current) {
      const needsTrans = effectiveOpacity < 0.99;
      if (mat.transparent !== needsTrans) {
        mat.transparent = needsTrans;
        mat.needsUpdate = true;
      }
      mat.opacity = effectiveOpacity;
      // ALWAYS keep depthWrite true so outer skin/clothing occludes internal organs!
      mat.depthWrite = true;
    }
  });

  if (!loadedScene) return null;

  return (
    <group
      ref={groupRef}
      name="player-character-glb"
      userData={{ kind: "character" }}
      position={[0, -0.875, 0]}
    >
      <primitive object={loadedScene} />
    </group>
  );
}

// PBR Material Tuning for World Lighting & Visibility Floor (>= 0.18 luminance)
function tuneMaterial(mat: THREE.Material) {
  if ((mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
    const std = mat as THREE.MeshStandardMaterial;

    std.transparent = false;
    std.opacity = 1.0;
    std.depthWrite = true;

    const nameLower = (mat.name || "").toLowerCase();
    const isEyelash = nameLower.includes("eyelash") || nameLower.includes("lashes");
    const isEye = nameLower.includes("eyeball") || (nameLower.includes("eye") && !isEyelash);
    const isTeeth = nameLower.includes("teeth");

    if (isEyelash) {
      // Eyelashes: natural deep charcoal so they don't draw white geometry over eyes
      std.roughness = 0.8;
      std.metalness = 0.0;
      std.color.set("#0f172a");
      std.emissive = new THREE.Color("#000000");
      std.emissiveIntensity = 0.0;
      return;
    }

    if (isEye) {
      // Eyeballs: crystal-clear cornea glossiness, 0 emissive so pupils stay deep black and irises are crisp
      std.roughness = 0.10;
      std.metalness = 0.0;
      std.color.set("#ffffff");
      std.emissive = new THREE.Color("#000000");
      std.emissiveIntensity = 0.0;
      return;
    }

    if (isTeeth) {
      std.roughness = 0.25;
      std.metalness = 0.0;
      std.color.set("#ffffff");
      std.emissive = new THREE.Color("#000000");
      std.emissiveIntensity = 0.0;
      return;
    }

    // Ensure luminance >= 0.20 (prevent pure black clothing, hair, skin)
    const hsl = { h: 0, s: 0, l: 0 };
    std.color.getHSL(hsl);
    if (hsl.l < 0.22) {
      std.color.setHSL(hsl.h, hsl.s * 0.85, 0.25);
    }

    // Emissive night bounce for world lighting visibility
    if (!std.emissive || (std.emissive.r === 0 && std.emissive.g === 0 && std.emissive.b === 0)) {
      std.emissive = new THREE.Color("#1e293b");
      std.emissiveIntensity = 0.08;
    }

    // Balanced roughness and metalness
    std.metalness = Math.min(0.50, std.metalness);
    std.roughness = Math.max(0.40, std.roughness);
  }
}
