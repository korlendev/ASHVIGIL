import {
  ALL_BOSS_ORDER,
  ALL_META_UPGRADE_IDS,
  ALL_SIGIL_IDS,
  BONFIRE_LIFETIME_SEC,
  BONFIRE_STAND_SEC,
  BONUS_UPGRADE_OPTIONS,
  CAMPAIGN_STAGE_ORDER,
  DIFFICULTY_CONFIGS,
  FLAME_MAX,
  FLAME_MIN,
  FLAME_START,
  HEROES,
  MAP_CONFIGS,
  MAX_META_RANK,
  MAX_PASSIVE_LEVEL,
  MAX_SIGILS,
  MAX_STAMINA,
  MAX_WEAPON_LEVEL,
  PASSIVE_COLORS,
  WEAPON_BRANCH_TABLE,
  WEAPON_COLORS,
  computeHeroMaxHp,
  createDefaultMetaUpgrades,
  createZeroPassives,
  generateSigilChoices,
  getPendingWeaponBranchWeapon,
  isBossKind,
  xpRequiredForLevel,
} from './rules';
import {
  HERO_SKILL_SLOTS,
  SKILL_UNLOCK_MILESTONES,
  ULTIMATE_KILL_CDR_CYCLE_CAP,
  getSkillCooldownForRank,
  isHeroSkillEnabled,
  resolveSlotRankForLevel,
} from './heroSkills';
import type {
  BonusUpgradeId,
  DifficultyId,
  EnemyKind,
  GameMode,
  GameState,
  HeroId,
  HeroSkillSlot,
  MapId,
  MetaUpgradeId,
  MetaUpgrades,
  PassiveId,
  PassiveLevels,
  RegularEnemyKind,
  SigilId,
  StageClearSummary,
  UpgradeOption,
  WeaponBranchChoice,
  WeaponBranches,
  WeaponId,
  WeaponState,
} from './types';

export const RUN_SAVE_VERSION = 1;
export const RUN_SAVE_KEY = 'ashvigil_run_save_v1';
export const RUN_SAVE_PREV_KEY = 'ashvigil_run_save_v1_prev';
export const RUN_SAVE_TMP_KEY = 'ashvigil_run_save_v1_tmp';

export const MAX_SAVED_ENEMIES = 400;
export const MAX_SAVED_PICKUPS = 600;
export const MAX_SAVED_MINES = 64;
export const MAX_SAVED_LANDMARKS = 64;
export const MAX_SAVED_TRAPS = 64;
export const MAX_SAVED_CAMPAIGN_QUEUE = 8;
export const MAX_SAVED_DRAFT_OPTIONS = 8;

const MIN_SAVE_ELAPSED_SECONDS = 5;
const MAX_COORD_ABS = 100000;
const MAX_LEVEL = 200;

/*
 * Ephemeral effects intentionally omitted from RunSnapshot (lost on resume):
 * - projectiles, particles, damageTexts, lightningArcs, novaRings, flailSwings, dashGhosts
 * - skillArrows, skillSlashArcs, thunderStepAfterimages, stormfallQueue, consecratedZones,
 *   bastionWaveQueues, rootTraps, wildHuntQueue, magmaArmorAura, hellfireQueue,
 *   soulRendPending, reaperUltQueue, skillCastAnimTimer, skillAimPreview
 * - camera trauma (screen shake)
 */

export type RunSaveState =
  | 'playing'
  | 'levelup'
  | 'weapon_branch'
  | 'sigil_select'
  | 'bonfire_choice'
  | 'stage_clear';
export type SavedEnemyAiState = 'seek' | 'windup' | 'dash' | 'recover';
export type SavedPickupKind =
  | 'xp_green'
  | 'xp_cyan'
  | 'xp_gold'
  | 'heart'
  | 'magnet'
  | 'coin'
  | 'chest';
export type SavedTrapPhase = 'idle' | 'telegraph' | 'erupt';

// Derived from canonical constant objects/arrays in ./rules and ./heroSkills
export const VALID_HERO_IDS: readonly HeroId[] = Object.keys(HEROES) as HeroId[];
export const VALID_MAP_IDS: readonly MapId[] = Object.keys(MAP_CONFIGS) as MapId[];
export const VALID_DIFFICULTY_IDS: readonly DifficultyId[] = Object.keys(
  DIFFICULTY_CONFIGS
) as DifficultyId[];
export const VALID_WEAPON_IDS: readonly WeaponId[] = Object.keys(WEAPON_COLORS) as WeaponId[];
export const VALID_PASSIVE_IDS: readonly PassiveId[] = Object.keys(PASSIVE_COLORS) as PassiveId[];
export const VALID_META_UPGRADE_IDS: readonly MetaUpgradeId[] = ALL_META_UPGRADE_IDS;
export const VALID_HERO_SKILL_SLOTS: readonly HeroSkillSlot[] = HERO_SKILL_SLOTS;

// Nguồn: RegularEnemyKind trong src/game/types.ts (pure union type, chưa có mảng hằng runtime)
const REGULAR_ENEMY_KIND_MAP: Record<RegularEnemyKind, true> = {
  slime: true,
  wasp: true,
  cultist: true,
  golem: true,
  bomber: true,
  shieldman: true,
  leech: true,
  mender: true,
  bat: true,
  wraith: true,
  skeleton: true,
  spider: true,
};
export const VALID_REGULAR_ENEMY_KINDS: readonly RegularEnemyKind[] = Object.keys(
  REGULAR_ENEMY_KIND_MAP
) as RegularEnemyKind[];
export const VALID_ENEMY_KINDS: readonly EnemyKind[] = [
  ...VALID_REGULAR_ENEMY_KINDS,
  ...ALL_BOSS_ORDER,
];

// Nguồn: GameMode trong src/game/types.ts
const GAME_MODE_MAP: Record<GameMode, true> = {
  standard: true,
  campaign: true,
  endless: true,
};
export const VALID_GAME_MODES: readonly GameMode[] = Object.keys(GAME_MODE_MAP) as GameMode[];

// Nguồn: GameState trong src/game/types.ts ('paused' lưu thành 'playing')
const RUN_SAVE_STATE_MAP: Record<RunSaveState, true> = {
  playing: true,
  levelup: true,
  weapon_branch: true,
  sigil_select: true,
  bonfire_choice: true,
  stage_clear: true,
};
export const VALID_RUN_SAVE_STATES: readonly RunSaveState[] = Object.keys(
  RUN_SAVE_STATE_MAP
) as RunSaveState[];

