import * as THREE from "three";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";

export interface PortalOverlapResult {
  passed: boolean;
  minClearanceFound: number;
  overlaps: Array<{
    portalId: string;
    buildingName: string;
    clearance: number;
  }>;
}

export interface LivePortalOverlapResult {
  passed: boolean;
  minClearanceFound: number;
  portalCount: number;
  buildingCount: number;
  overlaps: Array<{
    portalId: string;
    buildingName: string;
    clearance: number;
  }>;
  portals: Array<{
    id: string;
    box: { min: [number, number, number]; max: [number, number, number] };
  }>;
  buildings: Array<{
    name: string;
    box: { min: [number, number, number]; max: [number, number, number] };
  }>;
}

/**
 * Creates the exact bounding box for a Portal group in world space.
 * Includes alcove back wall, side walls, roof, arch frame pillars, lintel,
 * nameplate, and dormant shutter/plates.
 */
export function getPortalWorldBox(
  pos: [number, number, number],
  rotY: number
): THREE.Box3 {
  const group = new THREE.Group();
  group.position.set(...pos);
  group.rotation.set(0, rotY, 0);

  // Alcove enclosure
  const back = new THREE.Mesh(new THREE.BoxGeometry(5.4, 6.2, 0.6));
  back.position.set(0, 3.1, -1.8);
  group.add(back);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 2.4));
  leftWall.position.set(-2.4, 3.1, -0.7);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 2.4));
  rightWall.position.set(2.4, 3.1, -0.7);
  group.add(rightWall);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.4, 2.4));
  roof.position.set(0, 6.0, -0.7);
  group.add(roof);

  // Arch Frame
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.8));
  leftPillar.position.set(-1.85, 2.1, 0);
  group.add(leftPillar);

  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.8));
  rightPillar.position.set(1.85, 2.1, 0);
  group.add(rightPillar);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 0.8));
  lintel.position.set(0, 4.65, 0);
  group.add(lintel);

  // Nameplate & Dormant Shutter / Hazard plate
  const nameplate = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.7, 0.2));
  nameplate.position.set(0, 5.5, 0);
  group.add(nameplate);

  const shutter = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.2, 0.35));
  shutter.position.set(0, 2.1, 0);
  group.add(shutter);

  group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(group);
}

/**
 * Computes bounding-box overlaps between every portal group and every building.
 * Ensures AT LEAST `requiredClearance` (default 0.5m) between every portal component and every building.
 */
export function checkPortalBuildingOverlaps(
  buildings: Array<{ name?: string; x: number; z: number; w: number; d: number; h: number }>,
  requiredClearance: number = 0.5
): PortalOverlapResult {
  const portals = [
    {
      id: "city",
      pos: DISTRICT_REGISTRY.city.portalPos,
      rotY: DISTRICT_REGISTRY.city.portalFacing,
    },
  ];

  const overlaps: PortalOverlapResult["overlaps"] = [];
  let minClearanceFound = Number.POSITIVE_INFINITY;

  for (const portal of portals) {
    const portalBox = getPortalWorldBox(portal.pos, portal.rotY);

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const buildingName = b.name || `Building_${i}`;
      const buildingBox = new THREE.Box3(
        new THREE.Vector3(b.x - b.w / 2, 0, b.z - b.d / 2),
        new THREE.Vector3(b.x + b.w / 2, b.h, b.z + b.d / 2)
      );

      // Distance calculation between the two axis-aligned bounding boxes
      // Overlap occurs if distance is 0 in all dimensions
      const dx = Math.max(0, Math.max(portalBox.min.x - buildingBox.max.x, buildingBox.min.x - portalBox.max.x));
      const dz = Math.max(0, Math.max(portalBox.min.z - buildingBox.max.z, buildingBox.min.z - portalBox.max.z));
      const clearance = Math.hypot(dx, dz);

      if (clearance < minClearanceFound) {
        minClearanceFound = clearance;
      }

      if (clearance < requiredClearance) {
        overlaps.push({
          portalId: portal.id,
          buildingName,
          clearance,
        });
      }
    }
  }

  return {
    passed: overlaps.length === 0,
    minClearanceFound,
    overlaps,
  };
}

