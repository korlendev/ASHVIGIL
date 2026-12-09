let sessionDeck: number[] = [];
let sessionTotal = 0;
let lastShownIndex: number | null = null;

export function createShuffledTipDeck(
  total: number,
  excludeFirstIndex: number | null = null,
  rng: () => number = Math.random
): number[] {
  if (!Number.isFinite(total) || total <= 0) return [];
  const count = Math.floor(total);
  const deck: number[] = [];
  for (let i = 0; i < count; i++) {
    deck.push(i);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const raw = rng();
    const safe = Number.isFinite(raw) ? Math.min(0.999999999, Math.max(0, raw)) : 0;
    const j = Math.floor(safe * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (
    count > 1 &&
    excludeFirstIndex !== null &&
    deck[0] === excludeFirstIndex
  ) {
    const rawSwap = rng();
    const safeSwap = Number.isFinite(rawSwap) ? Math.min(0.999999999, Math.max(0, rawSwap)) : 0;
    const swapIdx = 1 + Math.floor(safeSwap * (count - 1));
    [deck[0], deck[swapIdx]] = [deck[swapIdx], deck[0]];
  }
  return deck;
}

export function pickNextSessionLoadingTipIndex(
  total: number,
  rng: () => number = Math.random
): number {
  if (!Number.isFinite(total) || total <= 0) return -1;
  const count = Math.floor(total);
  if (count === 1) {
    lastShownIndex = 0;
    return 0;
  }

  if (sessionTotal !== count || sessionDeck.length === 0) {
    sessionDeck = createShuffledTipDeck(count, lastShownIndex, rng);
    sessionTotal = count;
  }

  const next = sessionDeck.shift();
  if (next === undefined) {
    lastShownIndex = 0;
    return 0;
  }
  lastShownIndex = next;
  return next;
}

export function resetLoadingTipSession(): void {
  sessionDeck = [];
  sessionTotal = 0;
  lastShownIndex = null;
}
