export type LevelId = 'level0' | 'level2' | 'level37';

export type EnvironmentAudioMode = 'lobby' | 'pipes' | 'pool';

export type CamcorderMode = 'vhs' | 'async';

export interface PlayerPose {
  x: number;
  z: number;
  yaw: number;
}

export type ArcadeGameId = 'snake' | 'pong' | 'breakout';

export type InteractTarget =
  | { kind: 'about' }
  | { kind: 'skills' }
  | { kind: 'certificates' }
  | { kind: 'exit' }
  | { kind: 'project'; projectId: number }
  | { kind: 'portal'; targetLevel: LevelId; labelKey: LevelId }
  | { kind: 'tape'; tapeId: string }
  | { kind: 'sreConsole' }
  | { kind: 'poolPedestal' }
  | { kind: 'breaker' }
  | { kind: 'arcade'; game: ArcadeGameId }
  | { kind: 'retroTv' }
  | { kind: 'loreWall' };

export interface MobileInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
}
