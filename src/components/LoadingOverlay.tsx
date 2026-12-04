import { useEffect, useMemo, useRef, useState } from 'react';
import sceneCathedral from '../assets/images/loading_scene_cathedral_1796395567628.jpg';
import sceneCaverns from '../assets/images/loading_scene_caverns_1796395568901.jpg';
import sceneCourtyard from '../assets/images/loading_scene_courtyard_1796395566949.jpg';
import sceneFoundry from '../assets/images/loading_scene_foundry_1796395569055.jpg';
import sceneOverlord from '../assets/images/loading_scene_overlord_1796395570650.jpg';
import { retroAudio } from '../game/audio';
import { TRANSLATIONS } from '../game/i18n';
import { HERO_SPRITES, MAP_SPRITES } from '../game/sprites';
import type { HeroId, Language, MapId } from '../game/types';
import { useViewportProfile } from '../game/viewport';
import { PixelSprite } from './PixelSprite';

interface LoadingOverlayProps {
  language: Language;
  heroId: HeroId;
  mapId: MapId;
  onStartScene: () => void;
  onComplete: () => void;
}

interface SceneSlide {
  id: MapId | 'overlord';
  src: string;
  altEn: string;
  altVi: string;
}

const ALL_SCENE_SLIDES: SceneSlide[] = [
  {
    id: 'courtyard',
    src: sceneCourtyard,
    altEn: 'Moss Courtyard — Ranger firing amber bolts under castle torches',
    altVi: 'Sân Đá Cổ Thành — Xạ Thủ bắn tên trong ánh đuốc cổ thành',
  },
  {
    id: 'cathedral',
    src: sceneCathedral,
    altEn: 'Ruined Cathedral — Sentinel casting frost and flame rings',
    altVi: 'Thánh Đường Đổ Nát — Vệ Binh tung vòng băng hỏa giữa kính màu',
  },
  {
    id: 'caverns',
    src: sceneCaverns,
    altEn: 'Crystal Caverns — Blademaster cleaving golems with lightning',
    altVi: 'Hang Tinh Thể — Kiếm Sĩ Lôi Ảnh chém sét qua bầy quái đá',
  },
  {
    id: 'foundry',
    src: sceneFoundry,
    altEn: 'Molten Foundry — Blood Cleric unleashing crimson soul shards',
    altVi: 'Xưởng Rèn Nham Thạch — Huyết Tu Sĩ phóng mảnh truy hồn',
  },
  {
    id: 'overlord',
    src: sceneOverlord,
    altEn: 'Obsidian Throne — Knight confronting the Shadow Crown Overlord',
    altVi: 'Ngai Bóng Tối — Kỵ Sĩ đối đầu Hắc Vương Cổ Thành',
  },
];

