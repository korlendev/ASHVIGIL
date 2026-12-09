import { useEffect, useMemo, useRef, useState } from 'react';
import { retroAudio } from '../game/audio';
import { TRANSLATIONS } from '../game/i18n';
import { pickNextSessionLoadingTipIndex } from '../game/loadingTips';
import {
  MENU_PLACEHOLDER_SVG_URI,
  ensureImageDecoded,
  getOrderedLoadingSlides,
  prewarmSceneArt,
} from '../game/sceneArt';
import { HERO_SPRITES, MAP_SPRITES } from '../game/sprites';
import type { HeroId, Language, MapId } from '../game/types';
import { computeSafeEdgeCss, useViewportProfile } from '../game/viewport';
import { PixelSprite } from './PixelSprite';

interface LoadingOverlayProps {
  language: Language;
  heroId: HeroId;
  mapId: MapId;
  isResuming?: boolean;
  onStartScene: () => void;
  onComplete: () => void;
}

export function LoadingOverlay({
  language,
  heroId,
  mapId,
  isResuming = false,
  onStartScene,
  onComplete,
}: LoadingOverlayProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const [progress, setProgress] = useState(0);
  const [isRevealing, setIsRevealing] = useState(false);
  const [walkFrame, setWalkFrame] = useState(0);
  const [tipIndex, setTipIndex] = useState<number>(() =>
    pickNextSessionLoadingTipIndex(t.loadingTips.length)
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const sceneStartedRef = useRef(false);
  const completedRef = useRef(false);

  const orderedSlides = useMemo(() => getOrderedLoadingSlides(mapId), [mapId]);

  const beginSmoothReveal = () => {
    if (sceneStartedRef.current) return;
    sceneStartedRef.current = true;
    setProgress(1);
    onStartScene();
    setIsRevealing(true);
    window.setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      onComplete();
    }, 390);
  };

  // Pre-warm and decode all slides immediately; never wait for a file decode before showing Slide 0
  useEffect(() => {
    prewarmSceneArt(mapId);
    for (const slide of orderedSlides) {
      void ensureImageDecoded(slide.src);
    }
  }, [mapId, orderedSlides]);

  useEffect(() => {
    retroAudio.playGateSlam();
    const frameTimer = window.setInterval(() => {
      setWalkFrame((prev) => (prev === 0 ? 1 : 0));
    }, 115);

    const startTime = performance.now();
    const totalMs = 6000;
    let tipStep = 0;
    let rafId = 0;

    const tick = (now: number) => {
      if (sceneStartedRef.current) return;
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / totalMs);
      setProgress(ratio);

      const nextSlideIdx = Math.min(
        orderedSlides.length - 1,
        Math.floor(ratio * orderedSlides.length)
      );
      setSlideIndex((prev) => (prev === nextSlideIdx ? prev : nextSlideIdx));

      const nextTipStep = Math.floor(elapsed / 2000);
      if (nextTipStep > tipStep && ratio < 1 && t.loadingTips.length > 0) {
        tipStep = nextTipStep;
        setTipIndex(pickNextSessionLoadingTipIndex(t.loadingTips.length));
      }

      if (ratio >= 1) {
        beginSmoothReveal();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.clearInterval(frameTimer);
      window.cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderedSlides.length, t.loadingTips.length]);

  const pct = Math.round(progress * 100);
  const mapInfo = t.maps[mapId];
  const rawTip =
    t.loadingTips.length > 0 && tipIndex >= 0
      ? t.loadingTips[tipIndex % t.loadingTips.length]
      : '';
  const tipLabel = language === 'vi' ? 'MẸO' : 'TIP';
  const tipBody = rawTip.replace(/^(MẸO|TIP)\s*:\s*/i, '');

  const heroLeftCss = isCompact
    ? `min(calc(100% - 86px), max(178px, calc(${pct}% - 21px)))`
    : `min(calc(100% - 124px), max(224px, calc(${pct}% - 34px)))`;

  return (
    <div
      data-testid="loading-overlay"
      className={`fixed inset-0 z-50 bg-[#070a10] flex flex-col justify-between overflow-hidden box-border ${
        isRevealing ? 'loading-reveal-exit' : ''
      }`}
      style={{
        paddingTop: computeSafeEdgeCss('top', isCompact ? 10 : 20),
        paddingBottom: computeSafeEdgeCss('bottom', isCompact ? 10 : 18),
        paddingLeft: computeSafeEdgeCss('left', isCompact ? 12 : 28),
        paddingRight: computeSafeEdgeCss('right', isCompact ? 12 : 28),
      }}
      role="status"
      aria-live="polite"
      aria-label={t.loadingForging}
    >
      {/* Full-Bleed Continuous Combat Slideshow — Slide 0 visible immediately on frame 0 */}
      <div className="absolute inset-0 bg-[#070a10] pointer-events-none" aria-hidden="true">
        {orderedSlides.map((slide, idx) => {
          const isCurrent = idx === slideIndex;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-600 ease-out ${
                isCurrent ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <img
                src={slide.src || MENU_PLACEHOLDER_SVG_URI}
                alt={language === 'vi' ? slide.altVi : slide.altEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-[1400ms] ease-out"
                style={{
                  imageRendering: 'pixelated',
                  transform: isCurrent ? 'scale(1.04)' : 'scale(1.0)',
                }}
              />
            </div>
          );
        })}

        {/* Atmospheric top/bottom readability scrim keeping center artwork vivid */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,7,10,0.78) 0%, rgba(6,7,10,0.16) 28%, rgba(6,7,10,0.2) 64%, rgba(6,7,10,0.92) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, transparent 44%, rgba(5,6,9,0.65) 100%)',
          }}
        />
        {/* Extra bottom contrast gradient so unboxed tip & bar remain legible on bright slides */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, transparent 58%, rgba(5,6,9,0.74) 82%, rgba(5,6,9,0.94) 100%)',
          }}
        />
      </div>

      {/* Top Strip: Frameless Arena Header (Left) + Unframed Scene Dots (Right) */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="flex items-start gap-2.5 min-w-0">
          <PixelSprite
            name={MAP_SPRITES[mapId]}
            scale={isCompact ? 1 : 2}
            className="shrink-0 mt-0.5 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]"
          />
          <div className="min-w-0">
            <div
              className={`font-pixel text-[#ffcb57] hud-text-stroke tracking-wide leading-tight truncate ${
                isCompact ? 'text-xs' : 'text-sm sm:text-lg'
              }`}
            >
              {mapInfo.name.toUpperCase()} — {t.loadingNight}
            </div>
            <div
              className={`text-[#cbd5e1] hud-text-stroke truncate mt-0.5 ${
                isCompact ? 'text-[11px]' : 'text-xs sm:text-sm'
              }`}
            >
              {mapInfo.desc}
            </div>
          </div>
        </div>

        {/* Unframed 5 Scene Segment Indicators */}
        <div className="flex items-center gap-1.5 shrink-0 pt-1" aria-hidden="true">
          {orderedSlides.map((slide, idx) => (
            <span
              key={slide.id}
              className={`h-1.5 transition-all duration-300 shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                idx === slideIndex
                  ? 'w-5 bg-[#ffcb57] shadow-[0_0_8px_rgba(255,203,87,0.75)]'
                  : idx < slideIndex
                    ? 'w-2.5 bg-[#86efac]'
                    : 'w-2.5 bg-[#475569]/85'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Docked Area: 3-block vertical flex column + absolute running Hero above filled bar */}
      <div className="relative z-10 w-full">
        {/* Running Hero + Torch gliding along the filled tip of the bar */}
        <div
          data-testid="loading-hero-runner"
          className="absolute pointer-events-none z-20 flex items-end gap-1 transition-[left] duration-150 ease-linear"
          style={{
            bottom: isCompact ? '17px' : '13px',
            left: heroLeftCss,
          }}
        >
          <PixelSprite
            name="torch"
            scale={isCompact ? 1 : 2}
            className="opacity-90 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]"
          />
          <PixelSprite
            name={HERO_SPRITES[heroId]}
            scale={isCompact ? 2 : 3}
            frame={walkFrame}
            className="drop-shadow-[0_3px_0_rgba(0,0,0,0.95)]"
          />
        </div>

        {/* Strictly non-overlapping 3-block flex column: 1. Tip -> 2. Label/% -> 3. Thin Bar */}
        <div className="flex flex-col w-full">
          {/* Block a: Frameless Tip with Left Yellow Bar & Fixed 2-Line Height */}
          <div
            className={`max-w-[60%] min-w-0 flex items-stretch gap-2.5 ${
              isCompact ? 'mb-[14px]' : 'mb-[22px]'
            }`}
          >
            <span
              className="w-[3px] sm:w-1 bg-[#ffcb57] shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex flex-col justify-center">
              <div
                className={`font-pixel text-[#ffcb57] hud-text-stroke tracking-wider leading-none mb-1 ${
                  isCompact ? 'text-[10px]' : 'text-[11px]'
                }`}
              >
                {tipLabel}
              </div>
              <p
                key={tipIndex}
                className={`text-[#f8fafc] font-semibold hud-text-stroke break-words line-clamp-2 modal-panel-enter ${
                  isCompact
                    ? 'text-[13px] leading-[1.35] min-h-[36px]'
                    : 'text-[16px] sm:text-[18px] leading-[1.35] min-h-[49px]'
                }`}
              >
                {tipBody}
              </p>
              {isResuming && (
                <p
                  data-testid="loading-resuming-note"
                  className={`text-[#cbd5e1] hud-text-stroke leading-tight mt-1 ${
                    isCompact ? 'text-[10px]' : 'text-[11px]'
                  }`}
                >
                  {t.loadingSave}
                </p>
              )}
            </div>
          </div>

          {/* Block b: Status Label (Left) & Single Percentage Readout (Right) */}
          <div
            className={`flex items-center justify-between font-mono-num hud-text-stroke mb-[6px] ${
              isCompact ? 'text-[11px]' : 'text-xs'
            }`}
          >
            <span className="font-pixel text-[#f8fafc]">{t.loadingForging}</span>
            <span className="text-[#bfe38a] font-bold">{pct}%</span>
          </div>

          {/* Block c: Thin Full-Width Bottom Progress Bar */}
          <div
            data-testid="loading-xp-bar"
            className={`xp-trough w-full overflow-hidden ${isCompact ? 'h-[14px]' : 'h-[11px]'}`}
          >
            <div
              className="xp-fill relative h-full transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            >
              {pct > 1 && (
                <div className="absolute right-0 inset-y-0 w-1 bg-[#f5ffcf]" aria-hidden="true" />
              )}
            </div>
            <div
              className="absolute inset-0 grid grid-cols-10 pointer-events-none"
              aria-hidden="true"
            >
              {Array.from({ length: 10 }, (_, idx) => (
                <div
                  key={idx}
                  className={idx < 9 ? 'border-r border-black/45 h-full' : 'h-full'}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