// Nguồn: EnemyEntity['aiState'] trong src/game/engine.ts
const ENEMY_AI_STATE_MAP: Record<SavedEnemyAiState, true> = {
  seek: true,
  windup: true,
  dash: true,
  recover: true,
};
export const VALID_ENEMY_AI_STATES: readonly SavedEnemyAiState[] = Object.keys(
  ENEMY_AI_STATE_MAP
) as SavedEnemyAiState[];

// Nguồn: PickupEntity['kind'] trong src/game/engine.ts
const PICKUP_KIND_MAP: Record<SavedPickupKind, true> = {
  xp_green: true,
  xp_cyan: true,
  xp_gold: true,
  heart: true,
  magnet: true,
  coin: true,
  chest: true,
};
export const VALID_PICKUP_KINDS: readonly SavedPickupKind[] = Object.keys(
  PICKUP_KIND_MAP
) as SavedPickupKind[];

// Nguồn: FloorTrap['phase'] trong src/game/engine.ts
const TRAP_PHASE_MAP: Record<SavedTrapPhase, true> = {
  idle: true,
  telegraph: true,
  erupt: true,
};
export const VALID_TRAP_PHASES: readonly SavedTrapPhase[] = Object.keys(
  TRAP_PHASE_MAP
) as SavedTrapPhase[];

// Nguồn: UpgradeOption['kind'] trong src/game/types.ts
const UPGRADE_OPTION_KIND_MAP: Record<UpgradeOption['kind'], true> = {
  weapon: true,
  passive: true,
  evolution: true,
  bonus: true,
};
export const VALID_UPGRADE_OPTION_KINDS: readonly UpgradeOption['kind'][] = Object.keys(
  UPGRADE_OPTION_KIND_MAP
) as UpgradeOption['kind'][];

export const VALID_BONUS_UPGRADE_IDS: readonly BonusUpgradeId[] = BONUS_UPGRADE_OPTIONS.map(
  (o) => o.targetId as BonusUpgradeId
);

const HERO_ID_SET = new Set<string>(VALID_HERO_IDS);
const MAP_ID_SET = new Set<string>(VALID_MAP_IDS);
const DIFFICULTY_ID_SET = new Set<string>(VALID_DIFFICULTY_IDS);
const WEAPON_ID_SET = new Set<string>(VALID_WEAPON_IDS);
const PASSIVE_ID_SET = new Set<string>(VALID_PASSIVE_IDS);
const BONUS_ID_SET = new Set<string>(VALID_BONUS_UPGRADE_IDS);
const ENEMY_KIND_SET = new Set<string>(VALID_ENEMY_KINDS);
const GAME_MODE_SET = new Set<string>(VALID_GAME_MODES);
const SAVE_STATE_SET = new Set<string>(VALID_RUN_SAVE_STATES);
const ENEMY_AI_SET = new Set<string>(VALID_ENEMY_AI_STATES);
const PICKUP_KIND_SET = new Set<string>(VALID_PICKUP_KINDS);
const TRAP_PHASE_SET = new Set<string>(VALID_TRAP_PHASES);
const UPGRADE_KIND_SET = new Set<string>(VALID_UPGRADE_OPTION_KINDS);
const SIGIL_ID_SET = new Set<string>(ALL_SIGIL_IDS);

export interface SavedHeroSkillSlot {
  rank: number;
  cooldownLeft: number;
  cooldownTotal: number;
}

export interface SavedHeroSkills {
  heroId: HeroId;
  enabled: boolean;
  ultiKillCdrAccum: number;
  slots: Record<HeroSkillSlot, SavedHeroSkillSlot>;
}

export interface SavedEnemy {
  id: number;
  kind: EnemyKind;
  isElite: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  frostTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  knockVx: number;
  knockVy: number;
  aiState: SavedEnemyAiState;
  aiTimer: number;
  aimX: number;
  aimY: number;
  skillDamageMult?: number;
  bossAttack?: 0 | 1;
  shockMarkTimer: number;
  judgeMarkTimer: number;
  rootMarkTimer: number;
  bloodMarkTimer: number;
  bloodMarkRank: number;
  bloodMarkTickTimer: number;
  pullTimer: number;
  pullTargetX: number;
  pullTargetY: number;
  skillSlowTimer: number;
  skillSlowFactor: number;
}

export interface SavedPickup {
  kind: SavedPickupKind;
  x: number;
  y: number;
  value: number;
  magnetized: boolean;
  isBossChest?: boolean;
}

export interface SavedBonfire {
  x: number;
  y: number;
  remainingLife: number;
  standTimer: number;
}

export interface SavedMine {
  x: number;
  y: number;
  radius: number;
  damage: number;
  evolved: boolean;
  life: number;
  armTimer: number;
}

export interface SavedLandmarkState {
  timer: number;
  phase: number;
  activeFlash: number;
}

export interface SavedTrapState {
  phase: SavedTrapPhase;
  timer: number;
  hitThisEruption: boolean;
}

export interface RunSnapshot {
  version: number;
  savedAt: number;
  state: RunSaveState;

  heroId: HeroId;
  mapId: MapId;
  mode: GameMode;
  difficulty: DifficultyId;
  campaignStage: number;
  campaignQueue: MapId[];
  stageTransitionTimer: number;
  stageTransitionLabel: string;

  px: number;
  py: number;
  camX: number;
  camY: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  stamina: number;
  sprintExhausted: boolean;
  dashCooldownTimer: number;
  invulnTimer: number;
  playerSlowTimer: number;
  playerSlowFactor: number;
  playerDmgReduceTimer: number;
  playerDmgReduceFactor: number;
  playerShield: number;
  playerShieldTimer: number;
  regenAccum: number;
  fangKillCounter: number;
  skillDamageDealt: number;
  flame: number;
  flameExact?: number;
  runProgressFloor?: number;

  level: number;
  xp: number;
  xpToNext: number;
  elapsedSeconds: number;
  totalElapsedSeconds: number;
  kills: number;
  score: number;
  goldEarned: number;
  bankedRunGold: number;
  gemCombo: number;
  gemComboTimer: number;
  killStreak: number;
  killStreakTimer: number;
  bladeAngle: number;
  bladeTickTimer: number;
  lampAngle: number;
  lampTickTimer: number;

  heroSkills: SavedHeroSkills;

  weapons: WeaponState[];
  passives: PassiveLevels;
  metaUpgrades: MetaUpgrades;
  weaponBranches?: WeaponBranches;
  bonusDamagePct?: number;
  sigils?: SigilId[];
  pendingSigilOptions?: SigilId[];
  bloodSacrificeCount?: number;
  fieldBonfire?: SavedBonfire | null;
  bonfireSpawnIndex?: number;
  vigilStandTimer?: number;
  vigilCooldown?: number;
  usedFlameActionThisRun?: boolean;
  blazingStreakSec?: number;

