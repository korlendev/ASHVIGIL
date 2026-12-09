import test from 'node:test';
import assert from 'node:assert/strict';
import './bossMoi';
import './bossCu';
import { BOSS_SPRITES, SW, SH, buildSprite, paintSprite, resolveBossPose } from './bossMoi';
import { BOSS_CONFIG } from './bossSkills';
import {
  BOSS_CONTACT_DAMAGE_MULT,
  BOSS_MELEE_CD_ENRAGED,
  BOSS_MELEE_CD_NORMAL,
  BOSS_MELEE_DAMAGE_MULT,
  BOSS_MELEE_LUNGE_DIST,
  BOSS_MELEE_SLASH_SEC,
  BOSS_MELEE_WINDUP_SEC,
  BOSS_SPRINT_COOLDOWN_SEC,
  BOSS_SPRINT_DURATION_SEC,
  BOSS_SPRINT_HESITATE_SEC,
  BOSS_SPRINT_SPEED_MULT,
  createBossCombatState,
  isPointInBossMeleeCone,
  stepBossCombat,
} from './bossCombat';
import { parseSnapshot, serializeSnapshot, RUN_SAVE_VERSION } from './runSave';

const ALL_8_BOSSES = [
  'mocVuong',
  'huyetGiap',
  'nhatThuc',
  'hacVuong',
  'bangHau',
  'viemMa',
  'docHau',
  'loiVuong',
] as const;

test('all 8 boss sprites keep rows, palette, ink, aura, and scale intact', () => {
  for (const key of ALL_8_BOSSES) {
    const def = BOSS_SPRITES[key];
    assert.ok(def, `Missing BOSS_SPRITES[${key}]`);
    assert.equal(def.rows.length, 24);
    assert.ok(def.ink && def.aura);
    assert.ok(BOSS_CONFIG[key].scale >= 3);
    const idle0 = buildSprite(def, 0);
    const idle1 = buildSprite(def, 1);
    assert.equal(idle0.length, SW * SH);
    assert.equal(idle1.length, SW * SH);
    assert.ok(idle0.some((c) => c !== null));
    assert.notDeepEqual(idle0, idle1);
  }
});

test('walk, run, and melee poses shift pixels relative to legRow without redrawing sprites', () => {
  const poseWalk1 = resolveBossPose('walk', 1, 1, 0, 0);
  const poseWalk3 = resolveBossPose('walk', 3, 1, 0, 0);
  assert.equal(poseWalk1.liftLeft, 1);
  assert.equal(poseWalk1.liftRight, 0);
  assert.equal(poseWalk3.liftLeft, 0);
  assert.equal(poseWalk3.liftRight, 1);

  const poseRunLeft = resolveBossPose('run', 1, -1, 0, 0);
  const poseRunRight = resolveBossPose('run', 1, 1, 0, 0);
  assert.equal(poseRunLeft.torsoX, -2);
  assert.equal(poseRunRight.torsoX, 2);
  assert.equal(poseRunRight.legScale, poseWalk1.legScale * 2);

  const poseBack = resolveBossPose('melee', 0.3, 1, 0, 0);
  const poseLunge = resolveBossPose('melee', 0.6, 1, 0, 0);
  const poseRecover = resolveBossPose('melee', 0.95, 1, 0, 0);
  assert.equal(poseBack.torsoX, -2);
  assert.equal(poseLunge.torsoX, 3);
  assert.ok(poseLunge.slashAlpha > 0.5);
  assert.equal(poseRecover.torsoX, 0);

  // Verify leg pixels split at legRow on huyetGiap (legRow: 21)
  const hg = BOSS_SPRITES.huyetGiap;
  const f0 = buildSprite(hg, 0, { torsoX: 0, torsoY: 0, liftLeft: 0, liftRight: 0 });
  const f1 = buildSprite(hg, 0, { torsoX: 0, torsoY: -1, liftLeft: 1, liftRight: 0 });
  assert.notDeepEqual(f0, f1);
});

