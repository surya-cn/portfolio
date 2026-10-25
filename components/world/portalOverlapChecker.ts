import * as THREE from "three";
import { WORLD_DISTRICTS } from "./worldConfig";

export interface PortalOverlapResult {
  passed: boolean;
  minClearanceFound: number;
  overlaps: Array<{
    portalId: string;
    buildingName: string;
    clearance: number;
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
      id: "skills",
      pos: WORLD_DISTRICTS.skills.portalPosInCity,
      rotY: 1.1781,
    },
    {
      id: "arcade",
      pos: WORLD_DISTRICTS.arcade.portalPosInCity,
      rotY: 0.3927,
    },
    {
      id: "contact",
      pos: WORLD_DISTRICTS.contact.portalPosInCity,
      rotY: -0.3927,
    },
    {
      id: "valley",
      pos: WORLD_DISTRICTS.valley.portalPosInCity,
      rotY: -1.1781,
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
