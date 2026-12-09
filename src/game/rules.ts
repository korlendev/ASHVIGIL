import type {
  BonusUpgradeId,
  BossVariant,
  DifficultyConfig,
  DifficultyId,
  FlameTier,
  GameMode,
  HeroDefinition,
  HeroId,
  MapId,
  MetaSaveData,
  MetaUnlocks,
  MetaUpgradeId,
  MetaUpgrades,
  PassiveId,
  PassiveLevels,
  SigilId,
  UnlockId,
  UpgradeOption,
  WaveDifficulty,
  WeaponBranchChoice,
  WeaponBranchConfig,
  WeaponBranches,
  WeaponComputedStats,
  WeaponId,
  WeaponState,
} from './types';

export const RUN_TARGET_SECONDS = 180;
export const STANDARD_RUN_TARGET_SECONDS = 420;
export const STANDARD_TIME_SCALE = STANDARD_RUN_TARGET_SECONDS / RUN_TARGET_SECONDS;
export const MINI_BOSS_1_SECONDS = 48;
export const MINI_BOSS_2_SECONDS = 88;
export const OVERLORD_SPAWN_SECONDS = 122;
export const BOSS_SPAWN_SECONDS = 152;
export const STANDARD_MINI_BOSS_1_SECONDS = 90;
export const STANDARD_MINI_BOSS_2_SECONDS = 180;
export const STANDARD_OVERLORD_SPAWN_SECONDS = 270;
export const STANDARD_BOSS_SPAWN_SECONDS = 390;
export const MAX_WEAPON_LEVEL = 5;
export const MAX_PASSIVE_LEVEL = 5;
export const MAX_WEAPON_SLOTS = 5;
export const MAX_PASSIVE_SLOTS = 5;
export const MAX_META_RANK = 5;

export const MAX_STAMINA = 100;
export const DASH_STAMINA_COST = 36;
export const SPRINT_DRAIN_PER_SEC = 34;
export const STAMINA_REGEN_PER_SEC = 23;
export const SPRINT_SPEED_MULT = 1.48;
export const SPRINT_UNLOCK_THRESHOLD = 50;

export const FLAME_MIN = 0;
export const FLAME_MAX = 100;
export const FLAME_START = 40;
export const FLAME_DECAY_PER_SEC = 1;
export const FLAME_GAIN_BOSS = 25;
export const FLAME_GAIN_ELITE = 10;
export const FLAME_GAIN_NORMAL = 1;
export const FLAME_NORMAL_GAIN_CAP_PER_SEC = 2;
export const FLAME_EMBER_MAX = 33;
export const FLAME_BURNING_MAX = 66;
export const FLAME_REROLL_COST = 20;
export const FLAME_FORGE_COST = 40;
export const FLAME_LIGHT_LERP_SEC = 0.4;

export const BONUS_DAMAGE_PCT_PER_PICK = 3;
export const BONUS_HEAL_AMOUNT = 35;
export const BONUS_GOLD_AMOUNT = 25;

export const ALL_SIGIL_IDS: readonly SigilId[] = [
  'emberTrail',
  'ashBurst',
  'vigilShield',
  'bloodthirst',
  'twinEcho',
];
export const ALL_UNLOCK_IDS: readonly UnlockId[] = [
  'emberTrail',
  'ashBurst',
  'vigilShield',
  'twinEcho',
  'bloodthirst',
  'blazing30s',
];
export const DEFAULT_UNLOCKED_IDS: readonly UnlockId[] = [
  'emberTrail',
  'ashBurst',
  'vigilShield',
];
export const BLAZING_UNLOCK_STREAK_SEC = 30;
export const BLAZING_UNLOCK_GOLD_REWARD = 200;
export const MAX_SIGILS = 3;
export const ASH_TRAIL_DURATION_SEC = 2;
export const ASH_TRAIL_TICK_SEC = 0.5;
export const ASH_TRAIL_DAMAGE = 12;
export const ASH_BURST_CHANCE = 0.15;
export const ASH_BURST_RADIUS = 70;
export const ASH_BURST_DAMAGE = 25;
export const VIGIL_SHIELD_STAND_SEC = 1;
export const VIGIL_SHIELD_AMOUNT = 20;
export const VIGIL_SHIELD_COOLDOWN_SEC = 6;
export const BLOODTHIRST_PCT_PER_MISSING_PCT = 0.5;
export const BLOODTHIRST_MAX_BONUS_PCT = 40;
export const TWIN_ECHO_DELAY_SEC = 0.4;
export const TWIN_ECHO_DAMAGE_MULT = 0.4;

export const SIGIL_COLORS: Record<SigilId, string> = {
  emberTrail: '#f97316',
  ashBurst: '#ef4444',
  vigilShield: '#38bdf8',
  bloodthirst: '#dc2626',
  twinEcho: '#c084fc',
};

export const BONFIRE_STANDARD_TIMES: readonly number[] = [135, 300];
export const BONFIRE_CAMPAIGN_TIMES: readonly number[] = [65, 135];
export const BONFIRE_ENDLESS_FIRST_SEC = 65;
export const BONFIRE_ENDLESS_INTERVAL_SEC = 150;
export const BONFIRE_LIFETIME_SEC = 25;
export const BONFIRE_STAND_SEC = 3;
export const BONFIRE_RADIUS = 60;
export const BONFIRE_MIN_SPAWN_DIST = 350;
export const BONFIRE_MAX_SPAWN_DIST = 500;
export const BONFIRE_REST_HEAL_RATIO = 0.3;
export const BONFIRE_SACRIFICE_HP_LOSS_RATIO = 0.2;

export const BONUS_UPGRADE_OPTIONS: readonly UpgradeOption[] = [
  {
    id: 'bonus:bonus_damage',
    kind: 'bonus',
    targetId: 'bonus_damage',
    nextLevel: 1,
    isNew: false,
    accentColor: '#f87171',
  },
  {
    id: 'bonus:bonus_heal',
    kind: 'bonus',
    targetId: 'bonus_heal',
    nextLevel: 1,
    isNew: false,
    accentColor: '#4ade80',
  },
  {
    id: 'bonus:bonus_gold',
    kind: 'bonus',
    targetId: 'bonus_gold',
    nextLevel: 1,
    isNew: false,
    accentColor: '#facc15',
  },
];

export const BASE_FROST_SPEED_FACTOR = 0.58;

export const WEAPON_BRANCH_TABLE: Partial<Record<WeaponId, WeaponBranchConfig>> = {
  pulse: {
    weaponId: 'pulse',
    unlockLevel: 3,
    branches: {
      A: {
        choice: 'A',
        accentColor: '#7bb5d4',
        effect: {
          pierceAdd: 3,
          countAdd: -2,
          minCount: 1,
        },
      },
      B: {
        choice: 'B',
        accentColor: '#8dbb74',
        effect: {
          replacePierceWithBounce: {
            bounces: 2,
            range: 160,
            damageMult: 0.7,
          },
        },
      },
    },
  },
  blades: {
    weaponId: 'blades',
    unlockLevel: 3,
    branches: {
      A: {
        choice: 'A',
        accentColor: '#f2cf7e',
        effect: {
          rangeMult: 1.35,
        },
      },
      B: {
        choice: 'B',
        accentColor: '#e0604c',
        effect: {
          throwSawEverySec: 3,
          throwSawDistance: 220,
        },
      },
    },
  },
  arc: {
    weaponId: 'arc',
    unlockLevel: 3,
    branches: {
      A: {
        choice: 'A',
        accentColor: '#7dd3fc',
        effect: {
          countAdd: 3,
          damageMult: 0.7,
        },
      },
      B: {
        choice: 'B',
        accentColor: '#fde047',
        effect: {
          countOverride: 1,
          damageMult: 2.2,
        },
      },
    },
  },
  nova: {
    weaponId: 'nova',
    unlockLevel: 3,
    branches: {
      A: {
        choice: 'A',
        accentColor: '#38bdf8',
        effect: {
          novaFrostSlowStrengthMult: 1.5,
          novaFrostDurationMult: 1.5,
        },
      },
      B: {
        choice: 'B',
        accentColor: '#fb923c',
        effect: {
          novaBurnDurationMult: 2,
        },
      },
    },
  },
  seeker: {
    weaponId: 'seeker',
    unlockLevel: 3,
    branches: {
      A: {
        choice: 'A',
        accentColor: '#c084fc',
        effect: {
          countMult: 2,
          damageMult: 0.6,
        },
      },
      B: {
        choice: 'B',
        accentColor: '#f97316',
        effect: {
          countMult: 0.5,
          minCount: 1,
          seekerExplodeRadius: 60,
          seekerExplodeDamageMult: 0.8,
        },
      },
    },
  },
};

