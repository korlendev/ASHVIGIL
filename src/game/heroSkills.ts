import type {
  HeroId,
  HeroSkillBannerEvent,
  HeroSkillHudSnapshot,
  HeroSkillId,
  HeroSkillSlot,
  HeroSkillSnapshotItem,
  MetaUpgrades,
  PassiveLevels,
  SkillAimShape,
} from './types';

export interface SkillAimMetadata {
  shape: SkillAimShape;
  minRange?: number;
  maxRange?: number;
  zoneRadius?: number;
  selectionRadius?: number;
  arrowTravelRange?: number;
  frontOffset?: number;
  forwardSpan?: number;
  backSpan?: number;
  laneSpacing?: number;
}

export const HERO_SKILL_SLOTS: readonly HeroSkillSlot[] = ['skill1', 'skill2', 'ultimate'];

// Đợt 2/5 enables active skills across all 5 heroes.
export const ENABLED_HERO_SKILL_HEROES: ReadonlySet<HeroId> = new Set<HeroId>([
  'volt',
  'paladin',
  'ranger',
  'pyro',
  'reaper',
]);

export const SKILL_INPUT_BUFFER_SECONDS = 0.3;
export const SKILL_UNLOCK_BANNER_SECONDS = 1.5;
export const SKILL_CAST_ANIM_DURATION = 0.32;

export const PLAYER_SHIELD_MAX_RATIO = 0.4;
export const SKILL_HEAL_MAX_RATIO = 0.12;

export const ULTIMATE_KILL_CDR_NORMAL = 0.15;
export const ULTIMATE_KILL_CDR_ELITE = 3.0;
export const ULTIMATE_KILL_CDR_CYCLE_CAP = 16.0;

export const BOSS_MAX_SLOW_RATIO = 0.25;

export const BOSS_SKILL_DAMAGE_CAPS: Record<HeroSkillSlot, number> = {
  skill1: 0.03,
  skill2: 0.05,
  ultimate: 0.12,
};

export interface SkillMilestoneSpec {
  maxRank: number;
  rankLevels: readonly number[];
}

export const SKILL_UNLOCK_MILESTONES: Record<HeroSkillSlot, SkillMilestoneSpec> = {
  skill1: { maxRank: 3, rankLevels: [1, 3, 5] },
  skill2: { maxRank: 2, rankLevels: [5, 6] },
  ultimate: { maxRank: 2, rankLevels: [7, 9] },
};

// Independent skill cooldowns (never reduced by passive haste or meta hourglass).
export const SKILL_COOLDOWNS: Record<HeroSkillSlot, readonly number[]> = {
  skill1: [8, 7.5, 7],
  skill2: [16, 14.5],
  ultimate: [40, 38],
};

export const HERO_SKILL_IDS: Record<HeroId, Record<HeroSkillSlot, HeroSkillId>> = {
  volt: {
    skill1: 'volt_c1',
    skill2: 'volt_c2',
    ultimate: 'volt_ult',
  },
  paladin: {
    skill1: 'paladin_c1',
    skill2: 'paladin_c2',
    ultimate: 'paladin_ult',
  },
  ranger: {
    skill1: 'ranger_c1',
    skill2: 'ranger_c2',
    ultimate: 'ranger_ult',
  },
  pyro: {
    skill1: 'pyro_c1',
    skill2: 'pyro_c2',
    ultimate: 'pyro_ult',
  },
  reaper: {
    skill1: 'reaper_c1',
    skill2: 'reaper_c2',
    ultimate: 'reaper_ult',
  },
};

export interface VoltSkillSpec {
  skill1: {
    baseDamage: readonly [number, number, number];
    coneDeg: readonly [number, number, number];
    range: readonly [number, number, number];
    markDuration: number;
    aim: SkillAimMetadata;
  };
  skill2: {
    baseDamage: readonly [number, number];
    dashDistance: readonly [number, number];
    dashDuration: number;
    hitWidth: number;
    comboRadius: number;
    comboBonusMult: number;
    comboSkill1Refund: number;
    aim: SkillAimMetadata;
  };
  ultimate: {
    baseDamage: readonly [number, number];
    strikeCount: readonly [number, number];
    duration: number;
    radius: number;
    telegraphSeconds: number;
    aim: SkillAimMetadata;
  };
}

