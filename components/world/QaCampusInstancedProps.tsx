"use client";

import { useMemo, useEffect, useRef } from "react";
import * as THREE from "three";
import { QaCampusLayout } from "@/lib/world/qaCampusConfig";

export interface QaCampusInstancedPropsProps {
  layout: QaCampusLayout;
  dayFactor?: number;
}

export default function QaCampusInstancedProps({ layout }: QaCampusInstancedPropsProps) {
  const { stations, glassPartitions } = layout;
  const N = stations.length;

  const defaultStations = useMemo(() => stations.filter((s) => s.theme !== "network"), [stations]);
  const numDefault = defaultStations.length;

  // Refs for instanced meshes
  const glassMeshRef = useRef<THREE.InstancedMesh>(null);
  const handrailMeshRef = useRef<THREE.InstancedMesh>(null);
  const floorMeshRef = useRef<THREE.InstancedMesh>(null);
  const borderMeshRef = useRef<THREE.InstancedMesh>(null);
  const signFrameMeshRef = useRef<THREE.InstancedMesh>(null);
  const rodMeshRef = useRef<THREE.InstancedMesh>(null);
  const screenFrameMeshRef = useRef<THREE.InstancedMesh>(null);
  const screenTrimMeshRef = useRef<THREE.InstancedMesh>(null);
  const gantryPillarMeshRef = useRef<THREE.InstancedMesh>(null);
  const gantryArmMeshRef = useRef<THREE.InstancedMesh>(null);
  const gantryBeamMeshRef = useRef<THREE.InstancedMesh>(null);
  const screenLegMeshRef = useRef<THREE.InstancedMesh>(null);
  const pillarBaseMeshRef = useRef<THREE.InstancedMesh>(null);
  const screenCrossbarMeshRef = useRef<THREE.InstancedMesh>(null);
  const deskMeshRef = useRef<THREE.InstancedMesh>(null);
  const deskLegMeshRef = useRef<THREE.InstancedMesh>(null);
  const keyboardMeshRef = useRef<THREE.InstancedMesh>(null);
  const shelfMeshRef = useRef<THREE.InstancedMesh>(null);
  const oscMeshRef = useRef<THREE.InstancedMesh>(null);
  const monitorStandMeshRef = useRef<THREE.InstancedMesh>(null);
  const monitorScreenMeshRef = useRef<THREE.InstancedMesh>(null);

  // Materials
  const glassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#93c5fd",
        transparent: true,
        opacity: 0.35,
        roughness: 0.1,
        metalness: 0.1,
        transmission: 0.8,
        thickness: 0.2,
      }),
    []
  );

  const chromeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#94a3b8",
        metalness: 0.9,
        roughness: 0.15,
      }),
    []
  );

  const darkMetalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1e293b",
        metalness: 0.8,
        roughness: 0.25,
      }),
    []
  );

  const deskTopMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#e2e8f0",
        metalness: 0.3,
        roughness: 0.4,
      }),
    []
  );

  const slateMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#334155",
        metalness: 0.7,
        roughness: 0.3,
      }),
    []
  );

  const floorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.6,
        metalness: 0.2,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    []
  );

  const borderMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    []
  );

  const trimMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial(),
    []
  );

  // Geometries
  const glassGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.06, 1.2, 4.4);
    g.computeBoundingSphere();
    return g;
  }, []);

  const handrailGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.1, 0.04, 4.4);
    g.computeBoundingSphere();
    return g;
  }, []);

  const floorGeom = useMemo(() => {
    const g = new THREE.PlaneGeometry(5.2, 4.8);
    g.computeBoundingSphere();
    return g;
  }, []);

  const borderGeom = useMemo(() => {
    const g = new THREE.RingGeometry(2.49, 2.6, 4);
    g.computeBoundingSphere();
    return g;
  }, []);

  const signFrameGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(3.84, 0.76, 0.08);
    g.computeBoundingSphere();
    return g;
  }, []);

  const rodGeom = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8);
    g.computeBoundingSphere();
    return g;
  }, []);

  const gantryPillarGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.16, 5.0, 0.16);
    g.computeBoundingSphere();
    return g;
  }, []);

  const gantryArmGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.14, 0.14, 3.35);
    g.computeBoundingSphere();
    return g;
  }, []);

  const gantryBeamGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(4.2, 0.16, 0.16);
    g.computeBoundingSphere();
    return g;
  }, []);

  const screenLegGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.12, 1.22, 0.12);
    g.computeBoundingSphere();
    return g;
  }, []);

  const pillarBaseGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.36, 0.08, 0.36);
    g.computeBoundingSphere();
    return g;
  }, []);

  const screenCrossbarGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(4.0, 0.12, 0.12);
    g.computeBoundingSphere();
    return g;
  }, []);

  const screenFrameGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(3.7, 2.35, 0.1);
    g.computeBoundingSphere();
    return g;
  }, []);

  const screenTrimGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(3.6, 0.04, 0.04);
    g.computeBoundingSphere();
    return g;
  }, []);

  const deskGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(2.6, 0.08, 0.9);
    g.computeBoundingSphere();
    return g;
  }, []);

  const deskLegGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.08, 0.78, 0.76);
    g.computeBoundingSphere();
    return g;
  }, []);

  const keyboardGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.65, 0.02, 0.24);
    g.computeBoundingSphere();
    return g;
  }, []);

  const shelfGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.7, 2.0, 0.5);
    g.computeBoundingSphere();
    return g;
  }, []);

  const oscGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.55, 0.3, 0.15);
    g.computeBoundingSphere();
    return g;
  }, []);

  const monitorStandGeom = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.04, 0.08, 0.25, 8);
    g.computeBoundingSphere();
    return g;
  }, []);

  const monitorScreenGeom = useMemo(() => {
    const g = new THREE.BoxGeometry(0.85, 0.48, 0.06);
    g.computeBoundingSphere();
    return g;
  }, []);

  // Update instance matrices on mount / layout change
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const tempColor = new THREE.Color();

    // 1. Glass Partitions
    if (glassMeshRef.current && handrailMeshRef.current && glassPartitions.length > 0) {
      glassPartitions.forEach((gp, i) => {
        const midZ = (gp.start[2] + gp.end[2]) / 2;
        const px = gp.start[0];

        dummy.position.set(px, 0.6, midZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, gp.length / 4.4);
        dummy.updateMatrix();
        glassMeshRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(px, 1.22, midZ);
        dummy.updateMatrix();
        handrailMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      glassMeshRef.current.instanceMatrix.needsUpdate = true;
      glassMeshRef.current.geometry.computeBoundingSphere();
      handrailMeshRef.current.instanceMatrix.needsUpdate = true;
      handrailMeshRef.current.geometry.computeBoundingSphere();
    }

    // 2. Hanging Sign Frames, Suspension Rods, Floor Zones, Borders, Screen Trims & Structural Gantry Framing
    if (
      signFrameMeshRef.current &&
      rodMeshRef.current &&
      floorMeshRef.current &&
      borderMeshRef.current &&
      screenFrameMeshRef.current &&
      screenTrimMeshRef.current &&
      gantryPillarMeshRef.current &&
      gantryArmMeshRef.current &&
      gantryBeamMeshRef.current &&
      screenLegMeshRef.current &&
      pillarBaseMeshRef.current &&
      screenCrossbarMeshRef.current &&
      N > 0
    ) {
      let rodIdx = 0;
      let pillarIdx = 0;
      let armIdx = 0;
      let legIdx = 0;
      let baseIdx = 0;

      stations.forEach((st, i) => {
        const sx = st.pos[0];
        const sz = st.pos[2];

        // Floor zone at [sx, 0.015, sz]
        dummy.position.set(sx, 0.015, sz);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        floorMeshRef.current!.setMatrixAt(i, dummy.matrix);
        tempColor.set(st.palette.color);
        floorMeshRef.current!.setColorAt(i, tempColor);

        // Border ring at [sx, 0.02, sz]
        dummy.position.set(sx, 0.02, sz);
        dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        borderMeshRef.current!.setMatrixAt(i, dummy.matrix);
        borderMeshRef.current!.setColorAt(i, tempColor);

        // Sign Frame at [sx, 4.3, sz + 1.2]
        dummy.position.set(sx, 4.3, sz + 1.2);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        signFrameMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // Suspension Rods (Connecting sign frame directly into overhead gantry crossbeam at y = 5.0)
        dummy.position.set(sx - 1.7, 4.80, sz + 1.2);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rodMeshRef.current!.setMatrixAt(rodIdx++, dummy.matrix);

        dummy.position.set(sx + 1.7, 4.80, sz + 1.2);
        dummy.updateMatrix();
        rodMeshRef.current!.setMatrixAt(rodIdx++, dummy.matrix);

        // Screen frame
        dummy.position.set(st.screenPos[0], st.screenPos[1], st.screenPos[2] - 0.06);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        screenFrameMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // Screen underglow trim
        dummy.position.set(st.screenPos[0], st.screenPos[1] - 1.18, st.screenPos[2]);
        dummy.updateMatrix();
        screenTrimMeshRef.current!.setMatrixAt(i, dummy.matrix);
        screenTrimMeshRef.current!.setColorAt(i, tempColor);

        // Structural Gantry Pillars (2 vertical square steel columns from floor y=0 up to y=5.0)
        dummy.position.set(sx - 1.95, 2.5, sz - 2.15);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        gantryPillarMeshRef.current!.setMatrixAt(pillarIdx++, dummy.matrix);

        dummy.position.set(sx + 1.95, 2.5, sz - 2.15);
        dummy.updateMatrix();
        gantryPillarMeshRef.current!.setMatrixAt(pillarIdx++, dummy.matrix);

        // Cantilever Forward Gantry Arms (2 arms extending forward along Z from rear pillar to front sign beam)
        // Spans from Z = sz - 2.15 to Z = sz + 1.2, center at Z = sz - 0.475
        dummy.position.set(sx - 1.95, 5.0, sz - 0.475);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        gantryArmMeshRef.current!.setMatrixAt(armIdx++, dummy.matrix);

        dummy.position.set(sx + 1.95, 5.0, sz - 0.475);
        dummy.updateMatrix();
        gantryArmMeshRef.current!.setMatrixAt(armIdx++, dummy.matrix);

        // Overhead Front Gantry Crossbeam (Mounts above hanging sign at y = 5.0, z = sz + 1.2)
        dummy.position.set(sx, 5.0, sz + 1.2);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        gantryBeamMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // Screen Ground Support Legs (2 vertical columns directly supporting the screen from floor to y=1.22)
        dummy.position.set(sx - 1.35, 0.61, sz - 2.15);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        screenLegMeshRef.current!.setMatrixAt(legIdx++, dummy.matrix);

        dummy.position.set(sx + 1.35, 0.61, sz - 2.15);
        dummy.updateMatrix();
        screenLegMeshRef.current!.setMatrixAt(legIdx++, dummy.matrix);

        // Heavy Floor Baseplates (4 bolted baseplates per station)
        dummy.position.set(sx - 1.95, 0.04, sz - 2.15);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pillarBaseMeshRef.current!.setMatrixAt(baseIdx++, dummy.matrix);

        dummy.position.set(sx + 1.95, 0.04, sz - 2.15);
        dummy.updateMatrix();
        pillarBaseMeshRef.current!.setMatrixAt(baseIdx++, dummy.matrix);

        dummy.position.set(sx - 1.35, 0.04, sz - 2.15);
        dummy.updateMatrix();
        pillarBaseMeshRef.current!.setMatrixAt(baseIdx++, dummy.matrix);

        dummy.position.set(sx + 1.35, 0.04, sz - 2.15);
        dummy.updateMatrix();
        pillarBaseMeshRef.current!.setMatrixAt(baseIdx++, dummy.matrix);

        // Screen Horizontal Rear Crossbar Clamping to Main Pillars
        dummy.position.set(sx, 2.4, sz - 2.22);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        screenCrossbarMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });

      floorMeshRef.current.instanceMatrix.needsUpdate = true;
      if (floorMeshRef.current.instanceColor) floorMeshRef.current.instanceColor.needsUpdate = true;
      floorMeshRef.current.geometry.computeBoundingSphere();

      borderMeshRef.current.instanceMatrix.needsUpdate = true;
      if (borderMeshRef.current.instanceColor) borderMeshRef.current.instanceColor.needsUpdate = true;
      borderMeshRef.current.geometry.computeBoundingSphere();

      signFrameMeshRef.current.instanceMatrix.needsUpdate = true;
      signFrameMeshRef.current.geometry.computeBoundingSphere();

      rodMeshRef.current.instanceMatrix.needsUpdate = true;
      rodMeshRef.current.geometry.computeBoundingSphere();

      screenFrameMeshRef.current.instanceMatrix.needsUpdate = true;
      screenFrameMeshRef.current.geometry.computeBoundingSphere();

      screenTrimMeshRef.current.instanceMatrix.needsUpdate = true;
      if (screenTrimMeshRef.current.instanceColor) screenTrimMeshRef.current.instanceColor.needsUpdate = true;
      screenTrimMeshRef.current.geometry.computeBoundingSphere();

      gantryPillarMeshRef.current.instanceMatrix.needsUpdate = true;
      gantryPillarMeshRef.current.geometry.computeBoundingSphere();

      gantryArmMeshRef.current.instanceMatrix.needsUpdate = true;
      gantryArmMeshRef.current.geometry.computeBoundingSphere();

      gantryBeamMeshRef.current.instanceMatrix.needsUpdate = true;
      gantryBeamMeshRef.current.geometry.computeBoundingSphere();

      screenLegMeshRef.current.instanceMatrix.needsUpdate = true;
      screenLegMeshRef.current.geometry.computeBoundingSphere();

      pillarBaseMeshRef.current.instanceMatrix.needsUpdate = true;
      pillarBaseMeshRef.current.geometry.computeBoundingSphere();

      screenCrossbarMeshRef.current.instanceMatrix.needsUpdate = true;
      screenCrossbarMeshRef.current.geometry.computeBoundingSphere();
    }

    // 3. Default Props (Desks, End Panels, Keyboards, Shelves, Oscilloscopes, Monitors)
    if (
      deskMeshRef.current &&
      deskLegMeshRef.current &&
      keyboardMeshRef.current &&
      shelfMeshRef.current &&
      oscMeshRef.current &&
      monitorStandMeshRef.current &&
      monitorScreenMeshRef.current &&
      numDefault > 0
    ) {
      let legIdx = 0;
      defaultStations.forEach((st, i) => {
        const sx = st.pos[0];
        const sz = st.pos[2];

        // Desk Tabletop
        dummy.position.set(sx, 0.805, sz - 0.9);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        deskMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // 2 Metal End Frame Panels
        dummy.position.set(sx - 1.15, 0.375, sz - 0.9);
        dummy.updateMatrix();
        deskLegMeshRef.current!.setMatrixAt(legIdx++, dummy.matrix);

        dummy.position.set(sx + 1.15, 0.375, sz - 0.9);
        dummy.updateMatrix();
        deskLegMeshRef.current!.setMatrixAt(legIdx++, dummy.matrix);

        // Keyboard
        dummy.position.set(sx, 0.865, sz - 0.75);
        dummy.updateMatrix();
        keyboardMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // Shelf
        dummy.position.set(sx - 2.1, 1.0, sz - 1.2);
        dummy.updateMatrix();
        shelfMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // Oscilloscope
        dummy.position.set(sx - 2.1, 1.25, sz - 0.98);
        dummy.updateMatrix();
        oscMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // Monitor Stand
        dummy.position.set(sx, 1.03, sz - 1.0);
        dummy.updateMatrix();
        monitorStandMeshRef.current!.setMatrixAt(i, dummy.matrix);

        // Monitor Screen
        dummy.position.set(sx, 1.18, sz - 1.0);
        dummy.updateMatrix();
        monitorScreenMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });

      deskMeshRef.current.instanceMatrix.needsUpdate = true;
      deskMeshRef.current.geometry.computeBoundingSphere();
      deskLegMeshRef.current.instanceMatrix.needsUpdate = true;
      deskLegMeshRef.current.geometry.computeBoundingSphere();
      keyboardMeshRef.current.instanceMatrix.needsUpdate = true;
      keyboardMeshRef.current.geometry.computeBoundingSphere();
      shelfMeshRef.current.instanceMatrix.needsUpdate = true;
      shelfMeshRef.current.geometry.computeBoundingSphere();
      oscMeshRef.current.instanceMatrix.needsUpdate = true;
      oscMeshRef.current.geometry.computeBoundingSphere();
      monitorStandMeshRef.current.instanceMatrix.needsUpdate = true;
      monitorStandMeshRef.current.geometry.computeBoundingSphere();
      monitorScreenMeshRef.current.instanceMatrix.needsUpdate = true;
      monitorScreenMeshRef.current.geometry.computeBoundingSphere();
    }
  }, [layout, stations, defaultStations, glassPartitions, N, numDefault]);

  return (
    <group name="QaCampusInstancedProps">
      {/* 1. Instanced Glass Partitions */}
      {glassPartitions.length > 0 && (
        <>
          <instancedMesh
            ref={glassMeshRef}
            args={[glassGeom, glassMat, glassPartitions.length]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={handrailMeshRef}
            args={[handrailGeom, chromeMat, glassPartitions.length]}
            frustumCulled={false}
            receiveShadow
          />
        </>
      )}

      {/* 2. Instanced Floor Zones & Borders */}
      {N > 0 && (
        <>
          <instancedMesh
            ref={floorMeshRef}
            args={[floorGeom, floorMat, N]}
            frustumCulled={false}
            receiveShadow={false}
          />
          <instancedMesh
            ref={borderMeshRef}
            args={[borderGeom, borderMat, N]}
            frustumCulled={false}
            receiveShadow={false}
          />
        </>
      )}

      {/* 3. Instanced Hanging Sign Frames & Suspension Rods */}
      {N > 0 && (
        <>
          <instancedMesh
            ref={signFrameMeshRef}
            args={[signFrameGeom, darkMetalMat, N]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={rodMeshRef}
            args={[rodGeom, chromeMat, N * 2]}
            frustumCulled={false}
            receiveShadow
          />
        </>
      )}

      {/* 4. Instanced Screen Frames & Underglow Trims */}
      {N > 0 && (
        <>
          <instancedMesh
            ref={screenFrameMeshRef}
            args={[screenFrameGeom, darkMetalMat, N]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={screenTrimMeshRef}
            args={[screenTrimGeom, trimMat, N]}
            frustumCulled={false}
            receiveShadow={false}
          />
          {/* Structural Gantry Framing (Pillars, Cantilever Arms, Overhead Beams, Screen Legs & Baseplates) */}
          <instancedMesh
            ref={gantryPillarMeshRef}
            args={[gantryPillarGeom, darkMetalMat, N * 2]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={gantryArmMeshRef}
            args={[gantryArmGeom, darkMetalMat, N * 2]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={gantryBeamMeshRef}
            args={[gantryBeamGeom, darkMetalMat, N]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={screenLegMeshRef}
            args={[screenLegGeom, darkMetalMat, N * 2]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={pillarBaseMeshRef}
            args={[pillarBaseGeom, slateMat, N * 4]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={screenCrossbarMeshRef}
            args={[screenCrossbarGeom, darkMetalMat, N]}
            frustumCulled={false}
            receiveShadow
          />
        </>
      )}

      {/* 5. Instanced Default Props */}
      {numDefault > 0 && (
        <>
          <instancedMesh
            ref={deskMeshRef}
            args={[deskGeom, deskTopMat, numDefault]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={deskLegMeshRef}
            args={[deskLegGeom, darkMetalMat, numDefault * 2]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={keyboardMeshRef}
            args={[keyboardGeom, darkMetalMat, numDefault]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={shelfMeshRef}
            args={[shelfGeom, slateMat, numDefault]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={oscMeshRef}
            args={[oscGeom, darkMetalMat, numDefault]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={monitorStandMeshRef}
            args={[monitorStandGeom, slateMat, numDefault]}
            frustumCulled={false}
            receiveShadow
          />
          <instancedMesh
            ref={monitorScreenMeshRef}
            args={[monitorScreenGeom, darkMetalMat, numDefault]}
            frustumCulled={false}
            receiveShadow
          />
        </>
      )}
    </group>
  );
}
