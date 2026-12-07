export type SaveRequestKind = 'auto' | 'pause' | 'exit';

export type SaveIndicatorPhase = 'idle' | 'saving' | 'saved' | 'failed' | 'fading_out';

export interface SaveIndicatorState {
  phase: SaveIndicatorPhase;
  kind: SaveRequestKind;
  phaseStartedAtMs: number;
  fadeOutFrom: 'saving' | 'saved' | 'failed';
}

export interface SaveIndicatorEvent {
  kind: SaveRequestKind;
  success: boolean;
  nowMs: number;
  showAutoIndicator: boolean;
}

export const SAVE_FADE_IN_MS = 150;
export const SAVE_AUTO_MIN_HOLD_MS = 1200;
export const SAVE_PROGRESS_MIN_HOLD_MS = 700;
export const SAVE_SAVED_HOLD_MS = 600;
export const SAVE_FAILED_HOLD_MS = 2000;
export const SAVE_FADE_OUT_MS = 400;

export function createInitialSaveIndicatorState(): SaveIndicatorState {
  return {
    phase: 'idle',
    kind: 'auto',
    phaseStartedAtMs: 0,
    fadeOutFrom: 'saving',
  };
}

export function getSavingMinHoldMs(kind: SaveRequestKind): number {
  return kind === 'auto' ? SAVE_AUTO_MIN_HOLD_MS : SAVE_PROGRESS_MIN_HOLD_MS;
}

export function enqueueSaveIndicator(
  current: SaveIndicatorState,
  event: SaveIndicatorEvent
): SaveIndicatorState {
  const { kind, success, nowMs, showAutoIndicator } = event;

  // Save failures are ALWAYS shown, even when the auto-save corner indicator setting is off.
  if (!success) {
    return {
      phase: 'failed',
      kind,
      phaseStartedAtMs: nowMs,
      fadeOutFrom: 'failed',
    };
  }

  // Respect user toggle for automatic periodic saves.
  if (kind === 'auto' && !showAutoIndicator) {
    return current;
  }

  // Coalesce repeated auto-saves while an auto-save is already on screen so it does not flicker.
  if (
    kind === 'auto' &&
    current.kind === 'auto' &&
    (current.phase === 'saving' || current.phase === 'fading_out')
  ) {
    if (current.phase === 'saving') {
      return current;
    }
    return {
      phase: 'saving',
      kind: 'auto',
      phaseStartedAtMs: nowMs,
      fadeOutFrom: 'saving',
    };
  }

  return {
    phase: 'saving',
    kind,
    phaseStartedAtMs: nowMs,
    fadeOutFrom: 'saving',
  };
}

export function stepSaveIndicator(
  current: SaveIndicatorState,
  nowMs: number
): SaveIndicatorState {
  const elapsed = Math.max(0, nowMs - current.phaseStartedAtMs);

  switch (current.phase) {
    case 'idle':
      return current;

    case 'saving': {
      const minHold = getSavingMinHoldMs(current.kind);
      if (elapsed < minHold) {
        return current;
      }
      if (current.kind === 'auto') {
        return {
          ...current,
          phase: 'fading_out',
          phaseStartedAtMs: nowMs,
          fadeOutFrom: 'saving',
        };
      }
      return {
        ...current,
        phase: 'saved',
        phaseStartedAtMs: nowMs,
        fadeOutFrom: 'saved',
      };
    }

    case 'saved': {
      if (elapsed < SAVE_SAVED_HOLD_MS) {
        return current;
      }
      return {
        ...current,
        phase: 'fading_out',
        phaseStartedAtMs: nowMs,
        fadeOutFrom: 'saved',
      };
    }

    case 'failed': {
      if (elapsed < SAVE_FAILED_HOLD_MS) {
        return current;
      }
      return {
        ...current,
        phase: 'fading_out',
        phaseStartedAtMs: nowMs,
        fadeOutFrom: 'failed',
      };
    }

    case 'fading_out': {
      if (elapsed < SAVE_FADE_OUT_MS) {
        return current;
      }
      return createInitialSaveIndicatorState();
    }
  }
}

export function getNextSaveIndicatorDelayMs(
  current: SaveIndicatorState,
  nowMs: number
): number | null {
  const elapsed = Math.max(0, nowMs - current.phaseStartedAtMs);

  switch (current.phase) {
    case 'idle':
      return null;
    case 'saving':
      return Math.max(0, getSavingMinHoldMs(current.kind) - elapsed);
    case 'saved':
      return Math.max(0, SAVE_SAVED_HOLD_MS - elapsed);
    case 'failed':
      return Math.max(0, SAVE_FAILED_HOLD_MS - elapsed);
    case 'fading_out':
      return Math.max(0, SAVE_FADE_OUT_MS - elapsed);
  }
}
