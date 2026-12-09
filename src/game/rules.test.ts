import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSLATIONS } from './i18n';
import {
  ALL_META_UPGRADE_IDS,
  ALL_SIGIL_IDS,
  ALL_UNLOCK_IDS,
  BASE_FROST_SPEED_FACTOR,
  BLAZING_UNLOCK_GOLD_REWARD,
  BLAZING_UNLOCK_STREAK_SEC,
  BONFIRE_CAMPAIGN_TIMES,
  BONFIRE_ENDLESS_FIRST_SEC,
  BONFIRE_ENDLESS_INTERVAL_SEC,
  BONFIRE_SACRIFICE_HP_LOSS_RATIO,
  BONFIRE_STANDARD_TIMES,
  BONUS_DAMAGE_PCT_PER_PICK,
  BONUS_GOLD_AMOUNT,
  BONUS_HEAL_AMOUNT,
  BONUS_UPGRADE_OPTIONS,
  CAMPAIGN_STAGE_ORDER,
  DASH_STAMINA_COST,
  DEFAULT_META_SAVE,
  DEFAULT_UNLOCKED_IDS,
  FLAME_START,
  MAX_PASSIVE_LEVEL,
  MAX_SIGILS,
  MAX_STAMINA,
  MAX_WEAPON_LEVEL,
  RUN_TARGET_SECONDS,
  SPRINT_UNLOCK_THRESHOLD,
  STANDARD_RUN_TARGET_SECONDS,
  STANDARD_TIME_SCALE,
  WEAPON_BRANCH_TABLE,
  applyNormalKillFlameWithCap,
  applyUpgradeChoiceToLoadout,
  canForgeUpgradeOption,
  canTriggerDash,
  canWeaponEvolve,
  checkRunOutcome,
  circlesOverlap,
  computeBloodthirstDamageMult,
  computeEffectiveMaxHp,
  computeHeroMaxHp,
  computeHeroStartingDamage,
  computeMoveSpeed,
  computeSeekerExplosionDamage,
  computeWaveDifficulty,
  computeWaveNumber,
  computeWeaponStats,
  createDefaultMetaUnlocks,
  createDefaultMetaUpgrades,
  createZeroPassives,
  evaluateBlazingStreakUnlock,
  evaluateRunEndUnlocks,
  generateRerollUpgradeDraft,
  generateSigilChoices,
  generateUpgradeDraft,
  getBonfireIndexAfterTransition,
  getBonusDamageMult,
  getBossSpawnSchedule,
  getCampaignBossForSequence,
  getCampaignBossHpMult,
  getEliteSpawnInterval,
  getEndlessBossForCycle,
  getFlameEffects,
  getFlameTier,
  getForgedTargetLevel,
  getInitialEliteTimer,
  getMetaUpgradeCost,
  getNextBonfireSpawnTime,
  getPendingWeaponBranchWeapon,
  getSpawnBatchSize,
  getTargetDurationSeconds,
  getUnlockedSigilIds,
  isBossKind,
  normalizeArenaCoord,
  parseMetaSaveData,
  resolveProjectileBounceStep,
  resolveSawBoomerangStep,
  shouldAllowSwarmElite,
  updateSprintExhausted,
  xpRequiredForLevel,
  MAP_CONFIGS,
} from './rules';
import {
  classifyDevice,
  computeCameraZoom,
  computeResponsiveLayout,
  computeSafeCornerCss,
  computeSafeEdgeCss,
  computeUiScale,
  isNativeAppPlatform,
} from './viewport';
import { BOSS_CONFIG, createBossSkill, hitsBoss } from './bossSkills';
import { toBossKey } from './engine';
import { LOADING_SLIDES, MENU_SLIDES } from './sceneArt';
import type { PassiveLevels, WeaponState } from './types';

test('xp curve grows steeply at mid and high levels while keeping early levels crisp', () => {
  const l1 = xpRequiredForLevel(1);
  const l2 = xpRequiredForLevel(2);
  const l10 = xpRequiredForLevel(10);
  const l25 = xpRequiredForLevel(25);
  assert.ok(l1 >= 20 && l1 <= 26);
  assert.ok(l2 > l1);
  assert.ok(l10 > 700);
  assert.ok(l25 > 3400);
});

test('weapon stats scale with level, passives, meta edge, and evolution across all 10 weapons', () => {
  const basePassives = createZeroPassives();
  const boostedPassives: PassiveLevels = { ...createZeroPassives(), haste: 2, might: 2, ward: 1 };

  const lv1 = computeWeaponStats('pulse', 1, basePassives);
  const lv4 = computeWeaponStats('pulse', 4, boostedPassives, false, 2);
  const evolved = computeWeaponStats('pulse', 5, boostedPassives, true, 2);
  const cleaver = computeWeaponStats('cleaver', 4, basePassives);
  const mineEvo = computeWeaponStats('mine', 5, boostedPassives, true, 2);
  const lance = computeWeaponStats('lance', 4, basePassives);
  const flailEvo = computeWeaponStats('flail', 5, basePassives, true);
  const lamp = computeWeaponStats('lamp', 4, basePassives);

  assert.equal(lv1.count, 2);
  assert.equal(lv4.count, 5);
  assert.equal(lv4.burstCount, 2);
  assert.equal(evolved.count, 5);
  assert.equal(evolved.burstCount, 2);
  assert.equal(cleaver.count, 2);
  assert.equal(mineEvo.count, 3);
  assert.equal(lance.count, 3);
  assert.equal(flailEvo.count, 2);
  assert.equal(lamp.count, 2);
  assert.ok(lv4.damage > lv1.damage);
  assert.ok(evolved.damage > lv4.damage);
  assert.ok(evolved.cooldown < lv4.cooldown);
});

test('wave difficulty scales spawn budget, sub-waves, new tactical enemies, and campaign stages', () => {
  const early = computeWaveDifficulty(5, 'courtyard', 1);
  const mid = computeWaveDifficulty(70, 'courtyard', 1);
  const late = computeWaveDifficulty(160, 'courtyard', 1);
  const tundra = computeWaveDifficulty(70, 'tundra', 2);

  assert.equal(early.subWaveCode, '1A');
  assert.equal(early.weights.wasp, 0);
  assert.equal(early.weights.bat, 0);
  assert.equal(early.weights.shieldman, 0);
  assert.equal(mid.subWaveCode, '2B');
  assert.ok(mid.weights.bat > 0);
  assert.ok(mid.weights.spider > 0);
  assert.ok(mid.weights.skeleton > 0);
  assert.ok(mid.weights.wraith > 0);
  assert.ok(mid.weights.bomber > 0);
  assert.ok(mid.weights.shieldman > 0);
  assert.ok(mid.weights.leech > 0);
  assert.ok(mid.weights.mender > 0);
  assert.ok(late.hpMultiplier > mid.hpMultiplier * 1.5);
  assert.ok(late.maxEnemies > early.maxEnemies);
  assert.ok(tundra.speedMultiplier > mid.speedMultiplier);
  assert.ok(tundra.hpMultiplier > mid.hpMultiplier * 1.5);
});

test('stamina sprint lockout triggers when depleted and stays locked until >50% recovery while dash still checks cost', () => {
  assert.equal(canTriggerDash(MAX_STAMINA, 0, 0), true);
  assert.equal(canTriggerDash(DASH_STAMINA_COST - 1, 0, 0), false);
  assert.equal(canTriggerDash(MAX_STAMINA, 0.2, 0), false);
  assert.equal(canTriggerDash(MAX_STAMINA, 0, 0.1), false);

  // Deplete stamina -> exhausted becomes true
  let exhausted = updateSprintExhausted(1.0, false);
  assert.equal(exhausted, true);
  // Still locked below 50%
  exhausted = updateSprintExhausted(35, exhausted);
  assert.equal(exhausted, true);
  exhausted = updateSprintExhausted(SPRINT_UNLOCK_THRESHOLD - 0.1, exhausted);
  assert.equal(exhausted, true);
  // Dash can still trigger even while sprint is locked if stamina >= DASH_STAMINA_COST
  assert.equal(canTriggerDash(40, 0, 0), true);
  // Unlocks once stamina reaches >= 50%
  exhausted = updateSprintExhausted(SPRINT_UNLOCK_THRESHOLD, exhausted);
  assert.equal(exhausted, false);
});