export function getWeaponBranchConfig(weaponId: WeaponId): WeaponBranchConfig | null {
  return WEAPON_BRANCH_TABLE[weaponId] ?? null;
}

export function getPendingWeaponBranchWeapon(
  weapons: readonly WeaponState[],
  weaponBranches: WeaponBranches
): WeaponId | null {
  for (const w of weapons) {
    const cfg = WEAPON_BRANCH_TABLE[w.id];
    if (!cfg) continue;
    if (w.level >= cfg.unlockLevel && weaponBranches[w.id] === undefined) {
      return w.id;
    }
  }
  return null;
}

export function getBonusDamageMult(bonusDamagePct: number): number {
  if (!Number.isFinite(bonusDamagePct) || bonusDamagePct <= 0) return 1;
  return 1 + bonusDamagePct / 100;
}

export interface BounceTargetCandidate {
  id: number;
  x: number;
  y: number;
}

export type ProjectileBounceStepResult<T extends BounceTargetCandidate> =
  | {
      bounced: true;
      target: T;
      vx: number;
      vy: number;
      nextDamage: number;
      nextBouncesLeft: number;
    }
  | { bounced: false };

export function resolveProjectileBounceStep<T extends BounceTargetCandidate>(params: {
  x: number;
  y: number;
  speed: number;
  damage: number;
  bouncesLeft: number;
  bounceRange: number;
  bounceDamageMult: number;
  hitIds: ReadonlySet<number>;
  candidates: readonly T[];
}): ProjectileBounceStepResult<T> {
  if (params.bouncesLeft <= 0 || params.bounceRange <= 0) {
    return { bounced: false };
  }
  let bestTarget: T | null = null;
  let bestDistSq = params.bounceRange * params.bounceRange;
  for (let i = 0; i < params.candidates.length; i++) {
    const cand = params.candidates[i];
    if (params.hitIds.has(cand.id)) continue;
    const dx = cand.x - params.x;
    const dy = cand.y - params.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= bestDistSq) {
      bestDistSq = d2;
      bestTarget = cand;
    }
  }
  if (!bestTarget) {
    return { bounced: false };
  }
  const dx = bestTarget.x - params.x;
  const dy = bestTarget.y - params.y;
  const dist = Math.hypot(dx, dy) || 1;
  const safeSpeed = params.speed > 0 ? params.speed : 560;
  return {
    bounced: true,
    target: bestTarget,
    vx: (dx / dist) * safeSpeed,
    vy: (dy / dist) * safeSpeed,
    nextDamage: Math.max(1, Math.round(params.damage * params.bounceDamageMult)),
    nextBouncesLeft: params.bouncesLeft - 1,
  };
}

export interface SawBoomerangStepResult {
  x: number;
  y: number;
  vx: number;
  vy: number;
  traveled: number;
  returning: boolean;
  turnedAround: boolean;
  finished: boolean;
}

export function resolveSawBoomerangStep(params: {
  x: number;
  y: number;
  vx: number;
  vy: number;
  traveled: number;
  maxOutDist: number;
  returning: boolean;
  speed: number;
  playerX: number;
  playerY: number;
  dt: number;
  catchRadius?: number;
}): SawBoomerangStepResult {
  const dt = Math.max(0, params.dt);
  const catchRadius = params.catchRadius ?? 20;
  const speed = params.speed > 0 ? params.speed : 440;

  if (!params.returning) {
    const nx = params.x + params.vx * dt;
    const ny = params.y + params.vy * dt;
    const stepDist = Math.hypot(params.vx, params.vy) * dt;
    const nextTraveled = params.traveled + stepDist;
    if (nextTraveled >= params.maxOutDist) {
      const dx = params.playerX - nx;
      const dy = params.playerY - ny;
      const d = Math.hypot(dx, dy) || 1;
      return {
        x: nx,
        y: ny,
        vx: (dx / d) * speed,
        vy: (dy / d) * speed,
        traveled: nextTraveled,
        returning: true,
        turnedAround: true,
        finished: false,
      };
    }
    return {
      x: nx,
      y: ny,
      vx: params.vx,
      vy: params.vy,
      traveled: nextTraveled,
      returning: false,
      turnedAround: false,
      finished: false,
    };
  }

  const dx = params.playerX - params.x;
  const dy = params.playerY - params.y;
  const dist = Math.hypot(dx, dy);
  const stepDist = speed * dt;
  if (dist <= Math.max(catchRadius, stepDist)) {
    return {
      x: params.playerX,
      y: params.playerY,
      vx: 0,
      vy: 0,
      traveled: params.traveled + dist,
      returning: true,
      turnedAround: false,
      finished: true,
    };
  }
  const vx = (dx / dist) * speed;
  const vy = (dy / dist) * speed;
  return {
    x: params.x + vx * dt,
    y: params.y + vy * dt,
    vx,
    vy,
    traveled: params.traveled + stepDist,
    returning: true,
    turnedAround: false,
    finished: false,
  };
}

export function computeSeekerExplosionDamage(
  projectileDamage: number,
  explodeDamageMult = 0.8
): number {
  return Math.max(1, Math.round(projectileDamage * explodeDamageMult));
}

export const CAMPAIGN_STAGE_ORDER: MapId[] = [
  'courtyard',
  'cathedral',
  'caverns',
  'foundry',
  'tundra',
];

export const DIFFICULTY_CONFIGS: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    enemyHpMult: 0.78,
    enemySpeedMult: 0.9,
    enemyDamageMult: 0.75,
    spawnIntervalMult: 1.18,
    maxEnemiesMult: 0.85,
    goldMult: 0.85,
    scoreMult: 0.85,
    accentColor: '#6ac060',
  },
  medium: {
    id: 'medium',
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    enemyDamageMult: 1.0,
    spawnIntervalMult: 1.0,
    maxEnemiesMult: 1.0,
    goldMult: 1.0,
    scoreMult: 1.0,
    accentColor: '#e8b954',
  },
  hard: {
    id: 'hard',
    enemyHpMult: 1.45,
    enemySpeedMult: 1.12,
    enemyDamageMult: 1.35,
    spawnIntervalMult: 0.84,
    maxEnemiesMult: 1.2,
    goldMult: 1.35,
    scoreMult: 1.35,
    accentColor: '#d9534f',
  },
};

export const ALL_META_UPGRADE_IDS: MetaUpgradeId[] = [
  'armor',
  'edge',
  'stride',
  'greed',
  'fang',
  'hourglass',
  'crown',
  'bell',
  'soulLamp',
  'skull',
  'feather',
  'shield',
];

export function createZeroPassives(): PassiveLevels {
  return {
    haste: 0,
    magnet: 0,
    might: 0,
    vitality: 0,
    ward: 0,
    eye: 0,
    horn: 0,
    regen: 0,
    clover: 0,
  };
}