export interface PaladinSkillSpec {
  skill1: {
    baseDamage: readonly [number, number, number];
    coneDeg: number;
    range: readonly [number, number, number];
    knockback: number;
    markDuration: number;
    aim: SkillAimMetadata;
  };
  skill2: {
    baseDamagePerTick: readonly [number, number];
    radius: readonly [number, number];
    duration: number;
    tickInterval: number;
    damageReduction: readonly [number, number];
    totalHealRatio: readonly [number, number];
    comboDamageBonus: number;
    comboSlowNormal: number;
    comboSlowBoss: number;
    aim: SkillAimMetadata;
  };
  ultimate: {
    baseDamagePerWave: readonly [number, number];
    waveCount: number;
    waveInterval: number;
    waveRadius: number;
    shieldRatio: readonly [number, number];
    shieldDuration: number;
    knockback: number;
    bossSlowRatio: number;
    bossSlowDuration: number;
    aim: SkillAimMetadata;
  };
}

export interface RangerSkillSpec {
  skill1: {
    baseDamage: readonly [number, number, number];
    arrowCount: readonly [number, number, number];
    pierce: readonly [number, number, number];
    arrowSpeed: number;
    arrowLife: number;
    comboBonusMult: number;
    comboSpikeCount: number;
    comboSpikeRadius: number;
    comboSpikeRatio: number;
    aim: SkillAimMetadata;
  };
  skill2: {
    baseDamagePerTick: readonly [number, number];
    radius: readonly [number, number];
    duration: number;
    tickInterval: number;
    slowNormal: number;
    slowBoss: number;
    markDuration: number;
    markGraceAfterLeave: number;
    aim: SkillAimMetadata;
  };
  ultimate: {
    baseDamagePerWave: readonly [number, number];
    targetCount: readonly [number, number];
    waveCount: number;
    duration: number;
    radius: number;
    rootedBonusMult: number;
    telegraphSeconds: number;
    aim: SkillAimMetadata;
  };
}

export interface PyroSkillSpec {
  skill1: {
    baseDamage: readonly [number, number, number];
    coneDeg: readonly [number, number, number];
    range: readonly [number, number, number];
    burnDuration: number;
    aim: SkillAimMetadata;
  };
  skill2: {
    shieldRatio: readonly [number, number];
    shieldDuration: number;
    auraRadius: number;
    baseDamagePerTick: readonly [number, number];
    tickInterval: number;
    comboRadius: number;
    comboDetonateDamage: readonly [number, number];
    comboBurnRefresh: number;
    aim: SkillAimMetadata;
  };
  ultimate: {
    baseDamagePerWave: readonly [number, number];
    ringRadii: readonly [number, number, number];
    telegraphSeconds: number;
    waveInterval: number;
    burnDuration: number;
    damageReduction: number;
    damageReductionDuration: number;
    aim: SkillAimMetadata;
  };
}

export interface ReaperSkillSpec {
  skill1: {
    targetCount: readonly [number, number, number];
    baseDamagePerTick: readonly [number, number, number];
    tickInterval: number;
    markDuration: number;
    damageAmplify: readonly [number, number, number];
    killHealRatio: number;
    aim: SkillAimMetadata;
  };
  skill2: {
    pullRadius: readonly [number, number];
    pullDuration: number;
    slashRadius: number;
    baseDamage: readonly [number, number];
    shieldPerHitRatio: number;
    maxCastShieldRatio: number;
    shieldDuration: number;
    comboDamageMult: number;
    comboSpreadCount: number;
    comboSpreadRadius: number;
    aim: SkillAimMetadata;
  };
  ultimate: {
    sweepCount: number;
    duration: number;
    baseDamagePerSweep: readonly [number, number];
    sweepHalfWidth: number;
    eliteBossHealRatio: number;
    comboDamageMult: number;
    aim: SkillAimMetadata;
  };
}

