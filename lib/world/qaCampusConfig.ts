import { SkillCategory } from "../content";

export type QaTheme = "testing" | "network" | "compliance" | "code" | "tools" | "default";

export interface QaThemePalette {
  theme: QaTheme;
  color: string;
  emissive: string;
  glow: string;
  badge: string;
  headerBg: string;
  border: string;
  text: string;
}

export const QA_THEME_PALETTES: Record<QaTheme, QaThemePalette> = {
  testing: {
    theme: "testing",
    color: "#38bdf8",
    emissive: "#0284c7",
    glow: "#38bdf8",
    badge: "TESTING LAB",
    headerBg: "rgba(14, 165, 233, 0.25)",
    border: "#0284c7",
    text: "#e0f2fe",
  },
  network: {
    theme: "network",
    color: "#10b981",
    emissive: "#059669",
    glow: "#34d399",
    badge: "NETWORK LAB",
    headerBg: "rgba(16, 185, 129, 0.25)",
    border: "#059669",
    text: "#d1fae5",
  },
  compliance: {
    theme: "compliance",
    color: "#a855f7",
    emissive: "#7c3aed",
    glow: "#c084fc",
    badge: "COMPLIANCE LAB",
    headerBg: "rgba(168, 85, 247, 0.25)",
    border: "#7c3aed",
    text: "#f3e8ff",
  },
  code: {
    theme: "code",
    color: "#f59e0b",
    emissive: "#d97706",
    glow: "#fbbf24",
    badge: "CODE LAB",
    headerBg: "rgba(245, 158, 11, 0.25)",
    border: "#d97706",
    text: "#fef3c7",
  },
  tools: {
    theme: "tools",
    color: "#f43f5e",
    emissive: "#e11d48",
    glow: "#fb7185",
    badge: "TOOLING LAB",
    headerBg: "rgba(244, 63, 94, 0.25)",
    border: "#e11d48",
    text: "#ffe4e6",
  },
  default: {
    theme: "default",
    color: "#06b6d4",
    emissive: "#0891b2",
    glow: "#22d3ee",
    badge: "QA LAB",
    headerBg: "rgba(6, 182, 212, 0.25)",
    border: "#0891b2",
    text: "#cffafe",
  },
};

export interface QaStationDef {
  id: string;
  name: string;
  theme: QaTheme;
  skills: string[];
  index: number;
  row: number;
  col: number;
  pos: [number, number, number];
  screenPos: [number, number, number];
  signPos: [number, number, number];
  viewingZone: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  palette: QaThemePalette;
  width: number;
  depth: number;
}

