import type { GameState } from './types';

export const TUTORIAL_SEEN_STORAGE_KEY = 'ashvigil_tutorial_seen_v1';

export const TUTORIAL_PAGE_IDS = [
  'goal',
  'controls',
  'pickups',
  'levelup',
  'flame',
  'flameActions',
  'branches',
  'boss',
  'sigils',
  'bonfire',
  'tips',
] as const;

export type TutorialPageId = (typeof TUTORIAL_PAGE_IDS)[number];

export const TUTORIAL_PAGE_COUNT = TUTORIAL_PAGE_IDS.length;

export interface TutorialStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getSafeStorage(storage?: TutorialStorageLike | null): TutorialStorageLike | null {
  if (storage !== undefined) return storage;
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    return null;
  }
  return null;
}

export function readTutorialSeen(storage?: TutorialStorageLike | null): boolean {
  try {
    const store = getSafeStorage(storage);
    if (!store) return false;
    return store.getItem(TUTORIAL_SEEN_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialSeen(storage?: TutorialStorageLike | null): boolean {
  try {
    const store = getSafeStorage(storage);
    if (!store) return false;
    store.setItem(TUTORIAL_SEEN_STORAGE_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

export function hasAutostartQueryParam(search: string): boolean {
  try {
    return new URLSearchParams(search).get('autostart') === '1';
  } catch {
    return false;
  }
}

export interface AutoOpenTutorialParams {
  seen: boolean;
  gameState: GameState;
  menuStep: 'home' | 'deploy';
  hasOtherModalOpen: boolean;
  isRestoringRun: boolean;
  hasAutostartParam: boolean;
  loadingActive: boolean;
  exitingToTitle: boolean;
}

export function shouldAutoOpenTutorial(params: AutoOpenTutorialParams): boolean {
  if (params.seen) return false;
  if (params.gameState !== 'title') return false;
  if (params.menuStep !== 'home') return false;
  if (params.hasOtherModalOpen) return false;
  if (params.isRestoringRun) return false;
  if (params.hasAutostartParam) return false;
  if (params.loadingActive) return false;
  if (params.exitingToTitle) return false;
  return true;
}

export function stepTutorialPageIndex(
  current: number,
  delta: number,
  total: number = TUTORIAL_PAGE_COUNT
): number {
  if (total <= 0) return 0;
  const clamped = Math.max(0, Math.min(total - 1, Math.trunc(current)));
  return Math.max(0, Math.min(total - 1, clamped + Math.trunc(delta)));
}

export function resolveTutorialSwipeDelta(dx: number, threshold: number = 36): -1 | 0 | 1 {
  if (!Number.isFinite(dx)) return 0;
  if (dx <= -threshold) return 1;
  if (dx >= threshold) return -1;
  return 0;
}
