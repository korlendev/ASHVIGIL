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
};

export interface BossBarInstance {
  update(dt: number, hp: number, maxHp: number): void;
  draw(ctx: CanvasRenderingContext2D, centerX: number, topY: number, scale?: number): void;
}

export function createBossBar(theme: BossTheme): BossBarInstance;
