import { LEVELS, isDeadEndInLevel, resolveLevelCollision } from './levels';

export {
  LANDMARK_POSITIONS,
  LEVEL0_GRID,
  PILLAR_HALF_SIZE,
  PLAYER_RADIUS,
  PROJECT_ANCHORS,
  PROP_COLLIDERS,
  SPAWN_POSE,
} from './levels';

export const TILE_SIZE = LEVELS.level0.tileSize;
export const WALL_HEIGHT = LEVELS.level0.wallHeight;
export const GRID_COLS = LEVELS.level0.cols;
export const GRID_ROWS = LEVELS.level0.rows;

export function isDeadEndZone(x: number, z: number): boolean {
  return isDeadEndInLevel(LEVELS.level0, x, z);
}

export function resolveGridCollision(nextX: number, nextZ: number, radius?: number) {
  return resolveLevelCollision(LEVELS.level0, nextX, nextZ, radius);
}
