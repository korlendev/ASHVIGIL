import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENABLED_HERO_SKILL_HEROES,
  HERO_SKILLS_CONFIG,
  SKILL_COOLDOWNS,
  applyBloodMarkDamageAmplifier,
  applyKillUltimateCdr,
  attemptTriggerHeroSkill,
  clampBossSkillDamage,
  clampBossSlowFactor,
  clampPlayerShieldAdd,
  clampSkillHealAmount,
  commitHeroSkillCast,
  computeHeroSkillDamage,
  createInitialHeroSkillState,
  getSkillCooldownForRank,
  isHeroSkillEnabled,
  refundSkillCooldown,
  resolveHeroSkillRanks,
  stepHeroSkillCooldowns,
  syncHeroSkillRanksForLevel,
  toHeroSkillHudSnapshot,
} from './heroSkills';
import { TRANSLATIONS } from './i18n';
import {
  CAMPAIGN_STAGE_ORDER,
  HEROES,
  computeWaveDifficulty,
  computeWeaponStats,
  createDefaultMetaUpgrades,
  createZeroPassives,
  getCampaignBossHpMult,
  isBossKind,
  xpRequiredForLevel,
} from './rules';

test('Dot 2 enables all 5 heroes and resolves full skill ranks by level', () => {
  const heroes = ['volt', 'paladin', 'ranger', 'pyro', 'reaper'] as const;
  assert.equal(ENABLED_HERO_SKILL_HEROES.size, 5);
  for (const h of heroes) {
    assert.equal(isHeroSkillEnabled(h), true);
    assert.deepEqual(resolveHeroSkillRanks(9, h, ENABLED_HERO_SKILL_HEROES), {
      skill1: 3,
      skill2: 2,
      ultimate: 2,
    });
    assert.equal(toHeroSkillHudSnapshot(createInitialHeroSkillState(h, 9)).enabled, true);
  }
});

test('Auto-unlock milestones match Lv1/3/5/6/7/9 and reset new/upgraded cooldown to 0', () => {
  const state = createInitialHeroSkillState('volt', 1);
  assert.equal(state.slots.skill1.rank, 1);
  assert.equal(state.slots.skill2.rank, 0);
  assert.equal(state.slots.ultimate.rank, 0);

  // Put skill1 on cooldown before hitting Lv3
  commitHeroSkillCast(state, 'skill1');
  assert.equal(state.slots.skill1.cooldownLeft, 8);

  const lv3Banner = syncHeroSkillRanksForLevel(state, 3);
  assert.equal(state.slots.skill1.rank, 2);
  assert.equal(state.slots.skill1.cooldownLeft, 0);
  assert.equal(state.slots.skill1.cooldownTotal, 7.5);
  assert.equal(lv3Banner?.slot, 'skill1');
  assert.equal(lv3Banner?.isNewUnlock, false);

  // Put skill1 on cooldown again before Lv5 (unlocks skill2 R1 + upgrades skill1 R3)
  commitHeroSkillCast(state, 'skill1');
  const lv5Banner = syncHeroSkillRanksForLevel(state, 5);
  assert.equal(state.slots.skill1.rank, 3);
  assert.equal(state.slots.skill1.cooldownLeft, 0);
  assert.equal(state.slots.skill2.rank, 1);
  assert.equal(state.slots.skill2.cooldownLeft, 0);
  assert.equal(lv5Banner?.slot, 'skill2');
  assert.equal(lv5Banner?.isNewUnlock, true);

  syncHeroSkillRanksForLevel(state, 6);
  assert.equal(state.slots.skill2.rank, 2);
  assert.equal(state.slots.skill2.cooldownTotal, 14.5);

  const lv7Banner = syncHeroSkillRanksForLevel(state, 7);
  assert.equal(state.slots.ultimate.rank, 1);
  assert.equal(state.slots.ultimate.cooldownTotal, 40);
  assert.equal(lv7Banner?.slot, 'ultimate');
  assert.equal(lv7Banner?.isNewUnlock, true);

  commitHeroSkillCast(state, 'ultimate');
  assert.equal(state.slots.ultimate.cooldownLeft, 40);

  const lv9Banner = syncHeroSkillRanksForLevel(state, 9);
  assert.equal(state.slots.ultimate.rank, 2);
  assert.equal(state.slots.ultimate.cooldownTotal, 38);
  assert.equal(state.slots.ultimate.cooldownLeft, 0);
  assert.equal(lv9Banner?.rank, 2);
});