test('weapon evolution triggers when Lv.5 and paired passive is owned', () => {
  const weapons: WeaponState[] = [
    { id: 'pulse', level: MAX_WEAPON_LEVEL, evolved: false, cooldownTimer: 0, damageDealt: 0 },
    { id: 'blades', level: 2, evolved: false, cooldownTimer: 0, damageDealt: 0 },
  ];
  const passives: PassiveLevels = {
    ...createZeroPassives(),
    haste: 1,
    magnet: 1,
    vitality: 2,
  };

  assert.equal(canWeaponEvolve(weapons[0], passives), true);
  assert.equal(canWeaponEvolve(weapons[1], passives), false);

  const draft = generateUpgradeDraft(weapons, passives, () => 0.4);
  assert.equal(draft.length, 3);
  assert.equal(draft[0].kind, 'evolution');
  assert.equal(draft[0].targetId, 'pulse');
});

test('upgrade draft omits maxed items and returns up to 3 distinct choices', () => {
  const weapons: WeaponState[] = [
    { id: 'pulse', level: MAX_WEAPON_LEVEL, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'blades', level: 2, evolved: false, cooldownTimer: 0, damageDealt: 0 },
  ];
  const passives: PassiveLevels = {
    ...createZeroPassives(),
    haste: MAX_PASSIVE_LEVEL,
    magnet: 1,
    vitality: 2,
  };

  let seed = 0.25;
  const draft = generateUpgradeDraft(weapons, passives, () => {
    seed = (seed + 0.37) % 1;
    return seed;
  });

  assert.equal(draft.length, 3);
  assert.ok(draft.every((item) => item.id !== 'weapon:pulse'));
  assert.ok(draft.every((item) => item.id !== 'passive:haste'));
  const uniqueIds = new Set(draft.map((d) => d.id));
  assert.equal(uniqueIds.size, 3);
});

test('meta armory 12 upgrades scale hero hp, starting damage, move speed, and costs', () => {
  assert.equal(ALL_META_UPGRADE_IDS.length, 12);
  const baseHp = computeHeroMaxHp('ranger', DEFAULT_META_SAVE.upgrades);
  const upgradedHp = computeHeroMaxHp('ranger', { ...DEFAULT_META_SAVE.upgrades, armor: 3 });
  assert.equal(upgradedHp, baseHp + 45);
  assert.ok(getMetaUpgradeCost('crown', 2) > getMetaUpgradeCost('armor', 0));

  const baseDmg = computeHeroStartingDamage('ranger', DEFAULT_META_SAVE.upgrades);
  const upgradedDmg = computeHeroStartingDamage('ranger', { ...DEFAULT_META_SAVE.upgrades, edge: 3, crown: 2 });
  assert.ok(upgradedDmg > baseDmg);

  const baseSpd = computeMoveSpeed('ranger', createZeroPassives(), 0);
  const fastSpd = computeMoveSpeed('ranger', { ...createZeroPassives(), haste: 1 }, 2);
  assert.ok(fastSpd > baseSpd);
});

test('circle overlap, minimap normalization, and standard vs campaign vs endless run outcomes', () => {
  assert.equal(circlesOverlap(0, 0, 10, 15, 0, 6), true);
  assert.equal(circlesOverlap(0, 0, 10, 25, 0, 6), false);
  assert.equal(normalizeArenaCoord(1700, 3400), 0.5);
  assert.equal(normalizeArenaCoord(-4000, 3400), -1);

  assert.ok(computeHeroMaxHp('reaper', DEFAULT_META_SAVE.upgrades) > 0);
  assert.ok(computeHeroMaxHp('paladin', DEFAULT_META_SAVE.upgrades) > computeHeroMaxHp('reaper', DEFAULT_META_SAVE.upgrades));

  assert.equal(checkRunOutcome({ hp: 0, elapsedSeconds: 50, bossDefeated: false, mode: 'standard' }), 'defeat');
  assert.equal(
    checkRunOutcome({ hp: 40, elapsedSeconds: RUN_TARGET_SECONDS, bossDefeated: false, mode: 'standard' }),
    'playing'
  );
  assert.equal(
    checkRunOutcome({ hp: 40, elapsedSeconds: STANDARD_RUN_TARGET_SECONDS, bossDefeated: false, mode: 'standard' }),
    'victory'
  );
  assert.equal(
    checkRunOutcome({ hp: 40, elapsedSeconds: 395, bossDefeated: true, mode: 'standard' }),
    'victory'
  );
  assert.equal(
    checkRunOutcome({ hp: 40, elapsedSeconds: 155, bossDefeated: true, mode: 'campaign', campaignStage: 1, campaignMaxStages: 5 }),
    'next_stage'
  );
  assert.equal(
    checkRunOutcome({ hp: 40, elapsedSeconds: 155, bossDefeated: true, mode: 'campaign', campaignStage: 5, campaignMaxStages: 5 }),
    'victory'
  );
  assert.equal(
    checkRunOutcome({ hp: 40, elapsedSeconds: RUN_TARGET_SECONDS, bossDefeated: true, mode: 'endless' }),
    'playing'
  );
  assert.ok(getCampaignBossHpMult(2) >= 2.4);
  assert.ok(getCampaignBossHpMult(5) > getCampaignBossHpMult(3));
  assert.deepEqual(CAMPAIGN_STAGE_ORDER, ['courtyard', 'cathedral', 'caverns', 'foundry', 'tundra']);
});

test('multi-boss helpers, 8-boss endless cycle after Hac Vuong, and campaign sequence work cleanly', () => {
  assert.equal(isBossKind('boss'), true);
  assert.equal(isBossKind('treantBoss'), true);
  assert.equal(isBossKind('crimsonBoss'), true);
  assert.equal(isBossKind('overlord'), true);
  assert.equal(isBossKind('bangHau'), true);
  assert.equal(isBossKind('viemMa'), true);
  assert.equal(isBossKind('docHau'), true);
  assert.equal(isBossKind('loiVuong'), true);
  assert.equal(isBossKind('shieldman'), false);

  // Endless mode: basic bosses 0..3 then new bosses 4..7 in exact order, then repeats
  assert.equal(getEndlessBossForCycle(0), 'treantBoss');
  assert.equal(getEndlessBossForCycle(1), 'crimsonBoss');
  assert.equal(getEndlessBossForCycle(2), 'overlord');
  assert.equal(getEndlessBossForCycle(3), 'boss');
  assert.equal(getEndlessBossForCycle(4), 'bangHau');
  assert.equal(getEndlessBossForCycle(5), 'viemMa');
  assert.equal(getEndlessBossForCycle(6), 'docHau');
  assert.equal(getEndlessBossForCycle(7), 'loiVuong');
  assert.equal(getEndlessBossForCycle(8), 'treantBoss');

  // Campaign mode: 4 basic bosses -> 4 new bosses -> random from all 8 bosses
  assert.equal(getCampaignBossForSequence(0), 'treantBoss');
  assert.equal(getCampaignBossForSequence(1), 'crimsonBoss');
  assert.equal(getCampaignBossForSequence(2), 'overlord');
  assert.equal(getCampaignBossForSequence(3), 'boss');
  assert.equal(getCampaignBossForSequence(4), 'bangHau');
  assert.equal(getCampaignBossForSequence(5), 'viemMa');
  assert.equal(getCampaignBossForSequence(6), 'docHau');
  assert.equal(getCampaignBossForSequence(7), 'loiVuong');
  assert.equal(getCampaignBossForSequence(8, () => 0), 'treantBoss');
  assert.equal(getCampaignBossForSequence(8, () => 0.99), 'loiVuong');
});

