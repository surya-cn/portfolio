"use client";

import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, CylinderCollider, RoundCuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import { InteractionTarget } from "./CharacterController";
import SingleDistrictPortal from "./SingleDistrictPortal";
import TravelKiosk from "./TravelKiosk";
import ArrivalLightBeam from "./ArrivalLightBeam";
import { PortalState } from "./portalState";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";
import { INTERESTS } from "@/lib/content";
import {
  getHeightAt,
  getInterestSignpostPositions,
} from "./greenValleyTerrain";
import {
  generateBushFlowers,
  createBlossomGeometry,
} from "./valleyFlowersConfig";
import PondActivities from "./PondActivities";
import AquariumHall from "./AquariumHall";
import HilltopSkyStation from "./HilltopSkyStation";
import PetMeadow from "./PetMeadow";
import { interactionManager } from "@/lib/world/interactionManager";
import { districtStore } from "@/lib/world/districtStore";

export interface GreenValleyDistrictProps {
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreloadDistrict?: (districtId: string) => void;
  onInteractionTrigger: (target: InteractionTarget | null) => void;
  activeInteraction?: InteractionTarget | null;
  onCloseInteraction?: () => void;
  portalState?: PortalState;
  targetDistrictId?: string | null;
  uBoot?: number;
  isArrivalLocked?: boolean;
}

// Pre-allocated scratch objects for matrix math to prevent GC stutter
const _tempObj = new THREE.Object3D();

