import assert from 'node:assert/strict';
import test from 'node:test';
import { TRANSLATIONS } from './i18n';
import {
  TUTORIAL_PAGE_COUNT,
  TUTORIAL_PAGE_IDS,
  TUTORIAL_SEEN_STORAGE_KEY,
  hasAutostartQueryParam,
  markTutorialSeen,
  readTutorialSeen,
  resolveTutorialSwipeDelta,
  shouldAutoOpenTutorial,
  stepTutorialPageIndex,
  type TutorialStorageLike,
} from './tutorial';

function createMemoryStorage(initial?: Record<string, string>): TutorialStorageLike {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key, value) {
      map.set(key, value);
    },
  };
}

test('shouldAutoOpenTutorial opens only on clean first entry to title home', () => {
  const base = {
    seen: false,
    gameState: 'title' as const,
    menuStep: 'home' as const,
    hasOtherModalOpen: false,
    isRestoringRun: false,
    hasAutostartParam: false,
    loadingActive: false,
    exitingToTitle: false,
  };

  assert.equal(shouldAutoOpenTutorial(base), true);
  assert.equal(shouldAutoOpenTutorial({ ...base, seen: true }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, hasOtherModalOpen: true }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, isRestoringRun: true }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, hasAutostartParam: true }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, loadingActive: true }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, exitingToTitle: true }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, menuStep: 'deploy' }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, gameState: 'playing' }), false);
  assert.equal(shouldAutoOpenTutorial({ ...base, gameState: 'paused' }), false);
});

test('tutorial storage helpers read/mark safely and swallow storage errors', () => {
  const mem = createMemoryStorage();
  assert.equal(readTutorialSeen(mem), false);
  assert.equal(markTutorialSeen(mem), true);
  assert.equal(mem.getItem(TUTORIAL_SEEN_STORAGE_KEY), '1');
  assert.equal(readTutorialSeen(mem), true);

  const throwingStorage: TutorialStorageLike = {
    getItem() {
      throw new Error('Blocked');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  assert.equal(readTutorialSeen(throwingStorage), false);
  assert.equal(markTutorialSeen(throwingStorage), false);
  assert.equal(readTutorialSeen(null), false);
  assert.equal(markTutorialSeen(null), false);
});

test('stepTutorialPageIndex and resolveTutorialSwipeDelta clamp cleanly', () => {
  assert.equal(stepTutorialPageIndex(0, -1), 0);
  assert.equal(stepTutorialPageIndex(0, 1), 1);
  assert.equal(stepTutorialPageIndex(TUTORIAL_PAGE_COUNT - 1, 1), TUTORIAL_PAGE_COUNT - 1);
  assert.equal(stepTutorialPageIndex(4, -2), 2);

  assert.equal(resolveTutorialSwipeDelta(-40), 1);
  assert.equal(resolveTutorialSwipeDelta(40), -1);
  assert.equal(resolveTutorialSwipeDelta(12), 0);
  assert.equal(resolveTutorialSwipeDelta(Number.NaN), 0);

  assert.equal(hasAutostartQueryParam('?autostart=1&mode=standard'), true);
  assert.equal(hasAutostartQueryParam('?hero=ranger'), false);
});

test('tutorial translations contain all pages (<= 11 pages, 2-4 concise lines each) in vi and en', () => {
  assert.ok(TUTORIAL_PAGE_COUNT <= 11);
  for (const lang of ['vi', 'en'] as const) {
    const tut = TRANSLATIONS[lang].tutorialModal;
    assert.ok(TRANSLATIONS[lang].tutorialBtn.length > 0);
    assert.ok(tut.title.length > 0);
    assert.ok(tut.skipBtn.length > 0);
    assert.ok(tut.prevBtn.length > 0);
    assert.ok(tut.nextBtn.length > 0);
    assert.ok(tut.finishBtn.length > 0);
    assert.ok(tut.openHandbookBtn.length > 0);
    for (const pid of TUTORIAL_PAGE_IDS) {
      const page = tut.pages[pid];
      assert.ok(page.title.length > 0, `${lang}.${pid}.title missing`);
      assert.ok(page.tag.length > 0, `${lang}.${pid}.tag missing`);
      assert.ok(
        page.lines.length >= 2 && page.lines.length <= 4,
        `${lang}.${pid} expected 2-4 lines, got ${page.lines.length}`
      );
      for (const line of page.lines) {
        assert.ok(line.trim().length > 0, `${lang}.${pid} has empty line`);
      }
    }
  }
});
