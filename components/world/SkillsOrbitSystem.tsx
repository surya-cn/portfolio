"use client";

import { useRef, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useContent } from "@/lib/content";

export const CATEGORY_COLORS = [
  "#00ffcc", // Tech Cyan
  "#8b5cf6", // Violet
  "#ffaa00", // Amber
  "#ff3366", // Rose
  "#00ff88", // Emerald
  "#38bdf8", // Sky
  "#ec4899", // Pink
  "#a855f7", // Purple
];

interface NodeData {
  categoryIndex: number;
  categoryId: string;
  skill: string;
  baseRadius: number;
  offsetAngle: number;
  ringLevel: number;
  isOverflow: boolean;
  color: string;
  isOuterSubOrbit: boolean;
}

export interface SkillsOrbitSystemProps {
  shouldReduceMotion?: boolean;
  isWorldScene?: boolean;
  focusedCategoryId?: string | null;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  scale?: number;
  isPanelOpen?: boolean;
}

export default function SkillsOrbitSystem({
  shouldReduceMotion = false,
  isWorldScene = false,
  focusedCategoryId = null,
  playerPosRef,
  scale = 1.0,
  isPanelOpen = false,
}: SkillsOrbitSystemProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { skills: skillCategories } = useContent();

  // Reusable transform dummy for instanced meshes
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Compute all node definitions from categories
  const { nodesByCategory } = useMemo(() => {
    const map = new Map<number, NodeData[]>();
    let total = 0;

    skillCategories.forEach((category, catIdx) => {
      const baseRadius = (2.5 + catIdx * 1.3) * scale;
      const color = CATEGORY_COLORS[catIdx % CATEGORY_COLORS.length];
      const totalSkills = category.skills.length;
      if (totalSkills === 0) return;

      // Cap visible nodes at 12 per category (11 skills + 1 overflow node)
      const isCapped = totalSkills > 12;
      const visibleSkills = isCapped ? category.skills.slice(0, 11) : category.skills;
      const overflowCount = isCapped ? totalSkills - 11 : 0;
      const catCount = visibleSkills.length + (overflowCount > 0 ? 1 : 0);
      const hasMultiOrbits = catCount > 8;

      const catNodes: NodeData[] = [];

      visibleSkills.forEach((skill, skillIdx) => {
        const isOuter = hasMultiOrbits && skillIdx % 2 === 1;
        const radius = isOuter
          ? baseRadius + 0.35 * scale
          : hasMultiOrbits
          ? baseRadius - 0.35 * scale
          : baseRadius;
        const offsetAngle =
          catCount === 1 ? 0 : (skillIdx / catCount) * Math.PI * 2;

        catNodes.push({
          categoryIndex: catIdx,
          categoryId: category.id,
          skill,
          baseRadius: radius,
          offsetAngle,
          ringLevel: category.ringLevel ?? 1,
          isOverflow: false,
          color,
          isOuterSubOrbit: isOuter,
        });
        total++;
      });

      if (overflowCount > 0) {
        const overflowIdx = visibleSkills.length;
        const isOuter = hasMultiOrbits && overflowIdx % 2 === 1;
        const radius = isOuter
          ? baseRadius + 0.35 * scale
          : hasMultiOrbits
          ? baseRadius - 0.35 * scale
          : baseRadius;
        const offsetAngle = (overflowIdx / catCount) * Math.PI * 2;

        catNodes.push({
          categoryIndex: catIdx,
          categoryId: category.id,
          skill: `+${overflowCount} MORE`,
          baseRadius: radius,
          offsetAngle,
          ringLevel: category.ringLevel ?? 1,
          isOverflow: true,
          color,
          isOuterSubOrbit: isOuter,
        });
        total++;
      }

      map.set(catIdx, catNodes);
    });

    return { nodesByCategory: map, totalNodeCount: total };
  }, [skillCategories, scale]);

  // Track active instancedMesh references per category
  const instancedMeshRefs = useRef<Map<number, THREE.InstancedMesh>>(new Map());

  // Nearby / Focused label states in 3D world scene
  const [nearbyNodeKeys, setNearbyNodeKeys] = useState<Set<string>>(new Set());
  const lastProximityCheck = useRef(0);
  const wasNearDaisRef = useRef(false);
  const activeNearbyNodesRef = useRef<Set<string>>(new Set());

  // Position storage for proximity checking & classic node rendering
  const liveNodePositions = useRef<Map<string, [number, number, number]>>(new Map());

  // Animate whole orbit rotation & individual node orbits
  useFrame(({ clock }, delta) => {
    // 1. Tilt and system rotation
    if (groupRef.current) {
      if (!shouldReduceMotion) {
        groupRef.current.rotation.y += delta * 0.05;
      }
      groupRef.current.rotation.z = 0.2; // Characteristic 3D orbit tilt
    }

    const elapsed = clock.getElapsedTime();

    // 2. Animate Instanced Meshes (for 3D World Scene high-performance rendering)
    if (isWorldScene) {
      nodesByCategory.forEach((nodes, catIdx) => {
        const mesh = instancedMeshRefs.current.get(catIdx);
        if (!mesh) return;

        nodes.forEach((node, nodeIdx) => {
          let x = 0;
          let y = 0;
          let z = 0;

          if (shouldReduceMotion) {
            x = Math.cos(node.offsetAngle) * node.baseRadius;
            z = Math.sin(node.offsetAngle) * node.baseRadius;
            y = 0;
          } else {
            const t = elapsed * (0.2 / Math.max(1, node.ringLevel)) + node.offsetAngle;
            x = Math.cos(t) * node.baseRadius;
            z = Math.sin(t) * node.baseRadius;
            y = Math.sin(t * 2 + node.offsetAngle) * 0.4 * scale;
          }

          dummy.position.set(x, y, z);
          const sphereScale = node.isOverflow ? 1.25 : 1.0;
          dummy.scale.set(sphereScale, sphereScale, sphereScale);
          dummy.updateMatrix();
          mesh.setMatrixAt(nodeIdx, dummy.matrix);

          // Store world-space position for proximity checks
          const nodeKey = `${node.categoryId}-${node.skill}`;
          liveNodePositions.current.set(nodeKey, [x, y, z]);
        });

        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingBox();
        mesh.computeBoundingSphere();
      });

      // 3. Proximity check for selective HTML label rendering (throttled to ~8Hz) with hysteresis
      if (elapsed - lastProximityCheck.current > 0.12) {
        lastProximityCheck.current = elapsed;
        const pPos = playerPosRef?.current;
        const newNearby = new Set<string>();

        const isLodOff =
          process.env.NEXT_PUBLIC_E2E &&
          typeof window !== "undefined" &&
          Boolean((window as unknown as { __lodOff?: boolean }).__lodOff);

        // Hysteresis on central dais proximity: enter at 9.0m, exit at 11.0m
        const daisDist = pPos ? Math.hypot(pPos.x, pPos.z) : 999;
        const isNearDais = isLodOff
          ? true
          : wasNearDaisRef.current
          ? daisDist < 11.0
          : daisDist < 9.0;
        wasNearDaisRef.current = isNearDais;

        nodesByCategory.forEach((nodes) => {
          nodes.forEach((node) => {
            const nodeKey = `${node.categoryId}-${node.skill}`;
            if (focusedCategoryId && node.categoryId === focusedCategoryId) {
              newNearby.add(nodeKey);
            } else if (isLodOff) {
              newNearby.add(nodeKey);
            } else if (isNearDais && pPos) {
              const localPos = liveNodePositions.current.get(nodeKey);
              if (localPos) {
                // Distance in ground plane with hysteresis: enter at 4.5m, exit at 5.5m
                const d = Math.hypot(pPos.x - localPos[0], pPos.z - localPos[2]);
                const wasActive = activeNearbyNodesRef.current.has(nodeKey);
                const threshold = wasActive ? 5.5 : 4.5;
                if (d < threshold) {
                  newNearby.add(nodeKey);
                }
              }
            }
          });
        });

        activeNearbyNodesRef.current = newNearby;
        setNearbyNodeKeys(newNearby);
      }
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central Core Holographic Orb */}
      <mesh>
        <sphereGeometry args={[1 * scale, 32, 32]} />
        <meshBasicMaterial color="#38bdf8" wireframe opacity={0.35} transparent />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.8 * scale, 16, 16]} />
        <meshBasicMaterial color="#a855f7" transparent opacity={0.65} />
      </mesh>

      {/* Orbit Rings Geometry */}
      {skillCategories.map((category, catIdx) => {
        const baseRadius = (2.5 + catIdx * 1.3) * scale;
        const color = CATEGORY_COLORS[catIdx % CATEGORY_COLORS.length];
        const totalSkills = category.skills.length;
        if (totalSkills === 0) return null;
        const hasMultiOrbits = totalSkills > 8;

        if (hasMultiOrbits) {
          return (
            <group key={`rings-${category.id}`}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry
                  args={[(baseRadius - 0.37) * scale, (baseRadius - 0.33) * scale, 64]}
                />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.15}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry
                  args={[(baseRadius + 0.33) * scale, (baseRadius + 0.37) * scale, 64]}
                />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.15}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          );
        }

        return (
          <mesh key={`ring-${category.id}`} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[(baseRadius - 0.02) * scale, (baseRadius + 0.02) * scale, 64]}
            />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.12}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}

      {/* Clean Dormant Empty State when 0 categories */}
      {skillCategories.length === 0 && (
        <Html center distanceFactor={10}>
          <div className="bg-[#0b1220] border border-[#263349] px-3.5 py-2 rounded-lg text-[14px] font-mono text-[#aab6cb] shadow-lg whitespace-nowrap">
            {"// SKILLS REPOSITORY STANDBY //"}
          </div>
        </Html>
      )}

      {/* =====================================================================
          MODE A: 3D WORLD SCENE (Instanced Meshes + Selective HTML Labels)
         ===================================================================== */}
      {isWorldScene && (
        <>
          {Array.from(nodesByCategory.entries()).map(([catIdx, nodes]) => {
            const color = CATEGORY_COLORS[catIdx % CATEGORY_COLORS.length];
            return (
              <instancedMesh
                key={`instanced-cat-${catIdx}`}
                ref={(inst) => {
                  if (inst) {
                    instancedMeshRefs.current.set(catIdx, inst);
                  } else {
                    instancedMeshRefs.current.delete(catIdx);
                  }
                }}
                args={[undefined, undefined, nodes.length]}
              >
                <sphereGeometry args={[0.15 * scale, 16, 16]} />
                <meshBasicMaterial color={color} />
              </instancedMesh>
            );
          })}

          {/* Selective HTML labels only for nearby or focused nodes (Hidden when panel is open) */}
          {!isPanelOpen &&
            Array.from(nodesByCategory.entries()).map(([, nodes]) => {
              return nodes.map((node) => {
                const nodeKey = `${node.categoryId}-${node.skill}`;
                if (!nearbyNodeKeys.has(nodeKey)) return null;

                const pos = liveNodePositions.current.get(nodeKey) || [0, 0, 0];
                const isFocused = focusedCategoryId === node.categoryId;
                const pPos = playerPosRef?.current;
                const dist = pPos ? Math.hypot(pPos.x - pos[0], pPos.z - pos[2]) : 8;
                // Rule 3: Orbit text has a 14px floor at any depth (clamp depth scale to >= 1.0)
                const depthScale = Math.max(1.0, Math.min(1.25, 9 / Math.max(dist, 4)));

                return (
                  <group key={`label-${nodeKey}`} position={pos}>
                    <Html zIndexRange={[10, 0]} pointerEvents="none">
                      <div
                        style={{ transform: `scale(${depthScale})`, transformOrigin: "center" }}
                        className={`font-mono select-none rounded whitespace-nowrap transition-transform shadow-[2px_2px_0_rgba(0,0,0,0.8)] px-2.5 py-1 text-[14px] pointer-events-none ${
                          node.isOverflow
                            ? "bg-[#0b1220] border border-[#fbbf24] text-[#fbbf24] font-bold"
                            : isFocused
                            ? "bg-[#0c1424] border-2 border-[#a855f7] text-white font-bold shadow-[0_0_15px_rgba(168,85,247,0.5)]"
                            : "bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-text,#f1f5f9)]"
                        }`}
                      >
                        {node.skill}
                      </div>
                    </Html>
                  </group>
                );
              });
            })}
        </>
      )}

      {/* =====================================================================
          MODE B: CLASSIC SITE (Individual Orbit Meshes + All Labels Visible)
         ===================================================================== */}
      {!isWorldScene && (
        <>
          {Array.from(nodesByCategory.entries()).map(([, nodes]) => {
            return nodes.map((node) => {
              return (
                <ClassicOrbitNode
                  key={`classic-${node.categoryId}-${node.skill}`}
                  node={node}
                  shouldReduceMotion={shouldReduceMotion}
                  scale={scale}
                />
              );
            });
          })}
        </>
      )}
    </group>
  );
}

