import { HERO_SKILLS_CONFIG } from './heroSkills';
import type {
  HeroId,
  HeroSkillSlot,
  SkillAimInput,
  SkillAimShape,
  SkillAimZone,
} from './types';

export const SKILL_AIM_DEAD_ZONE = 0.22;
export const SKILL_AIM_ASSIST_DEG = 7;
export const SKILL_AIM_MIN_POINT_DIST = 70;
export const SKILL_AIM_ZERO_LEN_PX = 12;
export const SKILL_AIM_PC_QUICK_MS = 150;
export const SKILL_AIM_MOBILE_TAP_MS = 180;
export const SKILL_AIM_QUICK_LINGER_SEC = 0.25;
export const SKILL_AIM_CANCEL_RADIUS_MULT = 2.4;

export interface SkillAimSpec {
  heroId: HeroId;
  slot: HeroSkillSlot;
  rank: number;
  shape: SkillAimShape;
  range: number;
  minRange: number;
  aoeRadius: number;
  secondaryRadius: number;
  coneDeg: number;
  width: number;
  frontOffset: number;
  ringRadii?: readonly number[];
  arrowCount?: number;
  targetCount?: number;
  laneSpacing?: number;
  forwardSpan?: number;
  backSpan?: number;
}

export interface DragAimResult {
  dx: number;
  dy: number;
  dist: number;
  dirX: number;
  dirY: number;
  mag: number;
  zone: SkillAimZone;
}

export interface ResolvedSkillAim {
  manual: boolean;
  isSelf: boolean;
  dirX: number;
  dirY: number;
  angle: number;
  targetX: number;
  targetY: number;
  usedAutoTarget: boolean;
}