test('Skill cooldowns stay strictly independent of Haste/Hourglass and freeze during pause', () => {
  assert.deepEqual(SKILL_COOLDOWNS.skill1, [8, 7.5, 7]);
  assert.deepEqual(SKILL_COOLDOWNS.skill2, [16, 14.5]);
  assert.deepEqual(SKILL_COOLDOWNS.ultimate, [40, 38]);
  assert.equal(getSkillCooldownForRank('skill1', 1), 8);
  assert.equal(getSkillCooldownForRank('skill1', 3), 7);

  const state = createInitialHeroSkillState('paladin', 7);
  commitHeroSkillCast(state, 'skill1');
  commitHeroSkillCast(state, 'skill2');
  commitHeroSkillCast(state, 'ultimate');

  // Paused ticks must not reduce cooldowns
  stepHeroSkillCooldowns(state, 5.0, true);
  assert.equal(state.slots.skill1.cooldownLeft, 7);
  assert.equal(state.slots.skill2.cooldownLeft, 14.5);
  assert.equal(state.slots.ultimate.cooldownLeft, 40);

  // Active ticks reduce 1:1
  stepHeroSkillCooldowns(state, 2.5, false);
  assert.equal(state.slots.skill1.cooldownLeft, 4.5);
  assert.equal(state.slots.skill2.cooldownLeft, 12);
  assert.equal(state.slots.ultimate.cooldownLeft, 37.5);
});

test('Input buffer records trigger <= 0.3s before ready and rejects > 0.3s with deny shake', () => {
  const state = createInitialHeroSkillState('volt', 5);
  commitHeroSkillCast(state, 'skill1');

  // At 7s remaining (> 0.3s): rejected + denyShakeSeq increments
  const denied = attemptTriggerHeroSkill(state, 'skill1');
  assert.equal(denied, 'denied');
  assert.equal(state.slots.skill1.denyShakeSeq, 1);
  assert.equal(state.slots.skill1.inputBufferLeft, 0);

  // Tick down to 0.2s remaining (<= 0.3s): buffered!
  stepHeroSkillCooldowns(state, 6.8, false);
  assert.ok(state.slots.skill1.cooldownLeft <= 0.21);
  const buffered = attemptTriggerHeroSkill(state, 'skill1');
  assert.equal(buffered, 'buffered');
  assert.equal(state.slots.skill1.inputBufferLeft, 0.3);

  // Stepping past remaining 0.2s triggers bufferedCast + readySlot
  const stepOut = stepHeroSkillCooldowns(state, 0.25, false);
  assert.deepEqual(stepOut.readySlots, ['skill1']);
  assert.deepEqual(stepOut.bufferedCasts, ['skill1']);
});

test('Ultimate kill CDR reduces -0.15s normal and -3s elite, capped at 16s per cycle', () => {
  const state = createInitialHeroSkillState('volt', 7);
  commitHeroSkillCast(state, 'ultimate');
  assert.equal(state.slots.ultimate.cooldownLeft, 40);

  const normalRes = applyKillUltimateCdr(state, false);
  assert.equal(normalRes.applied, 0.15);
  assert.ok(Math.abs(state.slots.ultimate.cooldownLeft - 39.85) < 0.001);

  for (let i = 0; i < 6; i++) {
    applyKillUltimateCdr(state, true);
  }
  // Total CDR in cycle must not exceed 16s
  assert.ok(Math.abs(state.ultiKillCdrAccum - 16) < 0.001);
  assert.ok(Math.abs(state.slots.ultimate.cooldownLeft - 24) < 0.001);

  // Recasting Ult resets kill CDR cap for the next cycle
  state.slots.ultimate.cooldownLeft = 0;
  commitHeroSkillCast(state, 'ultimate');
  assert.equal(state.ultiKillCdrAccum, 0);
  const afterReset = applyKillUltimateCdr(state, true);
  assert.equal(afterReset.applied, 3);
});

test('Volt combo refund reduces Skill 1 cooldown by 3s cleanly', () => {
  const state = createInitialHeroSkillState('volt', 5);
  commitHeroSkillCast(state, 'skill1'); // 7s CD
  const becameReady = refundSkillCooldown(
    state,
    'skill1',
    HERO_SKILLS_CONFIG.volt.skill2.comboSkill1Refund
  );
  assert.equal(becameReady, false);
  assert.equal(state.slots.skill1.cooldownLeft, 4);
});