export function createDefaultMetaUpgrades(): MetaUpgrades {
  return {
    armor: 0,
    edge: 0,
    stride: 0,
    greed: 0,
    fang: 0,
    hourglass: 0,
    crown: 0,
    bell: 0,
    soulLamp: 0,
    skull: 0,
    feather: 0,
    shield: 0,
  };
}

export function updateSprintExhausted(stamina: number, wasExhausted: boolean): boolean {
  if (stamina <= 1.5) return true;
  if (wasExhausted && stamina < SPRINT_UNLOCK_THRESHOLD) return true;
  return false;
}

export function canTriggerDash(
  stamina: number,
  dashCooldownTimer: number,
  dashTimer: number
): boolean {
  return stamina >= DASH_STAMINA_COST && dashCooldownTimer <= 0 && dashTimer <= 0;
}

export function getCampaignBossHpMult(stage: number): number {
  const safeStage = Math.max(1, Math.floor(stage));
  return Number((1 + (safeStage - 1) * 1.45 + Math.max(0, safeStage - 2) * 0.45).toFixed(2));
}

export const BASIC_BOSS_ORDER: BossVariant[] = [
  'treantBoss',
  'crimsonBoss',
  'overlord',
  'boss',
];

export const NEW_BOSS_ORDER: BossVariant[] = [
  'bangHau',
  'viemMa',
  'docHau',
  'loiVuong',
];

export const ALL_BOSS_ORDER: BossVariant[] = [...BASIC_BOSS_ORDER, ...NEW_BOSS_ORDER];

export function isBossKind(kind: string): kind is BossVariant {
  return (
    kind === 'boss' ||
    kind === 'treantBoss' ||
    kind === 'crimsonBoss' ||
    kind === 'overlord' ||
    kind === 'bangHau' ||
    kind === 'viemMa' ||
    kind === 'docHau' ||
    kind === 'loiVuong'
  );
}

export function getEndlessBossForCycle(cycleIndex: number): BossVariant {
  return ALL_BOSS_ORDER[Math.abs(cycleIndex) % ALL_BOSS_ORDER.length];
}

export function getCampaignBossForSequence(
  spawnIndex: number,
  rng: () => number = Math.random
): BossVariant {
  if (spawnIndex >= 0 && spawnIndex < ALL_BOSS_ORDER.length) {
    return ALL_BOSS_ORDER[spawnIndex];
  }
  const idx = Math.floor(rng() * ALL_BOSS_ORDER.length);
  return ALL_BOSS_ORDER[Math.max(0, Math.min(ALL_BOSS_ORDER.length - 1, idx))];
}

export function createDefaultMetaUnlocks(): MetaUnlocks {
  return {
    emberTrail: true,
    ashBurst: true,
    vigilShield: true,
    twinEcho: false,
    bloodthirst: false,
    blazing30s: false,
  };
}

export function sanitizeMetaUnlocks(raw: unknown): MetaUnlocks {
  const out = createDefaultMetaUnlocks();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return out;
  }
  const obj = raw as Record<string, unknown>;
  for (const id of ALL_UNLOCK_IDS) {
    if (DEFAULT_UNLOCKED_IDS.includes(id)) {
      out[id] = true;
    } else {
      out[id] = obj[id] === true;
    }
  }
  return out;
}

export function parseMetaSaveData(rawJson: string | null, legacyBest = 0): MetaSaveData {
  const safeLegacyBest = Math.max(0, Number.isFinite(legacyBest) ? Math.floor(legacyBest) : 0);
  if (!rawJson) {
    return {
      gold: 0,
      bestScore: safeLegacyBest,
      upgrades: createDefaultMetaUpgrades(),
      unlocks: createDefaultMetaUnlocks(),
    };
  }
  try {
    const parsed = JSON.parse(rawJson) as Partial<MetaSaveData> | null;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        gold: 0,
        bestScore: safeLegacyBest,
        upgrades: createDefaultMetaUpgrades(),
        unlocks: createDefaultMetaUnlocks(),
      };
    }
    const upgrades: MetaUpgrades = createDefaultMetaUpgrades();
    const rawUpgrades = (parsed.upgrades || {}) as Partial<Record<MetaUpgradeId, number>>;
    for (const id of ALL_META_UPGRADE_IDS) {
      upgrades[id] = Math.min(MAX_META_RANK, Math.max(0, Number(rawUpgrades[id]) || 0));
    }
    return {
      gold: Math.max(0, Number(parsed.gold) || 0),
      bestScore: Math.max(safeLegacyBest, Number(parsed.bestScore) || 0),
      upgrades,
      unlocks: sanitizeMetaUnlocks((parsed as { unlocks?: unknown }).unlocks),
    };
  } catch {
    return {
      gold: 0,
      bestScore: safeLegacyBest,
      upgrades: createDefaultMetaUpgrades(),
      unlocks: createDefaultMetaUnlocks(),
    };
  }
}

export const DEFAULT_META_SAVE: MetaSaveData = {
  gold: 0,
  bestScore: 0,
  upgrades: createDefaultMetaUpgrades(),
  unlocks: createDefaultMetaUnlocks(),
};

export const HEROES: Record<HeroId, HeroDefinition> = {
  ranger: {
    id: 'ranger',
    startingWeapon: 'pulse',
    maxHp: 100,
    moveSpeed: 215,
    damageMult: 1.06,
    critChance: 0.14,
    accentColor: '#7ca967',
    cloakColor: '#3f5e36',
  },
  pyro: {
    id: 'pyro',
    startingWeapon: 'nova',
    maxHp: 130,
    moveSpeed: 195,
    damageMult: 1.04,
    critChance: 0.08,
    accentColor: '#d97b38',
    cloakColor: '#8c3b20',
  },
  volt: {
    id: 'volt',
    startingWeapon: 'arc',
    maxHp: 92,
    moveSpeed: 235,
    damageMult: 1.12,
    critChance: 0.18,
    accentColor: '#6999b8',
    cloakColor: '#2d4f69',
  },
  reaper: {
    id: 'reaper',
    startingWeapon: 'seeker',
    maxHp: 96,
    moveSpeed: 225,
    damageMult: 1.18,
    critChance: 0.22,
    accentColor: '#b788e6',
    cloakColor: '#542670',
  },
  paladin: {
    id: 'paladin',
    startingWeapon: 'blades',
    maxHp: 140,
    moveSpeed: 192,
    damageMult: 1.14,
    critChance: 0.12,
    accentColor: '#f2cf7e',
    cloakColor: '#856022',
  },
};

export const WEAPON_EVOLUTION_PAIRS: Record<WeaponId, PassiveId> = {
  pulse: 'haste',
  blades: 'might',
  arc: 'magnet',
  nova: 'vitality',
  seeker: 'eye',
  cleaver: 'ward',
  mine: 'horn',
  lance: 'haste',
  flail: 'might',
  lamp: 'regen',
};

export const WEAPON_COLORS: Record<WeaponId, string> = {
  pulse: '#8dbb74',
  blades: '#d99b38',
  arc: '#7bb5d4',
  nova: '#d97b38',
  seeker: '#a783c9',
  cleaver: '#e0604c',
  mine: '#f97316',
  lance: '#e2e8f0',
  flail: '#94a3b8',
  lamp: '#ffcf6e',
};

export const PASSIVE_COLORS: Record<PassiveId, string> = {
  haste: '#7bb5d4',
  magnet: '#8dbb74',
  might: '#c95656',
  vitality: '#d99b38',
  ward: '#aeb5b0',
  eye: '#f2cf7e',
  horn: '#e8802a',
  regen: '#6ac060',
  clover: '#4ade80',
};

export interface MapConfig {
  goldMultiplier: number;
  speedMultiplier: number;
  ambientColor: string;
  ambientAlpha: number;
  hasTraps: boolean;
  hasVents: boolean;
  hasSnow: boolean;
  hasEmbers: boolean;
}

