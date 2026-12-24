import type { EnvironmentAudioMode, LevelId } from './types';

export const PLAYER_RADIUS = 0.42;
export const PILLAR_HALF_SIZE = 0.46;

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ProjectAnchor {
  projectId: number;
  x: number;
  z: number;
  yaw: number;
}

export interface PortalDef {
  id: string;
  targetLevel: LevelId;
  x: number;
  z: number;
  yaw: number;
  accentHex: string;
}

export interface TapeDef {
  id: string;
  x: number;
  z: number;
  yaw: number;
}

export interface ArcadeAnchor {
  game: 'snake' | 'pong' | 'breakout';
  title: string;
  subtitle: string;
  accentHex: string;
  x: number;
  z: number;
  yaw: number;
}

export interface LevelDefinition {
  id: LevelId;
  audioMode: EnvironmentAudioMode;
  tileSize: number;
  wallHeight: number;
  grid: readonly string[];
  cols: number;
  rows: number;
  spawn: { x: number; z: number; yaw: number };
  colliders: readonly BoxCollider[];
  portals: readonly PortalDef[];
  tapes: readonly TapeDef[];
  arcades: readonly ArcadeAnchor[];
  bgHex: string;
  fogHex: string;
  fogDensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
}

const L0_TILE = 3.2;
const L0_HEIGHT = 3.0;
export const LEVEL0_GRID: readonly string[] = [
  '###############',
  '#....#........#',
  '#....#..P..P..#',
  '#.............#',
  '#....#..P..P###',
  '###.##......#.#',
  '#...........#.#',
  '#....#........#',
  '#....#......#?#',
  '##.###......###',
  '#.......P..P..#',
  '#.............#',
  '###############',
];

export const SPAWN_POSE = {
  x: 1.75 * L0_TILE,
  z: 2.5 * L0_TILE,
  yaw: -Math.PI / 2,
};

export const LANDMARK_POSITIONS = {
  aboutDesk: {
    x: 3.35 * L0_TILE,
    z: 2.5 * L0_TILE,
    yaw: -Math.PI / 2,
  },
  skillsRack: {
    x: 1.14 * L0_TILE,
    z: 7.5 * L0_TILE,
    yaw: Math.PI / 2,
  },
  retroTv: {
    x: 1.36 * L0_TILE,
    z: 10.45 * L0_TILE,
    yaw: Math.PI / 2,
  },
  loreWall: {
    x: 4.3 * L0_TILE,
    z: 10.0 * L0_TILE + 0.08,
    yaw: 0,
  },
  certificatesBoard: {
    x: 3.0 * L0_TILE,
    z: 12 * L0_TILE - 0.08,
    yaw: Math.PI,
  },
  exitDoor: {
    x: 14 * L0_TILE - 0.07,
    z: 2.5 * L0_TILE,
    yaw: -Math.PI / 2,
  },
};

export const PROP_COLLIDERS: readonly BoxCollider[] = [
  {
    minX: LANDMARK_POSITIONS.aboutDesk.x - 0.5,
    maxX: LANDMARK_POSITIONS.aboutDesk.x + 0.5,
    minZ: LANDMARK_POSITIONS.aboutDesk.z - 0.9,
    maxZ: LANDMARK_POSITIONS.aboutDesk.z + 0.9,
  },
  {
    minX: LANDMARK_POSITIONS.skillsRack.x - 0.42,
    maxX: LANDMARK_POSITIONS.skillsRack.x + 0.42,
    minZ: LANDMARK_POSITIONS.skillsRack.z - 0.65,
    maxZ: LANDMARK_POSITIONS.skillsRack.z + 0.65,
  },
  {
    minX: 8.8 * L0_TILE - 0.48,
    maxX: 8.8 * L0_TILE + 0.48,
    minZ: 6.5 * L0_TILE - 0.48,
    maxZ: 6.5 * L0_TILE + 0.48,
  },
  {
    minX: LANDMARK_POSITIONS.retroTv.x - 0.36,
    maxX: LANDMARK_POSITIONS.retroTv.x + 0.36,
    minZ: LANDMARK_POSITIONS.retroTv.z - 0.44,
    maxZ: LANDMARK_POSITIONS.retroTv.z + 0.44,
  },
];