export interface ReaperUltLaneSegment {
  laneIndex: number;
  lateralOffset: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface VoltDashPathResult {
  endX: number;
  endY: number;
  points: Array<{ x: number; y: number }>;
}

export function clampNumber(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeDragRadius(viewW: number, viewH: number): number {
  const safeW = Number.isFinite(viewW) && viewW > 0 ? viewW : 0;
  const safeH = Number.isFinite(viewH) && viewH > 0 ? viewH : 0;
  if (safeW === 0 || safeH === 0) return 56;
  return clampNumber(Math.min(safeW, safeH) * 0.17, 56, 88);
}

export function computeCancelRadius(dragRadius: number): number {
  if (!Number.isFinite(dragRadius) || dragRadius <= 0) {
    return 56 * SKILL_AIM_CANCEL_RADIUS_MULT;
  }
  return dragRadius * SKILL_AIM_CANCEL_RADIUS_MULT;
}

export function computeAimFromDrag(
  dx: number,
  dy: number,
  dragRadius: number,
  deadZone: number = SKILL_AIM_DEAD_ZONE,
  cancelRadius: number = computeCancelRadius(dragRadius),
  isRotated: boolean = false
): DragAimResult {
  if (
    !Number.isFinite(dx) ||
    !Number.isFinite(dy) ||
    !Number.isFinite(dragRadius) ||
    dragRadius <= 0
  ) {
    return { dx: 0, dy: 0, dist: 0, dirX: 0, dirY: 0, mag: 0, zone: 'deadzone' };
  }
  const rx = isRotated ? dy : dx;
  const ry = isRotated ? -dx : dy;
  const dist = Math.hypot(rx, ry);
  if (!Number.isFinite(dist)) {
    return { dx: 0, dy: 0, dist: 0, dirX: 0, dirY: 0, mag: 0, zone: 'deadzone' };
  }
  const safeDeadZone = Number.isFinite(deadZone)
    ? clampNumber(deadZone, 0, 1)
    : SKILL_AIM_DEAD_ZONE;
  const safeCancelRadius =
    Number.isFinite(cancelRadius) && cancelRadius > 0
      ? cancelRadius
      : computeCancelRadius(dragRadius);
  const mag = clampNumber(dist / dragRadius, 0, 1);
  const zone: SkillAimZone =
    dist > safeCancelRadius ? 'cancel' : mag < safeDeadZone ? 'deadzone' : 'manual';
  const dirX = dist > 0.0001 ? rx / dist : 0;
  const dirY = dist > 0.0001 ? ry / dist : 0;
  return {
    dx: rx,
    dy: ry,
    dist,
    dirX,
    dirY,
    mag,
    zone,
  };
}

export function isPointOnCancelButton(
  px: number,
  py: number,
  btnX: number,
  btnY: number,
  btnR: number,
  slop: number = 12
): boolean {
  const dx = px - btnX;
  const dy = py - btnY;
  const limit = Math.max(0, btnR + slop);
  return dx * dx + dy * dy <= limit * limit;
}

export function getSkillAimSpec(
  heroId: HeroId,
  slot: HeroSkillSlot,
  rank: number
): SkillAimSpec {
  const safeRank = Math.max(1, Math.floor(rank));

  if (heroId === 'volt') {
    const cfg = HERO_SKILLS_CONFIG.volt;
    if (slot === 'skill1') {
      const idx = Math.min(cfg.skill1.range.length - 1, safeRank - 1);
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill1.aim.shape,
        range: cfg.skill1.range[idx],
        minRange: 0,
        aoeRadius: cfg.skill1.range[idx],
        secondaryRadius: 0,
        coneDeg: cfg.skill1.coneDeg[idx],
        width: 0,
        frontOffset: 0,
      };
    }
    if (slot === 'skill2') {
      const idx = Math.min(cfg.skill2.dashDistance.length - 1, safeRank - 1);
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill2.aim.shape,
        range: cfg.skill2.dashDistance[idx],
        minRange: 0,
        aoeRadius: cfg.skill2.hitWidth,
        secondaryRadius: cfg.skill2.comboRadius,
        coneDeg: 0,
        width: cfg.skill2.hitWidth,
        frontOffset: 0,
      };
    }
    const maxR = cfg.ultimate.aim.maxRange ?? 380;
    const minR = cfg.ultimate.aim.minRange ?? SKILL_AIM_MIN_POINT_DIST;
    const zoneR = cfg.ultimate.aim.zoneRadius ?? 170;
    return {
      heroId,
      slot,
      rank: safeRank,
      shape: cfg.ultimate.aim.shape,
      range: maxR,
      minRange: minR,
      aoeRadius: zoneR,
      secondaryRadius: cfg.ultimate.radius,
      coneDeg: 0,
      width: 0,
      frontOffset: 0,
    };
  }

