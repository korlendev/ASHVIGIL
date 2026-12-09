import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPAIGN_STAGE_ORDER,
  FLAME_START,
  RUN_TARGET_SECONDS,
  STANDARD_RUN_TARGET_SECONDS,
  clampFlame,
} from './rules';
import {
  RUN_SAVE_VERSION,
  parseSnapshot,
  serializeSnapshot,
  type RunSnapshot,
} from './runSave';
import {
  ENDLESS_FULL_RAMP_SEC,
  FLAME_V2_GAIN_BOSS,
  FLAME_V2_GAIN_ELITE,
  V2_FLAGS,
  applyNormalKillFlameV2,
  getFlameV2DecayPerSec,
  getRunProgress,
  isPlayerInStaticLight,
  isStaticLightLandmarkKind,
  isStaticLightPropKind,
  simulateFlame,
  stepFlameV2,
} from './upgradeV2';

function makeBaseSnapshot(overrides: Partial<RunSnapshot> = {}): RunSnapshot {
  return {
    version: RUN_SAVE_VERSION,
    savedAt: 1700000000000,
    state: 'playing',
    heroId: 'ranger',
    mapId: 'courtyard',
    mode: 'standard',
    difficulty: 'medium',
    campaignStage: 1,
    campaignQueue: [...CAMPAIGN_STAGE_ORDER],
    stageTransitionTimer: 0,
    stageTransitionLabel: '',
    px: 120,
    py: -80,
    camX: 120,
    camY: -80,
    facingX: 1,
    facingY: 0,
    hp: 100,
    maxHp: 100,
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
    flame: 40,
    level: 3,
    xp: 12,
    xpToNext: 45,
    elapsedSeconds: 95,
    totalElapsedSeconds: 95,
    kills: 42,
    score: 800,
    goldEarned: 15,
    bankedRunGold: 0,
    gemCombo: 2,
    gemComboTimer: 1,
    killStreak: 5,
    killStreakTimer: 2,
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
        skill2: { rank: 0, cooldownLeft: 0, cooldownTotal: 11 },
        ultimate: { rank: 0, cooldownLeft: 0, cooldownTotal: 40 },
      },
    },
    weapons: [{ id: 'pulse', level: 2, evolved: false, cooldownTimer: 0.2, damageDealt: 200 }],
    passives: {
      haste: 1,
      magnet: 0,
      might: 0,
      vitality: 0,
      ward: 0,
      eye: 0,
      horn: 0,
      regen: 0,
      clover: 0,
    },
    metaUpgrades: {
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
    },
    spawnTimer: 1,
    eliteTimer: 20,
    relicSpawnTimer: 30,
    chestCooldownTimer: 5,
    miniBoss1Spawned: true,
    miniBoss2Spawned: false,
    overlordSpawned: false,
    bossSpawned: false,
    stageFinalBossSpawned: false,
    bossDefeated: false,
    campaignBossIndex: 0,
    endlessBossCycle: 0,
    nextEndlessBossAt: 65,
    nextEnemyId: 12,
    enemies: [],
    pickups: [],
    mines: [],
    landmarks: [],
    traps: [],
    ...overrides,
  };
}

test('1. V2_FLAGS defaults enable only step 5A (lightFlame)', () => {
  assert.deepEqual(V2_FLAGS, {
    lightFlame: true,
    quality: false,
    perks: false,
    tradeoffs: false,
    chests: false,
  });
});

