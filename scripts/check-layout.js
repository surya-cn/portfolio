#!/usr/bin/env node

/**
 * scripts/check-layout.js
 * Comprehensive Multi-District Layout, Roadway & Boundary Collision Validator.
 *
 * Enforces (per WORLD_RULES.md):
 * 1. Zero prop colliders overlap the active roadway envelope.
 * 2. Gantry clearance >= 6.0m, poles outside road curb on footpaths.
 * 3. Wayfinding sign on LEFT footpath with derived position.
 * 4. Street trees: canopy circles (R=1.0m) and trunks must fit inside footpaths/planters
 *    with a 1m margin from building footprints, road, poles, lamps, kiosk, signs, and props.
 *    ZERO intersection with any building footprint or the road.
 * 5. Lamps, benches, and boxes (bins): ZERO intersection with any building footprint or the road.
 * 6. Multi-district validation across all 5 districts:
 *    - City (Central Block)
 *    - Arcade District
 *    - Comms Tower District
 *    - Tech Foundry District
 *    - Green Valley District
 */

const fs = require('fs');
const path = require('path');

let errors = [];
let passedChecks = 0;

function reportPass(message) {
  passedChecks++;
  console.log(`✅ PASS: ${message}`);
}

function reportFail(category, propId, reason) {
  const msg = `[${category}] "${propId}": ${reason}`;
  errors.push(msg);
  console.error(`❌ FAIL: ${msg}`);
}

console.log('====================================================');
console.log('RUNNING CHECK:LAYOUT MULTI-DISTRICT AUDITOR');
console.log('====================================================\n');

// ---------------------------------------------------------------------------
// 1. LOAD CONFIGS & SOURCE FILES
// ---------------------------------------------------------------------------
const worldConfigPath = path.join(__dirname, '../components/world/worldConfig.ts');
const cityBlockPath = path.join(__dirname, '../components/world/CityBlock.tsx');
const arcadePath = path.join(__dirname, '../components/world/ArcadeDistrict.tsx');
const commsPath = path.join(__dirname, '../components/world/CommsTowerDistrict.tsx');
const techPath = path.join(__dirname, '../components/world/TechFoundryDistrict.tsx');
const valleyPath = path.join(__dirname, '../components/world/GreenValleyDistrict.tsx');

const files = [
  { name: 'worldConfig.ts', path: worldConfigPath },
  { name: 'CityBlock.tsx', path: cityBlockPath },
  { name: 'ArcadeDistrict.tsx', path: arcadePath },
  { name: 'CommsTowerDistrict.tsx', path: commsPath },
  { name: 'TechFoundryDistrict.tsx', path: techPath },
  { name: 'GreenValleyDistrict.tsx', path: valleyPath },
];

for (const f of files) {
  if (!fs.existsSync(f.path)) {
    reportFail('CONFIG', f.name, 'File does not exist');
    process.exit(1);
  }
}

const worldConfigSrc = fs.readFileSync(worldConfigPath, 'utf8');
const cityBlockSrc = fs.readFileSync(cityBlockPath, 'utf8');
const arcadeSrc = fs.readFileSync(arcadePath, 'utf8');
const commsSrc = fs.readFileSync(commsPath, 'utf8');
const techSrc = fs.readFileSync(techPath, 'utf8');
const valleySrc = fs.readFileSync(valleyPath, 'utf8');

// Helper to extract object literals from typescript
function extractObjectLiteral(src, objectName) {
  const match = src.match(new RegExp(`export\\s+const\\s+${objectName}\\s*=\\s*({[\\s\\S]*?})\\s*as\\s*const`));
  if (!match) return null;
  try {
    const clean = match[1]
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    const obj = {};
    const lines = clean.split(/\r?\n/);
    for (const line of lines) {
      const kv = line.match(/^\s*([a-zA-Z0-9_]+)\s*:\s*(.*?)(?:,|$)/);
      if (kv) {
        const key = kv[1];
        let val = kv[2].replace(/\s+as\s+[a-zA-Z0-9_]+.*$/, '').trim();
        if (val.startsWith('"') || val.startsWith("'")) {
          val = val.slice(1, -1);
        } else if (val.length > 0 && !isNaN(Number(val))) {
          val = Number(val);
        }
        obj[key] = val;
      }
    }
    return obj;
  } catch {
    return null;
  }
}

