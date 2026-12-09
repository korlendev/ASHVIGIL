import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BONUS_UPGRADE_OPTIONS,
  CAMPAIGN_STAGE_ORDER,
  FLAME_START,
  createDefaultMetaUpgrades,
  createZeroPassives,
  getPendingWeaponBranchWeapon,
  xpRequiredForLevel,
} from './rules';
import {
  MAX_SAVED_ENEMIES,
  MAX_SAVED_LANDMARKS,
  MAX_SAVED_MINES,
  MAX_SAVED_PICKUPS,
  MAX_SAVED_TRAPS,
  RUN_SAVE_KEY,
  RUN_SAVE_PREV_KEY,
  RUN_SAVE_TMP_KEY,
  RUN_SAVE_VERSION,
  clearRunSave,
  formatContinueCompactLabel,
  formatContinueDetail,
  formatContinueTime,
  isRunSaveEnabledState,
  isRunSnapshotValidForSave,
  parseSnapshot,
  readRunSave,
  readRunSaveSummary,
  serializeSnapshot,
  writeRunSave,
  type RunSnapshot,
  type SavedEnemy,
} from './runSave';
import {
  SAVE_AUTO_MIN_HOLD_MS,
  SAVE_FADE_OUT_MS,
  SAVE_FAILED_HOLD_MS,
  SAVE_PROGRESS_MIN_HOLD_MS,
  SAVE_SAVED_HOLD_MS,
  createInitialSaveIndicatorState,
  enqueueSaveIndicator,
  stepSaveIndicator,
} from './saveIndicatorState';

function makeEnemy(overrides: Partial<SavedEnemy> = {}): SavedEnemy {
  return {
    id: 1,
    kind: 'slime',
    isElite: false,
    x: 120.456,
    y: -85.123,
    vx: 10.25,
    vy: -4.75,
    hp: 30,
    maxHp: 30,
    shield: 0,
    maxShield: 0,
    frostTimer: 0,
    burnTimer: 0,
    burnTickTimer: 0,
    knockVx: 0,
    knockVy: 0,
    aiState: 'seek',
    aiTimer: 0,
    aimX: 0,
    aimY: 0,
    shockMarkTimer: 0,
    judgeMarkTimer: 0,
    rootMarkTimer: 0,
    bloodMarkTimer: 0,
    bloodMarkRank: 0,
    bloodMarkTickTimer: 0,
    pullTimer: 0,
    pullTargetX: 0,
    pullTargetY: 0,
    skillSlowTimer: 0,
    skillSlowFactor: 1,
    ...overrides,
  };
}