export const HERO_SKILLS_CONFIG: {
  volt: VoltSkillSpec;
  paladin: PaladinSkillSpec;
  ranger: RangerSkillSpec;
  pyro: PyroSkillSpec;
  reaper: ReaperSkillSpec;
} = {
  volt: {
    skill1: {
      baseDamage: [55, 75, 100],
      coneDeg: [100, 120, 140],
      range: [155, 170, 185],
      markDuration: 4.5,
      aim: { shape: 'cone' },
    },
    skill2: {
      baseDamage: [90, 130],
      dashDistance: [220, 260],
      dashDuration: 0.22,
      hitWidth: 38,
      comboRadius: 120,
      comboBonusMult: 0.6,
      comboSkill1Refund: 3,
      aim: { shape: 'line' },
    },
    ultimate: {
      baseDamage: [120, 160],
      strikeCount: [8, 10],
      duration: 2.5,
      radius: 85,
      telegraphSeconds: 0.15,
      aim: { shape: 'point', minRange: 70, maxRange: 380, zoneRadius: 170 },
    },
  },
  paladin: {
    skill1: {
      baseDamage: [50, 70, 95],
      coneDeg: 120,
      range: [135, 150, 165],
      knockback: 260,
      markDuration: 4.5,
      aim: { shape: 'cone' },
    },
    skill2: {
      baseDamagePerTick: [25, 35],
      radius: [145, 165],
      duration: 5.0,
      tickInterval: 0.5,
      damageReduction: [0.25, 0.3],
      totalHealRatio: [0.06, 0.08],
      comboDamageBonus: 0.4,
      comboSlowNormal: 0.2,
      comboSlowBoss: 0.15,
      aim: { shape: 'self' },
    },
    ultimate: {
      baseDamagePerWave: [180, 240],
      waveCount: 2,
      waveInterval: 0.35,
      waveRadius: 320,
      shieldRatio: [0.3, 0.4],
      shieldDuration: 6.0,
      knockback: 300,
      bossSlowRatio: 0.25,
      bossSlowDuration: 1.5,
      aim: { shape: 'self' },
    },
  },
  ranger: {
    skill1: {
      baseDamage: [38, 44, 50],
      arrowCount: [3, 5, 7],
      pierce: [2, 3, 4],
      arrowSpeed: 720,
      arrowLife: 0.9,
      comboBonusMult: 0.5,
      comboSpikeCount: 2,
      comboSpikeRadius: 90,
      comboSpikeRatio: 0.6,
      aim: { shape: 'cone', arrowTravelRange: 720 * 0.9 },
    },
    skill2: {
      baseDamagePerTick: [22, 32],
      radius: [125, 145],
      duration: 4.5,
      tickInterval: 0.5,
      slowNormal: 0.5,
      slowBoss: 0.25,
      markDuration: 5.0,
      markGraceAfterLeave: 1.5,
      aim: { shape: 'point', minRange: 70, maxRange: 360 },
    },
    ultimate: {
      baseDamagePerWave: [85, 115],
      targetCount: [3, 4],
      waveCount: 5,
      duration: 2.5,
      radius: 95,
      rootedBonusMult: 0.25,
      telegraphSeconds: 0.2,
      aim: { shape: 'point', minRange: 70, maxRange: 440, selectionRadius: 260 },
    },
  },
  pyro: {
    skill1: {
      baseDamage: [48, 68, 90],
      coneDeg: [95, 105, 115],
      range: [145, 160, 175],
      burnDuration: 3.5,
      aim: { shape: 'cone' },
    },
    skill2: {
      shieldRatio: [0.2, 0.25],
      shieldDuration: 6.0,
      auraRadius: 90,
      baseDamagePerTick: [30, 45],
      tickInterval: 0.5,
      comboRadius: 260,
      comboDetonateDamage: [75, 105],
      comboBurnRefresh: 3.5,
      aim: { shape: 'self' },
    },
    ultimate: {
      baseDamagePerWave: [145, 195],
      ringRadii: [145, 225, 305],
      telegraphSeconds: 0.25,
      waveInterval: 0.42,
      burnDuration: 3.0,
      damageReduction: 0.2,
      damageReductionDuration: 2.5,
      aim: { shape: 'self' },
    },
  },
  reaper: {
    skill1: {
      targetCount: [1, 2, 3],
      baseDamagePerTick: [12, 16, 20],
      tickInterval: 0.5,
      markDuration: 6.0,
      damageAmplify: [0.15, 0.2, 0.25],
      killHealRatio: 0.03,
      aim: { shape: 'point', minRange: 70, maxRange: 420, selectionRadius: 200 },
    },
    skill2: {
      pullRadius: [210, 240],
      pullDuration: 0.14,
      slashRadius: 150,
      baseDamage: [105, 145],
      shieldPerHitRatio: 0.03,
      maxCastShieldRatio: 0.2,
      shieldDuration: 6.0,
      comboDamageMult: 1.5,
      comboSpreadCount: 2,
      comboSpreadRadius: 240,
      aim: { shape: 'pullFront', frontOffset: 110 },
    },
    ultimate: {
      sweepCount: 3,
      duration: 1.8,
      baseDamagePerSweep: [165, 225],
      sweepHalfWidth: 135,
      eliteBossHealRatio: 0.02,
      comboDamageMult: 1.5,
      aim: { shape: 'lanes', forwardSpan: 480, backSpan: 140, laneSpacing: 120 },
    },
  },
};

