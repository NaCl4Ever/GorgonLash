export interface Point {
  x: number;
  y: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  oneWay: boolean;
}

export interface Candy {
  id: string;
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Level {
  spawn: Point;
  platforms: Platform[];
  candies: Candy[];
  portal: Rect;
}

export interface GameInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpPressed: boolean;
  down: boolean;
  downPressed: boolean;
  restart: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  groundPlatformId: string | null;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dropThroughTimer: number;
  landSquashTimer: number;
}

export type GameStatus = 'playing' | 'won';

export interface GameState {
  player: PlayerState;
  collectedCandyIds: string[];
  status: GameStatus;
  time: number;
  winTimer: number;
  respawnCount: number;
  respawnFlashTimer: number;
}

export interface GameSnapshot {
  status: GameStatus;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    grounded: boolean;
  };
  collectedCandyIds: string[];
  candiesTotal: number;
  portalOpen: boolean;
  respawnCount: number;
  time: number;
  winTimer: number;
}

export interface GhostGameDebug {
  readonly activeThemeId: string;
  getSnapshot(): GameSnapshot;
}

declare global {
  interface Window {
    __ghostGame?: GhostGameDebug;
  }
}