export const PROJECT_ANCHORS: readonly ProjectAnchor[] = [
  { projectId: 1, x: 6.6 * L0_TILE, z: L0_TILE + 0.07, yaw: 0 },
  { projectId: 2, x: 8.1 * L0_TILE, z: L0_TILE + 0.07, yaw: 0 },
  { projectId: 3, x: 9.6 * L0_TILE, z: L0_TILE + 0.07, yaw: 0 },
  { projectId: 4, x: 11.1 * L0_TILE, z: L0_TILE + 0.07, yaw: 0 },
  { projectId: 5, x: 6.3 * L0_TILE, z: 12 * L0_TILE - 0.07, yaw: Math.PI },
  { projectId: 6, x: 7.7 * L0_TILE, z: 12 * L0_TILE - 0.07, yaw: Math.PI },
  { projectId: 7, x: 9.1 * L0_TILE, z: 12 * L0_TILE - 0.07, yaw: Math.PI },
  { projectId: 8, x: 10.5 * L0_TILE, z: 12 * L0_TILE - 0.07, yaw: Math.PI },
  { projectId: 9, x: 11.9 * L0_TILE, z: 12 * L0_TILE - 0.07, yaw: Math.PI },
];

const L2_TILE = 3.0;
const L2_HEIGHT = 2.9;
const LEVEL2_GRID: readonly string[] = [
  '#################',
  '#...............#',
  '#.##.##.#.##.##.#',
  '#...............#',
  '#.##.##.#.##.##.#',
  '#...............#',
  '#################',
];

export const LEVEL2_LANDMARKS = {
  sreConsole: {
    x: 8.5 * L2_TILE,
    z: 3.0 * L2_TILE + 0.42,
    yaw: 0,
  },
  breakerPanel: {
    x: 11.5 * L2_TILE,
    z: 3.0 * L2_TILE + 0.42,
    yaw: 0,
  },
};

const L37_TILE = 3.2;
const L37_HEIGHT = 4.5;
export const L37_WALKWAY_HEIGHT = 0.34;
export const L37_BASIN_FLOOR_Y = -0.12;
export const L37_WATER_Y = 0.18;

const LEVEL37_GRID: readonly string[] = [
  '#############',
  '#...#...#...#',
  '#...#...#...#',
  '#..P.....P..#',
  '#...........#',
  '#..P.....P..#',
  '#...........#',
  '#..P.....P..#',
  '#...........#',
  '#..P.....P..#',
  '#...#...#...#',
  '#...#...#...#',
  '#############',
];

export const LEVEL37_LANDMARKS = {
  pedestal: {
    x: 6.5 * L37_TILE,
    z: 6.5 * L37_TILE,
    yaw: -Math.PI / 2,
  },
  poolRadio: {
    x: 6.5 * L37_TILE - 0.95,
    z: 6.5 * L37_TILE + 0.95,
    yaw: -Math.PI / 4,
  },
  exitDoor: {
    x: 12 * L37_TILE - 0.07,
    z: 6.5 * L37_TILE,
    yaw: -Math.PI / 2,
  },
};

