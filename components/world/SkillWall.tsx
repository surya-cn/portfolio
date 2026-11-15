"use client";

import React, { useMemo, useRef, useEffect, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import * as BufferGeometryUtils from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useContent } from "@/lib/content";
import { interactionManager } from "@/lib/world/interactionManager";
import {
  computeSkillWallLayout,
  generateSkillWallAtlas,
  SkillWallLayout,
} from "@/lib/world/skillWallConfig";
import { skillWallStore, useSkillWall } from "@/lib/world/skillWallStore";
import { InteractionTarget } from "./CharacterController";

export interface SkillWallProps {
  position?: [number, number, number];
  rotationY?: number;
  dayFactor?: number;
  onInteractionTrigger: (target: InteractionTarget | null) => void;
  onCloseInteraction?: () => void;
  activeInteraction?: InteractionTarget | null;
}

export default function SkillWall({
  position = [16.5, 0, 2.0],
  rotationY = -Math.PI / 2,
  dayFactor = 1.0,
  onInteractionTrigger,
  onCloseInteraction,
}: SkillWallProps) {
  const rootRef = useRef<THREE.Group>(null);
  const wallAnchorRef = useRef<THREE.Group>(null);

  const tilesMeshRef = useRef<THREE.InstancedMesh>(null);
  const headersMeshRef = useRef<THREE.InstancedMesh>(null);
  const shaderRef = useRef<{ uniforms: Record<string, { value: unknown }> } | null>(null);

  const { skills: skillCategories } = useContent();
  const { isOpen, selectedTileIndex } = useSkillWall();

  // Procedural layout & Atlas texture
  const layout: SkillWallLayout = useMemo(
    () => computeSkillWallLayout(skillCategories),
    [skillCategories]
  );

  const { texture: atlasTex } = useMemo(
    () => generateSkillWallAtlas(layout),
    [layout]
  );

  // Instanced Quads Geometry with aUvRect Attribute
  const tileQuadGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(1, 1);
    const count = Math.max(1, layout.tiles.length);
    const uvArray = new Float32Array(count * 4);

    layout.tiles.forEach((t, i) => {
      uvArray[i * 4 + 0] = t.uvRect[0];
      uvArray[i * 4 + 1] = t.uvRect[1];
      uvArray[i * 4 + 2] = t.uvRect[2];
      uvArray[i * 4 + 3] = t.uvRect[3];
    });

    geom.setAttribute("aUvRect", new THREE.InstancedBufferAttribute(uvArray, 4));
    return geom;
  }, [layout.tiles]);

  const headerQuadGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(1, 1);
    const count = Math.max(1, layout.headers.length);
    const uvArray = new Float32Array(count * 4);

    layout.headers.forEach((h, i) => {
      uvArray[i * 4 + 0] = h.uvRect[0];
      uvArray[i * 4 + 1] = h.uvRect[1];
      uvArray[i * 4 + 2] = h.uvRect[2];
      uvArray[i * 4 + 3] = h.uvRect[3];
    });

    geom.setAttribute("aUvRect", new THREE.InstancedBufferAttribute(uvArray, 4));
    return geom;
  }, [layout.headers]);

  // Merged Backing Wall & Plinth Frame Geometry (1 Draw Call)
  const wallFrameGeom = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const { wallWidth, wallHeight, plinthWidth, plinthHeight } = layout;

    // Plinth Step (ground level)
    const step = new THREE.BoxGeometry(plinthWidth + 0.4, 0.15, 1.6);
    step.translate(0, 0.075, 0);
    parts.push(step);

    // Main Plinth Base
    const plinth = new THREE.BoxGeometry(plinthWidth, plinthHeight, 1.2);
    plinth.translate(0, plinthHeight / 2, 0);
    parts.push(plinth);

    // Backboard Slate Wall
    const board = new THREE.BoxGeometry(wallWidth, wallHeight, 0.22);
    board.translate(0, plinthHeight + wallHeight / 2, -0.05);
    parts.push(board);

    // Left Steel Column Pylon
    const leftCol = new THREE.BoxGeometry(0.32, wallHeight + 0.4, 0.32);
    leftCol.translate(-wallWidth / 2 - 0.12, plinthHeight + wallHeight / 2, 0);
    parts.push(leftCol);

    // Right Steel Column Pylon
    const rightCol = new THREE.BoxGeometry(0.32, wallHeight + 0.4, 0.32);
    rightCol.translate(wallWidth / 2 + 0.12, plinthHeight + wallHeight / 2, 0);
    parts.push(rightCol);

    // Canopy Roof Cap
    const cap = new THREE.BoxGeometry(wallWidth + 0.64, 0.28, 0.48);
    cap.translate(0, plinthHeight + wallHeight + 0.14, 0);
    parts.push(cap);

    // Baseline Trim Footing
    const trim = new THREE.BoxGeometry(wallWidth + 0.2, 0.12, 0.28);
    trim.translate(0, plinthHeight + 0.06, 0.02);
    parts.push(trim);

    const merged = BufferGeometryUtils.mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
  }, [layout]);

  // Wall Frame Material (Luminance floor >= 0.18, rich PBR finish)
  const wallFrameMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#576579",
        metalness: 0.65,
        roughness: 0.35,
        emissive: new THREE.Color("#182333"),
        emissiveIntensity: 0.2 + 0.1 * dayFactor,
      }),
    [dayFactor]
  );

  // Instanced Tiles Material with aUvRect support & Emissive Scan Sweep
  const tilesMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      map: atlasTex,
      roughness: 0.25,
      metalness: 0.3,
      emissive: new THREE.Color("#0c1522"),
      emissiveIntensity: 0.35,
    });

    mat.defines = { USE_UV: "" };

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uScanColor = { value: new THREE.Color("#38bdf8") };
      shaderRef.current = shader;

      // Inject instanced UV Rect
      shader.vertexShader = `
        attribute vec4 aUvRect;
        ${shader.vertexShader}
      `.replace(
        "#include <uv_vertex>",
        `
        #include <uv_vertex>
        #ifdef USE_UV
          vUv = aUvRect.xy + uv * aUvRect.zw;
        #endif
        `
      );

      // Inject idle scanning wave
      shader.fragmentShader = `
        uniform float uTime;
        uniform vec3 uScanColor;
        ${shader.fragmentShader}
      `.replace(
        "#include <dithering_fragment>",
        `
        #include <dithering_fragment>
        #ifdef USE_UV
          float scanWave = sin((vUv.x * 2.5 + vUv.y * 1.5) - uTime * 0.85);
          float scanPulse = smoothstep(0.88, 1.0, scanWave);
          gl_FragColor.rgb += uScanColor * (scanPulse * 0.35);
        #endif
        `
      );
    };

    return mat;
  }, [atlasTex]);

  // Headers Material with aUvRect
  const headersMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      map: atlasTex,
      roughness: 0.35,
      metalness: 0.2,
      emissive: new THREE.Color("#101b2b"),
      emissiveIntensity: 0.4,
    });
    mat.defines = { USE_UV: "" };

    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = `
        attribute vec4 aUvRect;
        ${shader.vertexShader}
      `.replace(
        "#include <uv_vertex>",
        `
        #include <uv_vertex>
        #ifdef USE_UV
          vUv = aUvRect.xy + uv * aUvRect.zw;
        #endif
        `
      );
    };

    return mat;
  }, [atlasTex]);

  // Math cache
  const _mat = useMemo(() => new THREE.Matrix4(), []);
  const _pos = useMemo(() => new THREE.Vector3(), []);
  const _rot = useMemo(() => new THREE.Quaternion(), []);
  const _scale = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  // Update Instanced Transforms & Colors
  const updateTileInstances = useCallback(() => {
    const tMesh = tilesMeshRef.current;
    const hMesh = headersMeshRef.current;
    if (!tMesh) return;

    const total = layout.tiles.length;
    if (total === 0) {
      tMesh.count = 0;
      tMesh.instanceMatrix.needsUpdate = true;
      return;
    }

    const selectedTile = layout.tiles[selectedTileIndex] || layout.tiles[0];
    const activeDomainId = isOpen ? selectedTile.domainId : null;

    // 1. Update Tiles
    layout.tiles.forEach((t, i) => {
      const isSelected = isOpen && i === selectedTileIndex;
      const isSameDomain = isOpen && t.domainId === activeDomainId;

      // Lift forward (+0.25m) and slight scale up (1.08x) when selected
      const zOffset = isSelected ? 0.25 : 0.08;
      const scaleMultiplier = isSelected ? 1.08 : 1.0;

      _pos.set(t.x, t.y, zOffset);
      _rot.identity();
      _scale.set(t.width * scaleMultiplier, t.height * scaleMultiplier, 1);
      _mat.compose(_pos, _rot, _scale);
      tMesh.setMatrixAt(i, _mat);

      // Hierarchical brightness / dimming
      let col: THREE.Color;
      if (!isOpen) {
        col = new THREE.Color(1.0, 1.0, 1.0);
      } else if (isSelected) {
        col = new THREE.Color(1.6, 1.6, 1.6); // Lifted brighter emissive
      } else if (isSameDomain) {
        col = new THREE.Color(1.15, 1.15, 1.15); // Whole domain block brightens
      } else {
        col = new THREE.Color(0.28, 0.28, 0.32); // Other blocks dim
      }
      tMesh.setColorAt(i, col);
    });

    tMesh.count = total;
    tMesh.instanceMatrix.needsUpdate = true;
    if (tMesh.instanceColor) tMesh.instanceColor.needsUpdate = true;
    tMesh.computeBoundingSphere();
    tMesh.computeBoundingBox();

    // 2. Update Domain Headers
    if (hMesh && layout.headers.length > 0) {
      layout.headers.forEach((h, i) => {
        const isHeaderActive = isOpen && h.domainId === activeDomainId;
        const zOffset = isHeaderActive ? 0.12 : 0.08;
        const scaleM = isHeaderActive ? 1.03 : 1.0;

        _pos.set(h.x, h.y, zOffset);
        _rot.identity();
        _scale.set(h.width * scaleM, h.height * scaleM, 1);
        _mat.compose(_pos, _rot, _scale);
        hMesh.setMatrixAt(i, _mat);

        const col = !isOpen
          ? new THREE.Color(1.0, 1.0, 1.0)
          : isHeaderActive
          ? new THREE.Color(1.4, 1.4, 1.4)
          : new THREE.Color(0.35, 0.35, 0.40);
        hMesh.setColorAt(i, col);
      });

      hMesh.count = layout.headers.length;
      hMesh.instanceMatrix.needsUpdate = true;
      if (hMesh.instanceColor) hMesh.instanceColor.needsUpdate = true;
      hMesh.computeBoundingSphere();
      hMesh.computeBoundingBox();
    }
  }, [isOpen, selectedTileIndex, layout, _mat, _pos, _rot, _scale]);

  useEffect(() => {
    updateTileInstances();
  }, [updateTileInstances]);

  // Advance idle emissive scan shader uniform (Zero React state)
  useFrame((state) => {
    if (shaderRef.current?.uniforms?.uTime) {
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  // Calculate Fixed Vantage Camera Framing Standoff (>= 3.5m)
  const vantageConfig = useMemo(() => {
    const wallWorldPos = new THREE.Vector3(...position);
    const wallWorldRot = rotationY;

    // Standoff vector normal to wall face:
    // With rotationY = -PI/2, normal faces along -X axis.
    const standoffDist = Math.max(4.8, layout.wallWidth * 0.72);
    const camHeight = layout.plinthHeight + layout.wallHeight * 0.52;

    const normX = Math.sin(wallWorldRot + Math.PI);
    const normZ = Math.cos(wallWorldRot + Math.PI);

    const cameraPos: [number, number, number] = [
      wallWorldPos.x + normX * standoffDist,
      camHeight,
      wallWorldPos.z + normZ * standoffDist,
    ];

    const lookAt: [number, number, number] = [
      wallWorldPos.x,
      camHeight,
      wallWorldPos.z,
    ];

    return { cameraPos, lookAt, standoffDist };
  }, [position, rotationY, layout]);

  // Open Wall Mode handler
  const handleOpenWall = useCallback(
    (initialTileIndex = 0, domainId: string | null = null, triggerSource: "wall" | "bench" = "wall") => {
      skillWallStore.openWall(initialTileIndex, domainId, triggerSource);

      onInteractionTrigger({
        id: "tech-skill-wall",
        type: "skill-wall",
        name: "PERIODIC SKILL WALL",
        cameraPos: vantageConfig.cameraPos,
        lookAt: vantageConfig.lookAt,
      });
    },
    [onInteractionTrigger, vantageConfig]
  );

  const handleCloseWall = useCallback(() => {
    skillWallStore.closeWall();
    if (onCloseInteraction) {
      onCloseInteraction();
    }
  }, [onCloseInteraction]);

  // Expose opener globally for E2E automated test suites
  useEffect(() => {
    if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
      (window as unknown as {
        __openSkillWall?: (tileIndex?: number, domainId?: string | null, source?: "wall" | "bench") => void;
      }).__openSkillWall = handleOpenWall;
    }
  }, [handleOpenWall]);

  // Register Skill Wall Interaction Target with central interactionManager
  useEffect(() => {
    interactionManager.register({
      id: "tech-skill-wall",
      districtId: "skills",
      kind: "skills-console",
      title: "SKILL WALL",
      verb: "Inspect skills",
      anchor: [position[0], 1.2, position[2]],
      objectRef: wallAnchorRef,
      radius: 4.5,
      viewingZone: {
        type: "rect",
        faceNormal: [-1, 0],
        minDist: 1.5,
        maxDist: 8.5,
        halfAngle: Math.PI / 3,
        rectWidth: layout.wallWidth + 2.0,
        underRadius: 4.5,
      },
      priority: 8,
      floatingMarkerOffset: [0, layout.plinthHeight + layout.wallHeight * 0.6, 0],
      onInteract: () => {
        handleOpenWall(0, layout.domains[0]?.category.id || null, "wall");
      },
    });

    return () => {
      interactionManager.unregister("tech-skill-wall");
    };
  }, [position, layout, handleOpenWall]);

  // Keyboard navigation while in Wall Mode:
  // Arrow keys / WASD move by tile; Tab jumps to next domain; E / Esc exits.
  useEffect(() => {
    if (!isOpen) return;

    const total = layout.tiles.length;
    if (total === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      // Exit on E or Escape
      if (e.key === "Escape" || e.key === "e" || e.key === "E") {
        e.preventDefault();
        e.stopPropagation();
        handleCloseWall();
        return;
      }

      // Tab: jump to first tile of next domain block
      if (e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();

        const currentTile = layout.tiles[selectedTileIndex];
        const currentDomainIndex = currentTile ? currentTile.domainIndex : 0;
        const nextDomainIndex = (currentDomainIndex + (e.shiftKey ? -1 : 1) + layout.headers.length) % layout.headers.length;
        const targetHeader = layout.headers[nextDomainIndex];

        if (targetHeader) {
          skillWallStore.setSelectedTileIndex(targetHeader.startIndex, targetHeader.domainId);
        }
        return;
      }

      // Navigation by tile
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        const next = (selectedTileIndex + 1) % total;
        skillWallStore.setSelectedTileIndex(next, layout.tiles[next].domainId);
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        const prev = (selectedTileIndex - 1 + total) % total;
        skillWallStore.setSelectedTileIndex(prev, layout.tiles[prev].domainId);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        const curr = layout.tiles[selectedTileIndex];
        if (curr) {
          // Find tile in same domain below, or next domain
          const sameDomainTiles = layout.tiles.filter((t) => t.domainId === curr.domainId && t.col === curr.col);
          const nextInCol = sameDomainTiles.find((t) => t.row === curr.row + 1);
          if (nextInCol) {
            skillWallStore.setSelectedTileIndex(nextInCol.index, nextInCol.domainId);
          } else {
            const next = (selectedTileIndex + 1) % total;
            skillWallStore.setSelectedTileIndex(next, layout.tiles[next].domainId);
          }
        }
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        const curr = layout.tiles[selectedTileIndex];
        if (curr) {
          const sameDomainTiles = layout.tiles.filter((t) => t.domainId === curr.domainId && t.col === curr.col);
          const prevInCol = sameDomainTiles.find((t) => t.row === curr.row - 1);
          if (prevInCol) {
            skillWallStore.setSelectedTileIndex(prevInCol.index, prevInCol.domainId);
          } else {
            const prev = (selectedTileIndex - 1 + total) % total;
            skillWallStore.setSelectedTileIndex(prev, layout.tiles[prev].domainId);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen, selectedTileIndex, layout, handleCloseWall]);

  // Pointer hover and click interaction on instanced tiles
  const handleTilePointerMove = (e: { stopPropagation: () => void; instanceId?: number }) => {
    if (!isOpen) return;
    e.stopPropagation();
    if (e.instanceId !== undefined && e.instanceId >= 0 && e.instanceId < layout.tiles.length) {
      const tile = layout.tiles[e.instanceId];
      if (tile && e.instanceId !== selectedTileIndex) {
        skillWallStore.setSelectedTileIndex(e.instanceId, tile.domainId);
      }
    }
  };

  const handleTileClick = (e: { stopPropagation: () => void; instanceId?: number }) => {
    if (!isOpen) return;
    e.stopPropagation();
    if (e.instanceId !== undefined && e.instanceId >= 0 && e.instanceId < layout.tiles.length) {
      const tile = layout.tiles[e.instanceId];
      if (tile) {
        skillWallStore.setSelectedTileIndex(e.instanceId, tile.domainId);
      }
    }
  };

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]} name="SkillWall">
      <group ref={wallAnchorRef} position={[0, 0, 0]} />

      {/* 1. DRAW CALL 1: Plinth & Heavy Steel Wall Backing Frame (Solid Rapier Collider) */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[layout.plinthWidth / 2, (layout.wallHeight + layout.plinthHeight) / 2, 0.7]}
          position={[0, (layout.wallHeight + layout.plinthHeight) / 2, -0.05]}
        />
        <mesh
          geometry={wallFrameGeom}
          material={wallFrameMat}
          castShadow={true}
          receiveShadow={true}
        />
      </RigidBody>

      {/* 2. DRAW CALL 2: Instanced Domain Header Bands */}
      {layout.headers.length > 0 && (
        <instancedMesh
          ref={headersMeshRef}
          args={[headerQuadGeom, headersMaterial, layout.headers.length]}
          castShadow={false}
          receiveShadow={false}
        />
      )}

      {/* 3. DRAW CALL 3: Instanced Periodic-Table Skill Tiles */}
      {layout.tiles.length > 0 && (
        <instancedMesh
          ref={tilesMeshRef}
          args={[tileQuadGeom, tilesMaterial, layout.tiles.length]}
          onPointerMove={handleTilePointerMove}
          onClick={handleTileClick}
          castShadow={false}
          receiveShadow={false}
        />
      )}
    </group>
  );
}
