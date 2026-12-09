export type BossAnimState = 'idle' | 'walk' | 'run' | 'melee';
export type BossMeleePhase = 'none' | 'windup' | 'slash';
export type BossSprintPhase = 'none' | 'hesitate' | 'sprinting';

export const BOSS_MELEE_TRIGGER_DIST = 100;
export const BOSS_MELEE_WINDUP_SEC = 0.45;
export const BOSS_MELEE_SLASH_SEC = 0.12;
export const BOSS_MELEE_RECOVER_VIS_SEC = 0.14;
export const BOSS_MELEE_LUNGE_DIST = 40;
export const BOSS_MELEE_CONE_DEG = 110;
export const BOSS_MELEE_RADIUS = 110;
export const BOSS_MELEE_DAMAGE_MULT = 0.7;
export const BOSS_MELEE_CD_NORMAL = 1.6;
export const BOSS_MELEE_CD_ENRAGED = 1.1;
export const BOSS_CONTACT_DAMAGE_MULT = 0.5;

export const BOSS_SPRINT_TRIGGER_DIST = 260;
export const BOSS_SPRINT_HESITATE_SEC = 0.4;
export const BOSS_SPRINT_DURATION_SEC = 1.2;
export const BOSS_SPRINT_SPEED_MULT = 2.4;
export const BOSS_SPRINT_COOLDOWN_SEC = 5.0;

export interface BossCombatState {
  meleePhase: BossMeleePhase;
  meleeTimer: number;
  meleeCooldown: number;
  meleeAngle: number;
  meleeHit: boolean;
  meleeRecoverTimer: number;
  sprintPhase: BossSprintPhase;
  sprintTimer: number;
  sprintCooldown: number;
  walkClock: number;
  facing: 1 | -1;
  lastAnim: BossAnimState;
  lastAnimPhase: number;
}

export interface BossCombatInput {
  dist: number;
  angleToPlayer: number;
  dx: number;
  dy: number;
  speed: number;
  rageSpeedMult: number;
  slowFactor: number;
  enraged: boolean;
  specialBusy: boolean;
  playerX: number;
  playerY: number;
  bossX: number;
  bossY: number;
}

export interface BossCombatStepResult {
  moveDx: number;
  moveDy: number;
  contactDamageMult: number;
  dealMeleeDamageMult: number;
  anim: BossAnimState;
  animPhase: number;
  facing: 1 | -1;
  aimAngle: number;
  skipSeparation: boolean;
}

export function createBossCombatState(): BossCombatState {
  return {
    meleePhase: 'none',
    meleeTimer: 0,
    meleeCooldown: 0,
    meleeAngle: 0,
    meleeHit: false,
    meleeRecoverTimer: 0,
    sprintPhase: 'none',
    sprintTimer: 0,
    sprintCooldown: 0,
    walkClock: 0,
    facing: 1,
    lastAnim: 'idle',
    lastAnimPhase: 0,
  };
}