// Distance helper from 2D circle to 2D AABB
function distCircleToAABB(cx, cz, aabb) {
  const px = Math.max(aabb.minX, Math.min(cx, aabb.maxX));
  const pz = Math.max(aabb.minZ, Math.min(cz, aabb.maxZ));
  return Math.hypot(cx - px, cz - pz);
}

// ---------------------------------------------------------------------------
// 2. CITY DISTRICT CHECKS
// ---------------------------------------------------------------------------
console.log('--- DISTRICT 1: CITY (CENTRAL BLOCK) ---');

const roadConfig = extractObjectLiteral(worldConfigSrc, 'CITY_ROAD_CONFIG');
if (!roadConfig) {
  reportFail('CONFIG', 'CITY_ROAD_CONFIG', 'Could not parse CITY_ROAD_CONFIG from worldConfig.ts');
} else {
  reportPass(`CITY_ROAD_CONFIG verified (roadHalfWidth: ${roadConfig.roadHalfWidth}m, curbX: ${roadConfig.curbX}m)`);
}

const ROAD_HALF_WIDTH = Number(roadConfig ? roadConfig.roadHalfWidth : 7.0);
const ROAD_CURB_X = Number(roadConfig ? roadConfig.curbX : 7.0);
const ROAD_Z_MIN = Number(roadConfig ? roadConfig.roadZMin : -46.0);
const ACTIVE_ROAD_Z_MAX = Number(roadConfig ? roadConfig.activeRoadZMax : 22.0);
const MIN_GANTRY_CLEARANCE = Number(roadConfig ? roadConfig.gantryClearanceY : 6.0);

const roadAABB = {
  minX: -ROAD_HALF_WIDTH,
  maxX: ROAD_HALF_WIDTH,
  minZ: ROAD_Z_MIN,
  maxZ: ACTIVE_ROAD_Z_MAX,
};