export const MAP_CONFIGS: Record<MapId, MapConfig> = {
  courtyard: {
    goldMultiplier: 1.0,
    speedMultiplier: 1.0,
    ambientColor: '#06080d',
    ambientAlpha: 0.66,
    hasTraps: false,
    hasVents: false,
    hasSnow: false,
    hasEmbers: false,
  },
  cathedral: {
    goldMultiplier: 1.2,
    speedMultiplier: 1.06,
    ambientColor: '#070914',
    ambientAlpha: 0.74,
    hasTraps: true,
    hasVents: false,
    hasSnow: false,
    hasEmbers: false,
  },
  caverns: {
    goldMultiplier: 1.3,
    speedMultiplier: 1.1,
    ambientColor: '#030508',
    ambientAlpha: 0.83,
    hasTraps: false,
    hasVents: false,
    hasSnow: false,
    hasEmbers: true,
  },
  foundry: {
    goldMultiplier: 1.4,
    speedMultiplier: 1.12,
    ambientColor: '#0e0503',
    ambientAlpha: 0.7,
    hasTraps: false,
    hasVents: true,
    hasSnow: false,
    hasEmbers: true,
  },
  tundra: {
    goldMultiplier: 1.5,
    speedMultiplier: 1.15,
    ambientColor: '#060c14',
    ambientAlpha: 0.72,
    hasTraps: false,
    hasVents: false,
    hasSnow: true,
    hasEmbers: false,
  },
};

export function getMetaUpgradeCost(id: MetaUpgradeId, currentRank: number): number {
  const baseCostMap: Record<MetaUpgradeId, number> = {
    armor: 35,
    edge: 40,
    stride: 35,
    greed: 45,
    fang: 50,
    hourglass: 50,
    crown: 65,
    bell: 45,
    soulLamp: 45,
    skull: 55,
    feather: 45,
    shield: 40,
  };
  return baseCostMap[id] + currentRank * 32;
}

export function computeHeroMaxHp(heroId: HeroId, meta: MetaUpgrades): number {
  return HEROES[heroId].maxHp + meta.armor * 15;
}

export function computeEffectiveMaxHp(
  heroId: HeroId,
  meta: MetaUpgrades,
  vitalityLevel = 0,
  bloodSacrificeCount = 0
): number {
  const base = computeHeroMaxHp(heroId, meta) + Math.max(0, vitalityLevel) * 25;
  const factor = Math.pow(
    1 - BONFIRE_SACRIFICE_HP_LOSS_RATIO,
    Math.max(0, Math.floor(bloodSacrificeCount))
  );
  return Math.max(1, Math.round(base * factor));
}

export function getUnlockedSigilIds(unlocks: MetaUnlocks): SigilId[] {
  return ALL_SIGIL_IDS.filter((id) => unlocks[id] === true);
}

export function generateSigilChoices(
  ownedSigils: readonly SigilId[],
  rng: () => number = Math.random,
  unlockedSigils?: readonly SigilId[]
): SigilId[] {
  if (ownedSigils.length >= MAX_SIGILS) return [];
  const ownedSet = new Set(ownedSigils);
  const allowedPool = unlockedSigils ? ALL_SIGIL_IDS.filter((id) => unlockedSigils.includes(id)) : ALL_SIGIL_IDS;
  const pool = allowedPool.filter((id) => !ownedSet.has(id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(3, pool.length));
}

export function evaluateBlazingStreakUnlock(params: {
  prevStreak: number;
  flameTier: FlameTier;
  dt: number;
  alreadyUnlocked: boolean;
}): { nextStreak: number; justUnlocked: boolean; goldReward: number } {
  const safeDt = Math.max(0, Number.isFinite(params.dt) ? params.dt : 0);
  const nextStreak =
    params.flameTier === 'blazing'
      ? Math.max(0, Number.isFinite(params.prevStreak) ? params.prevStreak : 0) + safeDt
      : 0;
  if (!params.alreadyUnlocked && nextStreak >= BLAZING_UNLOCK_STREAK_SEC) {
    return {
      nextStreak,
      justUnlocked: true,
      goldReward: BLAZING_UNLOCK_GOLD_REWARD,
    };
  }
  return {
    nextStreak,
    justUnlocked: false,
    goldReward: 0,
  };
}

export function evaluateRunEndUnlocks(params: {
  currentUnlocks: MetaUnlocks;
  outcome: 'victory' | 'defeat';
  finalBossDefeated: boolean;
  usedFlameActionThisRun: boolean;
}): UnlockId[] {
  const newlyUnlocked: UnlockId[] = [];
  if (!params.currentUnlocks.twinEcho && params.outcome === 'victory') {
    newlyUnlocked.push('twinEcho');
  }
  if (
    !params.currentUnlocks.bloodthirst &&
    params.finalBossDefeated &&
    !params.usedFlameActionThisRun
  ) {
    newlyUnlocked.push('bloodthirst');
  }
  return newlyUnlocked;
}

export function computeBloodthirstDamageMult(hp: number, maxHp: number): number {
  if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || maxHp <= 0) return 1;
  const missingRatio = Math.max(0, Math.min(1, 1 - hp / maxHp));
  const bonusPct = Math.min(
    BLOODTHIRST_MAX_BONUS_PCT,
    missingRatio * 100 * BLOODTHIRST_PCT_PER_MISSING_PCT
  );
  return 1 + bonusPct / 100;
}

export function getTargetDurationSeconds(mode: GameMode): number {
  return mode === 'standard' ? STANDARD_RUN_TARGET_SECONDS : RUN_TARGET_SECONDS;
}

export function getTimeScaleForMode(mode: GameMode): number {
  return mode === 'standard' ? STANDARD_TIME_SCALE : 1;
}

export function getBossSpawnSchedule(mode: GameMode): {
  miniBoss1: number;
  miniBoss2: number;
  overlord: number;
  finalBoss: number;
} {
  if (mode === 'standard') {
    return {
      miniBoss1: STANDARD_MINI_BOSS_1_SECONDS,
      miniBoss2: STANDARD_MINI_BOSS_2_SECONDS,
      overlord: STANDARD_OVERLORD_SPAWN_SECONDS,
      finalBoss: STANDARD_BOSS_SPAWN_SECONDS,
    };
  }
  return {
    miniBoss1: MINI_BOSS_1_SECONDS,
    miniBoss2: MINI_BOSS_2_SECONDS,
    overlord: OVERLORD_SPAWN_SECONDS,
    finalBoss: BOSS_SPAWN_SECONDS,
  };
}

export function getSpawnBatchSize(
  elapsedSeconds: number,
  mode: GameMode = 'campaign'
): number {
  const tScaled =
    (Math.max(0, elapsedSeconds) * RUN_TARGET_SECONDS) / getTargetDurationSeconds(mode);
  return tScaled > 160 ? 4 : tScaled > 60 ? 3 : tScaled > 10 ? 2 : 1;
}

export function getEliteSpawnInterval(mode: GameMode = 'campaign'): number {
  return Number((28 * getTimeScaleForMode(mode)).toFixed(2));
}

export function getInitialEliteTimer(mode: GameMode = 'campaign'): number {
  return Math.round(30 * getTimeScaleForMode(mode));
}

export function shouldAllowSwarmElite(
  elapsedSeconds: number,
  mode: GameMode = 'campaign'
): boolean {
  return (elapsedSeconds * RUN_TARGET_SECONDS) / getTargetDurationSeconds(mode) > 24;
}