/**
 * Measures actual rendered geometry in the live Three.js scene:
 * Computes Box3.setFromObject for every portal group and every building mesh.
 * Fails if any pair intersects or is within `requiredClearance` (default 0.5m).
 */
export function checkLiveScenePortalOverlaps(
  scene: THREE.Scene,
  requiredClearance: number = 0.5
): LivePortalOverlapResult {
  scene.updateMatrixWorld(true);

  const portalGroups: Array<{ id: string; obj: THREE.Object3D }> = [];
  const buildingMeshes: Array<{ name: string; mesh: THREE.Mesh }> = [];

  scene.traverse((obj) => {
    if (obj.userData?.isPortalGroup || (obj.name && obj.name.startsWith("portal-group-"))) {
      const id = obj.userData?.portalId || obj.name.replace("portal-group-", "");
      // Ensure no duplicates
      if (!portalGroups.some((p) => p.id === id)) {
        portalGroups.push({ id, obj });
      }
    }
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const isBld =
        mesh.userData?.isBuilding ||
        (mesh.name && (mesh.name.includes("building") || mesh.name.includes("skyline") || mesh.name.includes("cyber-building"))) ||
        (mesh.parent?.name && (mesh.parent.name.includes("building") || mesh.parent.name.includes("skyline")));

      if (isBld) {
        buildingMeshes.push({
          name: mesh.name || mesh.parent?.name || "building_mesh",
          mesh,
        });
      }
    }
  });

  const overlaps: LivePortalOverlapResult["overlaps"] = [];
  let minClearanceFound = Number.POSITIVE_INFINITY;

  const portalsInfo: LivePortalOverlapResult["portals"] = [];
  const buildingsInfo: LivePortalOverlapResult["buildings"] = [];

  for (const p of portalGroups) {
    const pBox = new THREE.Box3().setFromObject(p.obj);
    portalsInfo.push({
      id: p.id,
      box: {
        min: [Number(pBox.min.x.toFixed(3)), Number(pBox.min.y.toFixed(3)), Number(pBox.min.z.toFixed(3))],
        max: [Number(pBox.max.x.toFixed(3)), Number(pBox.max.y.toFixed(3)), Number(pBox.max.z.toFixed(3))],
      },
    });

    for (const b of buildingMeshes) {
      const bBox = new THREE.Box3().setFromObject(b.mesh);

      // Distance calculation between the two axis-aligned bounding boxes
      const dx = Math.max(0, Math.max(pBox.min.x - bBox.max.x, bBox.min.x - pBox.max.x));
      const dz = Math.max(0, Math.max(pBox.min.z - bBox.max.z, bBox.min.z - pBox.max.z));
      const clearance = Math.hypot(dx, dz);

      if (clearance < minClearanceFound) {
        minClearanceFound = clearance;
      }

      if (clearance < requiredClearance) {
        overlaps.push({
          portalId: p.id,
          buildingName: b.name,
          clearance: Number(clearance.toFixed(3)),
        });
      }
    }
  }

  for (const b of buildingMeshes) {
    const bBox = new THREE.Box3().setFromObject(b.mesh);
    buildingsInfo.push({
      name: b.name,
      box: {
        min: [Number(bBox.min.x.toFixed(3)), Number(bBox.min.y.toFixed(3)), Number(bBox.min.z.toFixed(3))],
        max: [Number(bBox.max.x.toFixed(3)), Number(bBox.max.y.toFixed(3)), Number(bBox.max.z.toFixed(3))],
      },
    });
  }

  return {
    passed: overlaps.length === 0,
    minClearanceFound: Number(minClearanceFound.toFixed(3)),
    portalCount: portalGroups.length,
    buildingCount: buildingMeshes.length,
    overlaps,
    portals: portalsInfo,
    buildings: buildingsInfo,
  };
}