export const LEVELS: Record<LevelId, LevelDefinition> = {
  level0: {
    id: 'level0',
    audioMode: 'lobby',
    tileSize: L0_TILE,
    wallHeight: L0_HEIGHT,
    grid: LEVEL0_GRID,
    cols: LEVEL0_GRID[0].length,
    rows: LEVEL0_GRID.length,
    spawn: SPAWN_POSE,
    colliders: PROP_COLLIDERS,
    portals: [
      {
        id: 'l0-to-l2',
        targetLevel: 'level2',
        x: 13.5 * L0_TILE,
        z: 9 * L0_TILE - 0.08,
        yaw: Math.PI,
        accentHex: '#FFB000',
      },
    ],
    tapes: [
      { id: 'tape-01', x: 11.6 * L0_TILE, z: 1.5 * L0_TILE, yaw: 0.5 },
      { id: 'tape-02', x: 1.5 * L0_TILE, z: 11.4 * L0_TILE, yaw: -0.4 },
    ],
    arcades: [
      {
        game: 'snake',
        title: 'SNAKE.EXE',
        subtitle: 'A-SYNC // ARCADE 01',
        accentHex: '#4AF626',
        x: 8.8 * L0_TILE,
        z: 6.5 * L0_TILE,
        yaw: -Math.PI / 2,
      },
    ],
    bgHex: '#201b0d',
    fogHex: '#231d0e',
    fogDensity: 0.068,
    hemiSkyHex: '#eedd9c',
    hemiGroundHex: '#3c3219',
    hemiIntensity: 0.38,
  },
  level2: {
    id: 'level2',
    audioMode: 'pipes',
    tileSize: L2_TILE,
    wallHeight: L2_HEIGHT,
    grid: LEVEL2_GRID,
    cols: LEVEL2_GRID[0].length,
    rows: LEVEL2_GRID.length,
    spawn: { x: 1.7 * L2_TILE, z: 3.5 * L2_TILE, yaw: -Math.PI / 2 },
    colliders: [
      {
        minX: LEVEL2_LANDMARKS.sreConsole.x - 0.55,
        maxX: LEVEL2_LANDMARKS.sreConsole.x + 0.55,
        minZ: LEVEL2_LANDMARKS.sreConsole.z - 0.35,
        maxZ: LEVEL2_LANDMARKS.sreConsole.z + 0.35,
      },
      {
        minX: 5.5 * L2_TILE - 0.45,
        maxX: 5.5 * L2_TILE + 0.45,
        minZ: 3.0 * L2_TILE,
        maxZ: 3.0 * L2_TILE + 0.85,
      },
      {
        minX: LEVEL2_LANDMARKS.breakerPanel.x - 0.45,
        maxX: LEVEL2_LANDMARKS.breakerPanel.x + 0.45,
        minZ: LEVEL2_LANDMARKS.breakerPanel.z - 0.35,
        maxZ: LEVEL2_LANDMARKS.breakerPanel.z + 0.35,
      },
    ],
    portals: [
      {
        id: 'l2-to-l0',
        targetLevel: 'level0',
        x: L2_TILE + 0.08,
        z: 3.5 * L2_TILE,
        yaw: Math.PI / 2,
        accentHex: '#D4B450',
      },
      {
        id: 'l2-to-l37',
        targetLevel: 'level37',
        x: 16 * L2_TILE - 0.08,
        z: 3.5 * L2_TILE,
        yaw: -Math.PI / 2,
        accentHex: '#3DF5C8',
      },
    ],
    tapes: [{ id: 'tape-03', x: 11.5 * L2_TILE, z: 1.45 * L2_TILE, yaw: 0.9 }],
    arcades: [
      {
        game: 'pong',
        title: 'KV31 PONG',
        subtitle: 'A-SYNC // ARCADE 02',
        accentHex: '#FFB000',
        x: 5.5 * L2_TILE,
        z: 3.0 * L2_TILE + 0.42,
        yaw: 0,
      },
    ],
    bgHex: '#101213',
    fogHex: '#131618',
    fogDensity: 0.075,
    hemiSkyHex: '#8d9699',
    hemiGroundHex: '#1e1f21',
    hemiIntensity: 0.32,
  },
  level37: {
    id: 'level37',
    audioMode: 'pool',
    tileSize: L37_TILE,
    wallHeight: L37_HEIGHT,
    grid: LEVEL37_GRID,
    cols: LEVEL37_GRID[0].length,
    rows: LEVEL37_GRID.length,
    spawn: { x: 2.0 * L37_TILE, z: 6.5 * L37_TILE, yaw: -Math.PI / 2 },
    colliders: [
      {
        minX: LEVEL37_LANDMARKS.pedestal.x - 0.45,
        maxX: LEVEL37_LANDMARKS.pedestal.x + 0.45,
        minZ: LEVEL37_LANDMARKS.pedestal.z - 0.45,
        maxZ: LEVEL37_LANDMARKS.pedestal.z + 0.45,
      },
      {
        minX: 6.5 * L37_TILE - 0.48,
        maxX: 6.5 * L37_TILE + 0.48,
        minZ: 1.5 * L37_TILE - 0.48,
        maxZ: 1.5 * L37_TILE + 0.48,
      },
    ],
    portals: [
      {
        id: 'l37-to-l0',
        targetLevel: 'level0',
        x: L37_TILE + 0.08,
        z: 6.5 * L37_TILE,
        yaw: Math.PI / 2,
        accentHex: '#D4B450',
      },
    ],
    tapes: [{ id: 'tape-04', x: 10.6 * L37_TILE, z: 1.5 * L37_TILE, yaw: -0.6 }],
    arcades: [
      {
        game: 'breakout',
        title: 'POOL BREAKOUT',
        subtitle: 'SUBLIMITY // ARCADE 03',
        accentHex: '#3DF5C8',
        x: 6.5 * L37_TILE,
        z: 1.5 * L37_TILE,
        yaw: 0,
      },
    ],
    bgHex: '#7fb5bf',
    fogHex: '#94cbd4',
    fogDensity: 0.032,
    hemiSkyHex: '#f0fcff',
    hemiGroundHex: '#4ea0ad',
    hemiIntensity: 0.92,
  },
};

export function getTileInLevel(level: LevelDefinition, col: number, row: number): string {
  if (row < 0 || row >= level.rows || col < 0 || col >= level.cols) return '#';
  return level.grid[row][col];
}

export function isTileWalkableInLevel(level: LevelDefinition, col: number, row: number): boolean {
  const tile = getTileInLevel(level, col, row);
  return tile !== '#' && tile !== 'P';
}