export function getNextBonfireSpawnTime(
  mode: GameMode,
  spawnIndex: number
): number | null {
  if (!Number.isFinite(spawnIndex) || spawnIndex < 0) return null;
  const idx = Math.floor(spawnIndex);
  if (mode === 'endless') {
    return BONFIRE_ENDLESS_FIRST_SEC + idx * BONFIRE_ENDLESS_INTERVAL_SEC;
  }
  if (mode === 'standard') {
    return BONFIRE_STANDARD_TIMES[idx] ?? null;
  }
  return BONFIRE_CAMPAIGN_TIMES[idx] ?? null;
}

export function getBonfireIndexAfterTransition(
  nextMode: GameMode,
  elapsedSeconds: number
): number {
  if (nextMode !== 'endless') return 0;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < BONFIRE_ENDLESS_FIRST_SEC) {
    return 0;
  }
  return (
    Math.floor(
      (elapsedSeconds - BONFIRE_ENDLESS_FIRST_SEC) / BONFIRE_ENDLESS_INTERVAL_SEC
    ) + 1
  );
}

export function computeHeroStartingDamage(heroId: HeroId, meta: MetaUpgrades): number {
  const hero = HEROES[heroId];
  const zeroPassives = createZeroPassives();
  return computeWeaponStats(
    hero.startingWeapon,
    1,
    zeroPassives,
    false,
    meta.edge,
    hero.damageMult,
    meta.crown
  ).damage;
}

export function xpRequiredForLevel(level: number, mode: GameMode = 'campaign'): number {
  const safeLevel = Math.max(1, Math.floor(level));
  if (mode === 'standard') {
    return Math.round(
      24 + (safeLevel - 1) * 14.5 + Math.pow(safeLevel - 1, 1.4) * 4.5
    );
  }
  return Math.round(22 + (safeLevel - 1) * 26 + Math.pow(safeLevel - 1, 1.76) * 12);
}

function applyWeaponBranchToStats(
  id: WeaponId,
  stats: WeaponComputedStats,
  weaponBranches: WeaponBranches
): WeaponComputedStats {
  const choice: WeaponBranchChoice | undefined = weaponBranches[id];
  if (!choice) return stats;
  const cfg = WEAPON_BRANCH_TABLE[id];
  const branch = cfg?.branches[choice];
  if (!branch) return stats;
  const { effect } = branch;
  const out: WeaponComputedStats = { ...stats };
  if (typeof effect.damageMult === 'number') {
    out.damage = Math.max(1, Math.round(out.damage * effect.damageMult));
  }
  if (typeof effect.rangeMult === 'number') {
    out.range = Math.max(1, Math.round(out.range * effect.rangeMult));
  }
  if (typeof effect.countOverride === 'number') {
    out.count = Math.max(effect.minCount ?? 1, effect.countOverride);
  }
  if (typeof effect.countMult === 'number') {
    out.count = Math.max(effect.minCount ?? 1, Math.floor(out.count * effect.countMult));
  }
  if (typeof effect.pierceAdd === 'number') {
    out.pierce = Math.max(1, out.pierce + effect.pierceAdd);
  }
  if (typeof effect.countAdd === 'number') {
    const minCount = effect.minCount ?? 1;
    out.count = Math.max(minCount, out.count + effect.countAdd);
  }
  if (effect.replacePierceWithBounce) {
    out.pierce = 1;
    out.bounces = effect.replacePierceWithBounce.bounces;
    out.bounceRange = effect.replacePierceWithBounce.range;
    out.bounceDamageMult = effect.replacePierceWithBounce.damageMult;
  }
  if (typeof effect.throwSawEverySec === 'number') {
    out.throwSawEverySec = effect.throwSawEverySec;
    out.throwSawDistance = effect.throwSawDistance ?? 220;
  }
  if (typeof effect.novaFrostSlowStrengthMult === 'number') {
    const baseSlowStrength = 1 - BASE_FROST_SPEED_FACTOR;
    const boostedSlowStrength = Math.min(
      0.85,
      baseSlowStrength * effect.novaFrostSlowStrengthMult
    );
    out.frostSlowFactor = Number((1 - boostedSlowStrength).toFixed(2));
  }
  if (typeof effect.novaFrostDurationMult === 'number') {
    out.frostDurationMult = effect.novaFrostDurationMult;
  }
  if (typeof effect.novaBurnDurationMult === 'number') {
    out.burnDurationMult = effect.novaBurnDurationMult;
  }
  if (typeof effect.seekerExplodeRadius === 'number') {
    out.explodeRadius = effect.seekerExplodeRadius;
    out.explodeDamageMult = effect.seekerExplodeDamageMult ?? 0.8;
  }
  return out;
}

