"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";
import { interactionManager, evaluateViewingZone } from "@/lib/world/interactionManager";
import { districtStore, normalizeDistrictId } from "@/lib/world/districtStore";

export default function InteractDebugVisualizer({
  playerPosRef,
}: {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}) {
  const [enabled, setEnabled] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const isDebug =
        params.get("debug") === "interact" ||
        params.has("interact") ||
        params.get("debug") === "all";
      setEnabled(Boolean(isDebug));
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const unsub = interactionManager.subscribeDebug(() => {
      setTick((t) => t + 1);
    });
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 150);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [enabled]);

  if (!enabled) return null;

  const currentDistrict = districtStore.getDistrict();
  const all = interactionManager.getAll().filter((t) => {
    return !t.districtId || normalizeDistrictId(t.districtId) === currentDistrict;
  });

  const active = interactionManager.getActiveTarget();
  const playerPos = playerPosRef?.current || new THREE.Vector3(0, 0, 0);

  return (
    <group name="interact-debug-visualizer">
      {all.map((target) => {
        const anchor = interactionManager.resolveAnchor(target);
        const isActive = active?.id === target.id;
        const zoneEval = evaluateViewingZone(playerPos, target, isActive);
        const inRange = zoneEval.inRange;

        const color = isActive ? "#fbbf24" : inRange ? "#22c55e" : "#00f0ff";

        return (
          <group key={target.id} position={[anchor[0], anchor[1], anchor[2]]}>
            {/* Center Anchor Point Marker */}
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[0.12, 12, 12]} />
              <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.9} />
            </mesh>

            {/* Vertical Anchor Stem from floor */}
            <mesh position={[0, -anchor[1] / 2, 0]}>
              <cylinderGeometry args={[0.02, 0.02, Math.max(0.05, anchor[1]), 8]} />
              <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.4} />
            </mesh>

            {/* Interaction Radius Floor Ring */}
            <mesh position={[0, -anchor[1] + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[target.radius - 0.04, target.radius + 0.04, 36]} />
              <meshBasicMaterial
                color={color}
                side={THREE.DoubleSide}
                transparent
                opacity={0.65}
                depthTest={false}
                polygonOffset
                polygonOffsetFactor={-2}
                polygonOffsetUnits={-2}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