test('2. getRunProgress handles standard, campaign, endless, and monotonic transitions', () => {
  assert.equal(getRunProgress('standard', 0, 1, 5), 0);
  assert.equal(getRunProgress('standard', STANDARD_RUN_TARGET_SECONDS / 2, 1, 5), 0.5);
  assert.equal(getRunProgress('standard', STANDARD_RUN_TARGET_SECONDS, 1, 5), 1);
  assert.equal(getRunProgress('standard', STANDARD_RUN_TARGET_SECONDS + 100, 1, 5), 1);

  assert.equal(getRunProgress('campaign', 0, 1, 5), 0);
  const stage1End = getRunProgress('campaign', RUN_TARGET_SECONDS, 1, 5);
  const stage2Start = getRunProgress('campaign', 0, 2, 5);
  assert.ok(Math.abs(stage1End - 0.2) < 1e-9);
  assert.ok(Math.abs(stage2Start - 0.2) < 1e-9);
  assert.ok(Math.abs(getRunProgress('campaign', RUN_TARGET_SECONDS / 2, 3, 5) - 0.5) < 1e-9);
  assert.equal(getRunProgress('campaign', RUN_TARGET_SECONDS, 5, 5), 1);

  assert.equal(getRunProgress('endless', 0, 1, 5), 0);
  assert.equal(getRunProgress('endless', ENDLESS_FULL_RAMP_SEC / 2, 1, 5), 0.5);
  assert.equal(getRunProgress('endless', ENDLESS_FULL_RAMP_SEC, 1, 5), 1);
  assert.equal(getRunProgress('endless', ENDLESS_FULL_RAMP_SEC + 200, 1, 5), 1);

  // Transitioning from cleared standard/campaign into endless never drops progress
  const preTransition = getRunProgress('standard', 395, 1, 5);
  const afterTransition = getRunProgress('endless', 395, 1, 5, preTransition);
  assert.ok(afterTransition >= preTransition);
  const afterCampaignToEndless = getRunProgress('endless', 180, 5, 5, 1);
  assert.equal(afterCampaignToEndless, 1);
});

test('3. isPlayerInStaticLight checks 0.85 * radius on static lights only', () => {
  assert.equal(isStaticLightPropKind('torch'), true);
  assert.equal(isStaticLightPropKind('candelabra'), true);
  assert.equal(isStaticLightPropKind('furnace'), true);
  assert.equal(isStaticLightPropKind('crystalTeal'), true);
  assert.equal(isStaticLightPropKind('crystalAmber'), true);
  assert.equal(isStaticLightPropKind('lantern'), true);
  assert.equal(isStaticLightPropKind('campfire'), true);
  assert.equal(isStaticLightPropKind('stainedGlass'), false);
  assert.equal(isStaticLightPropKind('lavaRock'), false);
  assert.equal(isStaticLightPropKind('lamp'), false);

  assert.equal(isStaticLightLandmarkKind('forge'), true);
  assert.equal(isStaticLightLandmarkKind('crystal'), true);
  assert.equal(isStaticLightLandmarkKind('bell'), false);

  const nonStaticOnly = [
    { x: 0, y: 0, radius: 220, static: false },
    { x: 10, y: 10, radius: 175, static: false },
  ];
  assert.equal(isPlayerInStaticLight(0, 0, nonStaticOnly), false);

  const mixed = [
    { x: 0, y: 0, radius: 200, static: false },
    { x: 100, y: 0, radius: 200, static: true }, // reach = 170
  ];
  assert.equal(isPlayerInStaticLight(270, 0, mixed), true);
  assert.equal(isPlayerInStaticLight(270.01, 0, mixed), false);
});

test('4. stepFlameV2 preserves fractional flameExact and does not stack overlapping light sources', () => {
  assert.equal(getFlameV2DecayPerSec(0), 1);
  assert.equal(getFlameV2DecayPerSec(1), 2.5);

  // Small dt updates (60fps) accumulate cleanly without rounding loss
  let exact = FLAME_START;
  for (let i = 0; i < 60; i++) {
    exact = stepFlameV2(exact, 1 / 60, { inLight: true, progress: 0 });
  }
  assert.ok(Math.abs(exact - 42) < 1e-6);
  assert.equal(clampFlame(exact), 42);

  // Mid/late decay at progress = 1 without light is -2.5/s
  let decExact = 50;
  for (let i = 0; i < 60; i++) {
    decExact = stepFlameV2(decExact, 1 / 60, { inLight: false, progress: 1 });
  }
  assert.ok(Math.abs(decExact - 47.5) < 1e-6);
  assert.equal(clampFlame(decExact), 48);
});