  spawnTimer: number;
  eliteTimer: number;
  relicSpawnTimer: number;
  chestCooldownTimer: number;
  miniBoss1Spawned: boolean;
  miniBoss2Spawned: boolean;
  overlordSpawned: boolean;
  bossSpawned: boolean;
  stageFinalBossSpawned: boolean;
  bossDefeated: boolean;
  campaignBossIndex: number;
  endlessBossCycle: number;
  nextEndlessBossAt: number;
  nextEnemyId: number;

  enemies: SavedEnemy[];
  pickups: SavedPickup[];
  mines: SavedMine[];
  landmarks: SavedLandmarkState[];
  traps: SavedTrapState[];

  pendingDraft?: UpgradeOption[];
  pendingBranchWeaponId?: WeaponId;
  stageClearSummary?: StageClearSummary;
  goldAlreadyBanked?: boolean;
}

export interface RunSaveSummary {
  heroId: HeroId;
  mapId: MapId;
  mode: GameMode;
  difficulty: DifficultyId;
  campaignStage: number;
  level: number;
  elapsedSeconds: number;
  savedAt: number;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function clampFinite(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number') return fallback;
  if (Number.isNaN(val)) return fallback;
  if (!Number.isFinite(val)) {
    return val > 0 ? max : min;
  }
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const num = clampFinite(val, min, max, fallback);
  const rounded = Math.round(num);
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (Number.isInteger(n)) return n === 0 ? 0 : n;
  const r = Math.round(n * 100) / 100;
  return r === 0 ? 0 : r;
}

function roundObjectNumbers<T>(value: T): T {
  if (typeof value === 'number') {
    return round2(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => roundObjectNumbers(item)) as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = roundObjectNumbers(v);
      }
    }
    return out as T;
  }
  return value;
}

function hasNonFiniteNumber(value: unknown, seen = new Set<unknown>()): boolean {
  if (typeof value === 'number') {
    return !Number.isFinite(value);
  }
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (hasNonFiniteNumber(value[i], seen)) return true;
    }
    return false;
  }
  for (const val of Object.values(value)) {
    if (hasNonFiniteNumber(val, seen)) return true;
  }
  return false;
}

function sanitizeUpgradeOption(raw: unknown): UpgradeOption | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.kind !== 'string' || !UPGRADE_KIND_SET.has(raw.kind)) return null;
  const kind = raw.kind as UpgradeOption['kind'];
  if (typeof raw.targetId !== 'string') return null;

  if (kind === 'passive') {
    if (!PASSIVE_ID_SET.has(raw.targetId)) return null;
  } else if (kind === 'bonus') {
    if (!BONUS_ID_SET.has(raw.targetId)) return null;
  } else {
    if (!WEAPON_ID_SET.has(raw.targetId)) return null;
  }

  const targetId = raw.targetId as WeaponId | PassiveId | BonusUpgradeId;
  const nextLevel = clampInt(raw.nextLevel, 1, 99, 1);
  const isNew = Boolean(raw.isNew);
  const defaultColor =
    kind === 'evolution'
      ? '#f2cf7e'
      : kind === 'passive'
        ? PASSIVE_COLORS[targetId as PassiveId]
        : kind === 'bonus'
          ? (BONUS_UPGRADE_OPTIONS.find((b) => b.targetId === targetId)?.accentColor ?? '#facc15')
          : WEAPON_COLORS[targetId as WeaponId];
  const accentColor =
    typeof raw.accentColor === 'string' && raw.accentColor.length > 0
      ? raw.accentColor.slice(0, 32)
      : defaultColor;
  const id =
    typeof raw.id === 'string' && raw.id.length > 0
      ? raw.id.slice(0, 64)
      : `${kind === 'evolution' ? 'evolve' : kind}:${targetId}`;

  const out: UpgradeOption = {
    id,
    kind,
    targetId,
    nextLevel,
    isNew,
    accentColor,
  };
  if (typeof raw.pairedPassive === 'string' && PASSIVE_ID_SET.has(raw.pairedPassive)) {
    out.pairedPassive = raw.pairedPassive as PassiveId;
  }
  return out;
}

function sanitizeDraftOptions(raw: unknown): UpgradeOption[] {
  if (!Array.isArray(raw)) return [];
  const out: UpgradeOption[] = [];
  for (let i = 0; i < raw.length && out.length < MAX_SAVED_DRAFT_OPTIONS; i++) {
    const opt = sanitizeUpgradeOption(raw[i]);
    if (opt) out.push(opt);
  }
  return out;
}

function sanitizeStageClearSummary(
  raw: unknown,
  fallbackMapId: MapId,
  fallbackDifficulty: DifficultyId,
  fallbackStage: number
): StageClearSummary | undefined {
  if (!isPlainObject(raw)) return undefined;
  const clearedMapId: MapId =
    typeof raw.clearedMapId === 'string' && MAP_ID_SET.has(raw.clearedMapId)
      ? (raw.clearedMapId as MapId)
      : fallbackMapId;
  const nextMapId: MapId =
    typeof raw.nextMapId === 'string' && MAP_ID_SET.has(raw.nextMapId)
      ? (raw.nextMapId as MapId)
      : CAMPAIGN_STAGE_ORDER[fallbackStage % CAMPAIGN_STAGE_ORDER.length];
  const difficulty: DifficultyId =
    typeof raw.difficulty === 'string' && DIFFICULTY_ID_SET.has(raw.difficulty)
      ? (raw.difficulty as DifficultyId)
      : fallbackDifficulty;

  return {
    clearedStage: clampInt(raw.clearedStage, 1, 99, fallbackStage),
    maxStages: clampInt(raw.maxStages, 1, 99, CAMPAIGN_STAGE_ORDER.length),
    clearedMapId,
    nextMapId,
    elapsedSeconds: clampInt(raw.elapsedSeconds, 0, 1e7, 0),
    kills: clampInt(raw.kills, 0, 1e9, 0),
    score: clampInt(raw.score, 0, 1e12, 0),
    stageGoldBonus: clampInt(raw.stageGoldBonus, 0, 1e9, 0),
    totalGold: clampInt(raw.totalGold, 0, 1e12, 0),
    difficulty,
    draftOptions: sanitizeDraftOptions(raw.draftOptions),
  };
}

export function trimEnemiesForSave(
  enemies: SavedEnemy[],
  px: number,
  py: number,
  maxEnemies = MAX_SAVED_ENEMIES
): SavedEnemy[] {
  if (enemies.length <= maxEnemies) return enemies;
  const safePx = Number.isFinite(px) ? px : 0;
  const safePy = Number.isFinite(py) ? py : 0;

  return [...enemies]
    .sort((a, b) => {
      const aBoss = isBossKind(a.kind) ? 0 : 1;
      const bBoss = isBossKind(b.kind) ? 0 : 1;
      if (aBoss !== bBoss) return aBoss - bBoss;

      const aElite = a.isElite ? 0 : 1;
      const bElite = b.isElite ? 0 : 1;
      if (aElite !== bElite) return aElite - bElite;

      const aDistSq = (a.x - safePx) ** 2 + (a.y - safePy) ** 2;
      const bDistSq = (b.x - safePx) ** 2 + (b.y - safePy) ** 2;
      return aDistSq - bDistSq;
    })
    .slice(0, maxEnemies);
}

