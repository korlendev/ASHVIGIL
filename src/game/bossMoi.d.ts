export const SW: number;
export const SH: number;

export type BossSpriteKey =
  | 'mocVuong'
  | 'huyetGiap'
  | 'nhatThuc'
  | 'hacVuong'
  | 'bangHau'
  | 'viemMa'
  | 'docHau'
  | 'loiVuong';

export type BossAnimState = 'idle' | 'walk' | 'run' | 'melee';

export interface BossSpriteDrawOptions {
  t?: number;
  attack?: 0 | 1 | number;
  hit?: boolean;
  anim?: BossAnimState;
  phase?: number;
  facing?: 1 | -1;
  aimAngle?: number;
}

export interface BossSpriteBuildOptions {
  torsoX?: number;
  torsoY?: number;
  liftLeft?: number;
  liftRight?: number;
}

export interface BossSpriteInstance {
  draw(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale?: number,
    opts?: BossSpriteDrawOptions,
    anim?: BossAnimState,
    phase?: number
  ): void;
}

export interface BossSpriteDefinition {
  pal: Record<string, string>;
  ink: string;
  legRow: number;
  legs?: (
    line: (a: [number, number], b: [number, number], color: string) => void,
    t: number,
    atk: number
  ) => void;
  aura: string;
  rows: string[];
  fx: (
    fill: (x: number, y: number, w: number, h: number, color: string, alpha?: number) => void,
    t: number,
    atk: number
  ) => void;
}

export const BOSS_SPRITES: Record<string, BossSpriteDefinition>;

export function buildSprite(
  def: BossSpriteDefinition,
  step?: number,
  opts?: BossSpriteBuildOptions | null
): Array<string | null>;

export function resolveBossPose(
  anim: BossAnimState | undefined,
  phase: number | undefined,
  facing: number | undefined,
  t: number,
  atk: number
): {
  pose: string;
  torsoX: number;
  torsoY: number;
  liftLeft: number;
  liftRight: number;
  legScale: number;
  dir: 1 | -1;
  slashAlpha: number;
  slashK?: number;
  dustFrame: number;
};

export function paintSprite(
  fill: (x: number, y: number, w: number, h: number, color: string, alpha?: number) => void,
  def: BossSpriteDefinition,
  opts: BossSpriteDrawOptions,
  drawBody: (poseOrStep: string | number, hit: boolean) => void,
  anim?: BossAnimState,
  phase?: number
): void;

export function createBossSprite(key: BossSpriteKey): BossSpriteInstance;