test('vietnamese and english translations have matching top-level and nested keys', () => {
  const viKeys = Object.keys(TRANSLATIONS.vi).sort();
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.deepEqual(viKeys, enKeys);
  assert.deepEqual(Object.keys(TRANSLATIONS.vi.heroes).sort(), ['paladin', 'pyro', 'ranger', 'reaper', 'volt']);
  assert.deepEqual(Object.keys(TRANSLATIONS.en.heroes).sort(), ['paladin', 'pyro', 'ranger', 'reaper', 'volt']);
  assert.deepEqual(Object.keys(TRANSLATIONS.vi.maps).sort(), ['cathedral', 'caverns', 'courtyard', 'foundry', 'tundra']);
  assert.deepEqual(Object.keys(TRANSLATIONS.en.maps).sort(), ['cathedral', 'caverns', 'courtyard', 'foundry', 'tundra']);
  assert.deepEqual(
    Object.keys(TRANSLATIONS.vi.weapons).sort(),
    ['arc', 'blades', 'cleaver', 'flail', 'lamp', 'lance', 'mine', 'nova', 'pulse', 'seeker']
  );
  assert.deepEqual(
    Object.keys(TRANSLATIONS.vi.passives).sort(),
    ['clover', 'eye', 'haste', 'horn', 'magnet', 'might', 'regen', 'vitality', 'ward']
  );
  assert.deepEqual(Object.keys(TRANSLATIONS.vi.metaUpgrades).sort(), [...ALL_META_UPGRADE_IDS].sort());
  assert.deepEqual(Object.keys(TRANSLATIONS.en.metaUpgrades).sort(), [...ALL_META_UPGRADE_IDS].sort());
  const expectedBossKeys = [
    'bangHau',
    'boss',
    'crimsonBoss',
    'docHau',
    'loiVuong',
    'overlord',
    'treantBoss',
    'viemMa',
  ];
  assert.deepEqual(Object.keys(TRANSLATIONS.vi.bossNames).sort(), expectedBossKeys);
  assert.deepEqual(Object.keys(TRANSLATIONS.en.bossNames).sort(), expectedBossKeys);
  for (const bk of expectedBossKeys) {
    assert.ok(bk in TRANSLATIONS.vi.handbookEnemies, `Missing vi handbook entry for ${bk}`);
    assert.ok(bk in TRANSLATIONS.en.handbookEnemies, `Missing en handbook entry for ${bk}`);
  }
  assert.deepEqual(Object.keys(TRANSLATIONS.vi.difficulties).sort(), ['easy', 'hard', 'medium']);
  assert.deepEqual(Object.keys(TRANSLATIONS.en.difficulties).sort(), ['easy', 'hard', 'medium']);
  assert.deepEqual(Object.keys(TRANSLATIONS.vi.modeDescriptions).sort(), ['campaign', 'endless', 'standard']);
  assert.deepEqual(Object.keys(TRANSLATIONS.en.modeDescriptions).sort(), ['campaign', 'endless', 'standard']);
  assert.equal(TRANSLATIONS.vi.titleSubtitle, 'SURVIVE THE NIGHT · BREAK THE CROWN');
  assert.equal(TRANSLATIONS.en.titleSubtitle, 'SURVIVE THE NIGHT · BREAK THE CROWN');
  assert.equal(TRANSLATIONS.vi.versionTag, 'v1.0 beta by KorlenDev');
  assert.equal(TRANSLATIONS.en.versionTag, 'v1.0 beta by KorlenDev');
});

test('difficulty tiers scale wave HP, speed, and enemy budget properly', () => {
  const easy = computeWaveDifficulty(90, 'courtyard', 1, 'easy');
  const med = computeWaveDifficulty(90, 'courtyard', 1, 'medium');
  const hard = computeWaveDifficulty(90, 'courtyard', 1, 'hard');
  assert.ok(easy.hpMultiplier < med.hpMultiplier);
  assert.ok(hard.hpMultiplier > med.hpMultiplier);
  assert.ok(hard.maxEnemies >= med.maxEnemies);
  assert.ok(easy.spawnInterval >= med.spawnInterval);
  assert.ok(hard.spawnInterval <= med.spawnInterval);
});

test('classifyDevice separates mobile and APK contexts from desktop touchscreen PCs', () => {
  const androidBrowser = classifyDevice({
    vw: 844,
    vh: 390,
    screenW: 844,
    screenH: 390,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36',
    coarsePointer: true,
    noHover: true,
    maxTouchPoints: 5,
    hasTouchEvent: true,
  });
  assert.equal(androidBrowser.deviceKind, 'mobile');
  assert.equal(androidBrowser.isMobile, true);
  assert.equal(androidBrowser.isStandaloneApp, false);

  const androidApk = classifyDevice({
    vw: 890,
    vh: 412,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Version/4.0 Mobile Safari/537.36',
    coarsePointer: true,
    noHover: true,
    maxTouchPoints: 5,
    hasTouchEvent: true,
    isStandalone: true,
  });
  assert.equal(androidApk.deviceKind, 'mobile');
  assert.equal(androidApk.isStandaloneApp, true);

  const touchscreenLaptop = classifyDevice({
    vw: 1440,
    vh: 900,
    screenW: 1920,
    screenH: 1080,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36',
    coarsePointer: false,
    noHover: false,
    maxTouchPoints: 10,
    hasTouchEvent: true,
  });
  assert.equal(touchscreenLaptop.deviceKind, 'pc');
  assert.equal(touchscreenLaptop.isMobile, false);

  const forcedMobile = classifyDevice({
    vw: 1440,
    vh: 900,
    coarsePointer: false,
    noHover: false,
    maxTouchPoints: 0,
    hasTouchEvent: false,
    search: '?touch=1',
  });
  assert.equal(forcedMobile.deviceKind, 'mobile');

  const forcedPc = classifyDevice({
    vw: 844,
    vh: 390,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
    coarsePointer: true,
    noHover: true,
    maxTouchPoints: 5,
    hasTouchEvent: true,
    search: '?pc=1',
  });
  assert.equal(forcedPc.deviceKind, 'pc');
});

test('darkened dungeon maps maintain deep nocturnal ambient contrast', () => {
  assert.ok(MAP_CONFIGS.courtyard.ambientAlpha >= 0.65);
  assert.ok(MAP_CONFIGS.cathedral.ambientAlpha >= 0.72);
  assert.ok(MAP_CONFIGS.caverns.ambientAlpha >= 0.8);
  assert.ok(MAP_CONFIGS.foundry.ambientAlpha >= 0.68);
  assert.ok(MAP_CONFIGS.tundra.ambientAlpha >= 0.7);
});

test('responsive layout fits top HUD without horizontal overlap across all target viewports and keeps mobile touch targets ergonomic', () => {
  const targetCases = [
    [640, 360, true],
    [667, 375, true],
    [740, 360, true],
    [844, 390, true],
    [932, 430, true],
    [1280, 800, false],
  ] as const;

  for (const [vw, vh, compact] of targetCases) {
    const m = computeResponsiveLayout(vw, vh, compact);
    const expectedScale = Math.round(Math.max(0.55, Math.min(1, Math.min(vw / 1366, vh / 768))) * 1000) / 1000;
    assert.equal(computeUiScale(vw, vh), expectedScale);
    assert.ok(m.uiScale >= 0.55 && m.uiScale <= 1, `${vw}x${vh} uiScale=${m.uiScale} out of bounds`);
    assert.ok(m.joystickSize >= 68 && m.joystickSize <= 104, `${vw}x${vh} joystickSize=${m.joystickSize}`);
    assert.ok(m.dashBtnSize >= 64 && m.dashBtnSize <= 92, `${vw}x${vh} dashBtnSize=${m.dashBtnSize}`);
    assert.ok(m.minimapSize >= 48 && m.minimapSize <= 108, `${vw}x${vh} minimapSize=${m.minimapSize}`);
    const bossScale = Math.min(2, (vw * 0.45) / 240, (vh * 0.2) / 60);
    const bossBarW = Math.round(240 * bossScale);
    const totalTop = m.hudLeftWidth + bossBarW + m.minimapSize + Math.max(44, m.pauseBtnSize) + 60;
    assert.ok(totalTop <= vw, `${vw}x${vh} top HUD widths (${totalTop}) exceed viewport ${vw}`);
    assert.ok(m.cameraZoom >= 0.68 && m.cameraZoom <= 1.0);
  }

  assert.equal(computeUiScale(640, 360), 0.55);
  assert.equal(computeUiScale(1366, 768), 1);
  assert.equal(computeCameraZoom(1920, 1080), 1);
  assert.equal(computeCameraZoom(1280, 800), 1);
  assert.ok(computeCameraZoom(640, 360) < 0.75);
});

test('bossSkills integration maps all 8 boss variants and validates summons, slow, and hitsBoss', () => {
  assert.equal(toBossKey('treantBoss'), 'mocVuong');
  assert.equal(toBossKey('crimsonBoss'), 'huyetGiap');
  assert.equal(toBossKey('overlord'), 'nhatThuc');
  assert.equal(toBossKey('boss'), 'hacVuong');
  assert.equal(toBossKey('bangHau'), 'bangHau');
  assert.equal(toBossKey('viemMa'), 'viemMa');
  assert.equal(toBossKey('docHau'), 'docHau');
  assert.equal(toBossKey('loiVuong'), 'loiVuong');

  for (const key of [
    'mocVuong',
    'huyetGiap',
    'nhatThuc',
    'hacVuong',
    'bangHau',
    'viemMa',
    'docHau',
    'loiVuong',
  ] as const) {
    assert.ok(BOSS_CONFIG[key].scale > 0 && BOSS_CONFIG[key].hit.rx > 0 && BOSS_CONFIG[key].hit.ry > 0);
    const ai = createBossSkill(key);
    const boss = { x: 0, y: 0, hp: 1000, maxHp: 1000 };
    const player = { x: 180, y: 0, r: 12 };
    const r = ai.update(0.016, boss, player);
    assert.equal(typeof r.damage, 'number');
    assert.equal(typeof r.slow, 'number');
    assert.equal(typeof r.busy, 'boolean');
    assert.equal(typeof r.attack, 'number');
    assert.equal(Array.isArray(r.summon), true);
    assert.equal(hitsBoss(key, boss, 0, 0, 10), true);
    assert.equal(hitsBoss(key, boss, 400, 0, 10), false);
    ai.reset();
  }

  // Doc Hau summons 4 spiderlings
  const docHauAi = createBossSkill('docHau');
  let summonedSpiders = 0;
  for (let t = 0; t < 3.0; t += 0.1) {
    const res = docHauAi.update(0.1, { x: 0, y: 0, hp: 1000, maxHp: 1000 }, { x: 140, y: 0, r: 12 });
    summonedSpiders += res.summon.filter((s) => s.type === 'spider').length;
  }
  assert.equal(summonedSpiders, 4);

  // Bang Hau ice spike hits apply 2s slow
  const bangHauAi = createBossSkill('bangHau');
  let hitDamage = 0;
  let slowDuration = 0;
  for (let t = 0; t < 3.5; t += 0.05) {
    const res = bangHauAi.update(0.05, { x: 0, y: 0, hp: 1000, maxHp: 1000 }, { x: 140, y: 0, r: 12 });
    hitDamage += res.damage;
    slowDuration = Math.max(slowDuration, res.slow);
  }
  assert.ok(hitDamage > 0);
  assert.equal(slowDuration, 2.0);
});

