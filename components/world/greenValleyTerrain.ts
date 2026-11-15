export function getHeightAt(x: number, z: number): number {
  // 1. Arrival Pad & Single Portal Area (0, 35) to (0, 42)
  // Flush, level grass terrace at y = 0.3m
  const dArrival = Math.hypot(x, z - 38);
  if (dArrival < 9.0) {
    return 0.3;
  }

  // 2. Solid rock cliff wall behind the single portal (z >= 43)
  // Prevents walking behind portal or seeing sky through it
  if (z > 43) {
    const cliffT = Math.min(1.0, (z - 43) / 10.0);
    return 0.3 + cliffT * cliffT * 14.0;
  }

  // 3. Perimeter mountain/hill ridge enclosing the 120m x 120m district
  // Guarantees zero void horizons in all directions
  const r = Math.hypot(x, z);
  if (r > 44.0) {
    const boundaryT = Math.min(1.0, (r - 44.0) / 14.0);
    const ridgeNoise = Math.sin(x * 0.12) * Math.cos(z * 0.12) * 2.2;
    return 0.6 + boundaryT * boundaryT * 14.0 + ridgeNoise * boundaryT;
  }

  // 4. Pond Basin at (-18, -12) with shore radius 15.0m
  // Water level sits at y = 0.0m. Center dips to -2.5m, shore rises to 0.2m.
  const dPond = Math.hypot(x - -18, z - -12);
  if (dPond < 15.0) {
    const pondT = dPond / 15.0; // 0 at center, 1 at shore
    // Smooth transition from -2.5m up to 0.25m
    const smoothT = pondT * pondT * (3 - 2 * pondT);
    return -2.5 + 2.75 * smoothT;
  }

  // 5. Gentle Hilltop Summit at (24, -20)
  // Max slope along walking route strictly < 25 degrees (target ~18-20 deg)
  const dHill = Math.hypot(x - 24, z - -20);
  let hill = 0;
  if (dHill < 30.0) {
    const hillT = dHill / 30.0;
    // Cosine profile gives a flat crest and smooth slope
    hill = 6.8 * (0.5 + 0.5 * Math.cos(hillT * Math.PI));
  }

  // 6. Gentle Rolling Meadow undulation
  const meadow = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.45 +
                 Math.sin(x * 0.18 + z * 0.12) * 0.25;

  return Math.max(0.2, 0.3 + hill + meadow);
}

export type InterestSignpostAnchor = "aquarium" | "pets" | "pond" | "hilltop" | "trail";

export interface InterestSignpostInput {
  id: string;
  name?: string;
  anchor?: InterestSignpostAnchor;
}

export interface InterestSignpostPlacement {
  x: number;
  y: number;
  z: number;
  facing: number;
  subtitle: string;
}

// Canonical feature anchor anchor points in Green Valley
const FEATURE_ANCHORS: Record<InterestSignpostAnchor, { x: number; z: number; facing: number; subtitle: string }> = {
  aquarium: { x: 17.5, z: 6.8, facing: -Math.PI / 4, subtitle: "Freshwater Aquarium Hall" },
  pets: { x: -1.5, z: 14.5, facing: Math.PI / 3, subtitle: "Sunlit Pet Meadow Entrance" },
  pond: { x: -12.0, z: 3.5, facing: Math.PI / 4, subtitle: "Pond Shore & Pier" },
  hilltop: { x: 18.5, z: -16.5, facing: -Math.PI / 2.5, subtitle: "Hilltop Sky Station" },
  trail: { x: 3.5, z: 27.0, facing: -Math.PI / 2, subtitle: "Scenic Valley Trail" },
};

// Trail waypoints for trail anchors or fallback pagination (adapts to 0, 1, 30 entries)
const WAYPOINTS = [
  { x: 3.5, z: 27.0, facing: -Math.PI / 2, subtitle: "South Meadow Entrance" },
  { x: 5.0, z: 18.0, facing: -Math.PI / 2.2, subtitle: "Open Meadow Trail" },
  { x: -5.0, z: 8.0, facing: Math.PI / 3, subtitle: "Meadow Fork (Pond Branch)" },
  { x: -14.0, z: 1.0, facing: Math.PI / 4, subtitle: "Pond South Shore" },
  { x: -24.0, z: -8.0, facing: Math.PI / 2, subtitle: "Pond West Shore Overlook" },
  { x: -16.0, z: -24.0, facing: 0, subtitle: "Pond North Shore" },
  { x: 6.0, z: -8.0, facing: -Math.PI / 3, subtitle: "Hilltop Trail Base" },
  { x: 14.0, z: -14.0, facing: -Math.PI / 2.5, subtitle: "Hilltop Ascent Path" },
  { x: 20.0, z: -19.0, facing: -Math.PI / 2, subtitle: "Hilltop Shoulder" },
  { x: 17.5, z: -25.5, facing: -Math.PI / 4, subtitle: "Hilltop Northwest Lookout" },
];