function makeSnapshot(overrides: Partial<RunSnapshot> = {}): RunSnapshot {
  const passives = createZeroPassives();
  passives.haste = 2;
  passives.might = 1;
  const meta = createDefaultMetaUpgrades();
  meta.armor = 2;
  meta.greed = 1;

  return {
    version: RUN_SAVE_VERSION,
    savedAt: 1733550000123,
    state: 'playing',
    heroId: 'volt',
    mapId: 'cathedral',
    mode: 'campaign',
    difficulty: 'hard',
    campaignStage: 2,
    campaignQueue: [...CAMPAIGN_STAGE_ORDER],
    stageTransitionTimer: 0,
    stageTransitionLabel: '',

    px: 215.6789,
    py: -140.4321,
    camX: 210.5,
    camY: -138.25,
    facingX: 0.7071,
    facingY: -0.7071,
    hp: 88.5,
    maxHp: 122,
    stamina: 74.25,
    sprintExhausted: false,
    dashCooldownTimer: 0.15,
    invulnTimer: 0.2,
    playerSlowTimer: 0.5,
    playerSlowFactor: 0.85,
    playerDmgReduceTimer: 1.5,
    playerDmgReduceFactor: 0.25,
    playerShield: 24,
    playerShieldTimer: 3.5,
    regenAccum: 0.4,
    fangKillCounter: 7,
    skillDamageDealt: 1840,
    flame: 40,

    level: 7,
    xp: 45,
    xpToNext: xpRequiredForLevel(7),
    elapsedSeconds: 95.678,
    totalElapsedSeconds: 275.678,
    kills: 142,
    score: 5120,
    goldEarned: 86,
    bankedRunGold: 30,
    gemCombo: 4,
    gemComboTimer: 0.3,
    killStreak: 12,
    killStreakTimer: 1.8,
    bladeAngle: 1.234,
    bladeTickTimer: 0.12,
    lampAngle: 2.345,
    lampTickTimer: 0.24,

    heroSkills: {
      heroId: 'volt',
      enabled: true,
      ultiKillCdrAccum: 4.5,
      slots: {
        skill1: { rank: 3, cooldownLeft: 2.35, cooldownTotal: 7 },
        skill2: { rank: 2, cooldownLeft: 0, cooldownTotal: 14.5 },
        ultimate: { rank: 1, cooldownLeft: 19.75, cooldownTotal: 40 },
      },
    },

    weapons: [
      { id: 'arc', level: 4, evolved: false, cooldownTimer: 0.35, damageDealt: 3200 },
      { id: 'pulse', level: 5, evolved: true, cooldownTimer: 0.1, damageDealt: 6400 },
    ],
    passives,
    metaUpgrades: meta,

    spawnTimer: 0.42,
    eliteTimer: 18.5,
    relicSpawnTimer: 24.0,
    chestCooldownTimer: 12.25,
    miniBoss1Spawned: true,
    miniBoss2Spawned: true,
    overlordSpawned: false,
    bossSpawned: false,
    stageFinalBossSpawned: false,
    bossDefeated: false,
    campaignBossIndex: 1,
    endlessBossCycle: 0,
    nextEndlessBossAt: 65,
    nextEnemyId: 15,

    enemies: [
      makeEnemy({ id: 10, kind: 'slime', x: 300.129, y: -120.444 }),
      makeEnemy({
        id: 11,
        kind: 'bangHau',
        isElite: false,
        x: 450,
        y: 80,
        hp: 4200,
        maxHp: 9200,
        shield: 500,
        maxShield: 1000,
        bossAttack: 1,
        skillDamageMult: 0.9,
        shockMarkTimer: 2.5,
      }),
    ],
    pickups: [
      { kind: 'xp_cyan', x: 180.556, y: -90.111, value: 12, magnetized: true },
      { kind: 'coin', x: -45, y: 60, value: 5, magnetized: false },
    ],
    mines: [
      { x: 190.234, y: -100.876, radius: 116, damage: 58, evolved: false, life: 8.5, armTimer: 0.2 },
    ],
    landmarks: [
      { timer: 3.25, phase: 1.5, activeFlash: 0.2 },
    ],
    traps: [
      { phase: 'telegraph', timer: 0.65, hitThisEruption: false },
    ],
    ...overrides,
  };
}

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  public throwOnSetKey: string | null = null;
  public throwOnAllSets = false;

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    if (this.throwOnAllSets || this.throwOnSetKey === key) {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    }
    this.map.set(key, value);
  }

  rawSet(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function withMockStorage<T>(storage: Storage | undefined, fn: () => T): T {
  const g = globalThis as { localStorage?: Storage };
  const prevDescriptor = Object.getOwnPropertyDescriptor(g, 'localStorage');
  if (storage === undefined) {
    delete g.localStorage;
  } else {
    Object.defineProperty(g, 'localStorage', {
      configurable: true,
      writable: true,
      value: storage,
    });
  }
  try {
    return fn();
  } finally {
    if (prevDescriptor) {
      Object.defineProperty(g, 'localStorage', prevDescriptor);
    } else {
      delete g.localStorage;
    }
  }
}

test('1. Roundtrip serializeSnapshot -> parseSnapshot preserves full state and rounds floats to 2 decimals', () => {
  const input = makeSnapshot();
  const json = serializeSnapshot(input);
  const parsed = parseSnapshot(json);

  assert.ok(parsed);
  assert.equal(parsed.version, RUN_SAVE_VERSION);
  assert.equal(parsed.savedAt, input.savedAt);
  assert.equal(parsed.heroId, 'volt');
  assert.equal(parsed.mapId, 'cathedral');
  assert.equal(parsed.mode, 'campaign');
  assert.equal(parsed.difficulty, 'hard');
  assert.equal(parsed.px, 215.68);
  assert.equal(parsed.py, -140.43);
  assert.equal(parsed.elapsedSeconds, 95.68);

  assert.deepEqual(parsed.heroSkills.slots.skill1, { rank: 3, cooldownLeft: 2.35, cooldownTotal: 7 });
  assert.deepEqual(parsed.heroSkills.slots.ultimate, { rank: 1, cooldownLeft: 19.75, cooldownTotal: 40 });
  assert.equal(parsed.heroSkills.ultiKillCdrAccum, 4.5);

  assert.equal(parsed.weapons.length, 2);
  assert.equal(parsed.weapons[1].evolved, true);
  assert.equal(parsed.passives.haste, 2);
  assert.equal(parsed.metaUpgrades.armor, 2);

  assert.equal(parsed.enemies.length, 2);
  assert.equal(parsed.enemies[0].x, 300.13);
  assert.equal(parsed.enemies[1].kind, 'bangHau');
  assert.equal(parsed.enemies[1].bossAttack, 1);

  assert.equal(parsed.pickups.length, 2);
  assert.equal(parsed.pickups[0].x, 180.56);
  assert.equal(parsed.mines.length, 1);
  assert.equal(parsed.mines[0].x, 190.23);
  assert.equal(parsed.landmarks.length, 1);
  assert.equal(parsed.traps.length, 1);
  assert.equal(parsed.traps[0].phase, 'telegraph');
});

test('2. parseSnapshot returns null for corrupt JSON, wrong version, or missing required fields', () => {
  assert.equal(parseSnapshot('{bad json'), null);
  assert.equal(parseSnapshot(''), null);
  assert.equal(parseSnapshot('[]'), null);

  const wrongVersion = makeSnapshot({ version: 99 });
  assert.equal(parseSnapshot(JSON.stringify(wrongVersion)), null);

  const missingHero = { ...makeSnapshot() } as Record<string, unknown>;
  delete missingHero.heroId;
  assert.equal(parseSnapshot(JSON.stringify(missingHero)), null);

  const missingMap = { ...makeSnapshot() } as Record<string, unknown>;
  delete missingMap.mapId;
  assert.equal(parseSnapshot(JSON.stringify(missingMap)), null);

  const missingLevel = { ...makeSnapshot() } as Record<string, unknown>;
  delete missingLevel.level;
  assert.equal(parseSnapshot(JSON.stringify(missingLevel)), null);

  const missingHp = { ...makeSnapshot() } as Record<string, unknown>;
  delete missingHp.hp;
  assert.equal(parseSnapshot(JSON.stringify(missingHp)), null);
});

test('3. parseSnapshot sanitizes Infinity/NaN-like nulls, negative timers, invalid enums, and corrupt array elements', () => {
  const rawObj = {
    ...makeSnapshot(),
    state: 'unknown_state',
    difficulty: 'nightmare',
    px: 9999999,
    py: -9999999,
    hp: 99999,
    maxHp: 120,
    level: 500,
    spawnTimer: -10,
    dashCooldownTimer: -3,
    heroSkills: {
      heroId: 'volt',
      enabled: true,
      ultiKillCdrAccum: 999,
      slots: {
        skill1: { rank: 99, cooldownLeft: -5, cooldownTotal: 7 },
      },
    },
    enemies: [
      makeEnemy({ id: 1, kind: 'slime', x: 50, y: 50, frostTimer: -4, aiState: 'weird' as SavedEnemy['aiState'] }),
      { id: 2, kind: 'alien_boss', x: 10, y: 10, hp: 50 }, // unknown kind -> dropped
      { id: 3, kind: 'slime', y: 10, hp: 50 }, // missing x -> dropped
      { id: 4, kind: 'slime', x: 10, y: 20 }, // missing hp -> dropped
    ],
    pickups: [
      { kind: 'xp_green', x: 10, y: 20, value: -5, magnetized: false },
      { kind: 'mystery_orb', x: 10, y: 20, value: 10, magnetized: false }, // dropped
    ],
    traps: [
      { phase: 'lava_explosion', timer: -2, hitThisEruption: true },
    ],
  };

  // Inject literal Infinity via JSON 1e999
  const jsonWithInf = JSON.stringify(rawObj).replace('"spawnTimer":-10', '"spawnTimer":1e999');
  const parsed = parseSnapshot(jsonWithInf);

  assert.ok(parsed);
  assert.equal(parsed.state, 'playing');
  assert.equal(parsed.difficulty, 'medium');
  assert.equal(parsed.px, 100000);
  assert.equal(parsed.py, -100000);
  assert.equal(parsed.hp, 120);
  assert.equal(parsed.level, 200);
  assert.equal(parsed.dashCooldownTimer, 0);
  assert.equal(parsed.spawnTimer, 3600);
  assert.equal(parsed.heroSkills.slots.skill1.rank, 3);
  assert.equal(parsed.heroSkills.slots.skill1.cooldownLeft, 0);

  assert.equal(parsed.enemies.length, 1);
  assert.equal(parsed.enemies[0].id, 1);
  assert.equal(parsed.enemies[0].frostTimer, 0);
  assert.equal(parsed.enemies[0].aiState, 'seek');

  assert.equal(parsed.pickups.length, 1);
  assert.equal(parsed.pickups[0].value, 0);
  assert.equal(parsed.traps[0].phase, 'idle');
  assert.equal(parsed.traps[0].timer, 0);
});

test('4. Over-cap arrays are truncated and enemies prioritize boss > elite > nearest to player', () => {
  const enemies: SavedEnemy[] = [];
  for (let i = 0; i < 450; i++) {
    enemies.push(
      makeEnemy({
        id: i + 1,
        kind: 'slime',
        isElite: false,
        x: 500 + i * 10,
        y: 0,
      })
    );
  }
  // Place boss and elite very far away, plus one normal enemy right next to player
  enemies.push(makeEnemy({ id: 901, kind: 'loiVuong', isElite: false, x: 3500, y: 3500 }));
  enemies.push(makeEnemy({ id: 902, kind: 'golem', isElite: true, x: 3400, y: -3400 }));
  enemies.push(makeEnemy({ id: 903, kind: 'bat', isElite: false, x: 5, y: 5 }));

  const big = makeSnapshot({
    px: 0,
    py: 0,
    enemies,
    pickups: Array.from({ length: 650 }, (_, i) => ({
      kind: 'xp_green' as const,
      x: i,
      y: 0,
      value: 2,
      magnetized: false,
    })),
    mines: Array.from({ length: 80 }, (_, i) => ({
      x: i,
      y: 0,
      radius: 90,
      damage: 40,
      evolved: false,
      life: 5,
      armTimer: 0,
    })),
    landmarks: Array.from({ length: 80 }, () => ({ timer: 1, phase: 0, activeFlash: 0 })),
    traps: Array.from({ length: 80 }, () => ({ phase: 'idle' as const, timer: 1, hitThisEruption: false })),
  });

  const parsed = parseSnapshot(serializeSnapshot(big));
  assert.ok(parsed);
  assert.equal(parsed.enemies.length, MAX_SAVED_ENEMIES);
  assert.equal(parsed.pickups.length, MAX_SAVED_PICKUPS);
  assert.equal(parsed.mines.length, MAX_SAVED_MINES);
  assert.equal(parsed.landmarks.length, MAX_SAVED_LANDMARKS);
  assert.equal(parsed.traps.length, MAX_SAVED_TRAPS);

  // Boss must be first, elite second, nearest normal enemy right behind them
  assert.equal(parsed.enemies[0].id, 901);
  assert.equal(parsed.enemies[1].id, 902);
  assert.equal(parsed.enemies[2].id, 903);
  // Farthest regular enemy (id 450 at x=4990) was trimmed out
  assert.equal(parsed.enemies.some((e) => e.id === 450), false);
});

test('5. readRunSave falls back to _prev when main save is corrupt and returns null if both corrupt', () => {
  const storage = new MemoryStorage();
  const validBackup = makeSnapshot({ level: 12, elapsedSeconds: 110 });

  withMockStorage(storage, () => {
    storage.rawSet(RUN_SAVE_KEY, '{corrupt_main');
    storage.rawSet(RUN_SAVE_PREV_KEY, serializeSnapshot(validBackup));

    const loaded = readRunSave();
    assert.ok(loaded);
    assert.equal(loaded.level, 12);

    storage.rawSet(RUN_SAVE_PREV_KEY, '{corrupt_prev');
    assert.equal(readRunSave(), null);
  });
});

test('6. writeRunSave handles QuotaExceededError safely without throwing or corrupting old main save', () => {
  const storage = new MemoryStorage();
  const oldSnapshot = makeSnapshot({ level: 5, elapsedSeconds: 50, score: 1234 });
  const newSnapshot = makeSnapshot({ level: 9, elapsedSeconds: 120, score: 9999 });

  withMockStorage(storage, () => {
    assert.equal(writeRunSave(oldSnapshot), true);

    // Simulate QuotaExceededError when writing new main save
    storage.throwOnSetKey = RUN_SAVE_KEY;
    assert.equal(writeRunSave(newSnapshot), false);

    // Old valid save must still be readable
    const recovered = readRunSave();
    assert.ok(recovered);
    assert.equal(recovered.level, 5);
    assert.equal(recovered.score, 1234);

    // Also test non-finite values rejected cleanly
    storage.throwOnSetKey = null;
    assert.equal(writeRunSave(makeSnapshot({ px: Number.NaN })), false);
    assert.equal(writeRunSave(makeSnapshot({ hp: Number.POSITIVE_INFINITY })), false);
  });

  // Also test missing localStorage returns false without throwing
  withMockStorage(undefined, () => {
    assert.equal(writeRunSave(oldSnapshot), false);
    assert.equal(readRunSave(), null);
  });
});

test('7. readRunSaveSummary returns lightweight summary and clearRunSave removes all 3 keys', () => {
  const storage = new MemoryStorage();
  const snap = makeSnapshot({
    heroId: 'reaper',
    mapId: 'foundry',
    mode: 'endless',
    difficulty: 'hard',
    campaignStage: 4,
    level: 11,
    elapsedSeconds: 185.25,
    savedAt: 1733550099999,
  });

  withMockStorage(storage, () => {
    assert.equal(writeRunSave(snap), true);
    storage.rawSet(RUN_SAVE_TMP_KEY, 'stale_tmp');
    storage.rawSet(RUN_SAVE_PREV_KEY, serializeSnapshot(snap));

    const summary = readRunSaveSummary();
    assert.deepEqual(summary, {
      heroId: 'reaper',
      mapId: 'foundry',
      mode: 'endless',
      difficulty: 'hard',
      campaignStage: 4,
      level: 11,
      elapsedSeconds: 185.25,
      savedAt: 1733550099999,
    });

    clearRunSave();
    assert.equal(storage.getItem(RUN_SAVE_KEY), null);
    assert.equal(storage.getItem(RUN_SAVE_PREV_KEY), null);
    assert.equal(storage.getItem(RUN_SAVE_TMP_KEY), null);
    assert.equal(readRunSaveSummary(), null);
  });
});

test('8. writeRunSave refuses snapshots with elapsedSeconds < 5', () => {
  const storage = new MemoryStorage();
  withMockStorage(storage, () => {
    assert.equal(writeRunSave(makeSnapshot({ elapsedSeconds: 0 })), false);
    assert.equal(writeRunSave(makeSnapshot({ elapsedSeconds: 4.99 })), false);
    assert.equal(storage.getItem(RUN_SAVE_KEY), null);

    assert.equal(writeRunSave(makeSnapshot({ elapsedSeconds: 5 })), true);
    assert.ok(readRunSave());
  });
});

test('9. levelup retains pendingDraft, stage_clear retains stageClearSummary + goldAlreadyBanked, and isRunSaveEnabledState checks states', () => {
  const levelUpSnap = makeSnapshot({
    state: 'levelup',
    pendingDraft: [
      {
        id: 'weapon:arc',
        kind: 'weapon',
        targetId: 'arc',
        nextLevel: 5,
        isNew: false,
        accentColor: '#7bb5d4',
        pairedPassive: 'magnet',
      },
      {
        id: 'evolve:pulse',
        kind: 'evolution',
        targetId: 'pulse',
        nextLevel: 6,
        isNew: false,
        accentColor: '#f2cf7e',
        pairedPassive: 'haste',
      },
    ],
  });

  const parsedLevelUp = parseSnapshot(serializeSnapshot(levelUpSnap));
  assert.ok(parsedLevelUp);
  assert.equal(parsedLevelUp.state, 'levelup');
  assert.equal(parsedLevelUp.pendingDraft?.length, 2);
  assert.equal(parsedLevelUp.pendingDraft?.[1].kind, 'evolution');

  const stageClearSnap = makeSnapshot({
    state: 'stage_clear',
    stageClearSummary: {
      clearedStage: 2,
      maxStages: 5,
      clearedMapId: 'cathedral',
      nextMapId: 'caverns',
      elapsedSeconds: 180,
      kills: 340,
      score: 9800,
      stageGoldBonus: 120,
      totalGold: 500,
      difficulty: 'hard',
      draftOptions: [
        {
          id: 'passive:might',
          kind: 'passive',
          targetId: 'might',
          nextLevel: 2,
          isNew: false,
          accentColor: '#c95656',
        },
      ],
    },
    goldAlreadyBanked: true,
  });

  const parsedStageClear = parseSnapshot(serializeSnapshot(stageClearSnap));
  assert.ok(parsedStageClear);
  assert.equal(parsedStageClear.state, 'stage_clear');
  assert.equal(parsedStageClear.goldAlreadyBanked, true);
  assert.equal(parsedStageClear.stageClearSummary?.nextMapId, 'caverns');
  assert.equal(parsedStageClear.stageClearSummary?.draftOptions.length, 1);

  assert.equal(isRunSaveEnabledState('playing'), true);
  assert.equal(isRunSaveEnabledState('paused'), true);
  assert.equal(isRunSaveEnabledState('levelup'), true);
  assert.equal(isRunSaveEnabledState('stage_clear'), true);
  assert.equal(isRunSaveEnabledState('title'), false);
  assert.equal(isRunSaveEnabledState('gameover'), false);
});

test('10. Older snapshot missing newer optional fields still parses cleanly with safe defaults', () => {
  const legacyMinimal = {
    version: RUN_SAVE_VERSION,
    heroId: 'ranger',
    mapId: 'courtyard',
    mode: 'standard',
    level: 4,
    hp: 75,
  };

  const parsed = parseSnapshot(JSON.stringify(legacyMinimal));
  assert.ok(parsed);
  assert.equal(parsed.state, 'playing');
  assert.equal(parsed.difficulty, 'medium');
  assert.equal(parsed.heroId, 'ranger');
  assert.equal(parsed.level, 4);
  assert.equal(parsed.hp, 75);
  assert.equal(parsed.maxHp, 100);
  assert.equal(parsed.bankedRunGold, 0);
  assert.equal(parsed.skillDamageDealt, 0);
  assert.equal(parsed.heroSkills.enabled, true);
  assert.equal(parsed.heroSkills.slots.skill1.rank, 2);
  assert.equal(parsed.heroSkills.slots.skill2.rank, 0);
  assert.deepEqual(parsed.enemies, []);
  assert.deepEqual(parsed.pickups, []);
  assert.deepEqual(parsed.mines, []);
  assert.deepEqual(parsed.landmarks, []);
  assert.deepEqual(parsed.traps, []);
  assert.equal(parsed.campaignQueue.length, CAMPAIGN_STAGE_ORDER.length);
});

test('11. Continue button label and mm:ss clock formatters handle normal and edge inputs', () => {
  assert.equal(formatContinueTime(0), '00:00');
  assert.equal(formatContinueTime(95.8), '01:35');
  assert.equal(formatContinueTime(-10), '00:00');
  assert.equal(formatContinueTime(Number.NaN), '00:00');
  assert.equal(
    formatContinueDetail('Thánh Đường Đổ Nát', 12, 125),
    'Thánh Đường Đổ Nát • Lv 12 • 02:05'
  );
  assert.equal(
    formatContinueCompactLabel('TIẾP TỤC', 7, 65),
    'TIẾP TỤC · Lv7 · 01:05'
  );
});

test('12. saveIndicatorState handles auto hold/coalesce, toggle off, pause->saved, failures, and isRunSnapshotValidForSave', () => {
  // Valid vs invalid snapshots for error-handler pre-check
  assert.equal(isRunSnapshotValidForSave(makeSnapshot({ elapsedSeconds: 30 })), true);
  assert.equal(isRunSnapshotValidForSave(makeSnapshot({ elapsedSeconds: 3 })), false);
  assert.equal(isRunSnapshotValidForSave(makeSnapshot({ px: Number.NaN })), false);

  const init = createInitialSaveIndicatorState();
  assert.equal(init.phase, 'idle');

  // Toggle OFF hides auto saves cleanly
  const ignoredAuto = enqueueSaveIndicator(init, {
    kind: 'auto',
    success: true,
    nowMs: 1000,
    showAutoIndicator: false,
  });
  assert.equal(ignoredAuto.phase, 'idle');

  // Toggle OFF still displays pause/exit saves and failures
  const failedWhenOff = enqueueSaveIndicator(init, {
    kind: 'auto',
    success: false,
    nowMs: 1000,
    showAutoIndicator: false,
  });
  assert.equal(failedWhenOff.phase, 'failed');
  const failedFading = stepSaveIndicator(failedWhenOff, 1000 + SAVE_FAILED_HOLD_MS);
  assert.equal(failedFading.phase, 'fading_out');
  assert.equal(failedFading.fadeOutFrom, 'failed');
  assert.equal(stepSaveIndicator(failedFading, 1000 + SAVE_FAILED_HOLD_MS + SAVE_FADE_OUT_MS).phase, 'idle');

  // Auto save holds >= 1200ms, coalesces repeated triggers without resetting flicker, then fades out
  let s = enqueueSaveIndicator(init, {
    kind: 'auto',
    success: true,
    nowMs: 2000,
    showAutoIndicator: true,
  });
  assert.equal(s.phase, 'saving');
  s = enqueueSaveIndicator(s, {
    kind: 'auto',
    success: true,
    nowMs: 2500,
    showAutoIndicator: true,
  });
  assert.equal(s.phase, 'saving');
  assert.equal(s.phaseStartedAtMs, 2000);
  s = stepSaveIndicator(s, 2000 + SAVE_AUTO_MIN_HOLD_MS);
  assert.equal(s.phase, 'fading_out');
  assert.equal(s.fadeOutFrom, 'saving');

  // Pause save holds >= 700ms -> saved (600ms) -> fading_out -> idle
  let p = enqueueSaveIndicator(init, {
    kind: 'pause',
    success: true,
    nowMs: 5000,
    showAutoIndicator: false,
  });
  assert.equal(p.phase, 'saving');
  p = stepSaveIndicator(p, 5000 + SAVE_PROGRESS_MIN_HOLD_MS);
  assert.equal(p.phase, 'saved');
  p = stepSaveIndicator(p, 5000 + SAVE_PROGRESS_MIN_HOLD_MS + SAVE_SAVED_HOLD_MS);
  assert.equal(p.phase, 'fading_out');
  assert.equal(p.fadeOutFrom, 'saved');
  p = stepSaveIndicator(p, 5000 + SAVE_PROGRESS_MIN_HOLD_MS + SAVE_SAVED_HOLD_MS + SAVE_FADE_OUT_MS);
  assert.equal(p.phase, 'idle');
});

test('13. legacy snapshot missing flame defaults to 40 while saved flame value persists cleanly', () => {
  const legacyObj = JSON.parse(serializeSnapshot(makeSnapshot())) as Record<string, unknown>;
  delete legacyObj.flame;
  const restoredLegacy = parseSnapshot(JSON.stringify(legacyObj));
  assert.ok(restoredLegacy);
  assert.equal(restoredLegacy.flame, FLAME_START);
  assert.equal(restoredLegacy.version, RUN_SAVE_VERSION);

  const customFlame = parseSnapshot(serializeSnapshot(makeSnapshot({ flame: 82 })));
  assert.ok(customFlame);
  assert.equal(customFlame.flame, 82);

  const clampedHigh = parseSnapshot(
    JSON.stringify({ ...legacyObj, flame: 250 })
  );
  assert.ok(clampedHigh);
  assert.equal(clampedHigh.flame, 100);
});

test('14. weaponBranches, bonusDamagePct, weapon_branch state, bonus options, and legacy defaults roundtrip cleanly', () => {
  assert.equal(RUN_SAVE_VERSION, 1);
  assert.equal(isRunSaveEnabledState('weapon_branch'), true);

  // Legacy snapshot missing weaponBranches / bonusDamagePct defaults safely to {} / 0
  const legacyRaw = JSON.parse(
    serializeSnapshot(
      makeSnapshot({
        weapons: [
          { id: 'pulse', level: 3, evolved: false, cooldownTimer: 0.1, damageDealt: 120 },
        ],
      })
    )
  ) as Record<string, unknown>;
  delete legacyRaw.weaponBranches;
  delete legacyRaw.bonusDamagePct;

  const parsedLegacy = parseSnapshot(JSON.stringify(legacyRaw));
  assert.ok(parsedLegacy);
  assert.deepEqual(parsedLegacy.weaponBranches, {});
  assert.equal(parsedLegacy.bonusDamagePct, 0);
  // Resuming legacy save with pulse >= 3 triggers branch modal via single check
  assert.equal(
    getPendingWeaponBranchWeapon(parsedLegacy.weapons, parsedLegacy.weaponBranches ?? {}),
    'pulse'
  );

  // Full roundtrip with weaponBranches, bonusDamagePct, weapon_branch state, and bonus draft cards
  const snapWithBranch = makeSnapshot({
    state: 'weapon_branch',
    weapons: [{ id: 'pulse', level: 4, evolved: false, cooldownTimer: 0.1, damageDealt: 200 }],
    weaponBranches: {},
    pendingBranchWeaponId: 'pulse',
    bonusDamagePct: 9,
  });
  const parsedBranch = parseSnapshot(serializeSnapshot(snapWithBranch));
  assert.ok(parsedBranch);
  assert.equal(parsedBranch.state, 'weapon_branch');
  assert.equal(parsedBranch.pendingBranchWeaponId, 'pulse');
  assert.equal(parsedBranch.bonusDamagePct, 9);

  const snapLevelupBonus = makeSnapshot({
    state: 'levelup',
    weaponBranches: { pulse: 'B' },
    bonusDamagePct: 6,
    pendingDraft: [...BONUS_UPGRADE_OPTIONS],
  });
  const parsedBonus = parseSnapshot(serializeSnapshot(snapLevelupBonus));
  assert.ok(parsedBonus);
  assert.deepEqual(parsedBonus.weaponBranches, { pulse: 'B' });
  assert.equal(parsedBonus.bonusDamagePct, 6);
  assert.equal(parsedBonus.pendingDraft?.length, 3);
  assert.equal(parsedBonus.pendingDraft?.[0].kind, 'bonus');
  assert.equal(parsedBonus.pendingDraft?.[0].targetId, 'bonus_damage');
});

test('15. Dot 3 sigils, boss chests, bonfire state, bloodSacrificeCount, and legacy compatibility roundtrip cleanly', () => {
  assert.equal(RUN_SAVE_VERSION, 1);
  assert.equal(isRunSaveEnabledState('sigil_select'), true);
  assert.equal(isRunSaveEnabledState('bonfire_choice'), true);

  // Legacy save missing Dot 3 fields defaults safely
  const legacyRaw = JSON.parse(serializeSnapshot(makeSnapshot())) as Record<string, unknown>;
  delete legacyRaw.sigils;
  delete legacyRaw.pendingSigilOptions;
  delete legacyRaw.bloodSacrificeCount;
  delete legacyRaw.fieldBonfire;
  delete legacyRaw.bonfireSpawnIndex;
  delete legacyRaw.vigilStandTimer;
  delete legacyRaw.vigilCooldown;

  const parsedLegacy = parseSnapshot(JSON.stringify(legacyRaw));
  assert.ok(parsedLegacy);
  assert.deepEqual(parsedLegacy.sigils, []);
  assert.equal(parsedLegacy.pendingSigilOptions, undefined);
  assert.equal(parsedLegacy.bloodSacrificeCount, 0);
  assert.equal(parsedLegacy.fieldBonfire, null);
  assert.equal(parsedLegacy.bonfireSpawnIndex, 0);
  assert.equal(parsedLegacy.vigilStandTimer, 0);
  assert.equal(parsedLegacy.vigilCooldown, 0);

  // Roundtrip sigil_select state + boss chest pickup + active field bonfire
  const snapSigil = makeSnapshot({
    state: 'sigil_select',
    sigils: ['emberTrail', 'vigilShield'],
    pendingSigilOptions: ['ashBurst', 'bloodthirst', 'twinEcho'],
    bloodSacrificeCount: 1,
    bonfireSpawnIndex: 1,
    vigilStandTimer: 0.75,
    vigilCooldown: 3.5,
    fieldBonfire: {
      x: 420.5,
      y: -310.25,
      remainingLife: 18.4,
      standTimer: 1.25,
    },
    pickups: [
      { kind: 'chest', x: 50, y: 60, value: 25, magnetized: false, isBossChest: true },
      { kind: 'chest', x: 90, y: 80, value: 15, magnetized: false },
    ],
  });
  const parsedSigil = parseSnapshot(serializeSnapshot(snapSigil));
  assert.ok(parsedSigil);
  assert.equal(parsedSigil.state, 'sigil_select');
  assert.deepEqual(parsedSigil.sigils, ['emberTrail', 'vigilShield']);
  assert.deepEqual(parsedSigil.pendingSigilOptions, ['ashBurst', 'bloodthirst', 'twinEcho']);
  assert.equal(parsedSigil.bloodSacrificeCount, 1);
  assert.equal(parsedSigil.bonfireSpawnIndex, 1);
  assert.ok(parsedSigil.fieldBonfire);
  assert.equal(parsedSigil.fieldBonfire.x, 420.5);
  assert.equal(parsedSigil.fieldBonfire.remainingLife, 18.4);
  assert.equal(parsedSigil.fieldBonfire.standTimer, 1.25);
  assert.equal(parsedSigil.pickups[0].isBossChest, true);
  assert.equal(parsedSigil.pickups[1].isBossChest, undefined);

  // bonfire_choice state + duplicate/overflow sigil sanitization
  const snapBonfire = makeSnapshot({
    state: 'bonfire_choice',
    fieldBonfire: { x: 100, y: 200, remainingLife: 10, standTimer: 3 },
    sigils: ['emberTrail', 'emberTrail', 'ashBurst', 'vigilShield', 'twinEcho'],
  });
  const parsedBonfire = parseSnapshot(serializeSnapshot(snapBonfire));
  assert.ok(parsedBonfire);
  assert.equal(parsedBonfire.state, 'bonfire_choice');
  assert.deepEqual(parsedBonfire.sigils, ['emberTrail', 'ashBurst', 'vigilShield']);
});

test('16. Legacy 3-min standard saves and 7-min standard saves (up to 420s) load cleanly', () => {
  const legacyStandard = makeSnapshot({
    mode: 'standard',
    elapsedSeconds: 162.5,
    totalElapsedSeconds: 162.5,
    level: 10,
    xpToNext: xpRequiredForLevel(10),
    miniBoss1Spawned: true,
    miniBoss2Spawned: true,
    overlordSpawned: true,
    bossSpawned: true,
    bonfireSpawnIndex: 2,
  });
  const parsedLegacyStd = parseSnapshot(serializeSnapshot(legacyStandard));
  assert.ok(parsedLegacyStd);
  assert.equal(parsedLegacyStd.mode, 'standard');
  assert.equal(parsedLegacyStd.elapsedSeconds, 162.5);
  assert.equal(parsedLegacyStd.xpToNext, xpRequiredForLevel(10));
  assert.equal(parsedLegacyStd.bossSpawned, true);

  // Missing xpToNext in a standard save defaults to standard curve cleanly
  const missingXpRaw = JSON.parse(
    serializeSnapshot(
      makeSnapshot({
        mode: 'standard',
        elapsedSeconds: 315,
        totalElapsedSeconds: 315,
        level: 22,
        xpToNext: xpRequiredForLevel(22, 'standard'),
      })
    )
  ) as Record<string, unknown>;
  delete missingXpRaw.xpToNext;
  const parsedStandardFallback = parseSnapshot(JSON.stringify(missingXpRaw));
  assert.ok(parsedStandardFallback);
  assert.equal(parsedStandardFallback.elapsedSeconds, 315);
  assert.equal(parsedStandardFallback.xpToNext, xpRequiredForLevel(22, 'standard'));
});

test('17. Dot 4 Part B blades/arc/nova/seeker weaponBranches and weapon_branch pending state roundtrip cleanly', () => {
  const snap = makeSnapshot({
    state: 'weapon_branch',
    weapons: [
      { id: 'blades', level: 3, evolved: false, cooldownTimer: 0.1, damageDealt: 100 },
      { id: 'arc', level: 4, evolved: false, cooldownTimer: 0.2, damageDealt: 200 },
      { id: 'nova', level: 3, evolved: false, cooldownTimer: 0.3, damageDealt: 300 },
      { id: 'seeker', level: 5, evolved: false, cooldownTimer: 0.4, damageDealt: 400 },
    ],
    weaponBranches: {
      blades: 'B',
      arc: 'A',
      nova: 'A',
    },
    pendingBranchWeaponId: 'seeker',
  });
  const parsed = parseSnapshot(serializeSnapshot(snap));
  assert.ok(parsed);
  assert.equal(parsed.state, 'weapon_branch');
  assert.deepEqual(parsed.weaponBranches, {
    blades: 'B',
    arc: 'A',
    nova: 'A',
  });
  assert.equal(parsed.pendingBranchWeaponId, 'seeker');
  assert.equal(
    getPendingWeaponBranchWeapon(parsed.weapons, parsed.weaponBranches ?? {}),
    'seeker'
  );
});

test('18. Dot 4 Part C usedFlameActionThisRun & blazingStreakSec roundtrip cleanly and default safely for legacy saves', () => {
  const snapWithUnlockState = makeSnapshot({
    usedFlameActionThisRun: true,
    blazingStreakSec: 17.5,
  });
  const parsed = parseSnapshot(serializeSnapshot(snapWithUnlockState));
  assert.ok(parsed);
  assert.equal(parsed.usedFlameActionThisRun, true);
  assert.equal(parsed.blazingStreakSec, 17.5);

  const legacyRaw = JSON.parse(serializeSnapshot(makeSnapshot())) as Record<string, unknown>;
  delete legacyRaw.usedFlameActionThisRun;
  delete legacyRaw.blazingStreakSec;
  const parsedLegacy = parseSnapshot(JSON.stringify(legacyRaw));
  assert.ok(parsedLegacy);
  assert.equal(parsedLegacy.usedFlameActionThisRun, false);
  assert.equal(parsedLegacy.blazingStreakSec, 0);
});