export function applyBloodMarkDamageAmplifier(
  damage: number,
  hasBloodMark: boolean,
  markRank: number
): number {
  if (!hasBloodMark || markRank <= 0 || damage <= 0) {
    return Math.round(damage);
  }
  const ampTable = HERO_SKILLS_CONFIG.reaper.skill1.damageAmplify;
  const idx = Math.max(0, Math.min(ampTable.length - 1, Math.floor(markRank) - 1));
  return Math.max(1, Math.round(damage * (1 + ampTable[idx])));
}

export interface HeroSkillSlotRuntime {
  slot: HeroSkillSlot;
  skillId: HeroSkillId;
  rank: number;
  maxRank: number;
  cooldownLeft: number;
  cooldownTotal: number;
  inputBufferLeft: number;
  readyFlashTimer: number;
  denyShakeSeq: number;
}

export interface HeroSkillBannerRuntime extends HeroSkillBannerEvent {
  timer: number;
}

export interface HeroSkillRuntimeState {
  heroId: HeroId;
  enabled: boolean;
  slots: Record<HeroSkillSlot, HeroSkillSlotRuntime>;
  ultiKillCdrAccum: number;
  banner: HeroSkillBannerRuntime | null;
  bannerSeq: number;
}

export function isHeroSkillEnabled(
  heroId: HeroId,
  enabledHeroes: ReadonlySet<HeroId> = ENABLED_HERO_SKILL_HEROES
): boolean {
  return enabledHeroes.has(heroId);
}

export function resolveSlotRankForLevel(slot: HeroSkillSlot, level: number): number {
  const safeLv = Math.max(1, Math.floor(level));
  const spec = SKILL_UNLOCK_MILESTONES[slot];
  let rank = 0;
  for (let i = 0; i < spec.rankLevels.length; i++) {
    if (safeLv >= spec.rankLevels[i]) {
      rank = i + 1;
    }
  }
  return Math.min(spec.maxRank, rank);
}

export function resolveHeroSkillRanks(
  level: number,
  heroId: HeroId,
  enabledHeroes?: ReadonlySet<HeroId>
): Record<HeroSkillSlot, number> {
  if (enabledHeroes && !enabledHeroes.has(heroId)) {
    return { skill1: 0, skill2: 0, ultimate: 0 };
  }
  return {
    skill1: resolveSlotRankForLevel('skill1', level),
    skill2: resolveSlotRankForLevel('skill2', level),
    ultimate: resolveSlotRankForLevel('ultimate', level),
  };
}