test('paintSprite preserves legacy 4-arg calls, adds aura slash on melee, and speeds docHau legs on run', () => {
  const fills: Array<{ c: string }> = [];
  const fill = (_x: number, _y: number, _w: number, _h: number, c: string) => {
    fills.push({ c });
  };
  let bodySteps: Array<string | number> = [];
  paintSprite(
    fill,
    BOSS_SPRITES.huyetGiap,
    { t: 0.5, attack: 0, hit: false },
    (step) => {
      bodySteps.push(step);
    }
  );
  assert.equal(typeof bodySteps[0], 'number');

  fills.length = 0;
  paintSprite(
    fill,
    BOSS_SPRITES.huyetGiap,
    { t: 0.5, attack: 0, hit: false, facing: 1, aimAngle: 0 },
    () => {},
    'melee',
    0.6
  );
  assert.ok(
    fills.some((f) => f.c === BOSS_SPRITES.huyetGiap.aura),
    'melee strike should emit slash pixels in boss aura color'
  );

  // docHau legs cadence doubles from walk to run
  const origLegs = BOSS_SPRITES.docHau.legs;
  const seenLegT: number[] = [];
  BOSS_SPRITES.docHau.legs = (_line, t) => {
    seenLegT.push(t);
  };
  try {
    paintSprite(() => {}, BOSS_SPRITES.docHau, { t: 1.0, attack: 0, hit: false }, () => {}, 'walk', 1);
    paintSprite(() => {}, BOSS_SPRITES.docHau, { t: 1.0, attack: 0, hit: false }, () => {}, 'run', 1);
  } finally {
    BOSS_SPRITES.docHau.legs = origLegs;
  }
  assert.equal(seenLegT.length, 2);
  assert.ok(Math.abs(seenLegT[1] - seenLegT[0] * 2) < 1e-6);
});