export function normalizeAngleDiff(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function isPointInBossMeleeCone(
  bossX: number,
  bossY: number,
  meleeAngle: number,
  px: number,
  py: number,
  radius: number = BOSS_MELEE_RADIUS,
  coneDeg: number = BOSS_MELEE_CONE_DEG
): boolean {
  const dx = px - bossX;
  const dy = py - bossY;
  const dist = Math.hypot(dx, dy);
  if (dist > radius) return false;
  if (dist <= 1e-4) return true;
  const halfConeRad = ((coneDeg * Math.PI) / 180) * 0.5;
  const diff = Math.abs(normalizeAngleDiff(Math.atan2(dy, dx) - meleeAngle));
  return diff <= halfConeRad;
}

function finalizeResult(
  state: BossCombatState,
  res: BossCombatStepResult
): BossCombatStepResult {
  state.lastAnim = res.anim;
  state.lastAnimPhase = res.animPhase;
  return res;
}

export function stepBossCombat(
  state: BossCombatState,
  dt: number,
  input: BossCombatInput
): BossCombatStepResult {
  const safeDt = Math.max(0, dt);

  state.meleeCooldown = Math.max(0, state.meleeCooldown - safeDt);
  state.sprintCooldown = Math.max(0, state.sprintCooldown - safeDt);
  state.meleeRecoverTimer = Math.max(0, state.meleeRecoverTimer - safeDt);

  if (state.meleePhase === 'none' && Math.abs(input.dx) > 1) {
    state.facing = input.dx >= 0 ? 1 : -1;
  }

  // Priority 1: Special skill overrides and cancels melee & sprint immediately.
  if (input.specialBusy) {
    state.meleePhase = 'none';
    state.meleeTimer = 0;
    state.meleeHit = false;
    state.meleeRecoverTimer = 0;
    if (state.sprintPhase === 'sprinting') {
      state.sprintCooldown = Math.max(state.sprintCooldown, BOSS_SPRINT_COOLDOWN_SEC);
    }
    state.sprintPhase = 'none';
    state.sprintTimer = 0;
    state.walkClock += safeDt;

    return finalizeResult(state, {
      moveDx: 0,
      moveDy: 0,
      contactDamageMult: BOSS_CONTACT_DAMAGE_MULT,
      dealMeleeDamageMult: 0,
      anim: 'idle',
      animPhase: 0,
      facing: state.facing,
      aimAngle: input.angleToPlayer,
      skipSeparation: true,
    });
  }

  // Priority 2: Continue active melee attack (windup -> slash).
  let slashDt = safeDt;
  if (state.meleePhase === 'windup') {
    const prevTimer = state.meleeTimer;
    state.meleeTimer -= safeDt;
    if (state.meleeTimer <= 0) {
      slashDt = Math.max(0, safeDt - prevTimer);
      state.meleePhase = 'slash';
      state.meleeTimer = BOSS_MELEE_SLASH_SEC;
      state.meleeHit = false;
      if (slashDt <= 1e-6) {
        return finalizeResult(state, {
          moveDx: 0,
          moveDy: 0,
          contactDamageMult: 0,
          dealMeleeDamageMult: 0,
          anim: 'melee',
          animPhase: 0.45,
          facing: Math.cos(state.meleeAngle) >= 0 ? 1 : -1,
          aimAngle: state.meleeAngle,
          skipSeparation: true,
        });
      }
    } else {
      const progress = Math.max(
        0,
        Math.min(1, 1 - state.meleeTimer / BOSS_MELEE_WINDUP_SEC)
      );
      return finalizeResult(state, {
        moveDx: 0,
        moveDy: 0,
        contactDamageMult: 0,
        dealMeleeDamageMult: 0,
        anim: 'melee',
        animPhase: progress * 0.45,
        facing: Math.cos(state.meleeAngle) >= 0 ? 1 : -1,
        aimAngle: state.meleeAngle,
        skipSeparation: true,
      });
    }
  }

  if (state.meleePhase === 'slash') {
    const usedDt = Math.min(slashDt, state.meleeTimer);
    const stepDist =
      BOSS_MELEE_LUNGE_DIST *
      (usedDt / BOSS_MELEE_SLASH_SEC) *
      Math.max(0, input.slowFactor);
    const moveDx = Math.cos(state.meleeAngle) * stepDist;
    const moveDy = Math.sin(state.meleeAngle) * stepDist;
    const nextX = input.bossX + moveDx;
    const nextY = input.bossY + moveDy;

    let dealMeleeDamageMult = 0;
    if (
      !state.meleeHit &&
      isPointInBossMeleeCone(
        nextX,
        nextY,
        state.meleeAngle,
        input.playerX,
        input.playerY,
        BOSS_MELEE_RADIUS,
        BOSS_MELEE_CONE_DEG
      )
    ) {
      state.meleeHit = true;
      dealMeleeDamageMult = BOSS_MELEE_DAMAGE_MULT;
    }

    state.meleeTimer -= slashDt;
    const slashProgress = Math.max(
      0,
      Math.min(1, 1 - Math.max(0, state.meleeTimer) / BOSS_MELEE_SLASH_SEC)
    );
    const animPhase = 0.45 + slashProgress * 0.35;
    const lockedFacing: 1 | -1 = Math.cos(state.meleeAngle) >= 0 ? 1 : -1;

    if (state.meleeTimer <= 0) {
      state.meleePhase = 'none';
      state.meleeTimer = 0;
      state.meleeCooldown = input.enraged
        ? BOSS_MELEE_CD_ENRAGED
        : BOSS_MELEE_CD_NORMAL;
      state.meleeRecoverTimer = BOSS_MELEE_RECOVER_VIS_SEC;
    }

    return finalizeResult(state, {
      moveDx,
      moveDy,
      contactDamageMult: 0,
      dealMeleeDamageMult,
      anim: 'melee',
      animPhase,
      facing: lockedFacing,
      aimAngle: state.meleeAngle,
      skipSeparation: true,
    });
  }

  // Trigger melee if within 100px and ready (cancelling any sprint).
  if (input.dist <= BOSS_MELEE_TRIGGER_DIST) {
    if (state.sprintPhase === 'sprinting') {
      state.sprintCooldown = BOSS_SPRINT_COOLDOWN_SEC;
    }
    if (state.sprintPhase !== 'none') {
      state.sprintPhase = 'none';
      state.sprintTimer = 0;
    }

    if (state.meleeCooldown <= 0) {
      state.meleePhase = 'windup';
      state.meleeTimer = BOSS_MELEE_WINDUP_SEC;
      state.meleeAngle = input.angleToPlayer;
      state.meleeHit = false;
      state.meleeRecoverTimer = 0;
      state.facing = Math.cos(state.meleeAngle) >= 0 ? 1 : -1;

      return finalizeResult(state, {
        moveDx: 0,
        moveDy: 0,
        contactDamageMult: 0,
        dealMeleeDamageMult: 0,
        anim: 'melee',
        animPhase: 0,
        facing: state.facing,
        aimAngle: state.meleeAngle,
        skipSeparation: true,
      });
    }
  }

  // Priority 3: Sprint pursuit (> 260px -> 0.4s hesitate -> x2.4 up to 1.2s -> 5s cooldown).
  let sprintDt = safeDt;
  if (state.sprintPhase === 'hesitate') {
    const prevTimer = state.sprintTimer;
    state.sprintTimer -= safeDt;
    if (state.sprintTimer <= 0) {
      if (input.dist <= BOSS_MELEE_TRIGGER_DIST) {
        state.sprintPhase = 'none';
        state.sprintTimer = 0;
      } else {
        sprintDt = Math.max(0, safeDt - prevTimer);
        state.sprintPhase = 'sprinting';
        state.sprintTimer = BOSS_SPRINT_DURATION_SEC;
        if (sprintDt <= 1e-6) {
          return finalizeResult(state, {
            moveDx: 0,
            moveDy: 0,
            contactDamageMult: BOSS_CONTACT_DAMAGE_MULT,
            dealMeleeDamageMult: 0,
            anim: 'run',
            animPhase: (state.walkClock * 8) % 4,
            facing: state.facing,
            aimAngle: input.angleToPlayer,
            skipSeparation: false,
          });
        }
      }
    }
    if (state.sprintPhase === 'hesitate') {
      return finalizeResult(state, {
        moveDx: 0,
        moveDy: 0,
        contactDamageMult: BOSS_CONTACT_DAMAGE_MULT,
        dealMeleeDamageMult: 0,
        anim: 'idle',
        animPhase: 0,
        facing: state.facing,
        aimAngle: input.angleToPlayer,
        skipSeparation: false,
      });
    }
  }

  const distNorm = input.dist > 1e-4 ? input.dist : 1;
  const nx = input.dx / distNorm;
  const ny = input.dy / distNorm;

  if (state.sprintPhase === 'sprinting') {
    state.walkClock += sprintDt;
    const stepSpeed =
      input.speed * BOSS_SPRINT_SPEED_MULT * input.rageSpeedMult * input.slowFactor;
    const moveDx = nx * stepSpeed * sprintDt;
    const moveDy = ny * stepSpeed * sprintDt;
    const animPhase = (state.walkClock * 8) % 4;

    state.sprintTimer -= sprintDt;
    if (state.sprintTimer <= 0) {
      state.sprintPhase = 'none';
      state.sprintTimer = 0;
      state.sprintCooldown = BOSS_SPRINT_COOLDOWN_SEC;
    }

    return finalizeResult(state, {
      moveDx,
      moveDy,
      contactDamageMult: BOSS_CONTACT_DAMAGE_MULT,
      dealMeleeDamageMult: 0,
      anim: 'run',
      animPhase,
      facing: state.facing,
      aimAngle: input.angleToPlayer,
      skipSeparation: false,
    });
  }

  if (input.dist > BOSS_SPRINT_TRIGGER_DIST && state.sprintCooldown <= 0) {
    state.sprintPhase = 'hesitate';
    state.sprintTimer = BOSS_SPRINT_HESITATE_SEC;
    return finalizeResult(state, {
      moveDx: 0,
      moveDy: 0,
      contactDamageMult: BOSS_CONTACT_DAMAGE_MULT,
      dealMeleeDamageMult: 0,
      anim: 'idle',
      animPhase: 0,
      facing: state.facing,
      aimAngle: input.angleToPlayer,
      skipSeparation: false,
    });
  }

  // Priority 4: Walk normally toward player.
  state.walkClock += safeDt;
  const walkSpeed = input.speed * input.rageSpeedMult * input.slowFactor;
  const moveDx = nx * walkSpeed * safeDt;
  const moveDy = ny * walkSpeed * safeDt;

  if (state.meleeRecoverTimer > 0) {
    const recProgress =
      1 - Math.max(0, state.meleeRecoverTimer) / BOSS_MELEE_RECOVER_VIS_SEC;
    return finalizeResult(state, {
      moveDx,
      moveDy,
      contactDamageMult: BOSS_CONTACT_DAMAGE_MULT,
      dealMeleeDamageMult: 0,
      anim: 'melee',
      animPhase: 0.8 + recProgress * 0.2,
      facing: state.facing,
      aimAngle: state.meleeAngle,
      skipSeparation: false,
    });
  }

  const isMoving = walkSpeed > 0.5;
  return finalizeResult(state, {
    moveDx,
    moveDy,
    contactDamageMult: BOSS_CONTACT_DAMAGE_MULT,
    dealMeleeDamageMult: 0,
    anim: isMoving ? 'walk' : 'idle',
    animPhase: isMoving ? (state.walkClock * 4) % 4 : 0,
    facing: state.facing,
    aimAngle: input.angleToPlayer,
    skipSeparation: false,
  });
}