export function getSkillCooldownForRank(slot: HeroSkillSlot, rank: number): number {
  const table = SKILL_COOLDOWNS[slot];
  if (rank <= 0) return table[0];
  const idx = Math.max(0, Math.min(table.length - 1, Math.floor(rank) - 1));
  return table[idx];
}

export function createInitialHeroSkillState(
  heroId: HeroId,
  startLevel = 1,
  enabledHeroes: ReadonlySet<HeroId> = ENABLED_HERO_SKILL_HEROES
): HeroSkillRuntimeState {
  const enabled = isHeroSkillEnabled(heroId, enabledHeroes);
  const ranks = resolveHeroSkillRanks(startLevel, heroId, enabledHeroes);
  const ids = HERO_SKILL_IDS[heroId];

  const makeSlot = (slot: HeroSkillSlot): HeroSkillSlotRuntime => {
    const rank = ranks[slot];
    const maxRank = SKILL_UNLOCK_MILESTONES[slot].maxRank;
    return {
      slot,
      skillId: ids[slot],
      rank,
      maxRank,
      cooldownLeft: 0,
      cooldownTotal: getSkillCooldownForRank(slot, Math.max(1, rank)),
      inputBufferLeft: 0,
      readyFlashTimer: 0,
      denyShakeSeq: 0,
    };
  };

  return {
    heroId,
    enabled,
    slots: {
      skill1: makeSlot('skill1'),
      skill2: makeSlot('skill2'),
      ultimate: makeSlot('ultimate'),
    },
    ultiKillCdrAccum: 0,
    banner: null,
    bannerSeq: 0,
  };
}

export function syncHeroSkillRanksForLevel(
  state: HeroSkillRuntimeState,
  newLevel: number
): HeroSkillBannerEvent | null {
  if (!state.enabled) return null;

  const priorityOrder: HeroSkillSlot[] = ['ultimate', 'skill2', 'skill1'];
  let bestUpgrade: { slot: HeroSkillSlot; rank: number; isNewUnlock: boolean } | null = null;

  for (const slot of priorityOrder) {
    const runtime = state.slots[slot];
    const nextRank = resolveSlotRankForLevel(slot, newLevel);
    if (nextRank > runtime.rank) {
      const wasLocked = runtime.rank === 0;
      runtime.rank = nextRank;
      runtime.cooldownLeft = 0;
      runtime.cooldownTotal = getSkillCooldownForRank(slot, nextRank);
      runtime.inputBufferLeft = 0;
      runtime.readyFlashTimer = 0.35;
      if (slot === 'ultimate') {
        state.ultiKillCdrAccum = 0;
      }
      if (!bestUpgrade) {
        bestUpgrade = { slot, rank: nextRank, isNewUnlock: wasLocked };
      }
    }
  }

  if (!bestUpgrade) return null;

  state.bannerSeq += 1;
  const event: HeroSkillBannerRuntime = {
    seq: state.bannerSeq,
    heroId: state.heroId,
    slot: bestUpgrade.slot,
    skillId: state.slots[bestUpgrade.slot].skillId,
    rank: bestUpgrade.rank,
    isNewUnlock: bestUpgrade.isNewUnlock,
    timer: SKILL_UNLOCK_BANNER_SECONDS,
  };
  state.banner = event;
  return {
    seq: event.seq,
    heroId: event.heroId,
    slot: event.slot,
    skillId: event.skillId,
    rank: event.rank,
    isNewUnlock: event.isNewUnlock,
  };
}