/**
 * Level 37 sunken pool basins occupy the four interior quadrants around the dry
 * cross-causeways and perimeter promenade. Returns the floor elevation and whether
 * the player's footsteps hit shallow water.
 */
export function getLevel37FloorInfo(x: number, z: number): { floorY: number; inWater: boolean } {
  const t = L37_TILE;
  const colF = x / t;
  const rowF = z / t;

  // NW staircase descending West from N-S dry bridge (x: 5.55*t -> 5.55*t - 1.14)
  if (z >= 4.15 * t && z <= 4.95 * t && x <= 5.55 * t && x >= 5.55 * t - 1.14) {
    const ratio = (5.55 * t - x) / 1.14;
    const floorY = L37_WALKWAY_HEIGHT + (L37_BASIN_FLOOR_Y - L37_WALKWAY_HEIGHT) * ratio;
    return { floorY, inWater: floorY < L37_WATER_Y - 0.04 };
  }

  // SE staircase descending East from N-S dry bridge (x: 7.45*t -> 7.45*t + 1.14)
  if (z >= 8.05 * t && z <= 8.85 * t && x >= 7.45 * t && x <= 7.45 * t + 1.14) {
    const ratio = (x - 7.45 * t) / 1.14;
    const floorY = L37_WALKWAY_HEIGHT + (L37_BASIN_FLOOR_Y - L37_WALKWAY_HEIGHT) * ratio;
    return { floorY, inWater: floorY < L37_WATER_Y - 0.04 };
  }

  const inInnerHall = colF > 3.58 && colF < 9.42 && rowF > 3.58 && rowF < 9.42;
  const onCrossCauseway =
    (colF >= 5.55 && colF <= 7.45) || (rowF >= 5.55 && rowF <= 7.45);

  if (inInnerHall && !onCrossCauseway) {
    return { floorY: L37_BASIN_FLOOR_Y, inWater: true };
  }
  return { floorY: L37_WALKWAY_HEIGHT, inWater: false };
}

export function isDeadEndInLevel(level: LevelDefinition, x: number, z: number): boolean {
  const col = Math.floor(x / level.tileSize);
  const row = Math.floor(z / level.tileSize);
  return getTileInLevel(level, col, row) === '?';
}

function pushCircleOutOfBox(
  x: number,
  z: number,
  radius: number,
  box: BoxCollider
): { x: number; z: number } {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: x + (dx / dist) * push,
      z: z + (dz / dist) * push,
    };
  }

  const leftPen = x - box.minX;
  const rightPen = box.maxX - x;
  const topPen = z - box.minZ;
  const bottomPen = box.maxZ - z;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) return { x: box.minX - radius, z };
  if (minPen === rightPen) return { x: box.maxX + radius, z };
  if (minPen === topPen) return { x, z: box.minZ - radius };
  return { x, z: box.maxZ + radius };
}

export function resolveLevelCollision(
  level: LevelDefinition,
  nextX: number,
  nextZ: number,
  radius: number = PLAYER_RADIUS
): { x: number; z: number } {
  const t = level.tileSize;
  let x = Math.max(t + radius, Math.min(nextX, (level.cols - 1) * t - radius));
  let z = Math.max(t + radius, Math.min(nextZ, (level.rows - 1) * t - radius));

  const minCol = Math.floor((x - radius) / t) - 1;
  const maxCol = Math.floor((x + radius) / t) + 1;
  const minRow = Math.floor((z - radius) / t) - 1;
  const maxRow = Math.floor((z + radius) / t) + 1;

  for (let pass = 0; pass < 2; pass++) {
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const tile = getTileInLevel(level, col, row);
        if (tile === '#') {
          const box: BoxCollider = {
            minX: col * t,
            maxX: (col + 1) * t,
            minZ: row * t,
            maxZ: (row + 1) * t,
          };
          const pushed = pushCircleOutOfBox(x, z, radius, box);
          x = pushed.x;
          z = pushed.z;
        } else if (tile === 'P') {
          const cx = (col + 0.5) * t;
          const cz = (row + 0.5) * t;
          const box: BoxCollider = {
            minX: cx - PILLAR_HALF_SIZE,
            maxX: cx + PILLAR_HALF_SIZE,
            minZ: cz - PILLAR_HALF_SIZE,
            maxZ: cz + PILLAR_HALF_SIZE,
          };
          const pushed = pushCircleOutOfBox(x, z, radius, box);
          x = pushed.x;
          z = pushed.z;
        }
      }
    }

    for (const propBox of level.colliders) {
      const pushed = pushCircleOutOfBox(x, z, radius, propBox);
      x = pushed.x;
      z = pushed.z;
    }
  }

  return { x, z };
}
