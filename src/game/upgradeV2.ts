import {
  CAMPAIGN_STAGE_ORDER,
  FLAME_DECAY_PER_SEC,
  FLAME_GAIN_BOSS,
  FLAME_GAIN_ELITE,
  FLAME_MAX,
  FLAME_MIN,
  FLAME_START,
  RUN_TARGET_SECONDS,
  STANDARD_RUN_TARGET_SECONDS,
  applyNormalKillFlameWithCap,
  clampFlame,
} from './rules';
import type { GameMode, LandmarkKind } from './types';

export interface V2Flags {
  lightFlame: boolean;
  quality: boolean;
  perks: boolean;
  tradeoffs: boolean;
  chests: boolean;
}

export const V2_FLAGS: V2Flags = {
  lightFlame: true,
  quality: false,
  perks: false,
  tradeoffs: false,
  chests: false,
};

export const ENDLESS_FULL_RAMP_SEC = 600;
export const STATIC_LIGHT_CHARGE_RADIUS_MULT = 0.85;
export const FLAME_V2_LIGHT_GAIN_PER_SEC = 3;
export const FLAME_V2_DECAY_BASE = 1;
export const FLAME_V2_DECAY_RAMP = 1.5;
export const FLAME_V2_NORMAL_KILLS_PER_GAIN = 2;
export const FLAME_V2_NORMAL_GAIN_PER_TRIGGER = 1;
export const FLAME_V2_NORMAL_GAIN_CAP_SEC = 1;
export const FLAME_V2_GAIN_ELITE = 8;
export const FLAME_V2_GAIN_BOSS = 20;

