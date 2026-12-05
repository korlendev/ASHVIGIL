export type BossSkillKey =
  | 'mocVuong'
  | 'huyetGiap'
  | 'nhatThuc'
  | 'hacVuong'
  | 'bangHau'
  | 'viemMa'
  | 'docHau'
  | 'loiVuong';

export interface BossHitboxSpec {
  ox: number;
  oy: number;
  rx: number;
  ry: number;
}

export interface BossConfigEntry {
  scale: number;
  hit: BossHitboxSpec;
  cooldown: number;
  damage: number;
}

export const BOSS_CONFIG: Record<BossSkillKey, BossConfigEntry>;

export interface BossStateProxy {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface PlayerTargetProxy {
  x: number;
  y: number;
  r: number;
}

export interface BossSkillUpdateResult {
  damage: number;
  slow: number;
  slowFactor: number;
  summon: Array<{ type: string; x: number; y: number }>;
  attack: 0 | 1;
  busy: boolean;
  rage: boolean;
}

export interface BossSkillInstance {
  update(dt: number, boss: BossStateProxy, player: PlayerTargetProxy): BossSkillUpdateResult;
  drawGround(g: CanvasRenderingContext2D, camX?: number, camY?: number): void;
  drawTop(g: CanvasRenderingContext2D, camX?: number, camY?: number): void;
  reset(): void;
}

export function hitsBoss(
  key: BossSkillKey,
  boss: { x: number; y: number },
  x: number,
  y: number,
  r?: number
): boolean;

export function createBossSkill(key: BossSkillKey): BossSkillInstance;
