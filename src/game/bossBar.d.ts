export const W: number;
export const H: number;

export interface BossTheme {
  name: [string, string];
  ink: string;
  text: string;
  hp: [string, string, string, string];
  spore: [string, string];
  eyes: Array<[number, number]>;
  eyeColor: [string, string];
  wing(): { px: Array<string | null>; mirror(): void };
  emblem(): { px: Array<string | null> };
}

export const BOSS_THEMES: {
  mocVuong: BossTheme;
  huyetGiap: BossTheme;
  nhatThuc: BossTheme;
  hacVuong: BossTheme;
  bangHau: BossTheme;
  viemMa: BossTheme;
  docHau: BossTheme;
  loiVuong: BossTheme;
};

export interface PixelSurface {
  px: Array<string | null>;
  mirror(): void;
}

export function layer(
  fn: (
    dot: (x: number, y: number, color: string | null) => void,
    rect: (x: number, y: number, w: number, h: number, color: string | null) => void,
    disc: (cx: number, cy: number, r: number, color: string | null) => void,
    g: PixelSurface
  ) => void
): PixelSurface;

export function compose(...layers: Array<PixelSurface | null | undefined>): PixelSurface;

export function polar(
  px: number,
  py: number,
  angle: number,
  len: number,
  w0: number,
  w1: number,
  c0: string,
  c1?: string,
  tip?: string
): PixelSurface;

export function orb(
  cx: number,
  cy: number,
  r: number,
  edge: string,
  mid: string,
  hi: string
): PixelSurface;

export interface BossBarInstance {
  update(dt: number, hp: number, maxHp: number): void;
  draw(ctx: CanvasRenderingContext2D, centerX: number, topY: number, scale?: number): void;
}

export function createBossBar(theme: BossTheme): BossBarInstance;