function sanitizeEnemy(raw: unknown): SavedEnemy | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.kind !== 'string' || !ENEMY_KIND_SET.has(raw.kind)) return null;
  if (typeof raw.x !== 'number' || !Number.isFinite(raw.x)) return null;
  if (typeof raw.y !== 'number' || !Number.isFinite(raw.y)) return null;
  if (typeof raw.hp !== 'number' || Number.isNaN(raw.hp)) return null;

  const kind = raw.kind as EnemyKind;
  const rawMaxHp = clampFinite(raw.maxHp, 1, 1e9, Math.max(1, clampFinite(raw.hp, 1, 1e9, 30)));
  const maxHp = Math.max(1, rawMaxHp);
  const hp = clampFinite(raw.hp, 0, maxHp, maxHp);
  if (hp <= 0) return null;

  const maxShield = clampFinite(raw.maxShield, 0, 1e9, 0);
  const shield = clampFinite(raw.shield, 0, maxShield, 0);
  const aiState: SavedEnemyAiState =
    typeof raw.aiState === 'string' && ENEMY_AI_SET.has(raw.aiState)
      ? (raw.aiState as SavedEnemyAiState)
      : 'seek';

  const enemy: SavedEnemy = {
    id: clampInt(raw.id, 1, 1e9, 1),
    kind,
    isElite: Boolean(raw.isElite),
    x: clampFinite(raw.x, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    y: clampFinite(raw.y, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    vx: clampFinite(raw.vx, -10000, 10000, 0),
    vy: clampFinite(raw.vy, -10000, 10000, 0),
    hp,
    maxHp,
    shield,
    maxShield,
    frostTimer: clampFinite(raw.frostTimer, 0, 600, 0),
    burnTimer: clampFinite(raw.burnTimer, 0, 600, 0),
    burnTickTimer: clampFinite(raw.burnTickTimer, 0, 60, 0),
    knockVx: clampFinite(raw.knockVx, -10000, 10000, 0),
    knockVy: clampFinite(raw.knockVy, -10000, 10000, 0),
    aiState,
    aiTimer: clampFinite(raw.aiTimer, 0, 600, 0),
    aimX: clampFinite(raw.aimX, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    aimY: clampFinite(raw.aimY, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    shockMarkTimer: clampFinite(raw.shockMarkTimer, 0, 600, 0),
    judgeMarkTimer: clampFinite(raw.judgeMarkTimer, 0, 600, 0),
    rootMarkTimer: clampFinite(raw.rootMarkTimer, 0, 600, 0),
    bloodMarkTimer: clampFinite(raw.bloodMarkTimer, 0, 600, 0),
    bloodMarkRank: clampInt(raw.bloodMarkRank, 0, 10, 0),
    bloodMarkTickTimer: clampFinite(raw.bloodMarkTickTimer, 0, 60, 0),
    pullTimer: clampFinite(raw.pullTimer, 0, 60, 0),
    pullTargetX: clampFinite(raw.pullTargetX, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    pullTargetY: clampFinite(raw.pullTargetY, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    skillSlowTimer: clampFinite(raw.skillSlowTimer, 0, 600, 0),
    skillSlowFactor: clampFinite(raw.skillSlowFactor, 0.1, 1, 1),
  };

  if (typeof raw.skillDamageMult === 'number' && Number.isFinite(raw.skillDamageMult)) {
    enemy.skillDamageMult = clampFinite(raw.skillDamageMult, 0.05, 100, 1);
  }
  if (raw.bossAttack === 0 || raw.bossAttack === 1) {
    enemy.bossAttack = raw.bossAttack;
  }

  return enemy;
}

function sanitizePickup(raw: unknown): SavedPickup | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.kind !== 'string' || !PICKUP_KIND_SET.has(raw.kind)) return null;
  if (typeof raw.x !== 'number' || !Number.isFinite(raw.x)) return null;
  if (typeof raw.y !== 'number' || !Number.isFinite(raw.y)) return null;
  const out: SavedPickup = {
    kind: raw.kind as SavedPickupKind,
    x: clampFinite(raw.x, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    y: clampFinite(raw.y, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    value: clampFinite(raw.value, 0, 1e6, 1),
    magnetized: Boolean(raw.magnetized),
  };
  if (out.kind === 'chest' && raw.isBossChest === true) {
    out.isBossChest = true;
  }
  return out;
}

function sanitizeSigilsList(raw: unknown, maxLen: number): SigilId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<SigilId>();
  const out: SigilId[] = [];
  for (let i = 0; i < raw.length && out.length < maxLen; i++) {
    const val = raw[i];
    if (typeof val === 'string' && SIGIL_ID_SET.has(val) && !seen.has(val as SigilId)) {
      seen.add(val as SigilId);
      out.push(val as SigilId);
    }
  }
  return out;
}

function sanitizeBonfire(raw: unknown): SavedBonfire | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.x !== 'number' || !Number.isFinite(raw.x)) return null;
  if (typeof raw.y !== 'number' || !Number.isFinite(raw.y)) return null;
  const remainingLife = clampFinite(raw.remainingLife, 0, BONFIRE_LIFETIME_SEC * 4, BONFIRE_LIFETIME_SEC);
  if (remainingLife <= 0) return null;
  return {
    x: clampFinite(raw.x, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    y: clampFinite(raw.y, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    remainingLife,
    standTimer: clampFinite(raw.standTimer, 0, BONFIRE_STAND_SEC, 0),
  };
}

function sanitizeMine(raw: unknown): SavedMine | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.x !== 'number' || !Number.isFinite(raw.x)) return null;
  if (typeof raw.y !== 'number' || !Number.isFinite(raw.y)) return null;
  return {
    x: clampFinite(raw.x, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    y: clampFinite(raw.y, -MAX_COORD_ABS, MAX_COORD_ABS, 0),
    radius: clampFinite(raw.radius, 1, 2000, 92),
    damage: clampFinite(raw.damage, 0, 1e7, 0),
    evolved: Boolean(raw.evolved),
    life: clampFinite(raw.life, 0, 300, 0),
    armTimer: clampFinite(raw.armTimer, 0, 60, 0),
  };
}

function sanitizeLandmark(raw: unknown): SavedLandmarkState | null {
  if (!isPlainObject(raw)) return null;
  return {
    timer: clampFinite(raw.timer, 0, 3600, 0),
    phase: clampFinite(raw.phase, -1000, 1000, 0),
    activeFlash: clampFinite(raw.activeFlash, 0, 60, 0),
  };
}

function sanitizeTrap(raw: unknown): SavedTrapState | null {
  if (!isPlainObject(raw)) return null;
  const phase: SavedTrapPhase =
    typeof raw.phase === 'string' && TRAP_PHASE_SET.has(raw.phase)
      ? (raw.phase as SavedTrapPhase)
      : 'idle';
  return {
    phase,
    timer: clampFinite(raw.timer, 0, 3600, 0),
    hitThisEruption: Boolean(raw.hitThisEruption),
  };
}

function sanitizeWeapons(raw: unknown): WeaponState[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<WeaponId>();
  const out: WeaponState[] = [];
  for (let i = 0; i < raw.length && out.length < VALID_WEAPON_IDS.length; i++) {
    const item = raw[i];
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || !WEAPON_ID_SET.has(item.id)) continue;
    const id = item.id as WeaponId;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      level: clampInt(item.level, 1, MAX_WEAPON_LEVEL, 1),
      evolved: Boolean(item.evolved),
      cooldownTimer: clampFinite(item.cooldownTimer, 0, 60, 0),
      damageDealt: clampFinite(item.damageDealt, 0, 1e12, 0),
    });
  }
  return out;
}

