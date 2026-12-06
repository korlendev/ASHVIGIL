import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSLATIONS } from './i18n';
import {
  ALL_META_UPGRADE_IDS,
  CAMPAIGN_STAGE_ORDER,
  DASH_STAMINA_COST,
  DEFAULT_META_SAVE,
  MAX_PASSIVE_LEVEL,
  MAX_STAMINA,
  MAX_WEAPON_LEVEL,
  RUN_TARGET_SECONDS,
  SPRINT_UNLOCK_THRESHOLD,
  canTriggerDash,
  canWeaponEvolve,
  checkRunOutcome,
  circlesOverlap,
  computeHeroMaxHp,
  computeHeroStartingDamage,
  computeMoveSpeed,
  computeWaveDifficulty,
  computeWeaponStats,
  createZeroPassives,
  generateUpgradeDraft,
  getCampaignBossForSequence,
  getCampaignBossHpMult,
  getEndlessBossForCycle,
  getMetaUpgradeCost,
  isBossKind,
  normalizeArenaCoord,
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