export function stepHeroSkillCooldowns(
  state: HeroSkillRuntimeState,
  dt: number,
  isPaused: boolean
): { readySlots: HeroSkillSlot[]; bufferedCasts: HeroSkillSlot[] } {
  const readySlots: HeroSkillSlot[] = [];
  const bufferedCasts: HeroSkillSlot[] = [];
  if (!state.enabled || isPaused || dt <= 0) {
    return { readySlots, bufferedCasts };
  }

  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) {
      state.banner = null;
    }
  }

  for (const slot of HERO_SKILL_SLOTS) {
    const s = state.slots[slot];
    if (s.readyFlashTimer > 0) {
      s.readyFlashTimer = Math.max(0, s.readyFlashTimer - dt);
    }
    if (s.rank <= 0) continue;

    if (s.inputBufferLeft > 0) {
      s.inputBufferLeft = Math.max(0, s.inputBufferLeft - dt);
    }

    if (s.cooldownLeft > 0) {
      s.cooldownLeft = Math.max(0, s.cooldownLeft - dt);
      if (s.cooldownLeft === 0) {
        s.readyFlashTimer = 0.35;
        readySlots.push(slot);
        if (slot === 'ultimate') {
          state.ultiKillCdrAccum = 0;
        }
        if (s.inputBufferLeft > 0) {
          s.inputBufferLeft = 0;
          bufferedCasts.push(slot);
        }
      }
    } else if (s.inputBufferLeft > 0) {
      s.inputBufferLeft = 0;
      bufferedCasts.push(slot);
    }
  }

  return { readySlots, bufferedCasts };
}

export function attemptTriggerHeroSkill(
  state: HeroSkillRuntimeState,
  slot: HeroSkillSlot
): 'cast' | 'buffered' | 'denied' | 'locked' {
  if (!state.enabled) return 'locked';
  const s = state.slots[slot];
  if (s.rank <= 0) return 'locked';
  if (s.cooldownLeft <= 0) return 'cast';
  if (s.cooldownLeft <= SKILL_INPUT_BUFFER_SECONDS) {
    s.inputBufferLeft = SKILL_INPUT_BUFFER_SECONDS;
    return 'buffered';
  }
  s.denyShakeSeq += 1;
  return 'denied';
}

export function commitHeroSkillCast(state: HeroSkillRuntimeState, slot: HeroSkillSlot): void {
  const s = state.slots[slot];
  if (s.rank <= 0) return;
  const cd = getSkillCooldownForRank(slot, s.rank);
  s.cooldownTotal = cd;
  s.cooldownLeft = cd;
  s.inputBufferLeft = 0;
  s.readyFlashTimer = 0;
  if (slot === 'ultimate') {
    state.ultiKillCdrAccum = 0;
  }
}

export function refundSkillCooldown(
  state: HeroSkillRuntimeState,
  slot: HeroSkillSlot,
  seconds: number
): boolean {
  if (!state.enabled || seconds <= 0) return false;
  const s = state.slots[slot];
  if (s.rank <= 0 || s.cooldownLeft <= 0) return false;
  s.cooldownLeft = Math.max(0, s.cooldownLeft - seconds);
  if (s.cooldownLeft === 0) {
    s.readyFlashTimer = 0.35;
    return true;
  }
  return false;
}

export function applyKillUltimateCdr(
  state: HeroSkillRuntimeState,
  isElite: boolean
): { applied: number; becameReady: boolean } {
  if (!state.enabled) return { applied: 0, becameReady: false };
  const ult = state.slots.ultimate;
  if (ult.rank <= 0 || ult.cooldownLeft <= 0) {
    return { applied: 0, becameReady: false };
  }
  const remainingCap = Math.max(0, ULTIMATE_KILL_CDR_CYCLE_CAP - state.ultiKillCdrAccum);
  if (remainingCap <= 0) return { applied: 0, becameReady: false };

  const rawCdr = isElite ? ULTIMATE_KILL_CDR_ELITE : ULTIMATE_KILL_CDR_NORMAL;
  const applied = Math.min(rawCdr, remainingCap, ult.cooldownLeft);
  if (applied <= 0) return { applied: 0, becameReady: false };

  ult.cooldownLeft = Math.max(0, ult.cooldownLeft - applied);
  state.ultiKillCdrAccum += applied;
  if (ult.cooldownLeft === 0) {
    ult.readyFlashTimer = 0.35;
    state.ultiKillCdrAccum = 0;
    return { applied, becameReady: true };
  }
  return { applied, becameReady: false };
}

export const HERO_SKILL_WAVE_EXPONENT = 0.85;

export function computeHeroSkillWaveScale(waveHpMultiplier: number): number {
  return Math.pow(Math.max(1, waveHpMultiplier), HERO_SKILL_WAVE_EXPONENT);
}