function sanitizePassives(raw: unknown): PassiveLevels {
  const out = createZeroPassives();
  if (!isPlainObject(raw)) return out;
  for (const id of VALID_PASSIVE_IDS) {
    out[id] = clampInt(raw[id], 0, MAX_PASSIVE_LEVEL, 0);
  }
  return out;
}

function sanitizeMetaUpgrades(raw: unknown): MetaUpgrades {
  const out = createDefaultMetaUpgrades();
  if (!isPlainObject(raw)) return out;
  for (const id of VALID_META_UPGRADE_IDS) {
    out[id] = clampInt(raw[id], 0, MAX_META_RANK, 0);
  }
  return out;
}

function sanitizeWeaponBranches(raw: unknown): WeaponBranches {
  const out: WeaponBranches = {};
  if (!isPlainObject(raw)) return out;
  for (const wid of Object.keys(WEAPON_BRANCH_TABLE) as WeaponId[]) {
    const val = raw[wid];
    if (val === 'A' || val === 'B') {
      out[wid] = val as WeaponBranchChoice;
    }
  }
  return out;
}

function sanitizeHeroSkills(
  raw: unknown,
  fallbackHeroId: HeroId,
  level: number
): SavedHeroSkills {
  const obj = isPlainObject(raw) ? raw : {};
  const heroId: HeroId =
    typeof obj.heroId === 'string' && HERO_ID_SET.has(obj.heroId)
      ? (obj.heroId as HeroId)
      : fallbackHeroId;
  const enabled =
    typeof obj.enabled === 'boolean' ? obj.enabled : isHeroSkillEnabled(heroId);
  const ultiKillCdrAccum = clampFinite(
    obj.ultiKillCdrAccum,
    0,
    ULTIMATE_KILL_CDR_CYCLE_CAP,
    0
  );
  const rawSlots = isPlainObject(obj.slots) ? obj.slots : {};

  const sanitizeSlot = (slot: HeroSkillSlot): SavedHeroSkillSlot => {
    const rawSlot = isPlainObject(rawSlots[slot]) ? rawSlots[slot] : {};
    const maxRank = SKILL_UNLOCK_MILESTONES[slot].maxRank;
    const rank = clampInt(
      rawSlot.rank,
      0,
      maxRank,
      resolveSlotRankForLevel(slot, level)
    );
    const defaultTotal = getSkillCooldownForRank(slot, Math.max(1, rank));
    const cooldownTotal = clampFinite(rawSlot.cooldownTotal, 0.1, 300, defaultTotal);
    const cooldownLeft = clampFinite(rawSlot.cooldownLeft, 0, cooldownTotal, 0);
    return { rank, cooldownLeft, cooldownTotal };
  };

  return {
    heroId,
    enabled,
    ultiKillCdrAccum,
    slots: {
      skill1: sanitizeSlot('skill1'),
      skill2: sanitizeSlot('skill2'),
      ultimate: sanitizeSlot('ultimate'),
    },
  };
}