// Procedural signpost positioning derived from feature anchors or path network
// Adapts cleanly to 0, 1, and 30 entries (no hardcoded personal copy or fixed counts)
export function getInterestSignpostPositions(
  input: number | InterestSignpostInput[]
): InterestSignpostPlacement[] {
  const isArray = Array.isArray(input);
  const count = isArray ? input.length : input;
  if (count <= 0) return [];

  if (!isArray) {
    // Pure numeric count fallback
    if (count === 1) {
      const wp = WAYPOINTS[0];
      return [{ ...wp, y: getHeightAt(wp.x, wp.z) }];
    }

    const positions: InterestSignpostPlacement[] = [];
    for (let i = 0; i < count; i++) {
      if (count <= WAYPOINTS.length) {
        const idx = Math.min(
          WAYPOINTS.length - 1,
          Math.floor((i / Math.max(1, count - 1)) * (WAYPOINTS.length - 1))
        );
        const wp = WAYPOINTS[idx];
        positions.push({
          x: wp.x,
          y: getHeightAt(wp.x, wp.z),
          z: wp.z,
          facing: wp.facing,
          subtitle: wp.subtitle,
        });
      } else {
        const segmentCount = WAYPOINTS.length - 1;
        const progress = i / (count - 1);
        const scaledProgress = progress * segmentCount;
        const segIndex = Math.min(segmentCount - 1, Math.floor(scaledProgress));
        const segT = scaledProgress - segIndex;
        const p0 = WAYPOINTS[segIndex];
        const p1 = WAYPOINTS[segIndex + 1];
        const x = p0.x + (p1.x - p0.x) * segT;
        const z = p0.z + (p1.z - p0.z) * segT;
        const offsetSide = (i % 2 === 0 ? 1 : -1) * 1.4;
        const dx = p1.x - p0.x;
        const dz = p1.z - p0.z;
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len;
        const nz = dx / len;
        const posX = x + nx * offsetSide;
        const posZ = z + nz * offsetSide;
        const facing = Math.atan2(nx, nz);
        positions.push({
          x: posX,
          y: getHeightAt(posX, posZ),
          z: posZ,
          facing,
          subtitle: `Scenic Trail Waypoint #${i + 1}`,
        });
      }
    }
    return positions;
  }

  // Anchor-based placement: Each signpost stands AT the feature it relates to
  const anchorCounts: Record<InterestSignpostAnchor, number> = {
    aquarium: 0,
    pets: 0,
    pond: 0,
    hilltop: 0,
    trail: 0,
  };

  return input.map((item) => {
    const anchor: InterestSignpostAnchor = item.anchor && FEATURE_ANCHORS[item.anchor]
      ? item.anchor
      : "trail";

    const countAtAnchor = anchorCounts[anchor]++;
    const base = FEATURE_ANCHORS[anchor];

    let x = base.x;
    let z = base.z;
    let facing = base.facing;
    let subtitle = base.subtitle;

    if (anchor === "trail") {
      // Trail entries distribute across distinct trail waypoints
      const trailIndex = countAtAnchor % WAYPOINTS.length;
      const wp = WAYPOINTS[trailIndex];
      x = wp.x;
      z = wp.z;
      facing = wp.facing;
      subtitle = wp.subtitle;
    } else if (countAtAnchor > 0) {
      // If multiple interests share a feature anchor, offset along an arc with 1.8m clearance
      const offsetAngle = base.facing + (countAtAnchor % 2 === 0 ? 1 : -1) * (countAtAnchor * 0.45);
      const offsetDist = 1.6 + Math.floor(countAtAnchor / 2) * 1.2;
      x = base.x + Math.sin(offsetAngle) * offsetDist;
      z = base.z + Math.cos(offsetAngle) * offsetDist;
    }

    const y = getHeightAt(x, z);
    return {
      x,
      y,
      z,
      facing,
      subtitle,
    };
  });
}