export function LoadingOverlay({
  language,
  heroId,
  mapId,
  onStartScene,
  onComplete,
}: LoadingOverlayProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const [progress, setProgress] = useState(0);
  const [gateClosed, setGateClosed] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [walkFrame, setWalkFrame] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const sceneStartedRef = useRef(false);
  const completedRef = useRef(false);

  const orderedSlides = useMemo(() => {
    const startIdx =
      mapId === 'cathedral'
        ? 1
        : mapId === 'caverns'
          ? 2
          : mapId === 'foundry'
            ? 3
            : mapId === 'tundra'
              ? 4
              : 0;
    return ALL_SCENE_SLIDES.map(
      (_, idx) => ALL_SCENE_SLIDES[(startIdx + idx) % ALL_SCENE_SLIDES.length]
    );
  }, [mapId]);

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
    const totalMs = 6000;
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

      const nextTipIdx = Math.floor(elapsed / 2000) % t.loadingTips.length;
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
  }, [orderedSlides.length, t.loadingTips.length]);

  const pct = Math.round(progress * 100);
  const mapInfo = t.maps[mapId];

  return (
    <div
      data-testid="loading-overlay"
      className={`fixed inset-0 z-50 bg-[#07080b] flex flex-col justify-between overflow-hidden modal-backdrop-enter ${
        isRevealing ? 'loading-reveal-exit' : ''
      } ${isCompact ? 'px-3 py-2.5' : 'px-5 sm:px-8 py-4 sm:py-6'}`}
      role="status"
      aria-live="polite"
      aria-label={t.loadingForging}
    >
      {/* Full-Bleed Continuous 5-Scene Artwork Slideshow */}
      <div className="absolute inset-0 bg-[#07080b] pointer-events-none" aria-hidden="true">
        {orderedSlides.map((slide, idx) => {
          const isCurrent = idx === slideIndex;
          const isFailed = Boolean(failedSlides[idx]);
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                isCurrent ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {isFailed ? (
                <div className="w-full h-full bg-gradient-to-br from-[#17121c] via-[#0c0e14] to-[#1a130b]" />
              ) : (
                <img
                  src={slide.src}
                  alt={language === 'vi' ? slide.altVi : slide.altEn}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedSlides((prev) => ({ ...prev, [idx]: true }))}
                  className="w-full h-full object-cover transition-transform duration-[1400ms] ease-out"
                  style={{
                    transform: isCurrent ? 'scale(1.04)' : 'scale(1.0)',
                  }}
                />
              )}
            </div>
          );
        })}

        {/* Atmospheric top/bottom readability scrim keeping center artwork vivid */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,7,10,0.82) 0%, rgba(6,7,10,0.18) 28%, rgba(6,7,10,0.22) 64%, rgba(6,7,10,0.94) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, transparent 42%, rgba(5,6,9,0.68) 100%)',
          }}
        />
      </div>

      {/* Closing / parting steel shutters */}
      <div
        className="absolute inset-x-0 top-0 bg-[#090a0d] transition-transform duration-300 pointer-events-none z-20"
        style={{
          height: '50%',
          transform: gateClosed ? 'translateY(-100%)' : 'translateY(0%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 bg-[#090a0d] transition-transform duration-300 pointer-events-none z-20"
        style={{
          height: '50%',
          transform: gateClosed ? 'translateY(100%)' : 'translateY(0%)',
        }}
        aria-hidden="true"
      />

      {/* Top Strip: Arena Header + Slide Progress Indicators */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div
          className={`ornate-gold rivets flex items-center gap-2.5 ${
            isCompact ? 'px-3 py-1.5' : 'px-4 py-2.5'
          }`}
        >
          <div
            className={`icon-recess shrink-0 flex items-center justify-center ${
              isCompact ? 'w-7 h-7' : 'w-9 h-9'
            }`}
          >
            <PixelSprite name={MAP_SPRITES[mapId]} scale={isCompact ? 1 : 2} />
          </div>
          <div className="min-w-0">
            <div
              className={`font-pixel text-[#ffcb57] tracking-wide leading-tight ${
                isCompact ? 'text-xs' : 'text-sm sm:text-base'
              }`}
            >
              {mapInfo.name.toUpperCase()} — {t.loadingNight}
            </div>
            <div
              className={`text-[#cbd5e1] truncate ${
                isCompact ? 'text-[9.5px]' : 'text-[11px] sm:text-xs'
              }`}
            >
              {mapInfo.desc}
            </div>
          </div>
        </div>

        {/* 5 Scene Segment Indicators */}
        <div
          className="ornate-frame px-2.5 py-1.5 flex items-center gap-1.5 shrink-0"
          aria-hidden="true"
        >
          {orderedSlides.map((slide, idx) => (
            <span
              key={slide.id}
              className={`h-1.5 transition-all duration-300 ${
                idx === slideIndex
                  ? 'w-5 bg-[#ffcb57] shadow-[0_0_8px_rgba(255,203,87,0.75)]'
                  : idx < slideIndex
                    ? 'w-2.5 bg-[#86efac]'
                    : 'w-2.5 bg-[#334155]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Docked Strip: Tip on Left/Center + Hero Running in Bottom-Right + Full-Width XP Loading Bar */}
      <div className={`relative z-10 w-full flex flex-col ${isCompact ? 'gap-1.5' : 'gap-2.5'}`}>
        <div className="flex items-end justify-between gap-3">
          {/* Left / Main Space: Survival Tip */}
          <div
            className={`ornate-frame flex-1 min-w-0 flex items-center ${
              isCompact ? 'px-3 py-2 min-h-[40px]' : 'px-4 py-3 min-h-[54px]'
            }`}
          >
            <p
              key={tipIndex}
              className={`text-[#f1f5f9] leading-snug modal-panel-enter ${
                isCompact ? 'text-[10.5px]' : 'text-xs sm:text-sm'
              }`}
            >
              {t.loadingTips[tipIndex % t.loadingTips.length]}
            </p>
          </div>

          {/* Bottom-Right Corner: Running Hero Sprite */}
          <div
            data-testid="loading-hero-runner"
            className={`shrink-0 flex flex-col items-center ${
              isCompact ? 'w-[86px]' : 'w-[124px]'
            }`}
          >
            <div className="flex items-end justify-center gap-1.5 px-2 relative z-10">
              <PixelSprite name="torch" scale={isCompact ? 1 : 2} className="opacity-85" />
              <PixelSprite
                name={HERO_SPRITES[heroId]}
                scale={isCompact ? 3 : 4}
                frame={walkFrame}
                className="drop-shadow-[0_4px_0_rgba(0,0,0,0.95)]"
              />
            </div>
            <div className="w-full h-2.5 bg-[#15181f] border border-[#2d3340] overflow-hidden relative -mt-0.5">
              <div
                className="absolute inset-0 opacity-85"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, #3b4456 0px, #3b4456 14px, transparent 14px, transparent 30px)',
                  backgroundPositionX: `${-pct * 7.2}px`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Full-Width Bottom XP-Style Loading Bar */}
        <div className="flex flex-col gap-1">
          <div
            className={`flex items-center justify-between font-mono-num hud-text-stroke px-0.5 ${
              isCompact ? 'text-[9.5px]' : 'text-[11px] sm:text-xs'
            }`}
          >
            <span className="font-pixel text-[#f8fafc]">{t.loadingForging}</span>
            <span className="text-[#bfe38a] font-bold">{pct}%</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2 py-0.5 bg-[#1a1d23] border-2 border-[#d99b26] shadow-[0_0_0_2px_#090a0d] font-pixel text-[10px] sm:text-[11px] text-[#ffcb57] leading-tight shrink-0 font-mono-num">
              {pct}%
            </div>

            <div
              data-testid="loading-xp-bar"
              className={`xp-trough flex-1 overflow-hidden ${isCompact ? 'h-3' : 'h-3.5 sm:h-4'}`}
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
    </div>
  );
}
