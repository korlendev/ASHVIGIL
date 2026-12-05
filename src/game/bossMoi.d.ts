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

export interface BossSpriteDrawOptions {
  t?: number;
  attack?: 0 | 1 | number;
  hit?: boolean;
}

export interface BossSpriteInstance {
  draw(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale?: number,
    opts?: BossSpriteDrawOptions
  ): void;
}

export interface BossSpriteDefinition {
  pal: Record<string, string>;
  ink: string;
  legRow: number;
  legs?: number;
  aura: string;
  rows: string[];
  fx?: (
    fill: (x: number, y: number, w: number, h: number, color: string, alpha?: number) => void,
    t: number,
    atk: number
  ) => void;
}

export const BOSS_SPRITES: Record<string, BossSpriteDefinition>;

export function buildSprite(def: BossSpriteDefinition): Record<string, HTMLCanvasElement>;

export function paintSprite(
  ctx: CanvasRenderingContext2D,
  frames: Record<string, HTMLCanvasElement>,
  cx: number,
  cy: number,
  scale: number,
  opts?: BossSpriteDrawOptions,
  def?: BossSpriteDefinition
): void;

export function createBossSprite(key: BossSpriteKey): BossSpriteInstance;