  if (heroId === 'paladin') {
    const cfg = HERO_SKILLS_CONFIG.paladin;
    if (slot === 'skill1') {
      const idx = Math.min(cfg.skill1.range.length - 1, safeRank - 1);
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill1.aim.shape,
        range: cfg.skill1.range[idx],
        minRange: 0,
        aoeRadius: cfg.skill1.range[idx],
        secondaryRadius: 0,
        coneDeg: cfg.skill1.coneDeg,
        width: 0,
        frontOffset: 0,
      };
    }
    if (slot === 'skill2') {
      const idx = Math.min(cfg.skill2.radius.length - 1, safeRank - 1);
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill2.aim.shape,
        range: cfg.skill2.radius[idx],
        minRange: 0,
        aoeRadius: cfg.skill2.radius[idx],
        secondaryRadius: 0,
        coneDeg: 0,
        width: 0,
        frontOffset: 0,
      };
    }
    return {
      heroId,
      slot,
      rank: safeRank,
      shape: cfg.ultimate.aim.shape,
      range: cfg.ultimate.waveRadius,
      minRange: 0,
      aoeRadius: cfg.ultimate.waveRadius,
      secondaryRadius: 0,
      coneDeg: 0,
      width: 0,
      frontOffset: 0,
    };
  }

  if (heroId === 'ranger') {
    const cfg = HERO_SKILLS_CONFIG.ranger;
    if (slot === 'skill1') {
      const idx = Math.min(cfg.skill1.arrowCount.length - 1, safeRank - 1);
      const count = cfg.skill1.arrowCount[idx];
      const step = count >= 7 ? 0.13 : count >= 5 ? 0.15 : 0.18;
      const totalRad = (count - 1) * step;
      const travelRange = cfg.skill1.arrowSpeed * cfg.skill1.arrowLife;
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill1.aim.shape,
        range: travelRange,
        minRange: 0,
        aoeRadius: travelRange,
        secondaryRadius: 0,
        coneDeg: (totalRad * 180) / Math.PI,
        width: 0,
        frontOffset: 0,
        arrowCount: count,
      };
    }
    if (slot === 'skill2') {
      const idx = Math.min(cfg.skill2.radius.length - 1, safeRank - 1);
      const maxR = cfg.skill2.aim.maxRange ?? 360;
      const minR = cfg.skill2.aim.minRange ?? SKILL_AIM_MIN_POINT_DIST;
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill2.aim.shape,
        range: maxR,
        minRange: minR,
        aoeRadius: cfg.skill2.radius[idx],
        secondaryRadius: 0,
        coneDeg: 0,
        width: 0,
        frontOffset: 0,
      };
    }
    const idx = Math.min(cfg.ultimate.targetCount.length - 1, safeRank - 1);
    const maxR = cfg.ultimate.aim.maxRange ?? 440;
    const minR = cfg.ultimate.aim.minRange ?? SKILL_AIM_MIN_POINT_DIST;
    const selR = cfg.ultimate.aim.selectionRadius ?? 260;
    return {
      heroId,
      slot,
      rank: safeRank,
      shape: cfg.ultimate.aim.shape,
      range: maxR,
      minRange: minR,
      aoeRadius: selR,
      secondaryRadius: cfg.ultimate.radius,
      coneDeg: 0,
      width: 0,
      frontOffset: 0,
      targetCount: cfg.ultimate.targetCount[idx],
    };
  }

  if (heroId === 'pyro') {
    const cfg = HERO_SKILLS_CONFIG.pyro;
    if (slot === 'skill1') {
      const idx = Math.min(cfg.skill1.range.length - 1, safeRank - 1);
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill1.aim.shape,
        range: cfg.skill1.range[idx],
        minRange: 0,
        aoeRadius: cfg.skill1.range[idx],
        secondaryRadius: 0,
        coneDeg: cfg.skill1.coneDeg[idx],
        width: 0,
        frontOffset: 0,
      };
    }
    if (slot === 'skill2') {
      return {
        heroId,
        slot,
        rank: safeRank,
        shape: cfg.skill2.aim.shape,
        range: cfg.skill2.comboRadius,
        minRange: 0,
        aoeRadius: cfg.skill2.auraRadius,
        secondaryRadius: cfg.skill2.comboRadius,
        coneDeg: 0,
        width: 0,
        frontOffset: 0,
      };
    }
    const maxRing = cfg.ultimate.ringRadii[cfg.ultimate.ringRadii.length - 1];
    return {
      heroId,
      slot,
      rank: safeRank,
      shape: cfg.ultimate.aim.shape,
      range: maxRing,
      minRange: 0,
      aoeRadius: cfg.ultimate.ringRadii[0],
      secondaryRadius: maxRing,
      coneDeg: 0,
      width: 0,
      frontOffset: 0,
      ringRadii: cfg.ultimate.ringRadii,
    };
  }

  // Reaper
  const cfg = HERO_SKILLS_CONFIG.reaper;
  if (slot === 'skill1') {
    const idx = Math.min(cfg.skill1.targetCount.length - 1, safeRank - 1);
    const maxR = cfg.skill1.aim.maxRange ?? 420;
    const minR = cfg.skill1.aim.minRange ?? SKILL_AIM_MIN_POINT_DIST;
    const selR = cfg.skill1.aim.selectionRadius ?? 200;
    return {
      heroId,
      slot,
      rank: safeRank,
      shape: cfg.skill1.aim.shape,
      range: maxR,
      minRange: minR,
      aoeRadius: selR,
      secondaryRadius: 0,
      coneDeg: 0,
      width: 0,
      frontOffset: 0,
      targetCount: cfg.skill1.targetCount[idx],
    };
  }
  if (slot === 'skill2') {
    const idx = Math.min(cfg.skill2.pullRadius.length - 1, safeRank - 1);
    return {
      heroId,
      slot,
      rank: safeRank,
      shape: cfg.skill2.aim.shape,
      range: cfg.skill2.pullRadius[idx],
      minRange: 0,
      aoeRadius: cfg.skill2.slashRadius,
      secondaryRadius: cfg.skill2.pullRadius[idx],
      coneDeg: 0,
      width: 0,
      frontOffset: cfg.skill2.aim.frontOffset ?? 110,
    };
  }
  const forwardSpan = cfg.ultimate.aim.forwardSpan ?? 480;
  const backSpan = cfg.ultimate.aim.backSpan ?? 140;
  const laneSpacing = cfg.ultimate.aim.laneSpacing ?? 120;
  return {
    heroId,
    slot,
    rank: safeRank,
    shape: cfg.ultimate.aim.shape,
    range: forwardSpan,
    minRange: 0,
    aoeRadius: cfg.ultimate.sweepHalfWidth,
    secondaryRadius: backSpan,
    coneDeg: 0,
    width: cfg.ultimate.sweepHalfWidth * 2,
    frontOffset: 0,
    laneSpacing,
    forwardSpan,
    backSpan,
  };
}