test('Hero skill damage formula scales with Hero mult, Might, Armory Edge/Crown, and waveHpMult^0.85', () => {
  const meta = createDefaultMetaUpgrades();
  meta.edge = 2; // +12%
  meta.crown = 1; // +5% -> combined +17%
  const dmg = computeHeroSkillDamage(100, 1.15, { might: 2 }, meta, 2.0);
  const expected = Math.round(100 * 1.15 * (1 + 2 * 0.14) * (1 + 0.12 + 0.05) * Math.pow(2.0, 0.85));
  assert.equal(dmg, expected);
});

test('Player shield cap (40% maxHp) and skill heal cap (12% maxHp) enforce limits', () => {
  const sh1 = clampPlayerShieldAdd(0, 200, 150);
  assert.equal(sh1.maxShield, 80);
  assert.equal(sh1.nextShield, 80);

  const sh2 = clampPlayerShieldAdd(60, 200, 50);
  assert.equal(sh2.nextShield, 80);
  assert.equal(sh2.added, 20);

  const h1 = clampSkillHealAmount(200, 18, 0); // max 24
  assert.equal(h1, 18);
  const h2 = clampSkillHealAmount(200, 18, 18); // only 6 remaining
  assert.equal(h2, 6);
});

test('Boss damage caps (3%/5%/12%) apply per boss per cast and boss slow never exceeds 25%', () => {
  const castMap = new Map<number, number>();
  // Boss 101 maxHp 10000 -> skill1 cap = 300, skill2 cap = 500, ult cap = 1200
  assert.equal(clampBossSkillDamage(101, 10000, 'skill1', 500, castMap), 300);
  assert.equal(clampBossSkillDamage(101, 10000, 'skill1', 100, castMap), 0);

  const ultMap = new Map<number, number>();
  assert.equal(clampBossSkillDamage(101, 10000, 'ultimate', 700, ultMap), 700);
  assert.equal(clampBossSkillDamage(101, 10000, 'ultimate', 700, ultMap), 500);
  assert.equal(clampBossSkillDamage(202, 10000, 'ultimate', 800, ultMap), 800);

  assert.equal(clampBossSlowFactor(0.15), 0.85);
  assert.equal(clampBossSlowFactor(0.6), 0.75);
});

test('VI and EN skill translations stay complete across all 15 skills and 5 combos', () => {
  assert.deepEqual(
    Object.keys(TRANSLATIONS.vi.heroSkills).sort(),
    Object.keys(TRANSLATIONS.en.heroSkills).sort()
  );
  assert.equal(Object.keys(TRANSLATIONS.vi.heroSkills).length, 15);
  assert.deepEqual(
    Object.keys(TRANSLATIONS.vi.heroCombos).sort(),
    Object.keys(TRANSLATIONS.en.heroCombos).sort()
  );
  assert.equal(Object.keys(TRANSLATIONS.vi.heroCombos).length, 5);
  assert.deepEqual(
    Object.keys(TRANSLATIONS.vi.skillsUi).sort(),
    Object.keys(TRANSLATIONS.en.skillsUi).sort()
  );
});

test('Ranger, Pyro, and Reaper configs match Dot 2 balance tables and Blood Sigil amplification', () => {
  assert.deepEqual(HERO_SKILLS_CONFIG.ranger.skill1.arrowCount, [3, 5, 7]);
  assert.deepEqual(HERO_SKILLS_CONFIG.ranger.skill1.pierce, [2, 3, 4]);
  assert.deepEqual(HERO_SKILLS_CONFIG.ranger.skill2.radius, [125, 145]);
  assert.equal(HERO_SKILLS_CONFIG.ranger.skill2.markDuration, 5.0);
  assert.equal(HERO_SKILLS_CONFIG.ranger.skill2.markGraceAfterLeave, 1.5);
  assert.deepEqual(HERO_SKILLS_CONFIG.ranger.ultimate.targetCount, [3, 4]);

  assert.deepEqual(HERO_SKILLS_CONFIG.pyro.skill1.coneDeg, [95, 105, 115]);
  assert.deepEqual(HERO_SKILLS_CONFIG.pyro.skill1.range, [145, 160, 175]);
  assert.equal(HERO_SKILLS_CONFIG.pyro.skill1.burnDuration, 3.5);
  assert.deepEqual(HERO_SKILLS_CONFIG.pyro.skill2.shieldRatio, [0.2, 0.25]);
  assert.equal(HERO_SKILLS_CONFIG.pyro.skill2.comboRadius, 260);
  assert.deepEqual(HERO_SKILLS_CONFIG.pyro.ultimate.ringRadii, [145, 225, 305]);

  assert.deepEqual(HERO_SKILLS_CONFIG.reaper.skill1.targetCount, [1, 2, 3]);
  assert.deepEqual(HERO_SKILLS_CONFIG.reaper.skill2.pullRadius, [210, 240]);
  assert.equal(HERO_SKILLS_CONFIG.reaper.skill2.slashRadius, 150);
  assert.equal(HERO_SKILLS_CONFIG.reaper.ultimate.sweepCount, 3);

  assert.equal(applyBloodMarkDamageAmplifier(100, false, 3), 100);
  assert.equal(applyBloodMarkDamageAmplifier(100, true, 1), 115);
  assert.equal(applyBloodMarkDamageAmplifier(100, true, 2), 120);
  assert.equal(applyBloodMarkDamageAmplifier(100, true, 3), 125);
});

