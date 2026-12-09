import assert from 'node:assert/strict';
import test from 'node:test';
import { TRANSLATIONS } from './i18n';
import {
  createShuffledTipDeck,
  pickNextSessionLoadingTipIndex,
  resetLoadingTipSession,
} from './loadingTips';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('pickNextSessionLoadingTipIndex handles empty/single arrays safely without throwing', () => {
  resetLoadingTipSession();
  assert.equal(pickNextSessionLoadingTipIndex(0), -1);
  assert.equal(pickNextSessionLoadingTipIndex(-5), -1);
  assert.equal(pickNextSessionLoadingTipIndex(Number.NaN), -1);
  assert.deepEqual(createShuffledTipDeck(0), []);

  resetLoadingTipSession();
  assert.equal(pickNextSessionLoadingTipIndex(1), 0);
  assert.equal(pickNextSessionLoadingTipIndex(1), 0);
});

test('pickNextSessionLoadingTipIndex exhausts every tip once per session cycle with zero repeats', () => {
  const total = TRANSLATIONS.vi.loadingTips.length;
  const rng = createSeededRng(20261209);
  resetLoadingTipSession();

  const seen = new Set<number>();
  let prev = -1;
  for (let i = 0; i < total; i++) {
    const idx = pickNextSessionLoadingTipIndex(total, rng);
    assert.ok(idx >= 0 && idx < total);
    assert.equal(seen.has(idx), false, `Duplicate tip ${idx} inside single cycle`);
    assert.notEqual(idx, prev, 'Consecutive tip repeated');
    seen.add(idx);
    prev = idx;
  }
  assert.equal(seen.size, total);

  // Next loading screen starts a new cycle and must NOT begin with the last shown tip
  const nextCycleFirst = pickNextSessionLoadingTipIndex(total, rng);
  assert.notEqual(nextCycleFirst, prev);
});

test('first tip across fresh sessions is random rather than locked to index 0', () => {
  const total = TRANSLATIONS.vi.loadingTips.length;
  const firstPicks = new Set<number>();
  for (let seed = 1; seed <= 25; seed++) {
    resetLoadingTipSession();
    firstPicks.add(pickNextSessionLoadingTipIndex(total, createSeededRng(seed * 977)));
  }
  assert.ok(firstPicks.size > 5, `Expected varied starting tips, got ${firstPicks.size}`);
});

test('VI and EN loadingTips match 1-1 in count, prefix, non-empty text, and <=110 char length', () => {
  const viTips = TRANSLATIONS.vi.loadingTips;
  const enTips = TRANSLATIONS.en.loadingTips;

  assert.equal(viTips.length, enTips.length);
  assert.ok(viTips.length >= 28 && viTips.length <= 32, `Expected ~30 tips, got ${viTips.length}`);

  for (let i = 0; i < viTips.length; i++) {
    const vi = viTips[i];
    const en = enTips[i];
    assert.ok(vi.startsWith('MẸO: '), `VI tip #${i} missing "MẸO: " prefix: ${vi}`);
    assert.ok(en.startsWith('TIP: '), `EN tip #${i} missing "TIP: " prefix: ${en}`);
    assert.ok(vi.length <= 110, `VI tip #${i} too long (${vi.length} chars): ${vi}`);
    assert.ok(en.length <= 110, `EN tip #${i} too long (${en.length} chars): ${en}`);
  }
});