export function getAimReachRadius(spec: SkillAimSpec): number {
  if (spec.shape === 'pullFront') {
    return Math.max(spec.range, spec.frontOffset + spec.aoeRadius);
  }
  if (spec.shape === 'self') {
    return Math.max(spec.range, spec.aoeRadius, spec.secondaryRadius);
  }
  return spec.range;
}

export function resolveSkillCastAim(
  aimSpec: SkillAimSpec,
  rank: number,
  playerX: number,
  playerY: number,
  input: SkillAimInput | null | undefined,
  autoTarget: { x: number; y: number } | null | undefined,
  facingX: number,
  facingY: number
): ResolvedSkillAim {
  const effectiveSpec =
    aimSpec.rank === rank ? aimSpec : getSkillAimSpec(aimSpec.heroId, aimSpec.slot, rank);
  const fLen = Math.hypot(facingX, facingY);
  const fx = fLen > 0.001 ? facingX / fLen : 1;
  const fy = fLen > 0.001 ? facingY / fLen : 0;

  if (effectiveSpec.shape === 'self') {
    return {
      manual: Boolean(input?.manual),
      isSelf: true,
      dirX: fx,
      dirY: fy,
      angle: Math.atan2(fy, fx),
      targetX: playerX,
      targetY: playerY,
      usedAutoTarget: false,
    };
  }

  const reachRange = getAimReachRadius(effectiveSpec);

  // Auto-aim path
  if (!input || !input.manual) {
    let dirX = fx;
    let dirY = fy;
    let usedAutoTarget = false;
    if (autoTarget) {
      const adx = autoTarget.x - playerX;
      const ady = autoTarget.y - playerY;
      const ad = Math.hypot(adx, ady);
      if (ad > 0.001) {
        dirX = adx / ad;
        dirY = ady / ad;
        usedAutoTarget = true;
      }
    }
    let targetX = playerX + dirX * reachRange;
    let targetY = playerY + dirY * reachRange;
    if (effectiveSpec.shape === 'point') {
      if (autoTarget) {
        targetX = autoTarget.x;
        targetY = autoTarget.y;
      } else {
        const defaultDist = clampNumber(
          reachRange * 0.45,
          effectiveSpec.minRange,
          reachRange
        );
        targetX = playerX + dirX * defaultDist;
        targetY = playerY + dirY * defaultDist;
      }
    } else if (effectiveSpec.shape === 'pullFront') {
      targetX = playerX + dirX * effectiveSpec.frontOffset;
      targetY = playerY + dirY * effectiveSpec.frontOffset;
    }
    return {
      manual: false,
      isSelf: false,
      dirX,
      dirY,
      angle: Math.atan2(dirY, dirX),
      targetX,
      targetY,
      usedAutoTarget,
    };
  }

  // Manual aim path
  const hasWorldCoords =
    typeof input.worldX === 'number' &&
    Number.isFinite(input.worldX) &&
    typeof input.worldY === 'number' &&
    Number.isFinite(input.worldY);

  if (effectiveSpec.shape === 'point') {
    if (hasWorldCoords) {
      const wx = (input.worldX as number) - playerX;
      const wy = (input.worldY as number) - playerY;
      const wd = Math.hypot(wx, wy);
      if (wd < SKILL_AIM_ZERO_LEN_PX) {
        const minD = Math.min(reachRange, Math.max(effectiveSpec.minRange, 70));
        return {
          manual: true,
          isSelf: false,
          dirX: fx,
          dirY: fy,
          angle: Math.atan2(fy, fx),
          targetX: playerX + fx * minD,
          targetY: playerY + fy * minD,
          usedAutoTarget: false,
        };
      }
      const dirX = wx / wd;
      const dirY = wy / wd;
      const dist = clampNumber(wd, effectiveSpec.minRange, reachRange);
      return {
        manual: true,
        isSelf: false,
        dirX,
        dirY,
        angle: Math.atan2(dirY, dirX),
        targetX: playerX + dirX * dist,
        targetY: playerY + dirY * dist,
        usedAutoTarget: false,
      };
    }

    const dLen = Math.hypot(input.dirX, input.dirY);
    const dirX = dLen > 0.001 ? input.dirX / dLen : fx;
    const dirY = dLen > 0.001 ? input.dirY / dLen : fy;
    const t = clampNumber(
      (input.mag - SKILL_AIM_DEAD_ZONE) / (1 - SKILL_AIM_DEAD_ZONE),
      0,
      1
    );
    const dist =
      effectiveSpec.minRange + (reachRange - effectiveSpec.minRange) * t;
    return {
      manual: true,
      isSelf: false,
      dirX,
      dirY,
      angle: Math.atan2(dirY, dirX),
      targetX: playerX + dirX * dist,
      targetY: playerY + dirY * dist,
      usedAutoTarget: false,
    };
  }

  // Directional manual shapes: cone | line | pullFront | lanes
  let dirX = fx;
  let dirY = fy;
  if (hasWorldCoords) {
    const wx = (input.worldX as number) - playerX;
    const wy = (input.worldY as number) - playerY;
    const wd = Math.hypot(wx, wy);
    if (wd >= SKILL_AIM_ZERO_LEN_PX) {
      dirX = wx / wd;
      dirY = wy / wd;
    } else {
      const dLen = Math.hypot(input.dirX, input.dirY);
      if (dLen > 0.001) {
        dirX = input.dirX / dLen;
        dirY = input.dirY / dLen;
      }
    }
  } else {
    const dLen = Math.hypot(input.dirX, input.dirY);
    if (dLen > 0.001) {
      dirX = input.dirX / dLen;
      dirY = input.dirY / dLen;
    }
  }

  const dist =
    effectiveSpec.shape === 'pullFront'
      ? effectiveSpec.frontOffset
      : effectiveSpec.range;
  return {
    manual: true,
    isSelf: false,
    dirX,
    dirY,
    angle: Math.atan2(dirY, dirX),
    targetX: playerX + dirX * dist,
    targetY: playerY + dirY * dist,
    usedAutoTarget: false,
  };
}