function sanitizeSnapshotObject(rawObj: Record<string, unknown>): RunSnapshot | null {
  if (rawObj.version !== RUN_SAVE_VERSION) return null;

  if (typeof rawObj.heroId !== 'string' || !HERO_ID_SET.has(rawObj.heroId)) return null;
  if (typeof rawObj.mapId !== 'string' || !MAP_ID_SET.has(rawObj.mapId)) return null;
  if (typeof rawObj.mode !== 'string' || !GAME_MODE_SET.has(rawObj.mode)) return null;
  if (typeof rawObj.level !== 'number') return null;
  if (typeof rawObj.hp !== 'number') return null;

  const heroId = rawObj.heroId as HeroId;
  const mapId = rawObj.mapId as MapId;
  const mode = rawObj.mode as GameMode;
  const level = clampInt(rawObj.level, 1, MAX_LEVEL, 1);

  let state: RunSaveState = 'playing';
  if (rawObj.state === 'paused') {
    state = 'playing';
  } else if (typeof rawObj.state === 'string' && SAVE_STATE_SET.has(rawObj.state)) {
    state = rawObj.state as RunSaveState;
  }

  const difficulty: DifficultyId =
    typeof rawObj.difficulty === 'string' && DIFFICULTY_ID_SET.has(rawObj.difficulty)
      ? (rawObj.difficulty as DifficultyId)
      : 'medium';

  const metaUpgrades = sanitizeMetaUpgrades(rawObj.metaUpgrades);
  const passives = sanitizePassives(rawObj.passives);
  const weapons = sanitizeWeapons(rawObj.weapons);
  const weaponBranches = sanitizeWeaponBranches(rawObj.weaponBranches);
  const bonusDamagePct = clampInt(rawObj.bonusDamagePct, 0, 10000, 0);
  const sigils = sanitizeSigilsList(rawObj.sigils, MAX_SIGILS);
  const bloodSacrificeCount = clampInt(rawObj.bloodSacrificeCount, 0, 20, 0);
  const fieldBonfire = sanitizeBonfire(rawObj.fieldBonfire);
  const bonfireSpawnIndex = clampInt(rawObj.bonfireSpawnIndex, 0, 10000, 0);
  const vigilStandTimer = clampFinite(rawObj.vigilStandTimer, 0, 60, 0);
  const vigilCooldown = clampFinite(rawObj.vigilCooldown, 0, 60, 0);

  const defaultMaxHp = computeHeroMaxHp(heroId, metaUpgrades);
  const maxHp = clampFinite(rawObj.maxHp, 1, 100000, defaultMaxHp);
  const hp = clampFinite(rawObj.hp, 0, maxHp, maxHp);

  const px = clampFinite(rawObj.px, -MAX_COORD_ABS, MAX_COORD_ABS, 0);
  const py = clampFinite(rawObj.py, -MAX_COORD_ABS, MAX_COORD_ABS, 0);
  const camX = clampFinite(rawObj.camX, -MAX_COORD_ABS, MAX_COORD_ABS, px);
  const camY = clampFinite(rawObj.camY, -MAX_COORD_ABS, MAX_COORD_ABS, py);
  let facingX = clampFinite(rawObj.facingX, -1, 1, 1);
  const facingY = clampFinite(rawObj.facingY, -1, 1, 0);
  if (facingX === 0 && facingY === 0) {
    facingX = 1;
  }

  const campaignStage = clampInt(rawObj.campaignStage, 1, 99, 1);
  let campaignQueue: MapId[] = [];
  if (Array.isArray(rawObj.campaignQueue)) {
    for (
      let i = 0;
      i < rawObj.campaignQueue.length && campaignQueue.length < MAX_SAVED_CAMPAIGN_QUEUE;
      i++
    ) {
      const m = rawObj.campaignQueue[i];
      if (typeof m === 'string' && MAP_ID_SET.has(m)) {
        campaignQueue.push(m as MapId);
      }
    }
  }
  if (campaignQueue.length === 0) {
    campaignQueue = [...CAMPAIGN_STAGE_ORDER];
  }

  const elapsedSeconds = clampFinite(rawObj.elapsedSeconds, 0, 1e7, 0);
  const totalElapsedSeconds = clampFinite(
    rawObj.totalElapsedSeconds,
    0,
    1e7,
    elapsedSeconds
  );

  const parsedEnemies: SavedEnemy[] = [];
  if (Array.isArray(rawObj.enemies)) {
    for (let i = 0; i < rawObj.enemies.length; i++) {
      const e = sanitizeEnemy(rawObj.enemies[i]);
      if (e) parsedEnemies.push(e);
    }
  }
  const enemies = trimEnemiesForSave(parsedEnemies, px, py, MAX_SAVED_ENEMIES);

  const pickups: SavedPickup[] = [];
  if (Array.isArray(rawObj.pickups)) {
    for (let i = 0; i < rawObj.pickups.length && pickups.length < MAX_SAVED_PICKUPS; i++) {
      const p = sanitizePickup(rawObj.pickups[i]);
      if (p) pickups.push(p);
    }
  }

  const mines: SavedMine[] = [];
  if (Array.isArray(rawObj.mines)) {
    for (let i = 0; i < rawObj.mines.length && mines.length < MAX_SAVED_MINES; i++) {
      const m = sanitizeMine(rawObj.mines[i]);
      if (m) mines.push(m);
    }
  }

  const landmarks: SavedLandmarkState[] = [];
  if (Array.isArray(rawObj.landmarks)) {
    for (
      let i = 0;
      i < rawObj.landmarks.length && landmarks.length < MAX_SAVED_LANDMARKS;
      i++
    ) {
      const l = sanitizeLandmark(rawObj.landmarks[i]);
      if (l) landmarks.push(l);
    }
  }

  const traps: SavedTrapState[] = [];
  if (Array.isArray(rawObj.traps)) {
    for (let i = 0; i < rawObj.traps.length && traps.length < MAX_SAVED_TRAPS; i++) {
      const t = sanitizeTrap(rawObj.traps[i]);
      if (t) traps.push(t);
    }
  }

  const maxEnemyId = enemies.reduce((acc, e) => (e.id > acc ? e.id : acc), 0);
  const nextEnemyId = clampInt(rawObj.nextEnemyId, 1, 1e9, maxEnemyId + 1);

  const snapshot: RunSnapshot = {
    version: RUN_SAVE_VERSION,
    savedAt: clampFinite(rawObj.savedAt, 0, 1e16, 0),
    state,

    heroId,
    mapId,
    mode,
    difficulty,
    campaignStage,
    campaignQueue,
    stageTransitionTimer: clampFinite(rawObj.stageTransitionTimer, 0, 60, 0),
    stageTransitionLabel:
      typeof rawObj.stageTransitionLabel === 'string'
        ? rawObj.stageTransitionLabel.slice(0, 120)
        : '',

    px,
    py,
    camX,
    camY,
    facingX,
    facingY,
    hp,
    maxHp,
    stamina: clampFinite(rawObj.stamina, 0, MAX_STAMINA, MAX_STAMINA),
    sprintExhausted: Boolean(rawObj.sprintExhausted),
    dashCooldownTimer: clampFinite(rawObj.dashCooldownTimer, 0, 60, 0),
    invulnTimer: clampFinite(rawObj.invulnTimer, 0, 60, 0),
    playerSlowTimer: clampFinite(rawObj.playerSlowTimer, 0, 600, 0),
    playerSlowFactor: clampFinite(rawObj.playerSlowFactor, 0.1, 2, 1),
    playerDmgReduceTimer: clampFinite(rawObj.playerDmgReduceTimer, 0, 600, 0),
    playerDmgReduceFactor: clampFinite(rawObj.playerDmgReduceFactor, 0, 0.95, 0),
    playerShield: clampFinite(rawObj.playerShield, 0, maxHp, 0),
    playerShieldTimer: clampFinite(rawObj.playerShieldTimer, 0, 600, 0),
    regenAccum: clampFinite(rawObj.regenAccum, 0, 1000, 0),
    fangKillCounter: clampInt(rawObj.fangKillCounter, 0, 1000000, 0),
    skillDamageDealt: clampFinite(rawObj.skillDamageDealt, 0, 1e12, 0),
    flame: clampInt(rawObj.flame, FLAME_MIN, FLAME_MAX, FLAME_START),
    flameExact: clampFinite(
      rawObj.flameExact,
      FLAME_MIN,
      FLAME_MAX,
      clampInt(rawObj.flame, FLAME_MIN, FLAME_MAX, FLAME_START)
    ),
    runProgressFloor: clampFinite(rawObj.runProgressFloor, 0, 1, 0),

    level,
    xp: clampFinite(rawObj.xp, 0, 1e9, 0),
    xpToNext: clampFinite(rawObj.xpToNext, 1, 1e9, xpRequiredForLevel(level, mode)),
    elapsedSeconds,
    totalElapsedSeconds,
    kills: clampInt(rawObj.kills, 0, 1e9, 0),
    score: clampFinite(rawObj.score, 0, 1e12, 0),
    goldEarned: clampFinite(rawObj.goldEarned, 0, 1e12, 0),
    bankedRunGold: clampFinite(rawObj.bankedRunGold, 0, 1e12, 0),
    gemCombo: clampInt(rawObj.gemCombo, 0, 100000, 0),
    gemComboTimer: clampFinite(rawObj.gemComboTimer, 0, 60, 0),
    killStreak: clampInt(rawObj.killStreak, 0, 100000, 0),
    killStreakTimer: clampFinite(rawObj.killStreakTimer, 0, 60, 0),
    bladeAngle: clampFinite(rawObj.bladeAngle, -1000, 1000, 0),
    bladeTickTimer: clampFinite(rawObj.bladeTickTimer, 0, 60, 0),
    lampAngle: clampFinite(rawObj.lampAngle, -1000, 1000, 0),
    lampTickTimer: clampFinite(rawObj.lampTickTimer, 0, 60, 0),

    heroSkills: sanitizeHeroSkills(rawObj.heroSkills, heroId, level),

    weapons,
    passives,
    metaUpgrades,
    weaponBranches,
    bonusDamagePct,
    sigils,
    bloodSacrificeCount,
    fieldBonfire,
    bonfireSpawnIndex,
    vigilStandTimer,
    vigilCooldown,
    usedFlameActionThisRun: Boolean(rawObj.usedFlameActionThisRun),
    blazingStreakSec: clampFinite(rawObj.blazingStreakSec, 0, 3600, 0),

    spawnTimer: clampFinite(rawObj.spawnTimer, 0, 3600, 0),
    eliteTimer: clampFinite(rawObj.eliteTimer, 0, 3600, 0),
    relicSpawnTimer: clampFinite(rawObj.relicSpawnTimer, 0, 3600, 0),
    chestCooldownTimer: clampFinite(rawObj.chestCooldownTimer, 0, 3600, 0),
    miniBoss1Spawned: Boolean(rawObj.miniBoss1Spawned),
    miniBoss2Spawned: Boolean(rawObj.miniBoss2Spawned),
    overlordSpawned: Boolean(rawObj.overlordSpawned),
    bossSpawned: Boolean(rawObj.bossSpawned),
    stageFinalBossSpawned: Boolean(rawObj.stageFinalBossSpawned),
    bossDefeated: Boolean(rawObj.bossDefeated),
    campaignBossIndex: clampInt(rawObj.campaignBossIndex, 0, 10000, 0),
    endlessBossCycle: clampInt(rawObj.endlessBossCycle, 0, 10000, 0),
    nextEndlessBossAt: clampFinite(rawObj.nextEndlessBossAt, 0, 1e7, 65),
    nextEnemyId,

    enemies,
    pickups,
    mines,
    landmarks,
    traps,
  };

  if (state === 'levelup') {
    snapshot.pendingDraft = sanitizeDraftOptions(rawObj.pendingDraft);
  }
  if (state === 'weapon_branch') {
    const rawPending = rawObj.pendingBranchWeaponId;
    let resolvedPending: WeaponId | null = null;
    if (
      typeof rawPending === 'string' &&
      WEAPON_ID_SET.has(rawPending) &&
      WEAPON_BRANCH_TABLE[rawPending as WeaponId] &&
      weaponBranches[rawPending as WeaponId] === undefined
    ) {
      const cfg = WEAPON_BRANCH_TABLE[rawPending as WeaponId]!;
      const owned = weapons.find((w) => w.id === rawPending);
      if (owned && owned.level >= cfg.unlockLevel) {
        resolvedPending = rawPending as WeaponId;
      }
    }
    if (!resolvedPending) {
      resolvedPending = getPendingWeaponBranchWeapon(weapons, weaponBranches);
    }
    if (resolvedPending) {
      snapshot.pendingBranchWeaponId = resolvedPending;
    } else {
      snapshot.state = 'playing';
    }
  }
  if (state === 'sigil_select') {
    if (sigils.length >= MAX_SIGILS) {
      snapshot.state = 'playing';
    } else {
      const ownedSet = new Set(sigils);
      const savedOpts = sanitizeSigilsList(rawObj.pendingSigilOptions, 3).filter(
        (id) => !ownedSet.has(id)
      );
      const resolvedOpts = savedOpts.length > 0 ? savedOpts : generateSigilChoices(sigils);
      if (resolvedOpts.length > 0) {
        snapshot.pendingSigilOptions = resolvedOpts;
      } else {
        snapshot.state = 'playing';
      }
    }
  }
  if (state === 'bonfire_choice') {
    if (!fieldBonfire) {
      snapshot.state = 'playing';
    }
  }
  if (state === 'stage_clear') {
    const summary = sanitizeStageClearSummary(
      rawObj.stageClearSummary,
      mapId,
      difficulty,
      campaignStage
    );
    if (summary) {
      snapshot.stageClearSummary = summary;
    }
    snapshot.goldAlreadyBanked = rawObj.goldAlreadyBanked !== false;
  }

  return snapshot;
}