test('5. applyNormalKillFlameV2 awards +1 every 2 normal kills capped at +1/sec; elite +8, boss +20', () => {
  assert.equal(FLAME_V2_GAIN_ELITE, 8);
  assert.equal(FLAME_V2_GAIN_BOSS, 20);

  let flameExact = 40;
  let half = 0;
  let lastGain = -999;

  // Kill 1 at t=1.0 -> odd kill, no gain
  let r = applyNormalKillFlameV2(flameExact, half, lastGain, 1.0);
  assert.equal(r.gained, 0);
  flameExact = r.flameExact; half = r.nextKillHalf; lastGain = r.nextLastGainSec;

  // Kill 2 at t=1.2 -> +1 flame
  r = applyNormalKillFlameV2(flameExact, half, lastGain, 1.2);
  assert.equal(r.gained, 1);
  assert.equal(r.flameExact, 41);
  flameExact = r.flameExact; half = r.nextKillHalf; lastGain = r.nextLastGainSec;

  // Kill 3 & 4 inside same 1s window (t=1.4, t=1.6) -> capped
  r = applyNormalKillFlameV2(flameExact, half, lastGain, 1.4);
  half = r.nextKillHalf;
  r = applyNormalKillFlameV2(flameExact, half, lastGain, 1.6);
  assert.equal(r.gained, 0);
  half = r.nextKillHalf;

  // Kill 5 after 1s window opens (t=2.25) -> triggers +1 immediately
  r = applyNormalKillFlameV2(flameExact, half, lastGain, 2.25);
  assert.equal(r.gained, 1);
  assert.equal(r.flameExact, 42);
});

test('6. simulateFlame meets scenarios a, b, c under V2 and preserves v1.1 when lightFlame=false', () => {
  // a. End-game (progress=1), 3 kills/s, not in light, 120s -> flame <= 10
  const simA = simulateFlame({
    durationSec: 120,
    progress: 1,
    killsPerSec: 3,
    inLight: false,
    startFlame: 40,
    lightFlameEnabled: true,
  });
  assert.ok(simA.flame <= 10, `expected <= 10, got ${simA.flame}`);

  const simAFromFull = simulateFlame({
    durationSec: 120,
    progress: 1,
    killsPerSec: 3,
    inLight: false,
    startFlame: 100,
    lightFlameEnabled: true,
  });
  assert.ok(simAFromFull.flame <= 10, `expected <= 10 from 100, got ${simAFromFull.flame}`);

  // b. End-game (progress=1), 3 kills/s, always in light, 60s -> flame >= 90
  const simB = simulateFlame({
    durationSec: 60,
    progress: 1,
    killsPerSec: 3,
    inLight: true,
    startFlame: 40,
    lightFlameEnabled: true,
  });
  assert.ok(simB.flame >= 90, `expected >= 90, got ${simB.flame}`);

  // c. Early-game (progress=0), 1.5 kills/s, not in light, 60s -> slow decay (does not hit 0)
  const simC = simulateFlame({
    durationSec: 60,
    progress: 0,
    killsPerSec: 1.5,
    inLight: false,
    startFlame: 40,
    lightFlameEnabled: true,
  });
  assert.ok(simC.flame > 0 && simC.flame < 40, `expected 0 < flame < 40, got ${simC.flame}`);

  // Flag false: v1.1 behavior (+1 per kill up to 2/s minus 1/s decay) -> climbs to 100 in 60s at 3 kills/s
  const simV1 = simulateFlame({
    durationSec: 60,
    progress: 1,
    killsPerSec: 3,
    inLight: false,
    startFlame: 40,
    lightFlameEnabled: false,
  });
  assert.equal(simV1.flame, 100);
});

test('7. runSave keeps RUN_SAVE_VERSION=1 and loads legacy v1.1 saves missing flameExact for all 3 modes', () => {
  assert.equal(RUN_SAVE_VERSION, 1);

  for (const mode of ['standard', 'campaign', 'endless'] as const) {
    const legacyRaw = JSON.parse(
      serializeSnapshot(makeBaseSnapshot({ mode, campaignStage: mode === 'campaign' ? 3 : 1, flame: 63 }))
    ) as Record<string, unknown>;
    delete legacyRaw.flameExact;
    delete legacyRaw.runProgressFloor;

    const restored = parseSnapshot(JSON.stringify(legacyRaw));
    assert.ok(restored, `expected ${mode} legacy save to parse`);
    assert.equal(restored.mode, mode);
    assert.equal(restored.flame, 63);
    assert.equal(restored.flameExact, 63);
    assert.equal(restored.runProgressFloor, 0);
  }

  // Roundtrip fractional flameExact and runProgressFloor
  const modern = makeBaseSnapshot({ flame: 44, flameExact: 43.68, runProgressFloor: 0.95 });
  const restoredModern = parseSnapshot(serializeSnapshot(modern));
  assert.ok(restoredModern);
  assert.equal(restoredModern.flame, 44);
  assert.equal(restoredModern.flameExact, 43.68);
  assert.equal(restoredModern.runProgressFloor, 0.95);
});