export function computeWeaponStats(
  id: WeaponId,
  level: number,
  passives: PassiveLevels,
  evolved = false,
  metaEdgeRank = 0,
  heroDamageMult = 1,
  metaCrownRank = 0,
  metaHourglassRank = 0,
  weaponBranches: WeaponBranches = {}
): WeaponComputedStats {
  const lv = Math.max(1, Math.min(MAX_WEAPON_LEVEL, level));
  // Tempered player Might scaling so late-game evolutions stay impactful without melting bosses
  const mightMult =
    (1 + passives.might * 0.14) *
    (1 + metaEdgeRank * 0.06 + metaCrownRank * 0.05) *
    heroDamageMult;
  const hasteMult = Math.max(
    0.42,
    1 - passives.haste * 0.08 - metaHourglassRank * 0.04
  );

  let baseStats: WeaponComputedStats;

  if (evolved) {
    switch (id) {
      case 'pulse':
        baseStats = {
          damage: Math.round(31 * mightMult),
          cooldown: Number((0.18 * hasteMult).toFixed(2)),
          count: 5,
          range: 560,
          pierce: 3,
          burstCount: 2,
        };
        break;
      case 'blades':
        baseStats = {
          damage: Math.round(42 * mightMult),
          cooldown: 0.21,
          count: 6,
          range: 124,
          pierce: 99,
        };
        break;
      case 'arc':
        baseStats = {
          damage: Math.round(58 * mightMult),
          cooldown: Number((0.56 * hasteMult).toFixed(2)),
          count: 9,
          range: 420,
          pierce: 1,
        };
        break;
      case 'nova':
        baseStats = {
          damage: Math.round(64 * mightMult),
          cooldown: Number((0.92 * hasteMult).toFixed(2)),
          count: 1,
          range: 270,
          pierce: 99,
        };
        break;
      case 'seeker':
        baseStats = {
          damage: Math.round(74 * mightMult),
          cooldown: Number((0.62 * hasteMult).toFixed(2)),
          count: 5,
          range: 640,
          pierce: 1,
        };
        break;
      case 'cleaver':
        baseStats = {
          damage: Math.round(82 * mightMult),
          cooldown: Number((0.52 * hasteMult).toFixed(2)),
          count: 3,
          range: 245,
          pierce: 99,
        };
        break;
      case 'mine':
        baseStats = {
          damage: Math.round(88 * mightMult),
          cooldown: Number((1.15 * hasteMult).toFixed(2)),
          count: 3,
          range: 150,
          pierce: 99,
        };
        break;
      case 'lance':
        baseStats = {
          damage: Math.round(66 * mightMult),
          cooldown: Number((0.46 * hasteMult).toFixed(2)),
          count: 4,
          range: 580,
          pierce: 6,
        };
        break;
      case 'flail':
        baseStats = {
          damage: Math.round(78 * mightMult),
          cooldown: Number((0.74 * hasteMult).toFixed(2)),
          count: 2,
          range: 195,
          pierce: 99,
        };
        break;
      case 'lamp':
        baseStats = {
          damage: Math.round(36 * mightMult),
          cooldown: Number((0.35 * hasteMult).toFixed(2)),
          count: 3,
          range: 175,
          pierce: 99,
        };
        break;
    }
    return applyWeaponBranchToStats(id, baseStats, weaponBranches);
  }

  switch (id) {
    case 'pulse':
      baseStats = {
        damage: Math.round((14 + (lv - 1) * 4) * mightMult),
        cooldown: Number((Math.max(0.21, 0.45 - (lv - 1) * 0.05) * hasteMult).toFixed(2)),
        count: Math.min(5, 1 + lv),
        range: 480 + (lv - 1) * 18,
        pierce: lv >= 3 ? 2 : 1,
        burstCount: lv >= 3 ? 2 : 1,
      };
      break;
    case 'blades':
      baseStats = {
        damage: Math.round((17 + (lv - 1) * 5.5) * mightMult),
        cooldown: 0.25,
        count: Math.min(5, 1 + lv),
        range: 80 + (lv - 1) * 8,
        pierce: 99,
      };
      break;
    case 'arc':
      baseStats = {
        damage: Math.round((22 + (lv - 1) * 7.5) * mightMult),
        cooldown: Number((Math.max(0.62, 1.32 - (lv - 1) * 0.13) * hasteMult).toFixed(2)),
        count: 2 + lv,
        range: 300 + (lv - 1) * 20,
        pierce: 1,
      };
      break;
    case 'nova':
      baseStats = {
        damage: Math.round((24 + (lv - 1) * 8) * mightMult),
        cooldown: Number((Math.max(0.96, 2.1 - (lv - 1) * 0.2) * hasteMult).toFixed(2)),
        count: 1,
        range: 140 + (lv - 1) * 22,
        pierce: 99,
      };
      break;
    case 'seeker':
      baseStats = {
        damage: Math.round((28 + (lv - 1) * 9.5) * mightMult),
        cooldown: Number((Math.max(0.68, 1.5 - (lv - 1) * 0.14) * hasteMult).toFixed(2)),
        count: lv >= 5 ? 4 : lv >= 3 ? 3 : lv >= 2 ? 2 : 1,
        range: 560,
        pierce: 1,
      };
      break;
    case 'cleaver':
      baseStats = {
        damage: Math.round((30 + (lv - 1) * 10) * mightMult),
        cooldown: Number((Math.max(0.6, 1.08 - (lv - 1) * 0.1) * hasteMult).toFixed(2)),
        count: lv >= 4 ? 2 : 1,
        range: 155 + (lv - 1) * 16,
        pierce: 99,
      };
      break;
    case 'mine':
      baseStats = {
        damage: Math.round((36 + (lv - 1) * 11) * mightMult),
        cooldown: Number((Math.max(1.3, 2.2 - (lv - 1) * 0.18) * hasteMult).toFixed(2)),
        count: lv >= 4 ? 2 : 1,
        range: 92 + (lv - 1) * 12,
        pierce: 99,
      };
      break;
    case 'lance':
      baseStats = {
        damage: Math.round((27 + (lv - 1) * 8.5) * mightMult),
        cooldown: Number((Math.max(0.54, 0.96 - (lv - 1) * 0.08) * hasteMult).toFixed(2)),
        count: lv >= 4 ? 3 : lv >= 2 ? 2 : 1,
        range: 460 + (lv - 1) * 22,
        pierce: 3 + Math.floor(lv / 2),
      };
      break;
    case 'flail':
      baseStats = {
        damage: Math.round((31 + (lv - 1) * 10) * mightMult),
        cooldown: Number((Math.max(0.84, 1.45 - (lv - 1) * 0.12) * hasteMult).toFixed(2)),
        count: 1,
        range: 120 + (lv - 1) * 14,
        pierce: 99,
      };
      break;
    case 'lamp':
      baseStats = {
        damage: Math.round((15 + (lv - 1) * 4.5) * mightMult),
        cooldown: Number((Math.max(0.42, 0.68 - (lv - 1) * 0.05) * hasteMult).toFixed(2)),
        count: lv >= 4 ? 2 : 1,
        range: 125 + (lv - 1) * 10,
        pierce: 99,
      };
      break;
  }

  return applyWeaponBranchToStats(id, baseStats, weaponBranches);
}

export function computeMoveSpeed(
  heroId: HeroId,
  passives: PassiveLevels,
  metaStrideRank = 0
): number {
  const base = HEROES[heroId].moveSpeed;
  return Math.round(base * (1 + passives.haste * 0.07 + metaStrideRank * 0.06));
}

export function computePickupRadius(passives: PassiveLevels, metaSoulLampRank = 0): number {
  return Math.round(96 * (1 + passives.magnet * 0.35 + metaSoulLampRank * 0.12));
}

export function computeWaveNumber(
  elapsedSeconds: number,
  mode: GameMode = 'campaign'
): number {
  const targetSeconds = getTargetDurationSeconds(mode);
  return Math.max(
    1,
    Math.floor((Math.max(0, elapsedSeconds) * RUN_TARGET_SECONDS) / (30 * targetSeconds)) + 1
  );
}

export function computeWaveDifficulty(
  elapsedSeconds: number,
  mapId: MapId = 'courtyard',
  campaignStage = 1,
  difficulty: DifficultyId = 'medium',
  mode: GameMode = 'campaign'
): WaveDifficulty {
  const t = Math.max(0, elapsedSeconds);
  const targetSeconds = getTargetDurationSeconds(mode);
  const tScaled = (t * RUN_TARGET_SECONDS) / targetSeconds;
  const rawProgress = t / targetSeconds;
  const progress = rawProgress <= 1 ? rawProgress : 1 + (rawProgress - 1) * 0.9;
  const stageScale = Math.max(0, campaignStage - 1);
  const diffCfg = DIFFICULTY_CONFIGS[difficulty] ?? DIFFICULTY_CONFIGS.medium;
  const mapMult = MAP_CONFIGS[mapId].speedMultiplier + stageScale * 0.06;

  const baseSpawnInterval = Math.max(
    0.12,
    1.18 - Math.min(1.02, progress * 0.92) - stageScale * 0.05
  );
  const spawnInterval = Math.max(0.1, baseSpawnInterval * diffCfg.spawnIntervalMult);
  const maxEnemies = Math.round(
    (22 + Math.min(140, progress * 88) + stageScale * 14) * diffCfg.maxEnemiesMult
  );
  const hpMultiplier =
    (1 + progress * 2.55 + (progress > 1 ? Math.pow(progress - 1, 1.38) * 1.55 : 0)) *
    (1 + stageScale * 0.85) *
    diffCfg.enemyHpMult;
  const speedMultiplier =
    (1 + Math.min(0.68, progress * 0.4)) * mapMult * diffCfg.enemySpeedMult;

  let subWaveCode = '1A';
  if (tScaled >= 180) subWaveCode = '4B';
  else if (tScaled >= 150) subWaveCode = '4A';
  else if (tScaled >= 120) subWaveCode = '3B';
  else if (tScaled >= 90) subWaveCode = '3A';
  else if (tScaled >= 60) subWaveCode = '2B';
  else if (tScaled >= 35) subWaveCode = '2A';
  else if (tScaled >= 18) subWaveCode = '1B';

  const slimeWeight = Math.max(10, 82 - tScaled * 0.45);
  const batWeight = tScaled < 10 ? 0 : Math.min(34, (tScaled - 10) * 0.48);
  const waspWeight = tScaled < 16 ? 0 : Math.min(28, (tScaled - 16) * 0.4);
  const spiderWeight = tScaled < 20 ? 0 : Math.min(30, (tScaled - 20) * 0.42);
  const bomberWeight = tScaled < 22 ? 0 : Math.min(32, (tScaled - 22) * 0.42);
  const skeletonWeight = tScaled < 28 ? 0 : Math.min(32, (tScaled - 28) * 0.4);
  const cultistWeight = tScaled < 34 ? 0 : Math.min(24, (tScaled - 34) * 0.32);
  const shieldmanWeight = tScaled < 40 ? 0 : Math.min(28, (tScaled - 40) * 0.36);
  const wraithWeight = tScaled < 46 ? 0 : Math.min(28, (tScaled - 46) * 0.35);
  const leechWeight = tScaled < 54 ? 0 : Math.min(25, (tScaled - 54) * 0.32);
  const menderWeight = tScaled < 64 ? 0 : Math.min(22, (tScaled - 64) * 0.28);
  const golemWeight = tScaled < 76 ? 0 : Math.min(22, (tScaled - 76) * 0.25);

  return {
    spawnInterval: Number(spawnInterval.toFixed(2)),
    maxEnemies,
    hpMultiplier: Number(hpMultiplier.toFixed(2)),
    speedMultiplier: Number(speedMultiplier.toFixed(2)),
    subWaveCode,
    weights: {
      slime: Math.round(slimeWeight),
      bat: Math.round(batWeight),
      wasp: Math.round(waspWeight),
      spider: Math.round(spiderWeight),
      bomber: Math.round(bomberWeight),
      skeleton: Math.round(skeletonWeight),
      cultist: Math.round(cultistWeight),
      shieldman: Math.round(shieldmanWeight),
      wraith: Math.round(wraithWeight),
      leech: Math.round(leechWeight),
      mender: Math.round(menderWeight),
      golem: Math.round(golemWeight),
    },
  };
}