// Subcomponent for Classic Site backward compatibility
function ClassicOrbitNode({
  node,
  shouldReduceMotion,
  scale,
}: {
  node: NodeData;
  shouldReduceMotion: boolean;
  scale: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    if (shouldReduceMotion) {
      meshRef.current.position.x = Math.cos(node.offsetAngle) * node.baseRadius;
      meshRef.current.position.z = Math.sin(node.offsetAngle) * node.baseRadius;
      meshRef.current.position.y = 0;
    } else {
      const t = clock.getElapsedTime() * (0.2 / Math.max(1, node.ringLevel)) + node.offsetAngle;
      meshRef.current.position.x = Math.cos(t) * node.baseRadius;
      meshRef.current.position.z = Math.sin(t) * node.baseRadius;
      meshRef.current.position.y = Math.sin(t * 2 + node.offsetAngle) * 0.4 * scale;
    }
  });

  return (
    <mesh ref={meshRef} position={[node.baseRadius, 0, 0]}>
      <sphereGeometry args={[node.isOverflow ? 0.2 * scale : 0.15 * scale, 16, 16]} />
      <meshBasicMaterial color={node.isOverflow ? "#fbbf24" : node.color} />
      <Html distanceFactor={10} zIndexRange={[100, 0]}>
        <div
          className={`bg-[var(--bg-primary,#0b1220)] border font-mono select-none rounded whitespace-nowrap shadow-[2px_2px_0_rgba(0,0,0,0.8)] transition-colors pointer-events-auto px-2.5 py-1 text-[14px] ${
            node.isOverflow
              ? "border-[#fbbf24] text-[#fbbf24] font-bold"
              : "border-[var(--border,#263349)] text-[var(--text-primary,#f1f5f9)] hover:border-[var(--accent-cyan,#22d3ee)]"
          }`}
        >
          {node.skill}
        </div>
      </Html>
    </mesh>
  );
}