export default function GreenValleyDistrict({
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreloadDistrict,
  onInteractionTrigger,
  portalState = "OFFLINE",
  targetDistrictId = null,
  uBoot = 0,
  isArrivalLocked = false,
}: GreenValleyDistrictProps) {
  const rootRef = useRef<THREE.Group>(null);
  const kioskRef = useRef<THREE.Group>(null);
  const signpostRefs = useRef<Map<string, THREE.Group>>(new Map());
  const waterRef = useRef<THREE.Mesh>(null);

  // Instanced mesh references for bounds computation
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const treeFoliageRef = useRef<THREE.InstancedMesh>(null);
  const rockMeshRef = useRef<THREE.InstancedMesh>(null);
  const bushMeshRef = useRef<THREE.InstancedMesh>(null);
  const flowerMeshRef = useRef<THREE.InstancedMesh>(null);

  // =========================================================================
  // 1. TERRAIN HEIGHTFIELD VISUAL MESH WITH VERTEX COLORS
  // =========================================================================
  const { terrainGeometry, terrainMaterial } = useMemo(() => {
    const size = 120;
    const segments = 64; // 65x65 vertices = 4225 vertices (very lightweight)
    const geom = new THREE.PlaneGeometry(size, size, segments, segments);
    geom.rotateX(-Math.PI / 2); // Rotate to lie flat in X-Z

    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    // Palette colors for natural biome
    const cMeadow = new THREE.Color("#2d6a4f");     // Rich lush grass
    const cHilltop = new THREE.Color("#52b788");    // Sunny hilltop crest
    const cPath = new THREE.Color("#78593a");       // Gravel/dirt trail
    const cShore = new THREE.Color("#a3885d");      // Sandy shore
    const cBasin = new THREE.Color("#1b4332");      // Deep pond bed
    const cCliff = new THREE.Color("#4a5568");      // Slate rocky ridge

    const tempColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getHeightAt(x, z);
      pos.setY(i, y);

      // Procedural vertex coloring:
      // Pond distance
      const dPond = Math.hypot(x - -18, z - -12);
      // Boundary distance
      const r = Math.hypot(x, z);

      if (y < -0.1) {
        // Underwater basin
        tempColor.copy(cBasin);
      } else if (dPond < 16.5) {
        // Shoreline transition
        const t = Math.min(1, Math.max(0, (dPond - 13.0) / 3.5));
        tempColor.lerpColors(cShore, cMeadow, t);
      } else if (z > 43.5 || r > 45.0) {
        // Boundary ridges and south rock cliff
        tempColor.copy(cCliff);
      } else if (Math.abs(x) < 2.2 && z > 22.0 && z < 36.0) {
        // Earthy gravel entrance trail
        tempColor.copy(cPath);
      } else if (y > 4.5) {
        // Gentle hilltop summit
        const t = Math.min(1, (y - 4.5) / 3.0);
        tempColor.lerpColors(cMeadow, cHilltop, t);
      } else {
        // General meadow
        tempColor.copy(cMeadow);
      }

      colors[i * 3] = tempColor.r;
      colors[i * 3 + 1] = tempColor.g;
      colors[i * 3 + 2] = tempColor.b;
    }

    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: new THREE.Color("#0e230e"),
      emissiveIntensity: 0.6,
      roughness: 0.85,
      metalness: 0.05,
    });

    return { terrainGeometry: geom, terrainMaterial: mat };
  }, []);

  const blossomGeometry = useMemo(() => createBlossomGeometry(), []);
  const flowerMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.65,
      metalness: 0.05,
      flatShading: true,
      vertexColors: true,
      emissive: new THREE.Color("#181b2e"),
      emissiveIntensity: 0.2,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      mat.userData.shader = shader;
      shader.vertexShader = `
        uniform float uTime;
        ${shader.vertexShader}
      `.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        // Subtle gentle petal sway
        float sway = sin(uTime * 1.5 + transformed.x * 3.0 + transformed.z * 3.0) * 0.008;
        transformed.x += sway;
        transformed.z += sway * 0.6;
        `
      );
    };
    return mat;
  }, []);

  // Modulate subtle ground terrain bounce at night to guarantee luminance floor >= 0.18
  useEffect(() => {
    terrainMaterial.emissive.lerpColors(
      new THREE.Color("#0d1d16"),
      new THREE.Color("#000000"),
      dayFactor
    );
    // Keep flowers visible at every dayFactor per WORLD_RULES.md (never black at night)
    const emissiveFloor = new THREE.Color("#1e2238").lerp(new THREE.Color("#05070f"), dayFactor);
    flowerMaterial.emissive.copy(emissiveFloor);
    flowerMaterial.emissiveIntensity = 0.2 + (1.0 - dayFactor) * 0.2;
  }, [dayFactor, terrainMaterial, flowerMaterial]);

  // =========================================================================
  // 2. PROCEDURAL VEGETATION & PROP DATA
  // =========================================================================
  const { trees, rocks, bushes, flowers } = useMemo(() => {
    // A. Boundary Trees Ring + Scenic Meadow Trees
    const treeList: Array<{ x: number; y: number; z: number; scale: number; rotY: number }> = [];

    // Dense boundary ring to enclose horizon (0 sky void)
    const ringCount = 64;
    for (let i = 0; i < ringCount; i++) {
      const angle = (i / ringCount) * Math.PI * 2;
      const radius = 48 + (Math.sin(i * 3.7) * 4.0);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = getHeightAt(x, z);
      const scale = 1.0 + (Math.sin(i * 1.5) * 0.35);
      treeList.push({ x, y, z, scale, rotY: angle });
    }

    // Scenic meadow & hillside trees
    const meadowTrees = [
      { x: -8, z: 22 },
      { x: 12, z: 20 },
      { x: 15, z: 12 },
      { x: -10, z: 12 },
      { x: -5, z: -3.8 },
      { x: 4, z: -15 },
      { x: 10, z: -25 },
      { x: 28, z: -14 },
      { x: 18, z: -28 },
      { x: -28, z: 5 },
      { x: -32, z: -18 },
      { x: -8, z: -28 },
    ];
    for (let i = 0; i < meadowTrees.length; i++) {
      const { x, z } = meadowTrees[i];
      const y = getHeightAt(x, z);
      treeList.push({ x, y, z, scale: 0.9 + (i % 3) * 0.2, rotY: i * 1.1 });
    }

    // B. Faceted Slate Rocks
    const rockList: Array<{ x: number; y: number; z: number; scale: [number, number, number]; rot: [number, number, number] }> = [];
    const rockCoords = [
      // Pond shore boulders
      { x: -29, z: -10 },
      { x: -26, z: -4 },
      { x: -22, z: 2 },
      { x: -10, z: 2 },
      { x: -4, z: -6 },
      { x: -6, z: -20 },
      { x: -18, z: -27 },
      // Hilltop summit outcrop (framing perimeter, approach corridor >= 3.5m wide left clear)
      { x: 29.5, z: -20 },
      { x: 24, z: -25.5 },
      { x: 17.0, z: -23.5 },
      { x: 28, z: -25 },
      { x: 15.5, z: -12.5 },
      // South cliff edge
      { x: -12, z: 42 },
      { x: -8, z: 43 },
      { x: 8, z: 43 },
      { x: 14, z: 42 },
      // Meadow scatter
      { x: -4.5, z: 14.5 },
      { x: 8, z: 6 },
      { x: -14, z: 16 },
      { x: 2, z: -8 },
    ];
    for (let i = 0; i < rockCoords.length; i++) {
      const { x, z } = rockCoords[i];
      const y = getHeightAt(x, z);
      const s = 0.8 + ((i * 3) % 7) * 0.18;
      rockList.push({
        x,
        y: y - 0.2,
        z,
        scale: [s * 1.3, s * 0.9, s * 1.1],
        rot: [0.1 * (i % 4), i * 0.7, 0.1 * (i % 3)],
      });
    }

    // C. Low-poly Sage Bushes
    const bushList: Array<{ x: number; y: number; z: number; scale: number; rotY: number }> = [];
    const bushSeeds = [
      { x: 2, z: 30 }, { x: -3, z: 32 }, { x: 5, z: 24 }, { x: -6, z: 26 },
      { x: 8, z: 18 }, { x: -4, z: 16 }, { x: 12, z: 8 }, { x: -8, z: 6 },
      { x: -12, z: -2 }, { x: -15, z: -18 }, { x: 8, z: -10 }, { x: 16, z: -16 },
      { x: 22, z: -15 }, { x: 26, z: -24 }, { x: -22, z: -22 }, { x: -25, z: -14 },
    ];
    for (let i = 0; i < bushSeeds.length; i++) {
      const { x, z } = bushSeeds[i];
      const y = getHeightAt(x, z);
      bushList.push({ x, y: y + 0.3, z, scale: 0.7 + (i % 4) * 0.2, rotY: i * 0.9 });
    }

    // D. Bush Flowers (Anchored directly to bush instance transforms)
    const flowerList = generateBushFlowers(bushList);

    return { trees: treeList, rocks: rockList, bushes: bushList, flowers: flowerList };
  }, []);

  // =========================================================================
  // 3. APPLY INSTANCE MATRICES & COMPUTE BOUNDING SPHERES
  // (Fixes frustum culling bug where instanced meshes disappear on camera turn)
  // =========================================================================
  useEffect(() => {
    // Trees (Trunk and Foliage)
    if (treeTrunkRef.current && treeFoliageRef.current) {
      trees.forEach((t, i) => {
        _tempObj.position.set(t.x, t.y + 2.0 * t.scale, t.z);
        _tempObj.rotation.set(0, t.rotY, 0);
        _tempObj.scale.set(t.scale, t.scale, t.scale);
        _tempObj.updateMatrix();
        treeTrunkRef.current!.setMatrixAt(i, _tempObj.matrix);

        _tempObj.position.set(t.x, t.y + 3.8 * t.scale, t.z);
        _tempObj.updateMatrix();
        treeFoliageRef.current!.setMatrixAt(i, _tempObj.matrix);
      });
      treeTrunkRef.current.instanceMatrix.needsUpdate = true;
      treeFoliageRef.current.instanceMatrix.needsUpdate = true;
      treeTrunkRef.current.computeBoundingSphere();
      treeTrunkRef.current.computeBoundingBox();
      treeFoliageRef.current.computeBoundingSphere();
      treeFoliageRef.current.computeBoundingBox();
    }

    // Rocks
    if (rockMeshRef.current) {
      rocks.forEach((r, i) => {
        _tempObj.position.set(r.x, r.y + 0.5 * r.scale[1], r.z);
        _tempObj.rotation.set(r.rot[0], r.rot[1], r.rot[2]);
        _tempObj.scale.set(r.scale[0], r.scale[1], r.scale[2]);
        _tempObj.updateMatrix();
        rockMeshRef.current!.setMatrixAt(i, _tempObj.matrix);
      });
      rockMeshRef.current.instanceMatrix.needsUpdate = true;
      rockMeshRef.current.computeBoundingSphere();
      rockMeshRef.current.computeBoundingBox();
    }

    // Bushes
    if (bushMeshRef.current) {
      bushes.forEach((b, i) => {
        _tempObj.position.set(b.x, b.y, b.z);
        _tempObj.rotation.set(0, b.rotY ?? i * 0.9, 0);
        _tempObj.scale.set(b.scale, b.scale, b.scale);
        _tempObj.updateMatrix();
        bushMeshRef.current!.setMatrixAt(i, _tempObj.matrix);
      });
      bushMeshRef.current.instanceMatrix.needsUpdate = true;
      bushMeshRef.current.computeBoundingSphere();
      bushMeshRef.current.computeBoundingBox();
    }

    // Flowers on bushes (1 draw call, per-instance colors)
    if (flowerMeshRef.current && flowers.length > 0) {
      const up = new THREE.Vector3(0, 1, 0);
      const normVec = new THREE.Vector3();
      const q = new THREE.Quaternion();
      const qTwist = new THREE.Quaternion();

      flowers.forEach((f, i) => {
        _tempObj.position.set(f.x, f.y, f.z);
        normVec.set(f.normal[0], f.normal[1], f.normal[2]);
        q.setFromUnitVectors(up, normVec);
        qTwist.setFromAxisAngle(normVec, f.twist);
        q.premultiply(qTwist);
        _tempObj.quaternion.copy(q);
        _tempObj.scale.set(f.scale, f.scale, f.scale);
        _tempObj.updateMatrix();

        flowerMeshRef.current!.setMatrixAt(i, _tempObj.matrix);
        flowerMeshRef.current!.setColorAt(i, new THREE.Color(f.color));
      });
      flowerMeshRef.current.instanceMatrix.needsUpdate = true;
      if (flowerMeshRef.current.instanceColor) {
        flowerMeshRef.current.instanceColor.needsUpdate = true;
      }
      flowerMeshRef.current.computeBoundingSphere();
      flowerMeshRef.current.computeBoundingBox();
    }
  }, [trees, rocks, bushes, flowers]);

  // =========================================================================
  // 4. PROCEDURAL INTEREST SIGNPOSTS (Adapts to 0, 1, 30 entries)
  // =========================================================================
  const signpostData = useMemo(() => {
    const placements = getInterestSignpostPositions(INTERESTS);
    return INTERESTS.map((interest, idx) => {
      const pos = placements[idx] || { x: 0, y: 0.3, z: 20, facing: 0, subtitle: "Scenic Valley Overlook" };
      return {
        interest,
        pos,
      };
    });
  }, []);

  // Register Green Valley District interactables in central InteractionManager (WORLD_RULES.md Rule 8)
  useEffect(() => {
    districtStore.logMount("green-valley", signpostData.length + 1);
    const unsubs: Array<() => void> = [];

    // 1. Interest Signposts placed at respective features (Aquarium, Pet Meadow, Pond, Hilltop, Trail)
    for (const item of signpostData) {
      unsubs.push(
        interactionManager.register({
          id: `interest-${item.interest.id}`,
          districtId: "green-valley",
          kind: "interest",
          title: item.interest.name,
          verb: "Inspect interest",
          anchor: [item.pos.x, item.pos.y, item.pos.z],
          objectRef: {
            get current() {
              return (
                signpostRefs.current.get(item.interest.id) ||
                rootRef.current?.getObjectByName(`interest-signpost-${item.interest.id}`) ||
                null
              );
            },
          },
          radius: 2.6,
          viewingZone:
            item.interest.id === "aquarium"
              ? {
                  type: "arc",
                  faceNormal: [-0.707, -0.707],
                  minDist: 1.5,
                  maxDist: 8.0,
                  halfAngle: (70 * Math.PI) / 180,
                  underRadius: 3.5,
                }
              : undefined,
          priority: item.interest.id === "aquarium" ? 4 : 1,
          cameraPos: [item.pos.x, item.pos.y + 1.8, item.pos.z + 2.2],
          lookAt: [item.pos.x, item.pos.y + 1.2, item.pos.z],
          labelSubtitle: item.pos.subtitle,
          onInteract: () => {
            onInteractionTrigger({
              id: item.interest.id,
              name: item.interest.name,
              type: "interest",
              description: item.interest.description,
              icon: item.interest.icon,
              cameraPos: [item.pos.x, item.pos.y + 1.8, item.pos.z + 2.2],
              lookAt: [item.pos.x, item.pos.y + 1.2, item.pos.z],
            });
          },
        })
      );
    }

    // 2. Travel Kiosk
    unsubs.push(
      interactionManager.register({
        id: "valley-travel-kiosk",
        districtId: "green-valley",
        kind: "kiosk",
        title: "District Transit Kiosk",
        verb: "Open travel map",
        anchor: [
          DISTRICT_REGISTRY["green-valley"].kioskPos[0],
          DISTRICT_REGISTRY["green-valley"].kioskPos[1] + 0.3,
          DISTRICT_REGISTRY["green-valley"].kioskPos[2],
        ],
        objectRef: kioskRef,
        radius: 4.8,
        onInteract: () => {
          onInteractionTrigger({
            id: "kiosk-valley",
            name: "TRAVEL MAP",
            type: "kiosk",
            cameraPos: [3.5, 1.4, 37.5],
            lookAt: [3.5, 1.2, 35.0],
          });
        },
      })
    );

    return () => {
      districtStore.logUnmount("green-valley");
      unsubs.forEach((u) => u());
      interactionManager.unregisterDistrict("green-valley");
    };
  }, [signpostData, onInteractionTrigger]);

  // =========================================================================
  // 5. CHEAP ANIMATED WATER & PROXIMITY DETECTION IN useFrame
  // =========================================================================
  useFrame((state) => {
    // A. Cheap Water Ripple: safe for integrated GPUs (no render targets, no planar reflections)
    if (waterRef.current) {
      const t = state.clock.getElapsedTime();
      waterRef.current.position.y = -0.05 + Math.sin(t * 1.2) * 0.04;
    }

    // Petal sway (cheap GPU uniform update, no React state)
    if (flowerMaterial.userData?.shader) {
      flowerMaterial.userData.shader.uniforms.uTime.value = state.clock.getElapsedTime() % 628.318;
    }
  });

  return (
    <group ref={rootRef} name="green-valley-district">
      {/* =========================================================================
          HEIGHTFIELD TERRAIN (Visual Mesh + Trimesh Physics Collider)
         ========================================================================= */}
      <RigidBody type="fixed" colliders="trimesh">
        <mesh
          geometry={terrainGeometry}
          material={terrainMaterial}
          receiveShadow
          castShadow={false}
        />
      </RigidBody>

      {/* =========================================================================
          POND WATER SURFACE (Cheap standard material, zero render targets)
         ========================================================================= */}
      <mesh
        ref={waterRef}
        position={[-18, -0.05, -12]}
        rotation={[-Math.PI / 2, 0, 0]}
        castShadow={false}
        receiveShadow
      >
        <circleGeometry args={[14.8, 36]} />
        <meshStandardMaterial
          color="#0284c7"
          roughness={0.12}
          metalness={0.15}
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </mesh>

      {/* =========================================================================
          POND WATER ACTIVITIES (Fishing Pier & Stone Skipping Shore)
         ========================================================================= */}
      <PondActivities
        playerPosRef={playerPosRef}
        dayFactor={dayFactor}
      />

      {/* =========================================================================
          AQUARIUM HALL (2 Racks, 3 Shelves, 18 Freshwater Tanks)
         ========================================================================= */}
      <AquariumHall
        playerPosRef={playerPosRef}
      />

      {/* =========================================================================
          HILLTOP SKY STATION (Day Kite Stand / Night Lantern Terrace)
         ========================================================================= */}
      <HilltopSkyStation
        dayFactor={dayFactor}
        playerPosRef={playerPosRef}
      />

      {/* =========================================================================
          PET MEADOW (Dogs & Cats Autonomous Wander, Proximity & Petting)
         ========================================================================= */}
      <PetMeadow
        playerPosRef={playerPosRef}
      />

      {/* =========================================================================
          SINGLE DISTRICT PORTAL & TRAVEL KIOSK & ARRIVAL BEAM
         ========================================================================= */}
      {/* 1. Arrival Pad Light Beam at (0, 0.3, 35.0) */}
      <ArrivalLightBeam
        position={[
          DISTRICT_REGISTRY["green-valley"].arrivalPoint[0],
          0.3,
          DISTRICT_REGISTRY["green-valley"].arrivalPoint[2],
        ]}
        themeColor="#22c55e"
      />

      {/* 2. Travel Kiosk at (3.5, 0.3, 35.0) */}
      <TravelKiosk
        ref={kioskRef}
        position={DISTRICT_REGISTRY["green-valley"].kioskPos}
        rotationY={DISTRICT_REGISTRY["green-valley"].kioskFacing}
        currentDistrictName="Green Valley"
      />

      {/* 3. Single District Portal at (0, 0, 42.0) - Rises out of flush ground hatch */}
      <SingleDistrictPortal
        districtId="green-valley"
        position={DISTRICT_REGISTRY["green-valley"].portalPos}
        rotationY={DISTRICT_REGISTRY["green-valley"].portalFacing}
        portalState={portalState}
        targetDistrictId={targetDistrictId}
        uBoot={uBoot}
        dayFactor={dayFactor}
        playerPosRef={playerPosRef}
        onPortalEnter={onPortalEnter}
        onPreload={onPreloadDistrict}
        isArrivalLocked={isArrivalLocked}
      />

      {/* 4. Solid Rock Cliff Wall Backdrop behind Portal (zero sky void, cannot walk behind portal) */}
      <group position={[0, 0, 0]}>
        <RigidBody type="fixed" colliders={false} position={[0, 4.0, 44.5]}>
          <CuboidCollider args={[4.5, 4.5, 2.0]} />
          <mesh position={[0, 0, 0]} castShadow={false} receiveShadow>
            <boxGeometry args={[9.0, 9.0, 4.0]} />
            <meshStandardMaterial color="#334155" emissive="#121824" roughness={0.9} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 2.1, 42.3]} castShadow={false}>
          <boxGeometry args={[3.4, 4.4, 0.3]} />
          <meshStandardMaterial color="#243144" emissive="#101726" roughness={0.9} />
        </mesh>
      </group>

      {/* =========================================================================
          PERIMETER COLLIDERS & KILL PLANE (Zero void falls, zero horizon gaps)
         ========================================================================= */}
      {/* North boundary wall */}
      <RigidBody type="fixed" position={[0, 6, -58]}>
        <CuboidCollider args={[60, 12, 2]} />
      </RigidBody>
      {/* South boundary wall */}
      <RigidBody type="fixed" position={[0, 6, 58]}>
        <CuboidCollider args={[60, 12, 2]} />
      </RigidBody>
      {/* West boundary wall */}
      <RigidBody type="fixed" position={[-58, 6, 0]}>
        <CuboidCollider args={[2, 12, 60]} />
      </RigidBody>
      {/* East boundary wall */}
      <RigidBody type="fixed" position={[58, 6, 0]}>
        <CuboidCollider args={[2, 12, 60]} />
      </RigidBody>

      {/* Safe kill plane at y = -8.0m */}
      <RigidBody
        type="fixed"
        sensor
        position={[0, -8.0, 0]}
        onIntersectionEnter={() => {
          if (playerPosRef?.current) {
            playerPosRef.current.set(
              DISTRICT_REGISTRY["green-valley"].arrivalPoint[0],
              DISTRICT_REGISTRY["green-valley"].arrivalPoint[1],
              DISTRICT_REGISTRY["green-valley"].arrivalPoint[2]
            );
          }
        }}
      >
        <CuboidCollider args={[100, 1, 100]} />
      </RigidBody>

      {/* =========================================================================
          INSTANCED VEGETATION & PROPS (computeBoundingSphere called on all)
         ========================================================================= */}
      {/* Trees: Trunks */}
      <instancedMesh
        ref={treeTrunkRef}
        args={[undefined, undefined, trees.length]}
        castShadow={false}
        receiveShadow
      >
        <cylinderGeometry args={[0.22, 0.34, 4.0, 6]} />
        <meshStandardMaterial
          color="#6b4423"
          emissive="#1f1208"
          emissiveIntensity={0.5}
          roughness={0.9}
        />
      </instancedMesh>

      {/* Trees: Foliage Dodecahedrons/Cones */}
      <instancedMesh
        ref={treeFoliageRef}
        args={[undefined, undefined, trees.length]}
        castShadow={false}
        receiveShadow
      >
        <dodecahedronGeometry args={[2.1, 0]} />
        <meshStandardMaterial
          color="#166534"
          emissive="#0d381c"
          emissiveIntensity={0.5}
          roughness={0.8}
        />
      </instancedMesh>

      {/* Individual tree colliders on meadow trees (unclimbable trunk height) */}
      {trees.slice(64).map((t, idx) => (
        <RigidBody key={`tree-col-${idx}`} type="fixed" position={[t.x, t.y + 2.5, t.z]}>
          <CylinderCollider args={[2.5, 0.38 * t.scale]} />
        </RigidBody>
      ))}

      {/* Instanced Slate Rocks (Luminance floor >= 0.18, zero pure navy silhouette) */}
      <instancedMesh
        ref={rockMeshRef}
        args={[undefined, undefined, rocks.length]}
        castShadow={false}
        receiveShadow
      >
        <dodecahedronGeometry args={[1.1, 0]} />
        <meshStandardMaterial
          color="#64748b"
          emissive="#1e293b"
          emissiveIntensity={0.6}
          roughness={0.8}
        />
      </instancedMesh>

      {/* Rock colliders on all 20 boulders matching scale and rotation */}
      {rocks.map((r, idx) => (
        <RigidBody
          key={`rock-col-${idx}`}
          type="fixed"
          colliders={false}
          position={[r.x, r.y + 0.5 * r.scale[1], r.z]}
          rotation={[r.rot[0], r.rot[1], r.rot[2]]}
        >
          <RoundCuboidCollider
            args={[
              0.88 * r.scale[0],
              0.55 * r.scale[1],
              0.88 * r.scale[2],
              0.2,
            ]}
          />
        </RigidBody>
      ))}

      {/* Instanced Sage Bushes */}
      <instancedMesh
        ref={bushMeshRef}
        args={[undefined, undefined, bushes.length]}
        castShadow={false}
        receiveShadow
      >
        <dodecahedronGeometry args={[0.85, 0]} />
        <meshStandardMaterial
          color="#166534"
          emissive="#0c341b"
          emissiveIntensity={0.5}
          roughness={0.85}
        />
      </instancedMesh>

      {/* Low-Poly 5-Petal Bush Flowers (1 draw call, per-instance colors, vertex sway) */}
      {flowers.length > 0 && (
        <instancedMesh
          ref={flowerMeshRef}
          args={[blossomGeometry, flowerMaterial, flowers.length]}
          castShadow={false}
          receiveShadow
        />
      )}

      {/* =========================================================================
          PROCEDURAL INTEREST SIGNPOSTS (Data-driven from lib/content)
         ========================================================================= */}
      {signpostData.map(({ interest, pos }) => (
        <group
          key={interest.id}
          ref={(el) => {
            if (el) signpostRefs.current.set(interest.id, el);
            else signpostRefs.current.delete(interest.id);
          }}
          name={`interest-signpost-${interest.id}`}
          position={[pos.x, pos.y, pos.z]}
          rotation={[0, pos.facing, 0]}
        >
          {/* Explicit child anchor node on signpost */}
          <group name="interaction-anchor" position={[0, 1.2, 0.4]} />

          {/* Post physics collider */}
          <RigidBody type="fixed" colliders={false} position={[0, 0.65, 0]}>
            <CylinderCollider args={[0.65, 0.12]} />
          </RigidBody>

          {/* Wooden Post */}
          <mesh position={[0, 0.65, 0]} castShadow={false} receiveShadow>
            <cylinderGeometry args={[0.07, 0.09, 1.3, 6]} />
            <meshStandardMaterial
              color="#78350f"
              emissive="#261005"
              emissiveIntensity={0.5}
              roughness={0.85}
            />
          </mesh>

          {/* Wooden/Slate Signboard Plate */}
          <mesh position={[0, 1.25, 0.08]} rotation={[-0.15, 0, 0]} castShadow={false} receiveShadow>
            <boxGeometry args={[0.75, 0.45, 0.06]} />
            <meshStandardMaterial
              color="#334155"
              emissive="#1a2536"
              emissiveIntensity={0.5}
              roughness={0.7}
            />
          </mesh>

          {/* Gold/Emerald Accent Header Strip */}
          <mesh position={[0, 1.42, 0.115]} rotation={[-0.15, 0, 0]} castShadow={false}>
            <boxGeometry args={[0.72, 0.06, 0.02]} />
            <meshStandardMaterial
              color="#22c55e"
              emissive="#22c55e"
              emissiveIntensity={0.6}
            />
          </mesh>

          {/* Subtle Beacon Glow Node atop post */}
          <mesh position={[0, 1.52, 0]} castShadow={false}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial
              color="#4ade80"
              emissive="#4ade80"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