export interface QaCampusLayout {
  stations: QaStationDef[];
  pipelinePoints: Array<{
    pos: [number, number, number];
    domainId: string;
    color: string;
  }>;
  hallBounds: {
    width: number;
    depth: number;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  glassPartitions: Array<{
    start: [number, number, number];
    end: [number, number, number];
    length: number;
  }>;
}

export const STATION_WIDTH = 5.2;
export const STATION_DEPTH = 4.8;
export const MAX_STATIONS_PER_ROW = 8;

/**
 * Procedural & Data-Driven QA Lab Campus Layout Generator.
 * Works seamlessly for 0, 1, 5, 9, 30 domains and 0, 1, 30, 120 skills.
 * More than 8 stations wrap into subsequent rows.
 * Arrival pad faces the first station.
 */
export function computeQaCampusLayout(domains: SkillCategory[]): QaCampusLayout {
  const stationDefs: QaStationDef[] = [];
  const N = domains.length;

  if (N === 0) {
    return {
      stations: [],
      pipelinePoints: [],
      hallBounds: {
        width: 56,
        depth: 44,
        minX: -28,
        maxX: 28,
        minZ: -22,
        maxZ: 22,
      },
      glassPartitions: [],
    };
  }

  const numRows = Math.ceil(N / MAX_STATIONS_PER_ROW);
  const maxZ = 29.0;
  const minZ = Math.min(-20.0, 4.5 - (numRows - 1) * 14.0 - 8.0);
  const baseHallDepth = maxZ - minZ;

  // Compute stations position row by row
  // Row 0 starts at z = 4.5m (facing South towards arrival pad at z = 19.0m)
  // Subsequent rows are spaced 14m deeper in -Z direction
  const rowZOffsets: number[] = [];
  for (let r = 0; r < numRows; r++) {
    rowZOffsets.push(4.5 - r * 14.0);
  }

  for (let i = 0; i < N; i++) {
    const domain = domains[i];
    const row = Math.floor(i / MAX_STATIONS_PER_ROW);
    const col = i % MAX_STATIONS_PER_ROW;
    const stationsInThisRow = Math.min(MAX_STATIONS_PER_ROW, N - row * MAX_STATIONS_PER_ROW);

    // Compute X position: distribute symmetrically across X span [-21, +21]
    let sx = 0;
    if (stationsInThisRow === 1) {
      sx = 0;
    } else {
      const span = Math.min(44, (stationsInThisRow - 1) * 9.6);
      const startX = -span / 2;
      sx = startX + (col / (stationsInThisRow - 1)) * span;
    }

    const sz = rowZOffsets[row];
    const themeKey = (domain.theme && QA_THEME_PALETTES[domain.theme as QaTheme]
      ? domain.theme
      : "default") as QaTheme;
    const palette = QA_THEME_PALETTES[themeKey];

    // Screen mounted on North backdrop of station at sz - 2.15, Y = 2.4
    const screenPos: [number, number, number] = [sx, 2.4, sz - 2.15];
    // Hanging sign above entrance at sz + 1.2, Y = 4.3
    const signPos: [number, number, number] = [sx, 4.3, sz + 1.2];

    // Viewing zone: 3m to 8m in front of the screen, within station width
    const viewingZone = {
      minX: sx - STATION_WIDTH / 2,
      maxX: sx + STATION_WIDTH / 2,
      minZ: sz - 2.15 + 3.0,
      maxZ: sz - 2.15 + 8.0,
    };

    // Camera inspect vantage: frames screen & props cleanly in upper 75% of viewport
    const cameraPos: [number, number, number] = [sx, 2.3, sz + 3.4];
    const lookAt: [number, number, number] = [sx, 2.05, sz - 2.15];

    stationDefs.push({
      id: domain.id,
      name: domain.name,
      theme: themeKey,
      skills: Array.isArray(domain.skills) ? [...domain.skills] : [],
      index: i,
      row,
      col,
      pos: [sx, 0, sz],
      screenPos,
      signPos,
      viewingZone,
      cameraPos,
      lookAt,
      palette,
      width: STATION_WIDTH,
      depth: STATION_DEPTH,
    });
  }

  // Compute Glass Partitions between stations in the same row (1.2m tall)
  const glassPartitions: Array<{
    start: [number, number, number];
    end: [number, number, number];
    length: number;
  }> = [];

  for (let r = 0; r < numRows; r++) {
    const rowStations = stationDefs.filter((s) => s.row === r);
    for (let c = 0; c < rowStations.length - 1; c++) {
      const s1 = rowStations[c];
      const s2 = rowStations[c + 1];
      const midX = (s1.pos[0] + s2.pos[0]) / 2;
      const pz = s1.pos[2];
      glassPartitions.push({
        start: [midX, 0, pz - 2.2],
        end: [midX, 0, pz + 2.2],
        length: 4.4,
      });
    }
  }

  // Compute Release Pipeline line points
  // Starts at Arrival Pad [0, 0.025, 19.0], passes through entrance of each station in order
  const pipelinePoints: Array<{
    pos: [number, number, number];
    domainId: string;
    color: string;
  }> = [];

  // Start at arrival pad
  const firstStation = stationDefs[0];
  pipelinePoints.push({
    pos: [0, 0.025, 19.0],
    domainId: firstStation.id,
    color: firstStation.palette.color,
  });

  // Intermediate node towards first station
  pipelinePoints.push({
    pos: [firstStation.pos[0] * 0.4, 0.025, 15.0],
    domainId: firstStation.id,
    color: firstStation.palette.color,
  });

  for (let i = 0; i < stationDefs.length; i++) {
    const st = stationDefs[i];
    const entZ = st.pos[2] + 2.4;
    const coreZ = st.pos[2] + 0.8;

    // Entrance point of station
    pipelinePoints.push({
      pos: [st.pos[0], 0.025, entZ],
      domainId: st.id,
      color: st.palette.color,
    });

    // Core point inside station
    pipelinePoints.push({
      pos: [st.pos[0], 0.025, coreZ],
      domainId: st.id,
      color: st.palette.color,
    });

    // If there is a next station, link to next station's entrance
    if (i < stationDefs.length - 1) {
      const nextSt = stationDefs[i + 1];
      const nextEntZ = nextSt.pos[2] + 2.4;

      // Exit back to corridor
      pipelinePoints.push({
        pos: [st.pos[0], 0.025, entZ],
        domainId: st.id,
        color: st.palette.color,
      });

      // Corridor midpoint
      const midCorridorX = (st.pos[0] + nextSt.pos[0]) / 2;
      const corridorZ = Math.max(entZ, nextEntZ) + 1.6;
      pipelinePoints.push({
        pos: [midCorridorX, 0.025, corridorZ],
        domainId: nextSt.id,
        color: nextSt.palette.color,
      });
    }
  }

  return {
    stations: stationDefs,
    pipelinePoints,
    hallBounds: {
      width: 56,
      depth: baseHallDepth,
      minX: -28,
      maxX: 28,
      minZ,
      maxZ,
    },
    glassPartitions,
  };
}