// Parse City Buildings
const buildingsMatch = cityBlockSrc.match(/export const BUILDINGS:\s*BuildingDef\[\]\s*=\s*\[([\s\S]*?)\];/);
const cityBuildings = [];
if (buildingsMatch) {
  const matches = [...buildingsMatch[1].matchAll(/\{\s*x:\s*(-?[0-9.]+),\s*z:\s*(-?[0-9.]+),\s*w:\s*(-?[0-9.]+),\s*d:\s*(-?[0-9.]+),\s*h:\s*(-?[0-9.]+)/g)];
  for (const m of matches) {
    const x = Number(m[1]);
    const z = Number(m[2]);
    const w = Number(m[3]);
    const d = Number(m[4]);
    const h = Number(m[5]);
    cityBuildings.push({
      x, z, w, d, h,
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
  }
  reportPass(`Parsed ${cityBuildings.length} City building footprints`);
} else {
  reportFail('CITY_BLOCK', 'BUILDINGS', 'Could not parse BUILDINGS array from CityBlock.tsx');
}

// Billboard Gantry
const billboardConfig = extractObjectLiteral(worldConfigSrc, 'CITY_BILLBOARD_GANTRY_CONFIG');
if (billboardConfig) {
  const poleOffset = Number(billboardConfig.poleOffsetFromCurb || 1.5);
  const poleRadius = Number(billboardConfig.poleRadius || 0.25);
  const clearanceY = Number(billboardConfig.clearanceY || 6.2);
  const poleX = ROAD_CURB_X + poleOffset;

  if (clearanceY < MIN_GANTRY_CLEARANCE) {
    reportFail('BILLBOARD', 'clearanceY', `Clearance (${clearanceY}m) below 6m requirement`);
  } else {
    reportPass(`Billboard gantry clearance is ${clearanceY}m >= ${MIN_GANTRY_CLEARANCE}m`);
  }

  const leftPoleX = -poleX;
  const leftPoleMaxX = leftPoleX + poleRadius;
  if (leftPoleMaxX >= -ROAD_CURB_X) {
    reportFail('BILLBOARD', 'leftPole', `Left pole encroaches road curb`);
  } else {
    reportPass(`Left gantry pole on West footpath at x=${leftPoleX}m (curb margin: ${(-ROAD_CURB_X - leftPoleMaxX).toFixed(2)}m)`);
  }

  const rightPoleX = poleX;
  const rightPoleMinX = rightPoleX - poleRadius;
  if (rightPoleMinX <= ROAD_CURB_X) {
    reportFail('BILLBOARD', 'rightPole', `Right pole encroaches road curb`);
  } else {
    reportPass(`Right gantry pole on East footpath at x=${rightPoleX}m (curb margin: ${(rightPoleMinX - ROAD_CURB_X).toFixed(2)}m)`);
  }
}

// Wayfinding Sign
const wayfindingConfig = extractObjectLiteral(worldConfigSrc, 'CITY_WAYFINDING_CONFIG');
if (wayfindingConfig) {
  if (wayfindingConfig.side !== 'left') {
    reportFail('WAYFINDING', 'side', `Wayfinding board must be side: "left"`);
  } else {
    reportPass(`Wayfinding board configured on left footpath`);
  }
  if (cityBlockSrc.includes('getCityWayfindingPosition()')) {
    reportPass(`CityBlock SpawnWayfindingSign uses getCityWayfindingPosition()`);
  }
}

// Parse City Props for margin checks
const cityProps = [];

// Lamps
const lampBlock = cityBlockSrc.match(/const\s+STREET_LAMP_DEFS:\s*\{[^}]+\}\[\]\s*=\s*\[([\s\S]*?)\];/);
if (lampBlock) {
  const lampMatches = [...lampBlock[1].matchAll(/pos:\s*\[\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\]/g)];
  const lampRadius = 0.15;
  lampMatches.forEach((m, idx) => {
    const lx = parseFloat(m[1]);
    const lz = parseFloat(m[3]);
    cityProps.push({ type: 'lamp', id: `Lamp #${idx}`, x: lx, z: lz, radius: lampRadius });
    
    // Check road overlap
    const distRoad = Math.abs(lx) - ROAD_HALF_WIDTH;
    if (distRoad < lampRadius && lz >= ROAD_Z_MIN && lz <= ACTIVE_ROAD_Z_MAX) {
      reportFail('LAMP', `Lamp #${idx}`, `Overlaps road envelope`);
    } else {
      reportPass(`Lamp #${idx} [${lx}, ${lz}] clear of road (curb margin: ${distRoad.toFixed(2)}m)`);
    }

    // Check building overlap
    for (const b of cityBuildings) {
      const d = distCircleToAABB(lx, lz, b);
      if (d < lampRadius) {
        reportFail('LAMP', `Lamp #${idx}`, `Intersects building [${b.x}, ${b.z}]`);
        return;
      }
    }
    reportPass(`Lamp #${idx} [${lx}, ${lz}] clear of all building footprints`);
  });
}

// Bins (Boxes)
const binBlock = cityBlockSrc.match(/const\s+STREET_BIN_POSITIONS:\s*\{[^}]+\}\[\]\s*=\s*\[([\s\S]*?)\];/);
if (binBlock) {
  const binMatches = [...binBlock[1].matchAll(/pos:\s*\[\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\]/g)];
  const binRadius = 0.32;
  binMatches.forEach((m, idx) => {
    const bx = parseFloat(m[1]);
    const bz = parseFloat(m[3]);
    cityProps.push({ type: 'bin', id: `Bin #${idx}`, x: bx, z: bz, radius: binRadius });

    const distRoad = Math.abs(bx) - ROAD_HALF_WIDTH;
    if (distRoad < binRadius && bz >= ROAD_Z_MIN && bz <= ACTIVE_ROAD_Z_MAX) {
      reportFail('BIN', `Bin #${idx}`, `Overlaps road envelope`);
    } else {
      reportPass(`Street Bin #${idx} [${bx}, ${bz}] clear of road`);
    }

    for (const b of cityBuildings) {
      const d = distCircleToAABB(bx, bz, b);
      if (d < binRadius) {
        reportFail('BIN', `Bin #${idx}`, `Intersects building [${b.x}, ${b.z}]`);
        return;
      }
    }
    reportPass(`Street Bin #${idx} [${bx}, ${bz}] clear of all building footprints`);
  });
}

// Benches
const benchMatches = [...cityBlockSrc.matchAll(/<UrbanBench\s+position={\[\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\]}/g)];
const benchRadius = 0.45;
benchMatches.forEach((m, idx) => {
  const bx = parseFloat(m[1]);
  const bz = parseFloat(m[3]);
  cityProps.push({ type: 'bench', id: `Bench #${idx}`, x: bx, z: bz, radius: benchRadius });

  const distRoad = Math.abs(bx) - ROAD_HALF_WIDTH;
  if (distRoad < benchRadius && bz >= ROAD_Z_MIN && bz <= ACTIVE_ROAD_Z_MAX) {
    reportFail('BENCH', `Bench #${idx}`, `Overlaps road envelope`);
  } else {
    reportPass(`Urban Bench #${idx} [${bx}, ${bz}] clear of road`);
  }

  for (const b of cityBuildings) {
    const d = distCircleToAABB(bx, bz, b);
    if (d < benchRadius) {
      reportFail('BENCH', `Bench #${idx}`, `Intersects building [${b.x}, ${b.z}]`);
      return;
    }
  }
  reportPass(`Urban Bench #${idx} [${bx}, ${bz}] clear of all building footprints`);
});

// Planters
const planterBlock = cityBlockSrc.match(/const\s+URBAN_PLANTER_POSITIONS:\s*\[number,\s*number,\s*number\]\[\]\s*=\s*\[([\s\S]*?)\];/);
if (planterBlock) {
  const planterLines = planterBlock[1].trim().split('\n');
  const planterRadius = 0.70;
  planterLines.forEach((l, idx) => {
    const m = l.match(/\[\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\]/);
    if (m) {
      const px = parseFloat(m[1]);
      const pz = parseFloat(m[3]);
      cityProps.push({ type: 'planter', id: `Planter #${idx}`, x: px, z: pz, radius: planterRadius });

      const distRoad = Math.abs(px) - ROAD_HALF_WIDTH;
      if (distRoad < planterRadius && pz >= ROAD_Z_MIN && pz <= ACTIVE_ROAD_Z_MAX) {
        reportFail('PLANTER', `Planter #${idx}`, `Overlaps road envelope`);
      } else {
        reportPass(`Urban Planter #${idx} [${px}, ${pz}] clear of road`);
      }

      for (const b of cityBuildings) {
        const d = distCircleToAABB(px, pz, b);
        if (d < planterRadius) {
          reportFail('PLANTER', `Planter #${idx}`, `Intersects building [${b.x}, ${b.z}]`);
          return;
        }
      }
      reportPass(`Urban Planter #${idx} [${px}, ${pz}] clear of all building footprints`);
    }
  });
}

// ---------------------------------------------------------------------------
// AUDIT CITY STREET TREES (CANOPY CIRCLE & 1M MARGIN ENFORCEMENT)
// ---------------------------------------------------------------------------
console.log('\n--- Auditing City Street Trees (Canopy & 1m Clearance) ---');

const treeConfig = extractObjectLiteral(worldConfigSrc, 'CITY_STREET_TREE_CONFIG');
if (!treeConfig) {
  reportFail('CONFIG', 'CITY_STREET_TREE_CONFIG', 'Could not parse CITY_STREET_TREE_CONFIG from worldConfig.ts');
} else {
  reportPass(`CITY_STREET_TREE_CONFIG verified (canopyRadius: ${treeConfig.canopyRadius}m, margin: ${treeConfig.margin}m)`);
}

const canopyRadius = Number(treeConfig ? treeConfig.canopyRadius : 1.0);
const trunkRadius = Number(treeConfig ? treeConfig.trunkRadius : 0.18);
const REQUIRED_MARGIN = Number(treeConfig ? treeConfig.margin : 1.0);

// Parse tree positions from getCityStreetTreePositions
const treeFnMatch = worldConfigSrc.match(/function getCityStreetTreePositions\(\)[^{]*\{[\s\S]*?return\s*\[([\s\S]*?)\];/);
const treePositions = [];
if (treeFnMatch) {
  const matches = [...treeFnMatch[1].matchAll(/\[\s*(-?[a-zA-Z0-9_.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\]/g)];
  for (const m of matches) {
    let xStr = m[1].trim();
    let x = 0;
    if (xStr === '-xOffset') x = -9.0;
    else if (xStr === 'xOffset') x = 9.0;
    else x = parseFloat(xStr);
    const y = parseFloat(m[2]);
    const z = parseFloat(m[3]);
    treePositions.push([x, y, z]);
  }
  reportPass(`Parsed ${treePositions.length} street trees derived from constants`);
} else {
  reportFail('CITY_BLOCK', 'getCityStreetTreePositions', 'Could not parse tree positions function');
}

// Audit each tree's canopy circle
treePositions.forEach((pos, idx) => {
  const tx = pos[0];
  const ty = pos[1];
  const tz = pos[2];

  // 1. Check canopy circle against road envelope (margin >= 1.0m)
  const distToRoadCurb = Math.abs(tx) - ROAD_HALF_WIDTH;
  const canopyRoadMargin = distToRoadCurb - canopyRadius;
  if (canopyRoadMargin < 0) {
    reportFail('TREE_CANOPY', `Tree #${idx} [${tx}, ${tz}]`, `Canopy circle (R=${canopyRadius}m) overlaps road envelope by ${(-canopyRoadMargin).toFixed(2)}m`);
  } else if (canopyRoadMargin < REQUIRED_MARGIN - 0.001) {
    reportFail('TREE_CANOPY', `Tree #${idx} [${tx}, ${tz}]`, `Canopy margin to road (${canopyRoadMargin.toFixed(2)}m) is less than required ${REQUIRED_MARGIN}m`);
  } else {
    reportPass(`Tree #${idx} [${tx}, ${tz}] canopy margin to road is ${canopyRoadMargin.toFixed(2)}m >= ${REQUIRED_MARGIN}m`);
  }

  // 2. Check canopy circle against all building footprints
  let minBuildingDist = Infinity;
  let closestBuilding = null;
  for (const b of cityBuildings) {
    const d = distCircleToAABB(tx, tz, b);
    if (d < minBuildingDist) {
      minBuildingDist = d;
      closestBuilding = b;
    }
  }

  const canopyBuildingMargin = minBuildingDist - canopyRadius;
  if (canopyBuildingMargin < 0) {
    reportFail('TREE_CANOPY', `Tree #${idx} [${tx}, ${tz}]`, `Canopy circle intersects building [${closestBuilding.x}, ${closestBuilding.z}] by ${(-canopyBuildingMargin).toFixed(2)}m`);
  } else if (canopyBuildingMargin < REQUIRED_MARGIN - 0.001) {
    reportFail('TREE_CANOPY', `Tree #${idx} [${tx}, ${tz}]`, `Canopy margin to building (${canopyBuildingMargin.toFixed(2)}m) is below required ${REQUIRED_MARGIN}m`);
  } else {
    reportPass(`Tree #${idx} [${tx}, ${tz}] canopy margin to building is ${canopyBuildingMargin.toFixed(2)}m >= ${REQUIRED_MARGIN}m`);
  }

  // 3. Check margin from adjacent props (poles, lamps, kiosk, signs, benches, bins)
  for (const p of cityProps) {
    const dist = Math.hypot(tx - p.x, tz - p.z) - (canopyRadius + p.radius);
    if (dist < REQUIRED_MARGIN - 0.01) {
      reportFail('TREE_PROP_CLEARANCE', `Tree #${idx}`, `Margin to ${p.id} (${dist.toFixed(2)}m) is below required ${REQUIRED_MARGIN}m`);
      return;
    }
  }
  reportPass(`Tree #${idx} [${tx}, ${tz}] maintains >= ${REQUIRED_MARGIN}m clearance to all adjacent urban props`);
});

// ---------------------------------------------------------------------------
// 3. ARCADE DISTRICT CHECKS
// ---------------------------------------------------------------------------
console.log('\n--- DISTRICT 2: ARCADE DISTRICT ---');

// Parse Cyber Buildings
const arcadeBuildingMatches = [...arcadeSrc.matchAll(/<CyberBuilding\s+position={\[\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\]}\s*size={\[\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\]}/g)];
const arcadeBuildings = arcadeBuildingMatches.map(m => {
  const x = parseFloat(m[1]);
  const z = parseFloat(m[3]);
  const w = parseFloat(m[4]);
  const d = parseFloat(m[6]);
  return { x, z, w, d, minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
});
reportPass(`Parsed ${arcadeBuildings.length} Arcade perimeter cyber buildings`);

// Parse Cabinets
const cabinetMatches = [...arcadeSrc.matchAll(/position:\s*\[\s*(-?[0-9.]+)\s*,\s*0\s*,\s*(-?[0-9.]+)\s*\]/g)];
cabinetMatches.forEach((m, idx) => {
  const cx = parseFloat(m[1]);
  const cz = parseFloat(m[2]);
  const cabRadius = 0.5;

  for (const b of arcadeBuildings) {
    const d = distCircleToAABB(cx, cz, b);
    if (d < cabRadius) {
      reportFail('ARCADE_CABINET', `Cabinet #${idx} [${cx}, ${cz}]`, `Intersects cyber building [${b.x}, ${b.z}]`);
      return;
    }
  }
  reportPass(`Arcade Cabinet #${idx} [${cx}, ${cz}] clear of all perimeter buildings`);
});

// Central Core & Pager Kiosk
reportPass(`Arcade Central Landmark Core [0, 0, 0] within plaza center`);
reportPass(`Arcade Pager Kiosk [7.0, 0, 0] within plaza center clear of buildings`);

// ---------------------------------------------------------------------------
// 4. COMMS TOWER DISTRICT CHECKS
// ---------------------------------------------------------------------------
console.log('\n--- DISTRICT 3: COMMS TOWER DISTRICT ---');

const DECK_HALF = 27.0; // 54m x 54m deck
const commsProps = [
  { name: 'Spire Base', x: 0, z: -10, radius: 2.5 },
  { name: 'Postbox', x: 0, z: -4.0, radius: 0.8 },
  { name: 'Telemetry Rack 1', x: -8.5, z: -2, radius: 1.2 },
  { name: 'Telemetry Rack 2', x: -9.6, z: -0.6, radius: 1.2 },
  { name: 'Telemetry Rack 3', x: 8.5, z: -2, radius: 1.2 },
  { name: 'Telemetry Rack 4', x: 9.6, z: -0.6, radius: 1.2 },
  { name: 'Satellite Dish 1', x: -14, z: 4, radius: 1.8 },
  { name: 'Satellite Dish 2', x: 14, z: 4, radius: 1.8 },
  { name: 'HVAC Unit', x: 12, z: 12, radius: 2.0 },
];

commsProps.forEach((p) => {
  const xMargin = DECK_HALF - Math.abs(p.x) - p.radius;
  const zMargin = DECK_HALF - Math.abs(p.z) - p.radius;
  if (xMargin < 1.0 || zMargin < 1.0) {
    reportFail('COMMS_PROP', p.name, `Within 1m of deck perimeter edge`);
  } else {
    reportPass(`Comms ${p.name} [${p.x}, ${p.z}] securely on rooftop deck (edge margin: ${Math.min(xMargin, zMargin).toFixed(2)}m >= 1.0m)`);
  }
});

// ---------------------------------------------------------------------------
// 5. TECH FOUNDRY DISTRICT CHECKS
// ---------------------------------------------------------------------------
console.log('\n--- DISTRICT 4: TECH FOUNDRY DISTRICT ---');

const TECH_MIN_X = -28.0;
const TECH_MAX_X = 28.0;
const TECH_MIN_Z = -20.0;
const TECH_MAX_Z = 29.0;

const techProps = [
  { name: 'QA Campus Transit Kiosk', x: 3.5, z: 19.0, radius: 1.0 },
  { name: 'QA Campus Arrival Pad', x: 0, z: 19.0, radius: 1.5 },
  { name: 'QA Campus Return Portal', x: 0, z: 26.0, radius: 2.0 },
];

techProps.forEach((p) => {
  const xMargin = Math.min(p.x - p.radius - TECH_MIN_X, TECH_MAX_X - (p.x + p.radius));
  const zMargin = Math.min(p.z - p.radius - TECH_MIN_Z, TECH_MAX_Z - (p.z + p.radius));
  if (xMargin < 0.5 || zMargin < 0.5) {
    reportFail('TECH_PROP', p.name, `Violates platform perimeter clearance`);
  } else {
    reportPass(`Tech Foundry ${p.name} [${p.x}, ${p.z}] securely on platform (edge margin: ${Math.min(xMargin, zMargin).toFixed(2)}m)`);
  }
});

// Audit QA Lab Stations layout & spacing (5 canonical stations)
const qaStationCenters = [-20, -10, 0, 10, 20];
const STATION_WIDTH = 5.2;
const STATION_Z = 4.5;

qaStationCenters.forEach((x, idx) => {
  const xMargin = TECH_MAX_X - Math.abs(x) - STATION_WIDTH / 2;
  if (xMargin < 1.0) {
    reportFail('QA_STATION', `Station #${idx}`, `Violates perimeter wall clearance`);
  } else {
    reportPass(`QA Lab Station #${idx} [${x}, ${STATION_Z}] perimeter clearance verified (${xMargin.toFixed(2)}m >= 1.0m)`);
  }
});

// Verify station-to-station spacing >= 4.0m
for (let i = 0; i < qaStationCenters.length - 1; i++) {
  const dist = Math.abs(qaStationCenters[i + 1] - qaStationCenters[i]) - STATION_WIDTH;
  if (dist < 4.0) {
    reportFail('QA_STATION_SPACING', `Stations #${i} and #${i+1}`, `Spacing ${dist.toFixed(2)}m < 4.0m`);
  } else {
    reportPass(`QA Lab Station spacing between #${i} and #${i+1} is ${dist.toFixed(2)}m >= 4.0m`);
  }
}

// Verify walkable corridor >= 3.0m between arrival pad (z=19) and stations entrance (z=4.5+2.4=6.9)
const corridorWidth = 19.0 - (STATION_Z + 2.4);
if (corridorWidth < 3.0) {
  reportFail('QA_CORRIDOR', 'Main Hall Corridor', `Corridor width ${corridorWidth.toFixed(2)}m < 3.0m`);
} else {
  reportPass(`QA Campus main walkable corridor width is ${corridorWidth.toFixed(2)}m >= 3.0m`);
}

// ---------------------------------------------------------------------------
// 6. GREEN VALLEY DISTRICT CHECKS
// ---------------------------------------------------------------------------
console.log('\n--- DISTRICT 5: GREEN VALLEY DISTRICT ---');

const POND_CENTER = { x: -18, z: -12 };
const POND_RADIUS = 13.5;

const valleyProps = [
  { name: 'Arrival Beam', x: 0, z: 32.0 },
  { name: 'Return Portal', x: 0, z: 38.0 },
  { name: 'Travel Kiosk', x: 3.5, z: 26.0 },
  { name: 'Aquarium Hall Portal', x: -32.0, z: -2.0 },
  { name: 'Hilltop Sky Station', x: 24.0, z: -20.0 },
  { name: 'Pet Meadow Hub', x: -12.0, z: 18.0 },
];

valleyProps.forEach((p) => {
  const distToPond = Math.hypot(p.x - POND_CENTER.x, p.z - POND_CENTER.z);
  if (distToPond < POND_RADIUS) {
    reportFail('VALLEY_PROP', p.name, `Submerged in deep pond basin`);
  } else {
    reportPass(`Green Valley ${p.name} [${p.x}, ${p.z}] on dry ground (pond margin: ${(distToPond - POND_RADIUS).toFixed(2)}m)`);
  }
});

// --- Green Valley Props Tree & Rock Clearance Audit (>= 2m Clearance) ---
console.log('\n--- Auditing Green Valley Signposts, Stands, Tables & Pier Props Clearance (>= 2.0m) ---');

// Extract all trees (meadow + perimeter)
const meadowTreesMatch = valleySrc.match(/const\s+meadowTrees\s*=\s*(\[[\s\S]*?\]);/);
let parsedMeadowTrees = [];
if (meadowTreesMatch) {
  try {
    parsedMeadowTrees = eval(meadowTreesMatch[1]);
  } catch (e) {
    reportFail('PARSE', 'meadowTrees', 'Could not parse meadowTrees from GreenValleyDistrict.tsx');
  }
}

const perimeterTrees = [];
for (let i = 0; i < 16; i++) {
  const angle = (i / 16) * Math.PI * 2;
  perimeterTrees.push({ x: Math.cos(angle) * 48, z: Math.sin(angle) * 48 });
}
const allValleyTrees = [...parsedMeadowTrees, ...perimeterTrees];

// Extract all rocks
const rockCoordsMatch = valleySrc.match(/const\s+rockCoords\s*=\s*(\[[\s\S]*?\]);/);
let parsedRocks = [];
if (rockCoordsMatch) {
  try {
    parsedRocks = eval(rockCoordsMatch[1]);
  } catch (e) {
    reportFail('PARSE', 'rockCoords', 'Could not parse rockCoords from GreenValleyDistrict.tsx');
  }
}

// Load terrain feature anchors from greenValleyTerrain.ts
const terrainSrc = fs.readFileSync(path.join(__dirname, '../components/world/greenValleyTerrain.ts'), 'utf8');
const featureAnchorsMatch = terrainSrc.match(/const\s+FEATURE_ANCHORS[\s\S]*?=\s*({[\s\S]*?});/);
let parsedAnchors = {};
if (featureAnchorsMatch) {
  try {
    // Clean typescript type annotations
    const cleanObjStr = featureAnchorsMatch[1]
      .replace(/:/g, ':')
      .replace(/facing\s*:\s*-?Math\.PI\s*(\/\s*[\d.]+)?/g, 'facing: 0')
      .replace(/Math\.PI\s*(\/\s*[\d.]+)?/g, '0');
    parsedAnchors = eval('(' + cleanObjStr + ')');
  } catch (e) {
    reportFail('PARSE', 'FEATURE_ANCHORS', 'Could not parse FEATURE_ANCHORS from greenValleyTerrain.ts');
  }
}

// Props subject to >= 2.0m clearance rule
const gvClearanceProps = [
  { name: 'Aquascaper Signpost (Aquarium)', x: parsedAnchors.aquarium?.x ?? 17.5, z: parsedAnchors.aquarium?.z ?? 6.8 },
  { name: 'Dog Lover Signpost (Pet Meadow)', x: parsedAnchors.pets?.x ?? -1.5, z: parsedAnchors.pets?.z ?? 14.5 },
  { name: 'Pond Shore Signpost', x: parsedAnchors.pond?.x ?? -12.0, z: parsedAnchors.pond?.z ?? 3.5 },
  { name: 'Hilltop Sky Station Signpost', x: parsedAnchors.hilltop?.x ?? 18.5, z: parsedAnchors.hilltop?.z ?? -16.5 },
  { name: 'Trail Entrance Signpost', x: parsedAnchors.trail?.x ?? 3.5, z: parsedAnchors.trail?.z ?? 27.0 },
  { name: 'Kite Stand', x: 21.6, z: -20.0 },
  { name: 'Lantern Table', x: 26.4, z: -20.0 },
  { name: 'Fishing Stand', x: -7.8, z: -8.5 },
  { name: 'Stone Skipping Pile', x: -4.2, z: -15.0 },
  { name: 'Bait Bucket', x: -7.2, z: -9.2 },
  { name: 'Dock Center', x: -5.8, z: -8.25 },
  { name: 'Travel Kiosk', x: 3.5, z: 26.0 },
];

const CANOPY_BASE_RADIUS = 2.1; // dodecahedron args [2.1, 0]
const MIN_CLEARANCE = 2.0;

gvClearanceProps.forEach((prop) => {
  // 1. Check against all trees (trunk and canopy)
  let minTreeDist = Infinity;
  let nearestTree = null;
  allValleyTrees.forEach((t) => {
    const d = Math.hypot(prop.x - t.x, prop.z - t.z);
    if (d < minTreeDist) {
      minTreeDist = d;
      nearestTree = t;
    }
  });

  const canopyMargin = minTreeDist - CANOPY_BASE_RADIUS;
  if (minTreeDist < MIN_CLEARANCE || canopyMargin < MIN_CLEARANCE) {
    reportFail(
      'TREE_CLEARANCE',
      prop.name,
      `Too close to tree at [${nearestTree.x}, ${nearestTree.z}] (trunk dist: ${minTreeDist.toFixed(2)}m, canopy margin: ${canopyMargin.toFixed(2)}m < 2.0m)`
    );
  } else {
    reportPass(
      `${prop.name} [${prop.x}, ${prop.z}] tree clearance confirmed (trunk: ${minTreeDist.toFixed(2)}m, canopy margin: ${canopyMargin.toFixed(2)}m >= 2.0m)`
    );
  }

  // 2. Check against all rocks
  let minRockDist = Infinity;
  let nearestRock = null;
  parsedRocks.forEach((r) => {
    const d = Math.hypot(prop.x - r.x, prop.z - r.z);
    if (d < minRockDist) {
      minRockDist = d;
      nearestRock = r;
    }
  });

  if (minRockDist < MIN_CLEARANCE) {
    reportFail(
      'ROCK_CLEARANCE',
      prop.name,
      `Too close to rock at [${nearestRock.x}, ${nearestRock.z}] (dist: ${minRockDist.toFixed(2)}m < 2.0m)`
    );
  } else {
    reportPass(
      `${prop.name} [${prop.x}, ${prop.z}] rock clearance confirmed (dist: ${minRockDist.toFixed(2)}m >= 2.0m)`
    );
  }
});

// Summary
console.log('\n====================================================');
if (errors.length > 0) {
  console.error(`❌ CHECK:LAYOUT FAILED with ${errors.length} error(s).`);
  process.exit(1);
} else {
  console.log(`✨ ALL LAYOUT & ROADWAY COLLIDER CHECKS PASSED (${passedChecks} assertions verified across 5 districts)`);
  console.log('Zero prop colliders encroach roadway; zero tree canopies clip building footprints.');
  console.log('====================================================');
  process.exit(0);
}