export function canWeaponEvolve(weapon: WeaponState, passives: PassiveLevels): boolean {
  if (weapon.evolved || weapon.level < MAX_WEAPON_LEVEL) return false;
  const reqPassive = WEAPON_EVOLUTION_PAIRS[weapon.id];
  return passives[reqPassive] >= 1;
}

function padDraftWithBonusCards(
  picked: UpgradeOption[],
  rng: () => number,
  avoidIds?: ReadonlySet<string>
): UpgradeOption[] {
  if (picked.length >= 3) return picked.slice(0, 3);
  const existingIds = new Set(picked.map((o) => o.id));
  const pool = BONUS_UPGRADE_OPTIONS.map((o) => ({ ...o }));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (avoidIds && avoidIds.size > 0) {
    pool.sort((a, b) => (avoidIds.has(a.id) ? 1 : 0) - (avoidIds.has(b.id) ? 1 : 0));
  }
  const result = [...picked];
  for (const bonus of pool) {
    if (result.length >= 3) break;
    if (!existingIds.has(bonus.id)) {
      result.push(bonus);
      existingIds.add(bonus.id);
    }
  }
  return result;
}

export function generateUpgradeDraft(
  weapons: WeaponState[],
  passives: PassiveLevels,
  rng: () => number = Math.random
): UpgradeOption[] {
  const evolutions: UpgradeOption[] = [];
  const pool: UpgradeOption[] = [];

  for (const w of weapons) {
    if (canWeaponEvolve(w, passives)) {
      evolutions.push({
        id: `evolve:${w.id}`,
        kind: 'evolution',
        targetId: w.id,
        nextLevel: MAX_WEAPON_LEVEL + 1,
        isNew: false,
        accentColor: '#f2cf7e',
        pairedPassive: WEAPON_EVOLUTION_PAIRS[w.id],
      });
    }
  }

  for (const id of Object.keys(WEAPON_COLORS) as WeaponId[]) {
    const existing = weapons.find((w) => w.id === id);
    if (!existing && weapons.length >= MAX_WEAPON_SLOTS) continue;
    const currentLv = existing ? existing.level : 0;
    if (currentLv < MAX_WEAPON_LEVEL) {
      pool.push({
        id: `weapon:${id}`,
        kind: 'weapon',
        targetId: id,
        nextLevel: currentLv + 1,
        isNew: !existing,
        accentColor: WEAPON_COLORS[id],
        pairedPassive: WEAPON_EVOLUTION_PAIRS[id],
      });
    }
  }

  const ownedPassiveCount = (Object.values(passives) as number[]).filter((lv) => lv > 0).length;
  for (const id of Object.keys(PASSIVE_COLORS) as PassiveId[]) {
    const currentLv = passives[id];
    if (currentLv === 0 && ownedPassiveCount >= MAX_PASSIVE_SLOTS) continue;
    if (currentLv < MAX_PASSIVE_LEVEL) {
      pool.push({
        id: `passive:${id}`,
        kind: 'passive',
        targetId: id,
        nextLevel: currentLv + 1,
        isNew: currentLv === 0,
        accentColor: PASSIVE_COLORS[id],
      });
    }
  }

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const picked = [...evolutions.slice(0, 1), ...shuffled].slice(0, 3);
  return padDraftWithBonusCards(picked, rng);
}

export function clampFlame(value: number): number {
  if (!Number.isFinite(value)) return FLAME_START;
  return Math.max(FLAME_MIN, Math.min(FLAME_MAX, Math.round(value)));
}

export function getFlameTier(flame: number): FlameTier {
  const f = clampFlame(flame);
  if (f <= FLAME_EMBER_MAX) return 'ember';
  if (f <= FLAME_BURNING_MAX) return 'burning';
  return 'blazing';
}

export function getFlameEffects(flame: number): {
  tier: FlameTier;
  lightMult: number;
  damageMult: number;
} {
  const tier = getFlameTier(flame);
  if (tier === 'ember') {
    return { tier, lightMult: 0.7, damageMult: 1.0 };
  }
  if (tier === 'burning') {
    return { tier, lightMult: 1.0, damageMult: 1.1 };
  }
  return { tier, lightMult: 1.3, damageMult: 1.2 };
}

export function applyNormalKillFlameWithCap(
  flame: number,
  recentKillTimes: readonly number[],
  gameTimeSec: number
): { flame: number; recentKillTimes: number[]; gained: number } {
  const current = clampFlame(flame);
  const cutoff = gameTimeSec - 1;
  const active = recentKillTimes.filter((t) => t > cutoff && t <= gameTimeSec + 1e-6);
  if (active.length >= FLAME_NORMAL_GAIN_CAP_PER_SEC) {
    return { flame: current, recentKillTimes: active, gained: 0 };
  }
  const nextFlame = clampFlame(current + FLAME_GAIN_NORMAL);
  return {
    flame: nextFlame,
    recentKillTimes: [...active, gameTimeSec],
    gained: nextFlame - current,
  };
}

export function canForgeUpgradeOption(opt: UpgradeOption): boolean {
  if (opt.kind !== 'weapon' && opt.kind !== 'passive') return false;
  const maxLv = opt.kind === 'weapon' ? MAX_WEAPON_LEVEL : MAX_PASSIVE_LEVEL;
  return opt.nextLevel >= 1 && opt.nextLevel <= maxLv - 1;
}

export function getForgedTargetLevel(opt: UpgradeOption): number {
  if (!canForgeUpgradeOption(opt)) return opt.nextLevel;
  const maxLv = opt.kind === 'weapon' ? MAX_WEAPON_LEVEL : MAX_PASSIVE_LEVEL;
  return Math.min(maxLv, opt.nextLevel + 1);
}