export function serializeSnapshot(snapshot: RunSnapshot): string {
  const normalized: RunSnapshot = {
    ...snapshot,
    version: RUN_SAVE_VERSION,
    state:
      (snapshot.state as GameState) === 'paused'
        ? 'playing'
        : snapshot.state,
    enemies: trimEnemiesForSave(snapshot.enemies, snapshot.px, snapshot.py, MAX_SAVED_ENEMIES),
    pickups: snapshot.pickups.slice(0, MAX_SAVED_PICKUPS),
    mines: snapshot.mines.slice(0, MAX_SAVED_MINES),
    landmarks: snapshot.landmarks.slice(0, MAX_SAVED_LANDMARKS),
    traps: snapshot.traps.slice(0, MAX_SAVED_TRAPS),
    campaignQueue: snapshot.campaignQueue.slice(0, MAX_SAVED_CAMPAIGN_QUEUE),
    pendingDraft: snapshot.pendingDraft
      ? snapshot.pendingDraft.slice(0, MAX_SAVED_DRAFT_OPTIONS)
      : undefined,
    stageClearSummary: snapshot.stageClearSummary
      ? {
          ...snapshot.stageClearSummary,
          draftOptions: snapshot.stageClearSummary.draftOptions.slice(
            0,
            MAX_SAVED_DRAFT_OPTIONS
          ),
        }
      : undefined,
  };
  return JSON.stringify(roundObjectNumbers(normalized));
}

export function parseSnapshot(raw: string): RunSnapshot | null {
  if (typeof raw !== 'string' || raw.trim().length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return null;
    return sanitizeSnapshotObject(parsed);
  } catch {
    return null;
  }
}

