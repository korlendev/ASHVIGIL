import { useEffect, useRef, useState } from 'react';
import { retroAudio } from '../game/audio';
import { TRANSLATIONS } from '../game/i18n';
import { HERO_SPRITES } from '../game/sprites';
import type { HeroId, Language, MapId } from '../game/types';
import { PixelSprite } from './PixelSprite';

interface LoadingOverlayProps {
  language: Language;
  heroId: HeroId;
  mapId: MapId;
  onStartScene: () => void;
  onComplete: () => void;
}

export function LoadingOverlay({
  language,
  heroId,
  mapId,
  onStartScene,
  onComplete,
}: LoadingOverlayProps) {
  const t = TRANSLATIONS[language];
  const [progress, setProgress] = useState(0);
  const [gateClosed, setGateClosed] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [walkFrame, setWalkFrame] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const sceneStartedRef = useRef(false);
  const completedRef = useRef(false);

  const beginSmoothReveal = () => {
    if (sceneStartedRef.current) return;
    sceneStartedRef.current = true;
    setProgress(1);
    onStartScene();
    setGateClosed(false);
    setIsRevealing(true);
    window.setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      onComplete();
    }, 390);
  };

  useEffect(() => {
    retroAudio.playGateSlam();
    const gateTimer = window.setTimeout(() => setGateClosed(true), 70);
    const frameTimer = window.setInterval(() => {
      setWalkFrame((prev) => (prev === 0 ? 1 : 0));
    }, 115);

    const startTime = performance.now();
    const totalMs = 5000;
    let rafId = 0;

    const tick = (now: number) => {
      if (sceneStartedRef.current) return;
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / totalMs);
      setProgress(ratio);

      const nextTipIdx = Math.floor(elapsed / 1650) % t.loadingTips.length;
      setTipIndex((prev) => (prev === nextTipIdx ? prev : nextTipIdx));

      if (ratio >= 1) {
        beginSmoothReveal();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(gateTimer);
      window.clearInterval(frameTimer);
      window.cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.loadingTips.length]);

  const pct = Math.round(progress * 100);
  const mapInfo = t.maps[mapId];

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#07080b] flex flex-col items-center justify-center p-4 overflow-hidden modal-backdrop-enter ${
        isRevealing ? 'loading-reveal-exit' : ''
      }`}
      role="status"
      aria-live="polite"
      aria-label={t.loadingForging}
    >
      {/* Iron prison gate vertical bars backdrop */}
      <div
        className="absolute inset-0 opacity-65 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent 0px, transparent 26px, #171a21 26px, #282d38 30px, #171a21 38px, transparent 38px, transparent 64px)',
        }}
        aria-hidden="true"
      />
      {/* Warm dungeon torchlight center vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at center, rgba(217,119,6,0.16) 8%, rgba(9,10,13,0.48) 38%, rgba(4,5,7,0.97) 78%)',
        }}
        aria-hidden="true"
      />

      {/* Closing / parting steel shutters */}
      <div
        className="absolute inset-x-0 top-0 bg-[#090a0d] transition-transform duration-300 pointer-events-none"
        style={{
          height: '50%',
          transform: gateClosed ? 'translateY(-100%)' : 'translateY(0%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 bg-[#090a0d] transition-transform duration-300 pointer-events-none"
        style={{
          height: '50%',
          transform: gateClosed ? 'translateY(100%)' : 'translateY(0%)',
        }}
        aria-hidden="true"
      />

      {/* Center Forge Transition Panel */}
      <div className="relative z-10 w-full max-w-lg flex flex-col items-center gap-4 sm:gap-5 modal-panel-enter">
        <div className="ornate-gold rivets w-full px-5 py-3.5 text-center">
          <div className="font-pixel text-base sm:text-xl text-[#ffcb57] tracking-wide">
            {mapInfo.name.toUpperCase()} — {t.loadingNight}
          </div>
          <div className="text-xs text-[#cbd5e1] mt-1">{mapInfo.desc}</div>
        </div>

        {/* Running Hero flanked by burning braziers & lurking darkness */}
        <div className="relative flex flex-col items-center w-full max-w-md pt-2">
          <div className="w-full flex items-end justify-between px-4 relative z-10">
            <PixelSprite name="torch" scale={3} className="opacity-90" />
            <PixelSprite
              name={HERO_SPRITES[heroId]}
              scale={5}
              frame={walkFrame}
              className="drop-shadow-[0_6px_0_rgba(0,0,0,0.9)]"
            />
            <PixelSprite name="torch" scale={3} className="opacity-90" />
          </div>
          <div className="w-full h-4 bg-[#15181f] border-2 border-[#2d3340] overflow-hidden relative -mt-1">
            <div
              className="absolute inset-0 opacity-80"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #333b4a 0px, #333b4a 20px, transparent 20px, transparent 44px)',
                backgroundPositionX: `${-pct * 5.2}px`,
              }}
            />
          </div>
        </div>

        {/* Glowing Forge Progress Bar & Rotating Survival Tips */}
        <div className="w-full max-w-md flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-pixel text-[#f8fafc] hud-text-stroke">
            <span>{t.loadingForging}</span>
            <span className="font-mono-num text-[#ffcb57]">{pct}%</span>
          </div>
          <div className="h-5 w-full bg-[#0d0f13] border-2 border-[#475569] p-0.5 shadow-[0_0_0_2px_#090a0c]">
            <div
              className="relative h-full sprint-flow-bar transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            >
              {pct > 2 && pct < 100 && (
                <span
                  className="absolute right-0 -top-1 -bottom-1 w-1.5 bg-white shadow-[0_0_12px_#fef08a]"
                  aria-hidden="true"
                />
              )}
            </div>
          </div>

          <div className="ornate-frame px-3.5 py-2.5 min-h-[54px] flex items-center justify-center text-center">
            <p
              key={tipIndex}
              className="text-[11px] sm:text-xs text-[#e2e8f0] leading-snug modal-panel-enter"
            >
              {t.loadingTips[tipIndex % t.loadingTips.length]}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isRevealing}
              onClick={() => {
                retroAudio.playUiClick();
                beginSmoothReveal();
              }}
              className="btn-iron-nav glass-hover px-3 py-1 font-pixel text-[10px] sm:text-[11px] text-[#cbd5e1] cursor-pointer"
            >
              {t.loadingSkip}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
