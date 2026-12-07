import { TRANSLATIONS } from '../game/i18n';
import type { SaveIndicatorState } from '../game/saveIndicatorState';
import type { Language } from '../game/types';
import { computeSafeEdgeCss, readSafeAreaInsetsPx, useViewportProfile } from '../game/viewport';
import { PixelSprite } from './PixelSprite';

interface SaveIndicatorProps {
  language: Language;
  state: SaveIndicatorState;
  showTouchControls: boolean;
}

export function SaveIndicator({ language, state, showTouchControls }: SaveIndicatorProps) {
  const viewport = useViewportProfile();

  if (state.phase === 'idle') {
    return null;
  }

  const t = TRANSLATIONS[language];
  const activeMode = state.phase === 'fading_out' ? state.fadeOutFrom : state.phase;
  const isError = activeMode === 'failed';
  const isSpinning = state.phase === 'saving' || (state.phase === 'fading_out' && state.fadeOutFrom === 'saving');

  let text = t.saving;
  if (isError) {
    text = t.saveFailed;
  } else if (activeMode === 'saved') {
    text = t.saved;
  } else if (state.kind === 'exit') {
    text = t.savingProgress;
  }

  // Exact HudBars.bottomReserve() formula so placement tracks the XP bar across all viewports
  const hudScale = Math.max(0.82, Math.min(1.35, Math.min(viewport.vw / 844, viewport.vh / 390)));
  const bottomReservePx = Math.round(34 * hudScale);

  let posStyle: {
    left?: string;
    right?: string;
    top?: string;
    bottom?: string;
  };

  if (showTouchControls) {
    const safeInsets = readSafeAreaInsetsPx();
    const shortSide = Math.min(viewport.vw, viewport.vh);
    const dashB = Math.max(36, Math.min(56, shortSide * 0.12));
    const touchMargin = Math.max(2, Math.min(8, shortSide * 0.015));
    const padBottom = Math.max(6, safeInsets.bottom);
    const dashBottom = viewport.vh - padBottom - bottomReservePx - touchMargin;
    const dashCenterY = dashBottom - dashB * 1.15;
    const dashHitR = dashB * 1.2;
    const gap = shortSide < 380 ? 10 : 12;
    const ultSize = 64;
    const ultDist = dashHitR + ultSize / 2 + gap;
    const ultTop = Math.round(dashCenterY - ultDist - ultSize / 2);

    // hud-compact-stats starts at minimapSize + 6 + safeTop + 8 and is ~28px tall
    const compactStatsBottomPx =
      Math.max(54, Math.round(viewport.layout.minimapSize + 6)) + safeInsets.top + 36;
    const topPx = Math.max(compactStatsBottomPx, ultTop - 24);

    posStyle = {
      right: computeSafeEdgeCss('right', 12),
      top: `${topPx}px`,
    };
  } else {
    posStyle = {
      left: computeSafeEdgeCss('left', 14),
      bottom: `calc(${bottomReservePx + 10}px + var(--safe-bottom, 0px))`,
    };
  }

  const isFadingOut = state.phase === 'fading_out';

  return (
    <div
      data-testid="save-indicator"
      role="status"
      aria-live="polite"
      style={posStyle}
      className={`fixed z-[28] pointer-events-none select-none max-w-[180px] flex items-center gap-1.5 font-pixel text-[10px] sm:text-[11px] hud-text-stroke whitespace-nowrap transition-opacity ${
        showTouchControls ? 'justify-end text-right' : 'justify-start text-left'
      } ${isError ? 'text-[#fca5a5]' : 'text-[#f2cf7e]'} ${
        isFadingOut ? 'opacity-0 duration-[400ms] ease-out' : 'opacity-[0.55] duration-150 ease-out'
      }`}
    >
      <PixelSprite
        name="gear"
        scale={1}
        className={isSpinning ? 'save-gear-spin' : ''}
      />
      <span className="truncate">{text}</span>
    </div>
  );
}