export function computeHeroSkillDamage(
  baseDmg: number,
  heroDamageMult: number,
  passives: Pick<PassiveLevels, 'might'>,
  metaUpgrades: Pick<MetaUpgrades, 'edge' | 'crown'>,
  waveHpMultiplier: number
): number {
  const scaled =
    baseDmg *
    heroDamageMult *
    (1 + (passives.might || 0) * 0.14) *
    (1 + (metaUpgrades.edge || 0) * 0.06 + (metaUpgrades.crown || 0) * 0.05) *
    computeHeroSkillWaveScale(waveHpMultiplier);
  return Math.max(1, Math.round(scaled));
}

export function clampPlayerShieldAdd(
  currentShield: number,
  maxHp: number,
  addAmount: number
): { nextShield: number; added: number; maxShield: number } {
  const safeCurrent = Math.max(0, currentShield);
  const maxShield = Math.max(0, Math.round(maxHp * PLAYER_SHIELD_MAX_RATIO));
  const nextShield = Math.min(maxShield, safeCurrent + Math.max(0, Math.round(addAmount)));
  return {
    nextShield,
    added: Math.max(0, nextShield - safeCurrent),
    maxShield,
  };
}

export function clampSkillHealAmount(
  maxHp: number,
  requestedHeal: number,
  alreadyHealedInCast = 0
): number {
  const maxCastHeal = Math.max(1, Math.round(maxHp * SKILL_HEAL_MAX_RATIO));
  const remainingBudget = Math.max(0, maxCastHeal - Math.max(0, alreadyHealedInCast));
  return Math.max(0, Math.min(Math.round(requestedHeal), remainingBudget));
}

export function clampBossSkillDamage(
  bossId: number,
  bossMaxHp: number,
  slot: HeroSkillSlot,
  rawDamage: number,
  castDamageMap: Map<number, number>
): number {
  const maxAllowedForBoss = Math.max(1, Math.round(bossMaxHp * BOSS_SKILL_DAMAGE_CAPS[slot]));
  const dealtSoFar = castDamageMap.get(bossId) ?? 0;
  const remaining = Math.max(0, maxAllowedForBoss - dealtSoFar);
  const clamped = Math.max(0, Math.min(Math.round(rawDamage), remaining));
  castDamageMap.set(bossId, dealtSoFar + clamped);
  return clamped;
}

export function clampBossSlowFactor(requestedSlowRatio: number): number {
  const clampedRatio = Math.max(0, Math.min(BOSS_MAX_SLOW_RATIO, requestedSlowRatio));
  return 1 - clampedRatio;
}

export function toHeroSkillHudSnapshot(state: HeroSkillRuntimeState): HeroSkillHudSnapshot {
  const buildItem = (slot: HeroSkillSlot): HeroSkillSnapshotItem => {
    const s = state.slots[slot];
    const spec = SKILL_UNLOCK_MILESTONES[slot];
    const nextRankLevel =
      s.rank < s.maxRank ? spec.rankLevels[s.rank] ?? null : null;
    return {
      slot: s.slot,
      skillId: s.skillId,
      rank: s.rank,
      maxRank: s.maxRank,
      unlockLevel: spec.rankLevels[0],
      nextRankLevel,
      cooldownLeft: Number(s.cooldownLeft.toFixed(2)),
      cooldownTotal: s.cooldownTotal,
      buffered: s.inputBufferLeft > 0,
      readyFlash: s.readyFlashTimer > 0,
      denyShakeSeq: s.denyShakeSeq,
    };
  };

  return {
    enabled: state.enabled,
    heroId: state.heroId,
    items: [buildItem('skill1'), buildItem('skill2'), buildItem('ultimate')],
    banner: state.banner
      ? {
          seq: state.banner.seq,
          heroId: state.banner.heroId,
          slot: state.banner.slot,
          skillId: state.banner.skillId,
          rank: state.banner.rank,
          isNewUnlock: state.banner.isNewUnlock,
        }
      : null,
  };
}