export interface LightSourceLike {
  x: number;
  y: number;
  radius: number;
  static?: boolean;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

export function clampFlameExact(value: number): number {
  if (!Number.isFinite(value)) return FLAME_START;
  if (value <= FLAME_MIN) return FLAME_MIN;
  if (value >= FLAME_MAX) return FLAME_MAX;
  return value;
}

export function getRunProgress(
  mode: GameMode,
  elapsedSeconds: number,
  campaignStage = 1,
  campaignMaxStages = CAMPAIGN_STAGE_ORDER.length,
  minProgress = 0
): number {
  const safeElapsed = Number.isFinite(elapsedSeconds) && elapsedSeconds > 0 ? elapsedSeconds : 0;
  const floor = clamp01(minProgress);
  let base = 0;

  if (mode === 'standard') {
    base = Math.min(1, safeElapsed / Math.max(1, STANDARD_RUN_TARGET_SECONDS));
  } else if (mode === 'campaign') {
    const maxStages =
      Number.isFinite(campaignMaxStages) && campaignMaxStages >= 1
        ? Math.round(campaignMaxStages)
        : 1;
    const rawStage = Number.isFinite(campaignStage) ? Math.round(campaignStage) : 1;
    const stageIdx = Math.max(0, Math.min(maxStages - 1, rawStage - 1));
    const stageFrac = Math.min(1, safeElapsed / Math.max(1, RUN_TARGET_SECONDS));
    base = (stageIdx + stageFrac) / maxStages;
  } else {
    base = Math.min(1, safeElapsed / ENDLESS_FULL_RAMP_SEC);
  }

  return clamp01(Math.max(floor, base));
}

export function isStaticLightPropKind(kind: string): boolean {
  return (
    kind === 'torch' ||
    kind === 'candelabra' ||
    kind === 'furnace' ||
    kind === 'crystalTeal' ||
    kind === 'crystalAmber' ||
    kind === 'lantern' ||
    kind === 'campfire'
  );
}

export function isStaticLightLandmarkKind(kind: LandmarkKind): boolean {
  return kind === 'forge' || kind === 'crystal';
}

export function isPlayerInStaticLight(
  px: number,
  py: number,
  lights: readonly LightSourceLike[]
): boolean {
  if (!Number.isFinite(px) || !Number.isFinite(py)) return false;
  for (let i = 0; i < lights.length; i++) {
    const l = lights[i];
    if (!l.static || l.radius <= 0) continue;
    const reach = l.radius * STATIC_LIGHT_CHARGE_RADIUS_MULT;
    const dx = px - l.x;
    const dy = py - l.y;
    if (dx * dx + dy * dy <= reach * reach) {
      return true;
    }
  }
  return false;
}

export function getFlameV2DecayPerSec(progress: number, flameDecayMult = 1): number {
  const safeMult = Number.isFinite(flameDecayMult) && flameDecayMult >= 0 ? flameDecayMult : 1;
  return (FLAME_V2_DECAY_BASE + FLAME_V2_DECAY_RAMP * clamp01(progress)) * safeMult;
}

export function stepFlameV2(
  flameExact: number,
  dt: number,
  opts: { inLight: boolean; progress: number; flameDecayMult?: number }
): number {
  const cur = clampFlameExact(flameExact);
  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  if (safeDt === 0) return cur;
  const gainPerSec = opts.inLight ? FLAME_V2_LIGHT_GAIN_PER_SEC : 0;
  const decayPerSec = getFlameV2DecayPerSec(opts.progress, opts.flameDecayMult ?? 1);
  return clampFlameExact(cur + (gainPerSec - decayPerSec) * safeDt);
}

export function applyNormalKillFlameV2(
  flameExact: number,
  killHalf: number,
  lastGainSec: number,
  gameTimeSec: number
): { flameExact: number; nextKillHalf: number; nextLastGainSec: number; gained: number } {
  const cur = clampFlameExact(flameExact);
  const prevHalf = Number.isFinite(killHalf) && killHalf > 0 ? Math.floor(killHalf) : 0;
  const nextHalf = Math.min(FLAME_V2_NORMAL_KILLS_PER_GAIN, prevHalf + 1);
  if (nextHalf < FLAME_V2_NORMAL_KILLS_PER_GAIN) {
    return {
      flameExact: cur,
      nextKillHalf: nextHalf,
      nextLastGainSec: lastGainSec,
      gained: 0,
    };
  }
  const windowReady =
    !Number.isFinite(lastGainSec) ||
    gameTimeSec - lastGainSec >= FLAME_V2_NORMAL_GAIN_CAP_SEC - 1e-6;
  if (!windowReady) {
    return {
      flameExact: cur,
      nextKillHalf: nextHalf,
      nextLastGainSec: lastGainSec,
      gained: 0,
    };
  }
  const nextFlame = clampFlameExact(cur + FLAME_V2_NORMAL_GAIN_PER_TRIGGER);
  return {
    flameExact: nextFlame,
    nextKillHalf: 0,
    nextLastGainSec: gameTimeSec,
    gained: nextFlame - cur,
  };
}

export interface SimulateFlameParams {
  durationSec: number;
  dt?: number;
  startFlame?: number;
  progress?: number;
  killsPerSec?: number;
  eliteKills?: number;
  bossKills?: number;
  inLight?: boolean;
  flameDecayMult?: number;
  lightFlameEnabled?: boolean;
}

export interface SimulateFlameResult {
  flameExact: number;
  flame: number;
  totalNormalKills: number;
  totalNormalGains: number;
}

export function simulateFlame(params: SimulateFlameParams): SimulateFlameResult {
  const durationSec = Math.max(0, params.durationSec);
  const dt = params.dt && params.dt > 0 ? params.dt : 0.1;
  const progress = clamp01(params.progress ?? 0);
  const killsPerSec = Math.max(0, params.killsPerSec ?? 0);
  const inLight = Boolean(params.inLight);
  const flameDecayMult = params.flameDecayMult ?? 1;
  const useV2 = params.lightFlameEnabled ?? V2_FLAGS.lightFlame;

  let flameExact = clampFlameExact(params.startFlame ?? FLAME_START);
  let flameInt = clampFlame(flameExact);
  let decayAccumV1 = 0;
  let recentKillTimesV1: number[] = [];
  let killHalf = 0;
  let lastGainSec = -999;
  let killAccum = 0;
  let totalNormalKills = 0;
  let totalNormalGains = 0;

  const steps = Math.round(durationSec / dt);
  for (let i = 1; i <= steps; i++) {
    const t = i * dt;
    if (useV2) {
      flameExact = stepFlameV2(flameExact, dt, { inLight, progress, flameDecayMult });
      flameInt = clampFlame(flameExact);
    } else {
      decayAccumV1 += dt * FLAME_DECAY_PER_SEC;
      if (decayAccumV1 >= 1) {
        const drop = Math.floor(decayAccumV1);
        decayAccumV1 -= drop;
        flameInt = clampFlame(flameInt - drop);
        flameExact = flameInt;
      }
    }

    killAccum += killsPerSec * dt;
    while (killAccum >= 1 - 1e-9) {
      killAccum -= 1;
      totalNormalKills += 1;
      if (useV2) {
        const res = applyNormalKillFlameV2(flameExact, killHalf, lastGainSec, t);
        flameExact = res.flameExact;
        flameInt = clampFlame(flameExact);
        killHalf = res.nextKillHalf;
        lastGainSec = res.nextLastGainSec;
        if (res.gained > 0) totalNormalGains += res.gained;
      } else {
        const res = applyNormalKillFlameWithCap(flameInt, recentKillTimesV1, t);
        flameInt = res.flame;
        flameExact = flameInt;
        recentKillTimesV1 = res.recentKillTimes;
        if (res.gained > 0) totalNormalGains += res.gained;
      }
    }
  }

  const eliteGain = useV2 ? FLAME_V2_GAIN_ELITE : FLAME_GAIN_ELITE;
  const bossGain = useV2 ? FLAME_V2_GAIN_BOSS : FLAME_GAIN_BOSS;
  for (let i = 0; i < (params.eliteKills ?? 0); i++) {
    flameExact = clampFlameExact(flameExact + eliteGain);
    flameInt = clampFlame(flameExact);
  }
  for (let i = 0; i < (params.bossKills ?? 0); i++) {
    flameExact = clampFlameExact(flameExact + bossGain);
    flameInt = clampFlame(flameExact);
  }

  return {
    flameExact,
    flame: useV2 ? clampFlame(flameExact) : flameInt,
    totalNormalKills,
    totalNormalGains,
  };
}