function simulateStandardMediumLevelArrivalTimes(efficiency: number): Record<number, number> {
  const xpByKind: Record<string, number> = {
    slime: 4,
    bat: 5,
    spider: 6,
    skeleton: 9,
    wraith: 10,
    wasp: 6,
    bomber: 7,
    shieldman: 12,
    leech: 9,
    mender: 11,
    cultist: 9,
    golem: 16,
  };
  let t = 0;
  const dt = 0.5;
  let xp = 0;
  let level = 1;
  const arrival: Record<number, number> = {};
  let spawnTimer = 0;
  let eliteTimer = 28;
  let activeEnemies = 0;
  let boss1 = false;
  let boss2 = false;
  let boss3 = false;

  while (t <= 180) {
    const diff = computeWaveDifficulty(t, 'courtyard', 1, 'medium');
    spawnTimer -= dt;
    let spawnedXp = 0;
    if (spawnTimer <= 0 && activeEnemies < diff.maxEnemies) {
      spawnTimer = Math.max(0.14, diff.spawnInterval * 0.72);
      const batch = t > 160 ? 4 : t > 60 ? 3 : t > 10 ? 2 : 1;
      const entries = Object.entries(diff.weights);
      const totalWeight = entries.reduce((sum, [, w]) => sum + w, 0);
      let avgXp = 0;
      for (const [kind, weight] of entries) {
        avgXp += (weight / totalWeight) * (xpByKind[kind] ?? 5);
      }
      const eliteFactor = t > 24 ? 0.92 + 0.08 * 3 : 1.0;
      const spawned = Math.min(batch, diff.maxEnemies - activeEnemies);
      activeEnemies += spawned;
      spawnedXp += spawned * avgXp * eliteFactor;
    }

    eliteTimer -= dt;
    if (eliteTimer <= 0) {
      eliteTimer = 28;
      spawnedXp += 32.6;
      activeEnemies += 1;
    }

    if (!boss1 && t >= 62) {
      boss1 = true;
      xp += 90;
    }
    if (!boss2 && t >= 104) {
      boss2 = true;
      xp += 120;
    }
    if (!boss3 && t >= 140) {
      boss3 = true;
      xp += 160;
    }

    const steadyKills = Math.min(activeEnemies, (diff.maxEnemies * 0.14 + 2.2) * efficiency * dt);
    activeEnemies -= steadyKills;
    xp += spawnedXp * efficiency;

    while (xp >= xpRequiredForLevel(level)) {
      xp -= xpRequiredForLevel(level);
      level += 1;
      if (arrival[level] === undefined) {
        arrival[level] = t;
      }
    }
    t += dt;
  }

  return arrival;
}

test('Dot 3 Standard Medium XP pacing reaches Lv7 at or before 120s (unlock milestones Lv1/3/5/6/7/9 valid)', () => {
  const lowEff = simulateStandardMediumLevelArrivalTimes(0.55);
  const avgEff = simulateStandardMediumLevelArrivalTimes(0.7);
  const highEff = simulateStandardMediumLevelArrivalTimes(0.85);

  assert.ok(lowEff[5] <= 70 && avgEff[5] <= 60 && highEff[5] <= 55);
  assert.ok(lowEff[7] <= 120, `Expected Lv7 <= 120s even at 0.55 eff, got ${lowEff[7]}s`);
  assert.ok(avgEff[7] <= 100 && highEff[7] <= 90);
  assert.ok(avgEff[9] <= 125 && highEff[9] <= 115);
});