test('menu backdrop slides provide 6 distinct themes separate from combat loading slides', () => {
  assert.equal(MENU_SLIDES.length, 6);
  const menuIds = new Set(MENU_SLIDES.map((s) => s.id));
  assert.equal(menuIds.size, 6);
  for (const ls of LOADING_SLIDES) {
    assert.equal(menuIds.has(ls.id), false);
  }
});

test('safe-area edge helpers enforce >= 12px floor and combine native CSS vars with env() fallback', () => {
  assert.equal(
    computeSafeEdgeCss('left', 12),
    'max(12px, var(--safe-left, 0px), env(safe-area-inset-left, 0px))'
  );
  assert.equal(
    computeSafeEdgeCss('top', 20),
    'max(20px, var(--safe-top, 0px), env(safe-area-inset-top, 0px))'
  );
  assert.equal(
    computeSafeCornerCss('tl', 10),
    'max(10px, var(--safe-corner-tl, var(--safe-left, 0px)), env(safe-area-inset-left, 0px))'
  );
  assert.equal(
    computeSafeCornerCss('br', 10),
    'max(10px, var(--safe-corner-br, var(--safe-right, 0px)), env(safe-area-inset-right, 0px))'
  );
  assert.equal(isNativeAppPlatform(), false);
});

test('flame tiers enforce exact threshold boundaries 33/34 and 66/67 with light and damage effects', () => {
  assert.equal(FLAME_START, 40);

  assert.equal(getFlameTier(0), 'ember');
  assert.equal(getFlameTier(33), 'ember');
  assert.deepEqual(getFlameEffects(33), { tier: 'ember', lightMult: 0.7, damageMult: 1.0 });

  assert.equal(getFlameTier(34), 'burning');
  assert.equal(getFlameTier(66), 'burning');
  assert.deepEqual(getFlameEffects(34), { tier: 'burning', lightMult: 1.0, damageMult: 1.1 });
  assert.deepEqual(getFlameEffects(66), { tier: 'burning', lightMult: 1.0, damageMult: 1.1 });

  assert.equal(getFlameTier(67), 'blazing');
  assert.equal(getFlameTier(100), 'blazing');
  assert.deepEqual(getFlameEffects(67), { tier: 'blazing', lightMult: 1.3, damageMult: 1.2 });
});

test('regular kill flame gain is capped at +2 per game second and resets after 1s', () => {
  let flame = 40;
  let times: number[] = [];

  const r1 = applyNormalKillFlameWithCap(flame, times, 10.0);
  assert.equal(r1.gained, 1);
  flame = r1.flame;
  times = r1.recentKillTimes;

  const r2 = applyNormalKillFlameWithCap(flame, times, 10.2);
  assert.equal(r2.gained, 1);
  flame = r2.flame;
  times = r2.recentKillTimes;

  // Third regular kill within 1s game window yields 0
  const r3 = applyNormalKillFlameWithCap(flame, times, 10.8);
  assert.equal(r3.gained, 0);
  assert.equal(r3.flame, 42);
  times = r3.recentKillTimes;

  // At 11.05s, 10.0s has aged out (> 1s ago), so +1 is allowed again
  const r4 = applyNormalKillFlameWithCap(flame, times, 11.05);
  assert.equal(r4.gained, 1);
  assert.equal(r4.flame, 43);
});

test('forge eligibility and +2 level application work for weapons, passives, vitality, and disallow evo/max/tonic', () => {
  const newWeapon = { id: 'weapon:arc', kind: 'weapon' as const, targetId: 'arc' as const, nextLevel: 1, isNew: true, accentColor: '#fff' };
  const lv3Weapon = { id: 'weapon:pulse', kind: 'weapon' as const, targetId: 'pulse' as const, nextLevel: 4, isNew: false, accentColor: '#fff' };
  const lv4Weapon = { id: 'weapon:pulse', kind: 'weapon' as const, targetId: 'pulse' as const, nextLevel: 5, isNew: false, accentColor: '#fff' };
  const evoCard = { id: 'evolve:pulse', kind: 'evolution' as const, targetId: 'pulse' as const, nextLevel: 6, isNew: false, accentColor: '#f2cf7e' };
  const vitalityCard = { id: 'passive:vitality', kind: 'passive' as const, targetId: 'vitality' as const, nextLevel: 2, isNew: false, accentColor: '#fff' };
  const tonicCard = { id: 'passive:vitality', kind: 'passive' as const, targetId: 'vitality' as const, nextLevel: 6, isNew: false, accentColor: '#fff' };

  assert.equal(canForgeUpgradeOption(newWeapon), true);
  assert.equal(getForgedTargetLevel(newWeapon), 2);
  assert.equal(canForgeUpgradeOption(lv3Weapon), true);
  assert.equal(getForgedTargetLevel(lv3Weapon), 5);
  assert.equal(canForgeUpgradeOption(lv4Weapon), false);
  assert.equal(canForgeUpgradeOption(evoCard), false);
  assert.equal(canForgeUpgradeOption(vitalityCard), true);
  assert.equal(getForgedTargetLevel(vitalityCard), 3);
  assert.equal(canForgeUpgradeOption(tonicCard), false);

  // Forging a new weapon grants it at Lv.2
  const basePassives = createZeroPassives();
  const resNew = applyUpgradeChoiceToLoadout({
    option: newWeapon,
    weapons: [],
    passives: basePassives,
    hp: 100,
    maxHp: 100,
    score: 0,
    forge: true,
  });
  assert.equal(resNew.weapons[0].level, 2);

  // Forging Heartwood Core (vitality) grants 2x +25 maxHp (+50) and 2x +35 hp heal
  const resVit = applyUpgradeChoiceToLoadout({
    option: vitalityCard,
    weapons: [],
    passives: { ...basePassives, vitality: 1 },
    hp: 50,
    maxHp: 125,
    score: 0,
    forge: true,
  });
  assert.equal(resVit.passives.vitality, 3);
  assert.equal(resVit.maxHp, 175);
  assert.equal(resVit.hp, 120);
});

test('reroll prioritizes non-current options, preserves evolution cards, and detects exhausted alternatives', () => {
  const weapons: WeaponState[] = [
    { id: 'pulse', level: MAX_WEAPON_LEVEL, evolved: false, cooldownTimer: 0, damageDealt: 0 },
    { id: 'blades', level: 2, evolved: false, cooldownTimer: 0, damageDealt: 0 },
  ];
  const passives: PassiveLevels = { ...createZeroPassives(), haste: 1 };
  const current = [
    { id: 'evolve:pulse', kind: 'evolution' as const, targetId: 'pulse' as const, nextLevel: 6, isNew: false, accentColor: '#f2cf7e', pairedPassive: 'haste' as const },
    { id: 'weapon:blades', kind: 'weapon' as const, targetId: 'blades' as const, nextLevel: 3, isNew: false, accentColor: '#fff' },
    { id: 'passive:haste', kind: 'passive' as const, targetId: 'haste' as const, nextLevel: 2, isNew: false, accentColor: '#fff' },
  ];

  const rerolled = generateRerollUpgradeDraft(current, weapons, passives, () => 0.3);
  assert.equal(rerolled.hasAlternatives, true);
  assert.equal(rerolled.options.length, 3);
  assert.equal(rerolled.options[0].id, 'evolve:pulse');
  assert.ok(!rerolled.options.some((o) => o.id === 'weapon:blades'));
  assert.ok(!rerolled.options.some((o) => o.id === 'passive:haste'));

  // Exhausted pool: 5 maxed/near-maxed weapons and 5 passives with only 3 remaining candidates
  const fullWeapons: WeaponState[] = [
    { id: 'pulse', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'blades', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'arc', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'nova', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'seeker', level: 4, evolved: false, cooldownTimer: 0, damageDealt: 0 },
  ];
  const fullPassives: PassiveLevels = {
    ...createZeroPassives(),
    haste: 5,
    magnet: 5,
    might: 5,
    vitality: 4,
    ward: 4,
  };
  const onlyThreeLeft = generateUpgradeDraft(fullWeapons, fullPassives);
  assert.equal(onlyThreeLeft.length, 3);
  const noAlt = generateRerollUpgradeDraft(onlyThreeLeft, fullWeapons, fullPassives);
  assert.equal(noAlt.hasAlternatives, false);
});