export function applyMobileConeAimAssist(
  dirX: number,
  dirY: number,
  playerX: number,
  playerY: number,
  reachRadius: number,
  targets: ReadonlyArray<{ x: number; y: number; isBoss?: boolean; isElite?: boolean }>,
  maxAssistDeg: number = SKILL_AIM_ASSIST_DEG
): { dirX: number; dirY: number } {
  if (targets.length === 0 || maxAssistDeg <= 0) {
    return { dirX, dirY };
  }
  const baseAngle = Math.atan2(dirY, dirX);
  const maxRad = (maxAssistDeg * Math.PI) / 180;
  const maxReachSq = reachRadius * reachRadius;

  let bestScore = -1;
  let bestDelta = 0;

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (!t.isBoss && !t.isElite) continue;
    const dx = t.x - playerX;
    const dy = t.y - playerY;
    const d2 = dx * dx + dy * dy;
    if (d2 > maxReachSq || d2 < 16) continue;
    let delta = Math.atan2(dy, dx) - baseAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    if (Math.abs(delta) > maxRad) continue;
    const tier = t.isBoss ? 2 : 1;
    const score = tier * 100000 - Math.abs(delta) * 1000 - d2 * 0.001;
    if (score > bestScore) {
      bestScore = score;
      bestDelta = delta;
    }
  }

  if (bestScore < 0) {
    return { dirX, dirY };
  }
  const nextAngle = baseAngle + bestDelta;
  return {
    dirX: Math.cos(nextAngle),
    dirY: Math.sin(nextAngle),
  };
}