function getStorage(): Storage | null {
  try {
    const g = globalThis as {
      localStorage?: Storage;
      window?: { localStorage?: Storage };
    };
    const storage = g.localStorage ?? g.window?.localStorage;
    if (
      !storage ||
      typeof storage.getItem !== 'function' ||
      typeof storage.setItem !== 'function' ||
      typeof storage.removeItem !== 'function'
    ) {
      return null;
    }
    return storage;
  } catch {
    return null;
  }
}

export function isRunSnapshotValidForSave(snapshot: RunSnapshot): boolean {
  if (!isPlainObject(snapshot)) return false;
  if (snapshot.version !== RUN_SAVE_VERSION) return false;
  if (!Number.isFinite(snapshot.elapsedSeconds)) return false;
  if (snapshot.elapsedSeconds < MIN_SAVE_ELAPSED_SECONDS) return false;
  if (hasNonFiniteNumber(snapshot)) return false;
  return sanitizeSnapshotObject(snapshot as unknown as Record<string, unknown>) !== null;
}

export function writeRunSave(snapshot: RunSnapshot): boolean {
  if (!isPlainObject(snapshot)) return false;
  if (!Number.isFinite(snapshot.elapsedSeconds)) return false;
  if (snapshot.elapsedSeconds < MIN_SAVE_ELAPSED_SECONDS) return false;
  if (hasNonFiniteNumber(snapshot)) return false;

  const prepared = sanitizeSnapshotObject(snapshot as unknown as Record<string, unknown>);
  if (!prepared) return false;

  const storage = getStorage();
  if (!storage) return false;

  const serialized = serializeSnapshot(prepared);

  try {
    // 1. Write temp key
    storage.setItem(RUN_SAVE_TMP_KEY, serialized);

    // 2. Read back & verify temp key parses cleanly
    const tmpRead = storage.getItem(RUN_SAVE_TMP_KEY);
    if (!tmpRead || parseSnapshot(tmpRead) === null) {
      try {
        storage.removeItem(RUN_SAVE_TMP_KEY);
      } catch {
        // ignore cleanup error
      }
      return false;
    }

    // 3. Copy previous main save to _prev if present
    const prevMain = storage.getItem(RUN_SAVE_KEY);
    if (prevMain !== null && prevMain.length > 0) {
      storage.setItem(RUN_SAVE_PREV_KEY, prevMain);
    }

    // 4. Write main key
    storage.setItem(RUN_SAVE_KEY, serialized);

    // 5. Remove temp key
    storage.removeItem(RUN_SAVE_TMP_KEY);
    return true;
  } catch {
    try {
      storage.removeItem(RUN_SAVE_TMP_KEY);
    } catch {
      // ignore cleanup error
    }
    return false;
  }
}

export function readRunSave(): RunSnapshot | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const mainRaw = storage.getItem(RUN_SAVE_KEY);
    if (mainRaw) {
      const mainParsed = parseSnapshot(mainRaw);
      if (mainParsed) return mainParsed;
    }
  } catch {
    // fall through to _prev
  }

  try {
    const prevRaw = storage.getItem(RUN_SAVE_PREV_KEY);
    if (prevRaw) {
      const prevParsed = parseSnapshot(prevRaw);
      if (prevParsed) return prevParsed;
    }
  } catch {
    // ignore storage errors
  }

  return null;
}

function parseSummaryFromRaw(raw: string): RunSaveSummary | null {
  if (typeof raw !== 'string' || raw.trim().length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return null;
    if (parsed.version !== RUN_SAVE_VERSION) return null;
    if (typeof parsed.heroId !== 'string' || !HERO_ID_SET.has(parsed.heroId)) return null;
    if (typeof parsed.mapId !== 'string' || !MAP_ID_SET.has(parsed.mapId)) return null;
    if (typeof parsed.mode !== 'string' || !GAME_MODE_SET.has(parsed.mode)) return null;
    if (typeof parsed.level !== 'number') return null;
    if (typeof parsed.hp !== 'number') return null;

    const difficulty: DifficultyId =
      typeof parsed.difficulty === 'string' && DIFFICULTY_ID_SET.has(parsed.difficulty)
        ? (parsed.difficulty as DifficultyId)
        : 'medium';

    return {
      heroId: parsed.heroId as HeroId,
      mapId: parsed.mapId as MapId,
      mode: parsed.mode as GameMode,
      difficulty,
      campaignStage: clampInt(parsed.campaignStage, 1, 99, 1),
      level: clampInt(parsed.level, 1, MAX_LEVEL, 1),
      elapsedSeconds: clampFinite(parsed.elapsedSeconds, 0, 1e7, 0),
      savedAt: clampFinite(parsed.savedAt, 0, 1e16, 0),
    };
  } catch {
    return null;
  }
}

export function readRunSaveSummary(): RunSaveSummary | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const mainRaw = storage.getItem(RUN_SAVE_KEY);
    if (mainRaw) {
      const summary = parseSummaryFromRaw(mainRaw);
      if (summary) return summary;
    }
  } catch {
    // fall through to _prev
  }

  try {
    const prevRaw = storage.getItem(RUN_SAVE_PREV_KEY);
    if (prevRaw) {
      const summary = parseSummaryFromRaw(prevRaw);
      if (summary) return summary;
    }
  } catch {
    // ignore storage errors
  }

  return null;
}

export function clearRunSave(): void {
  const storage = getStorage();
  if (!storage) return;
  const keys = [RUN_SAVE_KEY, RUN_SAVE_PREV_KEY, RUN_SAVE_TMP_KEY];
  for (const key of keys) {
    try {
      storage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}

export function isRunSaveEnabledState(state: GameState): boolean {
  return (
    state === 'playing' ||
    state === 'paused' ||
    state === 'levelup' ||
    state === 'weapon_branch' ||
    state === 'sigil_select' ||
    state === 'bonfire_choice' ||
    state === 'stage_clear'
  );
}

export function formatContinueTime(elapsedSeconds: number): string {
  const safeSec =
    typeof elapsedSeconds === 'number' && Number.isFinite(elapsedSeconds)
      ? Math.max(0, Math.floor(elapsedSeconds))
      : 0;
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatContinueDetail(
  mapName: string,
  level: number,
  elapsedSeconds: number
): string {
  const safeLv =
    typeof level === 'number' && Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return `${mapName} • Lv ${safeLv} • ${formatContinueTime(elapsedSeconds)}`;
}

export function formatContinueCompactLabel(
  continueLabel: string,
  level: number,
  elapsedSeconds: number
): string {
  const safeLv =
    typeof level === 'number' && Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return `${continueLabel} · Lv${safeLv} · ${formatContinueTime(elapsedSeconds)}`;
}