test('pulse branch triggers at Lv >= 3 including 2->4 Nung jump, persists across evolution, and modifies stats cleanly', () => {
  assert.ok(WEAPON_BRANCH_TABLE.pulse);
  assert.equal(WEAPON_BRANCH_TABLE.pulse?.unlockLevel, 3);

  const zeroPassives = createZeroPassives();
  const pulseLv2: WeaponState[] = [
    { id: 'pulse', level: 2, evolved: false, cooldownTimer: 0, damageDealt: 0 },
  ];
  assert.equal(getPendingWeaponBranchWeapon(pulseLv2, {}), null);

  // Nung (forge) jumps pulse 2 -> 4; single pending check catches it immediately
  const pulseUpgradeCard = {
    id: 'weapon:pulse',
    kind: 'weapon' as const,
    targetId: 'pulse' as const,
    nextLevel: 3,
    isNew: false,
    accentColor: '#8dbb74',
  };
  const afterForge = applyUpgradeChoiceToLoadout({
    option: pulseUpgradeCard,
    weapons: pulseLv2,
    passives: zeroPassives,
    hp: 100,
    maxHp: 100,
    score: 0,
    forge: true,
  });
  assert.equal(afterForge.weapons[0].level, 4);
  assert.equal(getPendingWeaponBranchWeapon(afterForge.weapons, {}), 'pulse');
  assert.equal(getPendingWeaponBranchWeapon(afterForge.weapons, { pulse: 'A' }), null);
  assert.equal(getPendingWeaponBranchWeapon(afterForge.weapons, { pulse: 'B' }), null);

  // Base Lv.3 stats without branch
  const base3 = computeWeaponStats('pulse', 3, zeroPassives, false, 0, 1, 0, 0, {});
  assert.equal(base3.pierce, 2);
  assert.equal(base3.count, 4);
  assert.equal(base3.bounces, undefined);

  // Branch A ("Xuyên"): pierce +3, count -2 (min 1)
  const branchA3 = computeWeaponStats('pulse', 3, zeroPassives, false, 0, 1, 0, 0, { pulse: 'A' });
  assert.equal(branchA3.pierce, 5);
  assert.equal(branchA3.count, 2);
  assert.equal(branchA3.bounces, undefined);

  const branchAEvo = computeWeaponStats('pulse', 5, zeroPassives, true, 0, 1, 0, 0, { pulse: 'A' });
  assert.equal(branchAEvo.pierce, 3 + 3);
  assert.equal(branchAEvo.count, 5 - 2);

  // Branch B ("Nảy"): replaces pierce with bounce (2 bounces, 160px, 70% damage)
  const branchB3 = computeWeaponStats('pulse', 3, zeroPassives, false, 0, 1, 0, 0, { pulse: 'B' });
  assert.equal(branchB3.pierce, 1);
  assert.equal(branchB3.count, 4);
  assert.equal(branchB3.bounces, 2);
  assert.equal(branchB3.bounceRange, 160);
  assert.equal(branchB3.bounceDamageMult, 0.7);

  const branchBEvo = computeWeaponStats('pulse', 5, zeroPassives, true, 0, 1, 0, 0, { pulse: 'B' });
  assert.equal(branchBEvo.pierce, 1);
  assert.equal(branchBEvo.bounces, 2);

  // Other weapons unaffected by pulse branch choice
  const lanceStats = computeWeaponStats('lance', 4, zeroPassives, false, 0, 1, 0, 0, { pulse: 'B' });
  assert.equal(lanceStats.bounces, undefined);
  assert.equal(lanceStats.pierce, 5);
});

test('resolveProjectileBounceStep bounces to nearest unhit enemy within 160px up to 2 times at 70% dmg and disappears otherwise', () => {
  const enemies = [
    { id: 1, x: 0, y: 0 },
    { id: 2, x: 110, y: 0 },
    { id: 3, x: 180, y: 0 }, // 70px from enemy 2
    { id: 4, x: 400, y: 0 }, // out of 160px range from enemy 3
  ];
  const hitIds = new Set<number>([1]);

  // First bounce from enemy 1 -> picks nearest unhit within 160px (enemy 2), damage 100 -> 70
  const b1 = resolveProjectileBounceStep({
    x: 0,
    y: 0,
    speed: 560,
    damage: 100,
    bouncesLeft: 2,
    bounceRange: 160,
    bounceDamageMult: 0.7,
    hitIds,
    candidates: enemies,
  });
  assert.equal(b1.bounced, true);
  if (b1.bounced) {
    assert.equal(b1.target.id, 2);
    assert.equal(b1.nextDamage, 70);
    assert.equal(b1.nextBouncesLeft, 1);
    assert.ok(Math.abs(b1.vx - 560) < 1e-6);
    assert.ok(Math.abs(b1.vy) < 1e-6);
    hitIds.add(b1.target.id);
  }

  // Second bounce from enemy 2 -> picks enemy 3 (70px <= 160px), damage 70 -> 49
  const b2 = resolveProjectileBounceStep({
    x: 110,
    y: 0,
    speed: 560,
    damage: 70,
    bouncesLeft: 1,
    bounceRange: 160,
    bounceDamageMult: 0.7,
    hitIds,
    candidates: enemies,
  });
  assert.equal(b2.bounced, true);
  if (b2.bounced) {
    assert.equal(b2.target.id, 3);
    assert.equal(b2.nextDamage, 49);
    assert.equal(b2.nextBouncesLeft, 0);
    hitIds.add(b2.target.id);
  }

  // After 2 bounces (bouncesLeft = 0), no further bounce
  const b3 = resolveProjectileBounceStep({
    x: 180,
    y: 0,
    speed: 560,
    damage: 49,
    bouncesLeft: 0,
    bounceRange: 160,
    bounceDamageMult: 0.7,
    hitIds,
    candidates: [{ id: 5, x: 200, y: 0 }],
  });
  assert.equal(b3.bounced, false);

  // No unhit target within 160px -> bolt disappears (bounced: false)
  const noTarget = resolveProjectileBounceStep({
    x: 180,
    y: 0,
    speed: 560,
    damage: 70,
    bouncesLeft: 1,
    bounceRange: 160,
    bounceDamageMult: 0.7,
    hitIds,
    candidates: enemies,
  });
  assert.equal(noTarget.bounced, false);
});