test('melee attack: <=100px triggers 0.45s windup -> 0.12s 40px lunge, 110deg cone, 0.7x single hit, 0 touch dmg during melee', () => {
  const state = createBossCombatState();
  // Frame 1: trigger windup at dist = 80
  let step = stepBossCombat(state, 0.016, {
    dist: 80,
    angleToPlayer: 0,
    dx: 80,
    dy: 0,
    speed: 80,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 80,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.meleePhase, 'windup');
  assert.equal(step.anim, 'melee');
  assert.equal(step.moveDx, 0);
  assert.equal(step.contactDamageMult, 0);

  // Player moves to side during windup -> aim stays locked at 0
  step = stepBossCombat(state, 0.2, {
    dist: 90,
    angleToPlayer: Math.PI / 2,
    dx: 0,
    dy: 90,
    speed: 80,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 0,
    playerY: 90,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.meleePhase, 'windup');
  assert.equal(step.aimAngle, 0);
  assert.equal(step.contactDamageMult, 0);

  // Complete windup (0.45 - 0.2 = 0.25 remaining) -> enters slash cleanly
  step = stepBossCombat(state, 0.25, {
    dist: 80,
    angleToPlayer: 0,
    dx: 80,
    dy: 0,
    speed: 80,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 80,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.meleePhase, 'slash');
  assert.equal(step.contactDamageMult, 0);

  // Run slash in 2 ticks totaling 0.12s, track total lunge & single-hit cap
  let totalDx = 0;
  let totalHits = 0;
  let bossX = 0;
  for (let i = 0; i < 2; i++) {
    const s = stepBossCombat(state, BOSS_MELEE_SLASH_SEC / 2, {
      dist: 80 - bossX,
      angleToPlayer: 0,
      dx: 80 - bossX,
      dy: 0,
      speed: 80,
      rageSpeedMult: 1,
      slowFactor: 1,
      enraged: false,
      specialBusy: false,
      playerX: 80,
      playerY: 0,
      bossX,
      bossY: 0,
    });
    bossX += s.moveDx;
    totalDx += s.moveDx;
    if (s.dealMeleeDamageMult > 0) totalHits++;
    assert.equal(s.contactDamageMult, 0);
  }
  assert.ok(Math.abs(totalDx - BOSS_MELEE_LUNGE_DIST) < 1e-4);
  assert.equal(totalHits, 1);
  assert.equal(state.meleePhase, 'none');
  assert.ok(Math.abs(state.meleeCooldown - BOSS_MELEE_CD_NORMAL) < 1e-6);

  // Enraged (< 40% HP) sets 1.1s cooldown
  const rageState = createBossCombatState();
  rageState.meleePhase = 'slash';
  rageState.meleeTimer = 0.05;
  stepBossCombat(rageState, 0.05, {
    dist: 60,
    angleToPlayer: 0,
    dx: 60,
    dy: 0,
    speed: 80,
    rageSpeedMult: 1.2,
    slowFactor: 1,
    enraged: true,
    specialBusy: false,
    playerX: 60,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.ok(Math.abs(rageState.meleeCooldown - BOSS_MELEE_CD_ENRAGED) < 1e-6);
});

test('melee cone geometry matches 110 degrees and 110px radius', () => {
  assert.equal(isPointInBossMeleeCone(0, 0, 0, 110, 0), true);
  assert.equal(isPointInBossMeleeCone(0, 0, 0, 111, 0), false);
  const rad54 = (54 * Math.PI) / 180;
  const rad56 = (56 * Math.PI) / 180;
  assert.equal(
    isPointInBossMeleeCone(0, 0, 0, Math.cos(rad54) * 90, Math.sin(rad54) * 90),
    true
  );
  assert.equal(
    isPointInBossMeleeCone(0, 0, 0, Math.cos(rad56) * 90, Math.sin(rad56) * 90),
    false
  );
});

test('sprint triggers > 260px with 0.4s hesitate -> x2.4 run -> stops at <= 100px into melee', () => {
  const state = createBossCombatState();
  // > 260 triggers hesitate
  let step = stepBossCombat(state, 0.016, {
    dist: 300,
    angleToPlayer: 0,
    dx: 300,
    dy: 0,
    speed: 100,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 300,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.sprintPhase, 'hesitate');
  assert.equal(step.moveDx, 0);
  assert.equal(step.contactDamageMult, BOSS_CONTACT_DAMAGE_MULT);

  // Finish hesitate (0.4s), then step one sprint tick (0.1s) -> moves at x2.4 speed
  step = stepBossCombat(state, BOSS_SPRINT_HESITATE_SEC, {
    dist: 300,
    angleToPlayer: 0,
    dx: 300,
    dy: 0,
    speed: 100,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 300,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.sprintPhase, 'sprinting');
  assert.equal(step.anim, 'run');
  step = stepBossCombat(state, 0.1, {
    dist: 300,
    angleToPlayer: 0,
    dx: 300,
    dy: 0,
    speed: 100,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 300,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.ok(Math.abs(step.moveDx - 100 * BOSS_SPRINT_SPEED_MULT * 0.1) < 1e-4);

  // Entering <= 100px mid-sprint stops sprinting and switches to melee
  step = stepBossCombat(state, 0.1, {
    dist: 95,
    angleToPlayer: 0,
    dx: 95,
    dy: 0,
    speed: 100,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 95,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.sprintPhase, 'none');
  assert.equal(state.sprintCooldown, BOSS_SPRINT_COOLDOWN_SEC);
  assert.equal(state.meleePhase, 'windup');
  assert.equal(step.anim, 'melee');
});

test('slowFactor scales both sprint movement and melee lunge distance', () => {
  const sprintState = createBossCombatState();
  sprintState.sprintPhase = 'sprinting';
  sprintState.sprintTimer = 0.5;
  const sprintStep = stepBossCombat(sprintState, 0.1, {
    dist: 280,
    angleToPlayer: 0,
    dx: 280,
    dy: 0,
    speed: 100,
    rageSpeedMult: 1,
    slowFactor: 0.58,
    enraged: false,
    specialBusy: false,
    playerX: 280,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.ok(
    Math.abs(sprintStep.moveDx - 100 * BOSS_SPRINT_SPEED_MULT * 0.58 * 0.1) < 1e-4
  );

  const meleeState = createBossCombatState();
  meleeState.meleePhase = 'slash';
  meleeState.meleeTimer = BOSS_MELEE_SLASH_SEC;
  meleeState.meleeAngle = 0;
  const meleeStep = stepBossCombat(meleeState, BOSS_MELEE_SLASH_SEC, {
    dist: 60,
    angleToPlayer: 0,
    dx: 60,
    dy: 0,
    speed: 100,
    rageSpeedMult: 1,
    slowFactor: 0.58,
    enraged: false,
    specialBusy: false,
    playerX: 60,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.ok(Math.abs(meleeStep.moveDx - BOSS_MELEE_LUNGE_DIST * 0.58) < 1e-4);
});

test('specialBusy cancels active melee & sprint, and dt=0 freezes all timers', () => {
  const state = createBossCombatState();
  state.meleePhase = 'windup';
  state.meleeTimer = BOSS_MELEE_WINDUP_SEC;
  stepBossCombat(state, 0, {
    dist: 80,
    angleToPlayer: 0,
    dx: 80,
    dy: 0,
    speed: 80,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 80,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.meleeTimer, BOSS_MELEE_WINDUP_SEC);

  const step = stepBossCombat(state, 0.05, {
    dist: 80,
    angleToPlayer: 0,
    dx: 80,
    dy: 0,
    speed: 80,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: true,
    playerX: 80,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(state.meleePhase, 'none');
  assert.equal(state.sprintPhase, 'none');
  assert.equal(step.moveDx, 0);
  assert.equal(step.anim, 'idle');

  // Verify sprint expires cleanly after 1.2s
  const sprintState = createBossCombatState();
  sprintState.sprintPhase = 'sprinting';
  sprintState.sprintTimer = 0.2;
  stepBossCombat(sprintState, BOSS_SPRINT_DURATION_SEC, {
    dist: 280,
    angleToPlayer: 0,
    dx: 280,
    dy: 0,
    speed: 80,
    rageSpeedMult: 1,
    slowFactor: 1,
    enraged: false,
    specialBusy: false,
    playerX: 280,
    playerY: 0,
    bossX: 0,
    bossY: 0,
  });
  assert.equal(sprintState.sprintPhase, 'none');
  assert.equal(sprintState.sprintCooldown, BOSS_SPRINT_COOLDOWN_SEC);
});

test('old save snapshots containing bosses without new combat fields still parse cleanly', () => {
  const legacySave = {
    version: RUN_SAVE_VERSION,
    savedAt: 1700000000000,
    state: 'playing',
    heroId: 'ranger',
    mapId: 'courtyard',
    mode: 'standard',
    difficulty: 'medium',
    campaignStage: 1,
    campaignQueue: ['courtyard', 'cathedral'],
    stageTransitionTimer: 0,
    stageTransitionLabel: '',
    px: 10,
    py: 20,
    camX: 10,
    camY: 20,
    facingX: 1,
    facingY: 0,
    hp: 100,
    maxHp: 120,
    stamina: 100,
    sprintExhausted: false,
    dashCooldownTimer: 0,
    invulnTimer: 0,
    playerSlowTimer: 0,
    playerSlowFactor: 1,
    playerDmgReduceTimer: 0,
    playerDmgReduceFactor: 0,
    playerShield: 0,
    playerShieldTimer: 0,
    regenAccum: 0,
    fangKillCounter: 0,
    skillDamageDealt: 0,
    level: 3,
    xp: 5,
    xpToNext: 20,
    elapsedSeconds: 185,
    totalElapsedSeconds: 185,
    kills: 40,
    score: 500,
    goldEarned: 12,
    bankedRunGold: 0,
    gemCombo: 0,
    gemComboTimer: 0,
    killStreak: 0,
    killStreakTimer: 0,
    bladeAngle: 0,
    bladeTickTimer: 0,
    lampAngle: 0,
    lampTickTimer: 0,
    heroSkills: {
      heroId: 'ranger',
      enabled: true,
      ultiKillCdrAccum: 0,
      slots: {
        skill1: { rank: 1, cooldownLeft: 0, cooldownTotal: 7 },
        skill2: { rank: 0, cooldownLeft: 0, cooldownTotal: 12 },
        ultimate: { rank: 0, cooldownLeft: 0, cooldownTotal: 32 },
      },
    },
    weapons: [{ id: 'wand', level: 2, evolved: false, cooldownTimer: 0, damageDealt: 200 }],
    passives: { boots: 0, magnet: 0, tome: 0, gauntlet: 0, eye: 0, ward: 0, regen: 0, hollow: 0 },
    metaUpgrades: { might: 0, vitality: 0, haste: 0, agility: 0, greed: 0, magnet: 0, shield: 0, feather: 0, crown: 0 },
    spawnTimer: 0.4,
    eliteTimer: 10,
    relicSpawnTimer: 12,
    chestCooldownTimer: 0,
    miniBoss1Spawned: true,
    miniBoss2Spawned: false,
    overlordSpawned: false,
    bossSpawned: true,
    stageFinalBossSpawned: false,
    bossDefeated: false,
    campaignBossIndex: 0,
    endlessBossCycle: 0,
    nextEndlessBossAt: 360,
    nextEnemyId: 50,
    enemies: [
      {
        id: 49,
        kind: 'crimsonBoss',
        isElite: false,
        x: 240,
        y: -40,
        vx: 0,
        vy: 0,
        hp: 5000,
        maxHp: 5000,
        shield: 0,
        maxShield: 0,
        frostTimer: 0,
        burnTimer: 0,
        burnTickTimer: 0.45,
        knockVx: 0,
        knockVy: 0,
        aiState: 'seek',
        aiTimer: 1.0,
        aimX: -1,
        aimY: 0,
        bossAttack: 0,
        shockMarkTimer: 0,
        judgeMarkTimer: 0,
        rootMarkTimer: 0,
        bloodMarkTimer: 0,
        bloodMarkRank: 0,
        bloodMarkTickTimer: 0,
        pullTimer: 0,
        pullTargetX: 240,
        pullTargetY: -40,
        skillSlowTimer: 0,
        skillSlowFactor: 1,
      },
    ],
    pickups: [],
    mines: [],
    landmarks: [],
    traps: [],
  };
  const parsed = parseSnapshot(JSON.stringify(legacySave));
  assert.ok(parsed);
  assert.equal(parsed.enemies.length, 1);
  assert.equal(parsed.enemies[0].kind, 'crimsonBoss');
  const roundtrip = parseSnapshot(serializeSnapshot(parsed));
  assert.ok(roundtrip);
  assert.equal(roundtrip.enemies[0].id, 49);
});