function buildEligibleUpgradeCandidates(
  weapons: WeaponState[],
  passives: PassiveLevels
): { evolutions: UpgradeOption[]; pool: UpgradeOption[] } {
  const evolutions: UpgradeOption[] = [];
  const pool: UpgradeOption[] = [];

  for (const w of weapons) {
    if (canWeaponEvolve(w, passives)) {
      evolutions.push({
        id: `evolve:${w.id}`,
        kind: 'evolution',
        targetId: w.id,
        nextLevel: MAX_WEAPON_LEVEL + 1,
        isNew: false,
        accentColor: '#f2cf7e',
        pairedPassive: WEAPON_EVOLUTION_PAIRS[w.id],
      });
    }
  }

  for (const id of Object.keys(WEAPON_COLORS) as WeaponId[]) {
    const existing = weapons.find((w) => w.id === id);
    if (!existing && weapons.length >= MAX_WEAPON_SLOTS) continue;
    const currentLv = existing ? existing.level : 0;
    if (currentLv < MAX_WEAPON_LEVEL) {
      pool.push({
        id: `weapon:${id}`,
        kind: 'weapon',
        targetId: id,
        nextLevel: currentLv + 1,
        isNew: !existing,
        accentColor: WEAPON_COLORS[id],
        pairedPassive: WEAPON_EVOLUTION_PAIRS[id],
      });
    }
  }

  const ownedPassiveCount = (Object.values(passives) as number[]).filter((lv) => lv > 0).length;
  for (const id of Object.keys(PASSIVE_COLORS) as PassiveId[]) {
    const currentLv = passives[id];
    if (currentLv === 0 && ownedPassiveCount >= MAX_PASSIVE_SLOTS) continue;
    if (currentLv < MAX_PASSIVE_LEVEL) {
      pool.push({
        id: `passive:${id}`,
        kind: 'passive',
        targetId: id,
        nextLevel: currentLv + 1,
        isNew: currentLv === 0,
        accentColor: PASSIVE_COLORS[id],
      });
    }
  }

  return { evolutions, pool };
}

export function generateRerollUpgradeDraft(
  currentOptions: readonly UpgradeOption[],
  weapons: WeaponState[],
  passives: PassiveLevels,
  rng: () => number = Math.random
): { options: UpgradeOption[]; hasAlternatives: boolean } {
  const { evolutions, pool } = buildEligibleUpgradeCandidates(weapons, passives);
  const currentIds = new Set(currentOptions.map((o) => o.id));

  // Keep any currently shown evolution cards (if still eligible)
  const keptEvolutions: UpgradeOption[] = [];
  for (const opt of currentOptions) {
    if (opt.kind === 'evolution') {
      const match = evolutions.find((e) => e.id === opt.id);
      if (match) keptEvolutions.push(match);
    }
  }
  if (keptEvolutions.length === 0 && evolutions.length > 0 && currentOptions.some((o) => o.kind === 'evolution')) {
    keptEvolutions.push(evolutions[0]);
  }

  const keptEvoIds = new Set(keptEvolutions.map((e) => e.id));
  const otherEvolutions = evolutions.filter((e) => !keptEvoIds.has(e.id) && !currentIds.has(e.id));
  const otherPool = pool.filter((o) => !currentIds.has(o.id));
  const samePool = pool.filter((o) => currentIds.has(o.id));

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const hasAlternatives = otherPool.length > 0 || otherEvolutions.length > 0;
  if (!hasAlternatives) {
    return {
      options: currentOptions.map((o) => ({ ...o })),
      hasAlternatives: false,
    };
  }

  const remainingSlots = Math.max(0, 3 - keptEvolutions.length);
  const nonCurrentCandidates = [...otherEvolutions, ...shuffle(otherPool)];
  const fallbackSame = shuffle(samePool);
  const filled = [...nonCurrentCandidates, ...fallbackSame].slice(0, remainingSlots);
  const picked = padDraftWithBonusCards([...keptEvolutions, ...filled].slice(0, 3), rng, currentIds);

  if (picked.length === 0) {
    return {
      options: currentOptions.map((o) => ({ ...o })),
      hasAlternatives: false,
    };
  }

  return {
    options: picked,
    hasAlternatives: true,
  };
}

export function applyUpgradeChoiceToLoadout(params: {
  option: UpgradeOption;
  weapons: WeaponState[];
  passives: PassiveLevels;
  hp: number;
  maxHp: number;
  score: number;
  goldEarned?: number;
  bonusDamagePct?: number;
  bloodSacrificeCount?: number;
  forge?: boolean;
}): {
  weapons: WeaponState[];
  passives: PassiveLevels;
  hp: number;
  maxHp: number;
  score: number;
  goldEarned: number;
  bonusDamagePct: number;
} {
  const { option, weapons, passives } = params;
  const forge = Boolean(params.forge) && canForgeUpgradeOption(option);
  const nextWeapons = weapons.map((w) => ({ ...w }));
  const nextPassives: PassiveLevels = { ...passives };
  let hp = params.hp;
  let maxHp = params.maxHp;
  let score = params.score;
  let goldEarned = params.goldEarned ?? 0;
  let bonusDamagePct = params.bonusDamagePct ?? 0;

  if (option.kind === 'evolution') {
    const id = option.targetId as WeaponId;
    const existing = nextWeapons.find((w) => w.id === id);
    if (existing) {
      existing.evolved = true;
      existing.level = MAX_WEAPON_LEVEL;
    }
  } else if (option.kind === 'weapon') {
    const id = option.targetId as WeaponId;
    const existing = nextWeapons.find((w) => w.id === id);
    const levelGain = forge ? 2 : 1;
    if (existing) {
      existing.level = Math.min(MAX_WEAPON_LEVEL, existing.level + levelGain);
    } else {
      nextWeapons.push({
        id,
        level: Math.min(MAX_WEAPON_LEVEL, levelGain),
        evolved: false,
        cooldownTimer: 0.05,
        damageDealt: 0,
      });
    }
  } else if (option.kind === 'bonus') {
    const bid = option.targetId as BonusUpgradeId;
    if (bid === 'bonus_damage') {
      bonusDamagePct += BONUS_DAMAGE_PCT_PER_PICK;
    } else if (bid === 'bonus_heal') {
      hp = Math.min(maxHp, hp + BONUS_HEAL_AMOUNT);
    } else if (bid === 'bonus_gold') {
      goldEarned += BONUS_GOLD_AMOUNT;
    }
  } else {
    const id = option.targetId as PassiveId;
    const levelGain = forge ? 2 : 1;
    if (nextPassives[id] < MAX_PASSIVE_LEVEL) {
      const gained = Math.min(levelGain, MAX_PASSIVE_LEVEL - nextPassives[id]);
      nextPassives[id] += gained;
      if (id === 'vitality' && gained > 0) {
        const sacFactor = Math.pow(
          1 - BONFIRE_SACRIFICE_HP_LOSS_RATIO,
          Math.max(0, Math.floor(params.bloodSacrificeCount ?? 0))
        );
        maxHp += Math.max(1, Math.round(25 * gained * sacFactor));
        hp = Math.min(maxHp, hp + 35 * gained);
      }
    } else {
      hp = Math.min(maxHp, hp + 35);
      score += 500;
    }
  }

  return {
    weapons: nextWeapons,
    passives: nextPassives,
    hp,
    maxHp,
    score,
    goldEarned,
    bonusDamagePct,
  };
}

export function circlesOverlap(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const rSum = ar + br;
  return dx * dx + dy * dy <= rSum * rSum;
}

export function normalizeArenaCoord(val: number, halfExtent: number): number {
  if (halfExtent <= 0) return 0;
  return Math.max(-1, Math.min(1, val / halfExtent));
}

export function checkRunOutcome(params: {
  hp: number;
  elapsedSeconds: number;
  bossDefeated: boolean;
  mode: GameMode;
  campaignStage?: number;
  campaignMaxStages?: number;
}): 'playing' | 'victory' | 'defeat' | 'next_stage' {
  if (params.hp <= 0) {
    return 'defeat';
  }
  if (
    params.mode === 'standard' &&
    (params.bossDefeated || params.elapsedSeconds >= STANDARD_RUN_TARGET_SECONDS)
  ) {
    return 'victory';
  }
  if (params.mode === 'campaign' && (params.bossDefeated || params.elapsedSeconds >= RUN_TARGET_SECONDS)) {
    const stage = params.campaignStage ?? 1;
    const maxStages = params.campaignMaxStages ?? CAMPAIGN_STAGE_ORDER.length;
    return stage >= maxStages ? 'victory' : 'next_stage';
  }
  return 'playing';
}