test('exhausted upgrade pools pad with distinct bonus cards, forbid forging/rerolling when empty, and apply bonus effects', () => {
  const maxedWeapons: WeaponState[] = [
    { id: 'pulse', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'blades', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'arc', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'nova', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
    { id: 'seeker', level: 5, evolved: true, cooldownTimer: 0, damageDealt: 0 },
  ];
  const maxedPassives: PassiveLevels = {
    ...createZeroPassives(),
    haste: 5,
    magnet: 5,
    might: 5,
    vitality: 5,
    ward: 5,
  };

  // 0 real cards left -> 3 distinct bonus cards, no vitality lv6 tonic
  const zeroReal = generateUpgradeDraft(maxedWeapons, maxedPassives, () => 0.25);
  assert.equal(zeroReal.length, 3);
  assert.equal(new Set(zeroReal.map((o) => o.id)).size, 3);
  assert.ok(zeroReal.every((o) => o.kind === 'bonus'));
  assert.ok(zeroReal.every((o) => !canForgeUpgradeOption(o)));
  assert.equal(generateRerollUpgradeDraft(zeroReal, maxedWeapons, maxedPassives).hasAlternatives, false);

  // 1 real card left -> 1 real + 2 bonus cards
  const oneRealPassives: PassiveLevels = { ...maxedPassives, ward: 4 };
  const oneReal = generateUpgradeDraft(maxedWeapons, oneRealPassives, () => 0.4);
  assert.equal(oneReal.length, 3);
  assert.equal(oneReal.filter((o) => o.kind === 'passive').length, 1);
  assert.equal(oneReal.filter((o) => o.kind === 'bonus').length, 2);
  assert.equal(generateRerollUpgradeDraft(oneReal, maxedWeapons, oneRealPassives).hasAlternatives, false);

  // 2 real cards left -> 2 real + 1 bonus card
  const twoRealPassives: PassiveLevels = { ...maxedPassives, vitality: 4, ward: 4 };
  const twoReal = generateUpgradeDraft(maxedWeapons, twoRealPassives, () => 0.4);
  assert.equal(twoReal.length, 3);
  assert.equal(twoReal.filter((o) => o.kind === 'passive').length, 2);
  assert.equal(twoReal.filter((o) => o.kind === 'bonus').length, 1);
  assert.equal(generateRerollUpgradeDraft(twoReal, maxedWeapons, twoRealPassives).hasAlternatives, false);

  // Applying bonus cards grants +3% damage, +35 HP, +25 gold without mutating passives
  const [dmgOpt, healOpt, goldOpt] = BONUS_UPGRADE_OPTIONS;
  const r1 = applyUpgradeChoiceToLoadout({
    option: dmgOpt,
    weapons: maxedWeapons,
    passives: maxedPassives,
    hp: 60,
    maxHp: 200,
    score: 100,
    goldEarned: 10,
    bonusDamagePct: 3,
    forge: true, // must be ignored safely
  });
  assert.equal(r1.bonusDamagePct, 3 + BONUS_DAMAGE_PCT_PER_PICK);
  assert.equal(getBonusDamageMult(r1.bonusDamagePct), 1.06);
  assert.deepEqual(r1.passives, maxedPassives);

  const r2 = applyUpgradeChoiceToLoadout({
    option: healOpt,
    weapons: maxedWeapons,
    passives: maxedPassives,
    hp: 180,
    maxHp: 200,
    score: 100,
    goldEarned: 10,
    bonusDamagePct: r1.bonusDamagePct,
  });
  assert.equal(r2.hp, Math.min(200, 180 + BONUS_HEAL_AMOUNT));

  const r3 = applyUpgradeChoiceToLoadout({
    option: goldOpt,
    weapons: maxedWeapons,
    passives: maxedPassives,
    hp: 200,
    maxHp: 200,
    score: 100,
    goldEarned: 10,
    bonusDamagePct: r2.bonusDamagePct,
  });
  assert.equal(r3.goldEarned, 10 + BONUS_GOLD_AMOUNT);
  assert.deepEqual(r3.passives, maxedPassives);
});

test('sigil drafts enforce uniqueness, exclusion, max 3 cap, and bloodthirst scaling', () => {
  assert.equal(ALL_SIGIL_IDS.length, 5);
  assert.equal(MAX_SIGILS, 3);

  const firstPick = generateSigilChoices([], () => 0.3);
  assert.equal(firstPick.length, 3);
  assert.equal(new Set(firstPick).size, 3);

  const twoOwned = generateSigilChoices(['emberTrail', 'ashBurst'], () => 0.5);
  assert.equal(twoOwned.length, 3);
  assert.ok(!twoOwned.includes('emberTrail'));
  assert.ok(!twoOwned.includes('ashBurst'));

  const capped = generateSigilChoices(['emberTrail', 'ashBurst', 'vigilShield'], () => 0.5);
  assert.deepEqual(capped, []);

  // Bloodthirst: +0.5% damage per 1% missing HP, capped at +40%
  assert.equal(computeBloodthirstDamageMult(100, 100), 1);
  assert.ok(Math.abs(computeBloodthirstDamageMult(50, 100) - 1.25) < 1e-6);
  assert.ok(Math.abs(computeBloodthirstDamageMult(20, 100) - 1.4) < 1e-6);
  assert.ok(Math.abs(computeBloodthirstDamageMult(1, 100) - 1.4) < 1e-6);
});

test('bonfire spawn schedules and blood sacrifice maxHp scaling work across modes', () => {
  assert.deepEqual(BONFIRE_STANDARD_TIMES, [135, 300]);
  assert.deepEqual(BONFIRE_CAMPAIGN_TIMES, [65, 135]);
  assert.equal(getNextBonfireSpawnTime('standard', 0), 135);
  assert.equal(getNextBonfireSpawnTime('standard', 1), 300);
  assert.equal(getNextBonfireSpawnTime('standard', 2), null);

  assert.equal(getNextBonfireSpawnTime('campaign', 0), 65);
  assert.equal(getNextBonfireSpawnTime('campaign', 1), 135);
  assert.equal(getNextBonfireSpawnTime('campaign', 2), null);

  assert.equal(getNextBonfireSpawnTime('endless', 0), BONFIRE_ENDLESS_FIRST_SEC);
  assert.equal(
    getNextBonfireSpawnTime('endless', 1),
    BONFIRE_ENDLESS_FIRST_SEC + BONFIRE_ENDLESS_INTERVAL_SEC
  );
  assert.equal(
    getNextBonfireSpawnTime('endless', 2),
    BONFIRE_ENDLESS_FIRST_SEC + BONFIRE_ENDLESS_INTERVAL_SEC * 2
  );

  // Transitioning standard (420s) -> endless resumes at index 3 (next bonfire 515s)
  const idxAfterStd = getBonfireIndexAfterTransition('endless', STANDARD_RUN_TARGET_SECONDS);
  assert.equal(idxAfterStd, 3);
  assert.equal(getNextBonfireSpawnTime('endless', idxAfterStd), 515);

  const zeroMeta = createDefaultMetaUpgrades();
  const base100 = computeEffectiveMaxHp('ranger', zeroMeta, 0, 0);
  assert.equal(base100, 100);
  const after1Sac = computeEffectiveMaxHp('ranger', zeroMeta, 0, 1);
  assert.equal(after1Sac, Math.round(100 * (1 - BONFIRE_SACRIFICE_HP_LOSS_RATIO)));

  // Vitality level-up preserves blood sacrifice multiplier cleanly
  const upgraded = applyUpgradeChoiceToLoadout({
    option: {
      id: 'passive:vitality',
      kind: 'passive',
      targetId: 'vitality',
      nextLevel: 1,
      isNew: true,
      accentColor: '#4ade80',
    },
    weapons: [{ id: 'pulse', level: 1, evolved: false, cooldownTimer: 0, damageDealt: 0 }],
    passives: createZeroPassives(),
    hp: 60,
    maxHp: after1Sac,
    score: 0,
    goldEarned: 0,
    bonusDamagePct: 0,
    bloodSacrificeCount: 1,
  });
  assert.equal(upgraded.maxHp, after1Sac + Math.round(25 * (1 - BONFIRE_SACRIFICE_HP_LOSS_RATIO)));
});

test('i18n contains complete copy for all 5 sigils and 3 bonfire choices in vi & en', () => {
  for (const lang of ['vi', 'en'] as const) {
    const t = TRANSLATIONS[lang];
    assert.ok(t.sigilSelectTitle.length > 0);
    assert.ok(t.pauseSigilsLabel.length > 0);
    assert.ok(t.bonfireTitle.length > 0);
    for (const id of ALL_SIGIL_IDS) {
      assert.ok(t.sigils[id].name.length > 0);
      assert.ok(t.sigils[id].desc.length > 0);
    }
    for (const c of ['rest', 'kindle', 'bloodSacrifice'] as const) {
      assert.ok(t.bonfireChoices[c].name.length > 0);
      assert.ok(t.bonfireChoices[c].desc.length > 0);
      assert.ok(t.bonfireChoices[c].tag.length > 0);
    }
  }
});

test('Dot 4 Part A separates durations, boss spawn timings, and 7/3 wave/elite scaling for Standard vs Campaign/Endless', () => {
  assert.equal(getTargetDurationSeconds('standard'), 420);
  assert.equal(getTargetDurationSeconds('campaign'), 180);
  assert.equal(getTargetDurationSeconds('endless'), 180);

  assert.deepEqual(getBossSpawnSchedule('standard'), {
    miniBoss1: 90,
    miniBoss2: 180,
    overlord: 270,
    finalBoss: 390,
  });
  assert.deepEqual(getBossSpawnSchedule('campaign'), {
    miniBoss1: 48,
    miniBoss2: 88,
    overlord: 122,
    finalBoss: 152,
  });

  for (const tBase of [0, 18, 35, 60, 90, 120, 150, 180]) {
    const campDiff = computeWaveDifficulty(tBase, 'courtyard', 1, 'medium', 'campaign');
    const stdDiff = computeWaveDifficulty(
      tBase * STANDARD_TIME_SCALE,
      'courtyard',
      1,
      'medium',
      'standard'
    );
    assert.equal(stdDiff.subWaveCode, campDiff.subWaveCode);
    assert.equal(stdDiff.spawnInterval, campDiff.spawnInterval);
    assert.equal(stdDiff.maxEnemies, campDiff.maxEnemies);
    assert.equal(stdDiff.hpMultiplier, campDiff.hpMultiplier);
    assert.equal(stdDiff.speedMultiplier, campDiff.speedMultiplier);
    assert.deepEqual(stdDiff.weights, campDiff.weights);
    assert.equal(
      computeWaveNumber(tBase * STANDARD_TIME_SCALE + 0.01, 'standard'),
      computeWaveNumber(tBase + 0.01, 'campaign')
    );
    assert.equal(
      getSpawnBatchSize(tBase * STANDARD_TIME_SCALE + 0.01, 'standard'),
      getSpawnBatchSize(tBase + 0.01, 'campaign')
    );
    assert.equal(
      shouldAllowSwarmElite(tBase * STANDARD_TIME_SCALE + 0.01, 'standard'),
      shouldAllowSwarmElite(tBase + 0.01, 'campaign')
    );
  }

  assert.equal(getInitialEliteTimer('campaign'), 30);
  assert.equal(getInitialEliteTimer('standard'), 70);
  assert.equal(getEliteSpawnInterval('campaign'), 28);
  assert.ok(Math.abs(getEliteSpawnInterval('standard') - 28 * (7 / 3)) < 0.02);
});

test('Dot 4 Part A Standard 420s XP pacing yields 25-30 level-ups across realistic run efficiencies while Campaign XP stays unchanged', () => {
  // Baseline Campaign XP stays unchanged
  assert.equal(xpRequiredForLevel(1), xpRequiredForLevel(1, 'campaign'));
  assert.equal(xpRequiredForLevel(10), xpRequiredForLevel(10, 'campaign'));

  const xpByKind: Record<string, number> = {
    slime: 4, bat: 5, spider: 6, skeleton: 9, wraith: 10,
    wasp: 6, bomber: 7, shieldman: 12, leech: 9, mender: 11,
    cultist: 9, golem: 16,
  };

  function simulateStandard7Min(efficiency: number): number {
    let t = 0;
    const dt = 0.5;
    let xp = 0;
    let level = 1;
    let spawnTimer = 0.45;
    let eliteTimer = getInitialEliteTimer('standard');
    let activeEnemies = 0;
    while (t <= STANDARD_RUN_TARGET_SECONDS) {
      const diff = computeWaveDifficulty(t, 'courtyard', 1, 'medium', 'standard');
      spawnTimer -= dt;
      let spawnedXp = 0;
      if (spawnTimer <= 0 && activeEnemies < diff.maxEnemies) {
        spawnTimer = Math.max(0.14, diff.spawnInterval * 0.72);
        const batch = getSpawnBatchSize(t, 'standard');
        const entries = Object.entries(diff.weights);
        const totalWeight = entries.reduce((sum, [, w]) => sum + w, 0);
        let avgXp = 0;
        for (const [kind, weight] of entries) {
          avgXp += (weight / totalWeight) * (xpByKind[kind] ?? 5);
        }
        const eliteFactor = shouldAllowSwarmElite(t, 'standard') ? 0.92 + 0.08 * 3 : 1;
        const spawned = Math.min(batch, diff.maxEnemies - activeEnemies);
        activeEnemies += spawned;
        spawnedXp += spawned * avgXp * eliteFactor;
      }
      eliteTimer -= dt;
      if (eliteTimer <= 0) {
        eliteTimer = getEliteSpawnInterval('standard');
        spawnedXp += 32.6;
        activeEnemies += 1;
      }
      if (Math.abs(t - 105) < 0.25) xp += 90;
      if (Math.abs(t - 195) < 0.25) xp += 120;
      if (Math.abs(t - 290) < 0.25) xp += 160;
      const steadyKills = Math.min(activeEnemies, (diff.maxEnemies * 0.14 + 2.2) * efficiency * dt);
      activeEnemies -= steadyKills;
      xp += spawnedXp * efficiency;
      while (xp >= xpRequiredForLevel(level, 'standard')) {
        xp -= xpRequiredForLevel(level, 'standard');
        level += 1;
      }
      t += dt;
    }
    return level - 1;
  }

  for (const eff of [0.55, 0.7, 0.85]) {
    const levelUps = simulateStandard7Min(eff);
    assert.ok(
      levelUps >= 25 && levelUps <= 30,
      `Expected Standard 7m level-ups in [25, 30] at eff=${eff}, got ${levelUps}`
    );
  }
});

test('Dot 4 Part B defines all 8 weapon branches for blades, arc, nova, and seeker and preserves stats/unlock parity', () => {
  const zeroPassives = createZeroPassives();

  for (const wid of ['pulse', 'blades', 'arc', 'nova', 'seeker'] as const) {
    assert.equal(WEAPON_BRANCH_TABLE[wid]?.unlockLevel, 3);
    assert.equal(
      getPendingWeaponBranchWeapon(
        [{ id: wid, level: 2, evolved: false, cooldownTimer: 0, damageDealt: 0 }],
        {}
      ),
      null
    );
    assert.equal(
      getPendingWeaponBranchWeapon(
        [{ id: wid, level: 3, evolved: false, cooldownTimer: 0, damageDealt: 0 }],
        {}
      ),
      wid
    );
    assert.equal(
      getPendingWeaponBranchWeapon(
        [{ id: wid, level: 3, evolved: false, cooldownTimer: 0, damageDealt: 0 }],
        { [wid]: 'A' }
      ),
      null
    );
    for (const lang of ['vi', 'en'] as const) {
      const copy = TRANSLATIONS[lang].weaponBranches[wid];
      assert.ok(copy.A.name.length > 0);
      assert.ok(copy.A.desc.length > 0);
      assert.ok(copy.B.name.length > 0);
      assert.ok(copy.B.desc.length > 0);
    }
  }

  // blades: A = range +35%; B = boomerang saw every 3s for 220px
  const bladesBase = computeWeaponStats('blades', 3, zeroPassives, false, 0, 1, 0, 0, {});
  const bladesA = computeWeaponStats('blades', 3, zeroPassives, false, 0, 1, 0, 0, { blades: 'A' });
  const bladesB = computeWeaponStats('blades', 3, zeroPassives, false, 0, 1, 0, 0, { blades: 'B' });
  assert.equal(bladesA.range, Math.round(bladesBase.range * 1.35));
  assert.equal(bladesB.range, bladesBase.range);
  assert.equal(bladesB.throwSawEverySec, 3);
  assert.equal(bladesB.throwSawDistance, 220);

  // blades evolved with branch A keeps +35% orbit radius
  const bladesEvoBase = computeWeaponStats('blades', 5, zeroPassives, true, 0, 1, 0, 0, {});
  const bladesEvoA = computeWeaponStats('blades', 5, zeroPassives, true, 0, 1, 0, 0, { blades: 'A' });
  assert.equal(bladesEvoA.range, Math.round(bladesEvoBase.range * 1.35));

  // arc: A = +3 targets & 70% damage; B = 1 target & x2.2 damage
  const arcBase = computeWeaponStats('arc', 3, zeroPassives, false, 0, 1, 0, 0, {});
  const arcA = computeWeaponStats('arc', 3, zeroPassives, false, 0, 1, 0, 0, { arc: 'A' });
  const arcB = computeWeaponStats('arc', 3, zeroPassives, false, 0, 1, 0, 0, { arc: 'B' });
  assert.equal(arcA.count, arcBase.count + 3);
  assert.equal(arcA.damage, Math.round(arcBase.damage * 0.7));
  assert.equal(arcB.count, 1);
  assert.equal(arcB.damage, Math.round(arcBase.damage * 2.2));

  // nova: A = 50% stronger slow (1 - 0.42 * 1.5 = 0.37) & 1.5x duration; B = x2 burn duration
  const novaA = computeWeaponStats('nova', 3, zeroPassives, false, 0, 1, 0, 0, { nova: 'A' });
  const novaB = computeWeaponStats('nova', 3, zeroPassives, false, 0, 1, 0, 0, { nova: 'B' });
  assert.equal(BASE_FROST_SPEED_FACTOR, 0.58);
  assert.equal(novaA.frostSlowFactor, 0.37);
  assert.equal(novaA.frostDurationMult, 1.5);
  assert.equal(novaA.burnDurationMult, undefined);
  assert.equal(novaB.burnDurationMult, 2);
  assert.equal(novaB.frostDurationMult, undefined);

  // seeker: A = x2 shards & 60% damage; B = half shards (min 1) & 60px blast for 80% damage
  const seekerBase3 = computeWeaponStats('seeker', 3, zeroPassives, false, 0, 1, 0, 0, {});
  const seekerA3 = computeWeaponStats('seeker', 3, zeroPassives, false, 0, 1, 0, 0, { seeker: 'A' });
  const seekerB3 = computeWeaponStats('seeker', 3, zeroPassives, false, 0, 1, 0, 0, { seeker: 'B' });
  assert.equal(seekerA3.count, seekerBase3.count * 2);
  assert.equal(seekerA3.damage, Math.round(seekerBase3.damage * 0.6));
  assert.equal(seekerB3.count, Math.max(1, Math.floor(seekerBase3.count * 0.5)));
  assert.equal(seekerB3.damage, seekerBase3.damage);
  assert.equal(seekerB3.explodeRadius, 60);
  assert.equal(seekerB3.explodeDamageMult, 0.8);
  assert.equal(computeSeekerExplosionDamage(50, 0.8), 40);

  const seekerBase1 = computeWeaponStats('seeker', 1, zeroPassives, false, 0, 1, 0, 0, {});
  const seekerB1 = computeWeaponStats('seeker', 1, zeroPassives, false, 0, 1, 0, 0, { seeker: 'B' });
  assert.equal(seekerBase1.count, 1);
  assert.equal(seekerB1.count, 1);
});

test('Dot 4 Part B resolveSawBoomerangStep flies 220px outbound, turns around, and returns to moving player', () => {
  let state = {
    x: 0,
    y: 0,
    vx: 440,
    vy: 0,
    traveled: 0,
    returning: false,
  };
  let turnedAtDist = 0;
  let finished = false;
  for (let tick = 0; tick < 40; tick++) {
    const step = resolveSawBoomerangStep({
      x: state.x,
      y: state.y,
      vx: state.vx,
      vy: state.vy,
      traveled: state.traveled,
      maxOutDist: 220,
      returning: state.returning,
      speed: 440,
      playerX: 40,
      playerY: 0,
      dt: 0.05,
    });
    state = {
      x: step.x,
      y: step.y,
      vx: step.vx,
      vy: step.vy,
      traveled: step.traveled,
      returning: step.returning,
    };
    if (step.turnedAround) {
      turnedAtDist = step.traveled;
    }
    if (step.finished) {
      finished = true;
      break;
    }
  }
  assert.ok(turnedAtDist >= 220);
  assert.equal(finished, true);
  assert.equal(state.x, 40);
  assert.equal(state.y, 0);
});

test('Dot 4 Part C defaults 3 starter sigils unlocked, locks twinEcho/bloodthirst/blazing30s, and parses legacy metaSave', () => {
  assert.deepEqual(ALL_UNLOCK_IDS, [
    'emberTrail',
    'ashBurst',
    'vigilShield',
    'twinEcho',
    'bloodthirst',
    'blazing30s',
  ]);
  assert.deepEqual(DEFAULT_UNLOCKED_IDS, ['emberTrail', 'ashBurst', 'vigilShield']);

  const defaults = createDefaultMetaUnlocks();
  assert.equal(defaults.emberTrail, true);
  assert.equal(defaults.ashBurst, true);
  assert.equal(defaults.vigilShield, true);
  assert.equal(defaults.twinEcho, false);
  assert.equal(defaults.bloodthirst, false);
  assert.equal(defaults.blazing30s, false);

  // Legacy metaSave missing `unlocks` loads safely with defaults preserved
  const legacyMeta = parseMetaSaveData(
    JSON.stringify({ gold: 320, bestScore: 4500, upgrades: { edge: 2 } }),
    1000
  );
  assert.equal(legacyMeta.gold, 320);
  assert.equal(legacyMeta.bestScore, 4500);
  assert.equal(legacyMeta.upgrades.edge, 2);
  assert.deepEqual(legacyMeta.unlocks, defaults);
  assert.deepEqual(DEFAULT_META_SAVE.unlocks, defaults);

  // Malformed JSON still returns safe defaults with legacyBest
  const corruptMeta = parseMetaSaveData('{bad json', 2500);
  assert.equal(corruptMeta.bestScore, 2500);
  assert.deepEqual(corruptMeta.unlocks, defaults);

  // Locked sigils never appear in boss chest / bonfire pools until unlocked
  const unlockedDefault = getUnlockedSigilIds(defaults);
  assert.deepEqual(unlockedDefault, ['emberTrail', 'ashBurst', 'vigilShield']);
  const sigilDraftDefault = generateSigilChoices([], () => 0.25, unlockedDefault);
  assert.equal(sigilDraftDefault.length, 3);
  assert.ok(!sigilDraftDefault.includes('twinEcho'));
  assert.ok(!sigilDraftDefault.includes('bloodthirst'));

  // Unlocking twinEcho adds it into the sigil draft pool when filtered
  const withTwinEcho = { ...defaults, twinEcho: true };
  const afterPicking2 = generateSigilChoices(
    ['emberTrail', 'ashBurst'],
    () => 0.1,
    getUnlockedSigilIds(withTwinEcho)
  );
  assert.ok(afterPicking2.includes('twinEcho'));
  assert.ok(!afterPicking2.includes('bloodthirst'));
});

test('Dot 4 Part C evaluates twinEcho, bloodthirst, and one-time blazing30s +200 gold unlocks accurately', () => {
  const baseUnlocks = createDefaultMetaUnlocks();

  // Defeat without final boss kills unlocks nothing
  const defeatEval = evaluateRunEndUnlocks({
    currentUnlocks: baseUnlocks,
    outcome: 'defeat',
    finalBossDefeated: false,
    usedFlameActionThisRun: false,
  });
  assert.deepEqual(defeatEval, []);

  // Victory after using Reroll or Forge unlocks twinEcho ONLY, NOT bloodthirst
  const victoryWithFlameEval = evaluateRunEndUnlocks({
    currentUnlocks: baseUnlocks,
    outcome: 'victory',
    finalBossDefeated: true,
    usedFlameActionThisRun: true,
  });
  assert.deepEqual(victoryWithFlameEval, ['twinEcho']);

  // Defeating final boss cleanly without Reroll/Forge unlocks bloodthirst (and twinEcho on victory)
  const cleanVictoryEval = evaluateRunEndUnlocks({
    currentUnlocks: baseUnlocks,
    outcome: 'victory',
    finalBossDefeated: true,
    usedFlameActionThisRun: false,
  });
  assert.deepEqual(cleanVictoryEval, ['twinEcho', 'bloodthirst']);

  // Even a defeat in Endless after killing Dread Warden cleanly without Reroll/Forge unlocks bloodthirst
  const cleanFinalBossDefeatInEndless = evaluateRunEndUnlocks({
    currentUnlocks: { ...baseUnlocks, twinEcho: true },
    outcome: 'defeat',
    finalBossDefeated: true,
    usedFlameActionThisRun: false,
  });
  assert.deepEqual(cleanFinalBossDefeatInEndless, ['bloodthirst']);

  // Blazing 30s streak accumulates, resets when dropping out of blazing, and awards +200G once
  assert.equal(BLAZING_UNLOCK_STREAK_SEC, 30);
  assert.equal(BLAZING_UNLOCK_GOLD_REWARD, 200);

  let s = evaluateBlazingStreakUnlock({
    prevStreak: 0,
    flameTier: 'blazing',
    dt: 18,
    alreadyUnlocked: false,
  });
  assert.equal(s.nextStreak, 18);
  assert.equal(s.justUnlocked, false);
  assert.equal(s.goldReward, 0);

  // Drop to burning -> resets streak
  s = evaluateBlazingStreakUnlock({
    prevStreak: s.nextStreak,
    flameTier: 'burning',
    dt: 0.5,
    alreadyUnlocked: false,
  });
  assert.equal(s.nextStreak, 0);
  assert.equal(s.justUnlocked, false);

  // Reach 30s continuous blazing -> unlock + 200G
  s = evaluateBlazingStreakUnlock({
    prevStreak: 29.6,
    flameTier: 'blazing',
    dt: 0.5,
    alreadyUnlocked: false,
  });
  assert.equal(s.justUnlocked, true);
  assert.equal(s.goldReward, 200);

  // Subsequent triggers after already unlocked give 0 gold (one-time only)
  const repeat = evaluateBlazingStreakUnlock({
    prevStreak: 30,
    flameTier: 'blazing',
    dt: 1,
    alreadyUnlocked: true,
  });
  assert.equal(repeat.justUnlocked, false);
  assert.equal(repeat.goldReward, 0);

  // i18n check for vi & en
  for (const lang of ['vi', 'en'] as const) {
    const t = TRANSLATIONS[lang];
    assert.ok(t.unlocksBtn.length > 0);
    assert.ok(t.unlocksModal.title.length > 0);
    assert.ok(t.unlocksModal.newUnlocksTitle.length > 0);
    for (const id of ALL_UNLOCK_IDS) {
      assert.ok(t.unlocksModal.items[id].name.length > 0);
      assert.ok(t.unlocksModal.items[id].desc.length > 0);
      assert.ok(t.unlocksModal.items[id].condition.length > 0);
    }
  }
});