export function computeRangerVolleyAngles(aimAngle: number, arrowCount: number): number[] {
  const spreadStep = arrowCount >= 7 ? 0.13 : arrowCount >= 5 ? 0.15 : 0.18;
  const halfSpread = (arrowCount - 1) * spreadStep * 0.5;
  const angles: number[] = [];
  for (let i = 0; i < arrowCount; i++) {
    angles.push(aimAngle - halfSpread + i * spreadStep);
  }
  return angles;
}

export function computeReaperUltLanes(
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  forwardSpan: number = 480,
  backSpan: number = 140,
  laneSpacing: number = 120
): ReaperUltLaneSegment[] {
  const len = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / len;
  const uy = dirY / len;
  const nx = -uy;
  const ny = ux;
  const offsets = [0, -laneSpacing, laneSpacing];
  return offsets.map((lat, laneIndex) => {
    const ox = nx * lat;
    const oy = ny * lat;
    return {
      laneIndex,
      lateralOffset: lat,
      x1: originX + ox - ux * backSpan,
      y1: originY + oy - uy * backSpan,
      x2: originX + ox + ux * forwardSpan,
      y2: originY + oy + uy * forwardSpan,
    };
  });
}

export function simulateVoltDashPath(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  dashDist: number,
  arenaHalfW: number,
  arenaHalfH: number,
  pillars: ReadonlyArray<{ x: number; y: number; radius: number }>,
  steps: number = 8
): VoltDashPathResult {
  const len = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / len;
  const uy = dirY / len;
  let cx = startX;
  let cy = startY;
  const points: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
  const stepDist = dashDist / Math.max(1, steps);

  for (let s = 1; s <= steps; s++) {
    let nx = Math.max(-arenaHalfW + 32, Math.min(arenaHalfW - 32, cx + ux * stepDist));
    let ny = Math.max(-arenaHalfH + 56, Math.min(arenaHalfH - 32, cy + uy * stepDist));
    for (let i = 0; i < pillars.length; i++) {
      const pillar = pillars[i];
      const pdx = nx - pillar.x;
      const pdy = ny - pillar.y;
      const minD = pillar.radius + 13;
      const d = Math.hypot(pdx, pdy);
      if (d > 0 && d < minD) {
        nx = pillar.x + (pdx / d) * minD;
        ny = pillar.y + (pdy / d) * minD;
      }
    }
    cx = nx;
    cy = ny;
    points.push({ x: cx, y: cy });
  }

  return { endX: cx, endY: cy, points };
}