test('Dot 3 All 8 bosses enforce 3%/5%/12% per-cast caps across multi-hit/combo skills and <= 25% slow cap', () => {
  const all8Bosses = [
    { kind: 'treantBoss' as const, baseHp: 3200, hpMult: 1.68, stage: 1, mode: 'standard' as const },
    { kind: 'crimsonBoss' as const, baseHp: 4800, hpMult: 2.25, stage: 1, mode: 'standard' as const },
    { kind: 'overlord' as const, baseHp: 7200, hpMult: 2.73, stage: 1, mode: 'standard' as const },
    { kind: 'boss' as const, baseHp: 9500, hpMult: 3.15, stage: 1, mode: 'standard' as const },
    { kind: 'bangHau' as const, baseHp: 9200, hpMult: 3.15, stage: 1, mode: 'campaign' as const },
    { kind: 'viemMa' as const, baseHp: 10500, hpMult: 5.83, stage: 2, mode: 'campaign' as const },
    { kind: 'docHau' as const, baseHp: 9600, hpMult: 8.51, stage: 3, mode: 'campaign' as const },
    { kind: 'loiVuong' as const, baseHp: 10200, hpMult: 13.87, stage: 5, mode: 'campaign' as const },
  ];

  const passives = createZeroPassives();
  passives.might = 5;
  const meta = createDefaultMetaUpgrades();
  meta.edge = 5;
  meta.crown = 5;

  all8Bosses.forEach((b, idx) => {
    assert.equal(isBossKind(b.kind), true);
    const campMult = b.mode === 'campaign' ? getCampaignBossHpMult(b.stage) : 1;
    const bossMaxHp = Math.round(b.baseHp * b.hpMult * campMult);
    const bossId = 900 + idx;

    // Simulate extreme crit (1.6x) + Blood Mark (+25%) multi-hit Skill 1 (Ranger 7 arrows / Reaper 12 DoT ticks)
    const c1Cap = Math.round(bossMaxHp * 0.03);
    const c1Tracker = new Map<number, number>();
    let c1Total = 0;
    const c1HitRaw = Math.round(
      computeHeroSkillDamage(HERO_SKILLS_CONFIG.ranger.skill1.baseDamage[2], HEROES.ranger.damageMult, passives, meta, b.hpMult) *
        1.5 *
        1.6 *
        1.25
    );
    for (let hit = 0; hit < 12; hit++) {
      c1Total += clampBossSkillDamage(bossId, bossMaxHp, 'skill1', c1HitRaw, c1Tracker);
    }
    assert.ok(c1Total <= c1Cap, `${b.kind} C1 total ${c1Total} exceeded 3% cap ${c1Cap}`);

    // Simulate multi-tick Skill 2 (Pyro 12 aura ticks + detonate / Paladin 10 ticks + combo)
    const c2Cap = Math.round(bossMaxHp * 0.05);
    const c2Tracker = new Map<number, number>();
    let c2Total = 0;
    const c2DetonateRaw = Math.round(
      computeHeroSkillDamage(HERO_SKILLS_CONFIG.pyro.skill2.comboDetonateDamage[1], HEROES.pyro.damageMult, passives, meta, b.hpMult) *
        1.6 *
        1.25
    );
    const c2TickRaw = Math.round(
      computeHeroSkillDamage(HERO_SKILLS_CONFIG.pyro.skill2.baseDamagePerTick[1], HEROES.pyro.damageMult, passives, meta, b.hpMult) *
        1.6 *
        1.25
    );
    c2Total += clampBossSkillDamage(bossId, bossMaxHp, 'skill2', c2DetonateRaw, c2Tracker);
    for (let tick = 0; tick < 12; tick++) {
      c2Total += clampBossSkillDamage(bossId, bossMaxHp, 'skill2', c2TickRaw, c2Tracker);
    }
    assert.ok(c2Total <= c2Cap, `${b.kind} C2 total ${c2Total} exceeded 5% cap ${c2Cap}`);

    // Simulate multi-wave Ultimate (Volt 10 bolts, Ranger 5 waves, Pyro 3 rings, Reaper 3 combo sweeps)
    const ultCap = Math.round(bossMaxHp * 0.12);
    for (const hitsSpec of [
      { count: 10, base: HERO_SKILLS_CONFIG.volt.ultimate.baseDamage[1], mult: HEROES.volt.damageMult },
      { count: 5, base: HERO_SKILLS_CONFIG.ranger.ultimate.baseDamagePerWave[1] * 1.25, mult: HEROES.ranger.damageMult },
      { count: 3, base: HERO_SKILLS_CONFIG.pyro.ultimate.baseDamagePerWave[1], mult: HEROES.pyro.damageMult },
      { count: 3, base: HERO_SKILLS_CONFIG.reaper.ultimate.baseDamagePerSweep[1] * 1.5, mult: HEROES.reaper.damageMult },
    ]) {
      const ultTracker = new Map<number, number>();
      let ultTotal = 0;
      const perHit = Math.round(
        computeHeroSkillDamage(hitsSpec.base, hitsSpec.mult, passives, meta, b.hpMult) * 1.6 * 1.25
      );
      for (let h = 0; h < hitsSpec.count; h++) {
        ultTotal += clampBossSkillDamage(bossId, bossMaxHp, 'ultimate', perHit, ultTracker);
      }
      assert.ok(ultTotal <= ultCap, `${b.kind} Ult total ${ultTotal} exceeded 12% cap ${ultCap}`);
    }

    // Slow caps on bosses must never drop speed multiplier below 0.75
    assert.ok(clampBossSlowFactor(HERO_SKILLS_CONFIG.paladin.skill2.comboSlowBoss) >= 0.75);
    assert.ok(clampBossSlowFactor(HERO_SKILLS_CONFIG.paladin.ultimate.bossSlowRatio) >= 0.75);
    assert.ok(clampBossSlowFactor(HERO_SKILLS_CONFIG.ranger.skill2.slowBoss) >= 0.75);
    assert.ok(clampBossSlowFactor(HERO_SKILLS_CONFIG.ranger.skill2.slowNormal) >= 0.75);
  });
});

test('Dot 3 Campaign Stage 3-5 and Endless minute 5+ skill scaling stays proportional vs Golems and evolved weapons', () => {
  const passives = createZeroPassives();
  passives.might = 3;
  passives.haste = 3;
  passives.eye = 2;
  const meta = createDefaultMetaUpgrades();
  meta.edge = 2;
  meta.crown = 2;

  let evolvedFiveWeaponDps = 0;
  for (const wId of ['blades', 'pulse', 'arc', 'seeker', 'lance'] as const) {
    const st = computeWeaponStats(wId, 5, passives, true, meta.edge, 1.12, meta.crown, 0);
    const shots = st.burstCount ? st.count * st.burstCount : st.count;
    evolvedFiveWeaponDps += (st.damage * shots) / Math.max(0.14, st.cooldown);
  }

  const lateCheckpoints = [
    computeWaveDifficulty(152, CAMPAIGN_STAGE_ORDER[2], 3, 'medium'), // Campaign Stage 3
    computeWaveDifficulty(152, CAMPAIGN_STAGE_ORDER[3], 4, 'medium'), // Campaign Stage 4
    computeWaveDifficulty(152, CAMPAIGN_STAGE_ORDER[4], 5, 'medium'), // Campaign Stage 5
    computeWaveDifficulty(300, 'courtyard', 1, 'medium'), // Endless 5m
    computeWaveDifficulty(420, 'courtyard', 1, 'medium'), // Endless 7m
    computeWaveDifficulty(600, 'courtyard', 1, 'medium'), // Endless 10m
  ];

  for (const diff of lateCheckpoints) {
    const golemHp = Math.round(150 * diff.hpMultiplier);
    const vC1 = computeHeroSkillDamage(
      HERO_SKILLS_CONFIG.volt.skill1.baseDamage[2],
      HEROES.volt.damageMult,
      passives,
      meta,
      diff.hpMultiplier
    );
    const vC2 = computeHeroSkillDamage(
      HERO_SKILLS_CONFIG.volt.skill2.baseDamage[1],
      HEROES.volt.damageMult,
      passives,
      meta,
      diff.hpMultiplier
    );
    const vUlt = computeHeroSkillDamage(
      HERO_SKILLS_CONFIG.volt.ultimate.baseDamage[1] * HERO_SKILLS_CONFIG.volt.ultimate.strikeCount[1],
      HEROES.volt.damageMult,
      passives,
      meta,
      diff.hpMultiplier
    );
    // C1 stays between 0.65x and 1.10x Golem HP in late game (clears swarms cleanly, never over-scales vs elites)
    assert.ok(vC1 / golemHp >= 0.65 && vC1 / golemHp <= 1.1);
    // Combined sustained skill DPS remains strictly secondary (< 20%) to a 5-evolved-weapon build
    const sustainedSkillDps = vC1 / 7 + vC2 / 14.5 + vUlt / 26;
    assert.ok(sustainedSkillDps < evolvedFiveWeaponDps * 0.2);
  }
});
