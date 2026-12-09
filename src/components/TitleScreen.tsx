import { useEffect, useMemo, useRef, useState } from 'react';
import { getArenaPreviewDataUrl } from '../game/arenaPreview';
import { retroAudio } from '../game/audio';
import {
  getArenaBackdropUrl,
  getHeroSanctuaryBackdropUrl,
} from '../game/deployBackdrops';
import {
  HERO_SKILL_IDS,
  HERO_SKILL_SLOTS,
} from '../game/heroSkills';
import { TRANSLATIONS } from '../game/i18n';
import {
  ALL_META_UPGRADE_IDS,
  ALL_UNLOCK_IDS,
  HEROES,
  MAX_META_RANK,
  computeHeroMaxHp,
  computeHeroStartingDamage,
} from '../game/rules';
import {
  formatContinueCompactLabel,
  formatContinueDetail,
  type RunSaveSummary,
} from '../game/runSave';
import {
  MENU_PLACEHOLDER_SVG_URI,
  ensureImageDecoded,
  getUniqueMenuSlides,
  prewarmSceneArt,
} from '../game/sceneArt';
import { HERO_SPRITES, WEAPON_SPRITES } from '../game/sprites';
import type {
  DifficultyId,
  GameMode,
  HeroId,
  HeroSkillSlot,
  Language,
  MapId,
  MetaUnlocks,
  MetaUpgrades,
} from '../game/types';
import { computeSafeEdgeCss, useViewportProfile } from '../game/viewport';
import { AnimatedLogoBanner } from './AnimatedLogoBanner';
import { SkillPixelIcon } from './HeroSkillBar';
import { PixelSprite } from './PixelSprite';

export type TitleMenuStep = 'home' | 'deploy';

interface TitleScreenProps {
  language: Language;
  menuStep: TitleMenuStep;
  selectedHero: HeroId;
  selectedMap: MapId;
  selectedMode: GameMode;
  selectedDifficulty: DifficultyId;
  metaUpgrades: MetaUpgrades;
  unlocks: MetaUnlocks;
  bestScore: number;
  gold: number;
  continueSummary?: RunSaveSummary | null;
  onContinue?: () => void;
  onEnterDeploy: () => void;
  onBackHome: () => void;
  onSelectHero: (heroId: HeroId) => void;
  onSelectMap: (mapId: MapId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onStart: () => void;
  onOpenArmory: () => void;
  onOpenUnlocks: () => void;
  onOpenHandbook: () => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
}

const HERO_IDS: HeroId[] = ['ranger', 'pyro', 'volt', 'reaper', 'paladin'];
const MAP_IDS: MapId[] = ['courtyard', 'cathedral', 'caverns', 'foundry', 'tundra'];

const ROLE_COLORS: Record<HeroId, string> = {
  ranger: '#86efac',
  pyro: '#fdba74',
  volt: '#7dd3fc',
  reaper: '#fda4af',
  paladin: '#fde047',
};

const DIFFICULTY_SKULL_COUNTS: Record<DifficultyId, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

const CAROUSEL_SCALES = [1, 0.62, 0.42] as const;
const CAROUSEL_OPACITIES = [1, 0.55, 0.2] as const;

const MENU_AMBIENT_MOTES = [
  { right: '11%', bottom: '18%', size: 3, color: '#fde047', delay: '0s', duration: '5.1s' },
  { right: '18%', bottom: '28%', size: 2, color: '#a3e635', delay: '1.2s', duration: '4.6s' },
  { right: '26%', bottom: '14%', size: 3, color: '#fbbf24', delay: '2.1s', duration: '5.8s' },
  { right: '32%', bottom: '36%', size: 2, color: '#7dd3fc', delay: '0.6s', duration: '4.9s' },
  { right: '8%', bottom: '42%', size: 2, color: '#f97316', delay: '1.8s', duration: '5.4s' },
  { right: '22%', bottom: '48%', size: 3, color: '#fef08a', delay: '2.9s', duration: '6.1s' },
  { right: '15%', bottom: '62%', size: 2, color: '#86efac', delay: '0.9s', duration: '4.7s' },
  { right: '36%', bottom: '22%', size: 2, color: '#fde68a', delay: '3.4s', duration: '5.5s' },
] as const;

function getCyclicOffset(index: number, activeIndex: number, length: number): number {
  return ((index - activeIndex + length + 2) % length) - 2;
}

export function TitleScreen({
  language,
  menuStep,
  selectedHero,
  selectedMap,
  selectedMode,
  selectedDifficulty,
  metaUpgrades,
  unlocks,
  bestScore,
  gold,
  continueSummary = null,
  onContinue,
  onEnterDeploy,
  onBackHome,
  onSelectHero,
  onSelectMap,
  onSelectMode,
  onSelectDifficulty,
  onStart,
  onOpenArmory,
  onOpenUnlocks,
  onOpenHandbook,
  onOpenTutorial,
  onOpenSettings,
}: TitleScreenProps) {
  const t = TRANSLATIONS[language];
  const { isCompact, vw, vh, layout } = useViewportProfile();
  const isTight = isCompact || vh < 650 || vw < 1024;
  const showRuleDescriptions = vw >= 1180 && vh >= 640;

  const menuSlides = useMemo(() => getUniqueMenuSlides(), []);
  const [displaySlideIdx, setDisplaySlideIdx] = useState(0);
  const [incomingSlideIdx, setIncomingSlideIdx] = useState<number | null>(null);
  const [walkFrame, setWalkFrame] = useState(0);
  const [previewSkill, setPreviewSkill] = useState<HeroSkillSlot | 'combo'>('skill1');
  const heroSwipeStartX = useRef<number | null>(null);
  const mapSwipeStartX = useRef<number | null>(null);

  useEffect(() => {
    prewarmSceneArt(selectedMap);
  }, [selectedMap]);

  // Smoothly crossfade across distinct AI pixel-art backdrops after decoding the incoming image
  useEffect(() => {
    if (menuStep !== 'home' || menuSlides.length <= 1) return;
    let cancelled = false;
    let swapTimer = 0;

    const cycleTimer = window.setInterval(() => {
      const nextIdx = (displaySlideIdx + 1) % menuSlides.length;
      const nextUrl = menuSlides[nextIdx].src;
      void ensureImageDecoded(nextUrl).then(() => {
        if (cancelled) return;
        setIncomingSlideIdx(nextIdx);
        swapTimer = window.setTimeout(() => {
          if (cancelled) return;
          setDisplaySlideIdx(nextIdx);
          setIncomingSlideIdx(null);
        }, 950);
      });
    }, 5200);

    return () => {
      cancelled = true;
      window.clearInterval(cycleTimer);
      window.clearTimeout(swapTimer);
    };
  }, [displaySlideIdx, menuSlides, menuStep]);

  useEffect(() => {
    if (menuStep !== 'deploy') return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) * 0.001);
      lastTime = now;
      acc += dt;
      if (acc >= 0.28) {
        acc -= 0.28;
        setWalkFrame((prev) => (prev === 0 ? 1 : 0));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [menuStep]);

  const arenaPreviews = useMemo(() => {
    return {
      courtyard: getArenaPreviewDataUrl('courtyard'),
      cathedral: getArenaPreviewDataUrl('cathedral'),
      caverns: getArenaPreviewDataUrl('caverns'),
      foundry: getArenaPreviewDataUrl('foundry'),
      tundra: getArenaPreviewDataUrl('tundra'),
    } as Record<MapId, string>;
  }, []);

  const heroSanctuaries = useMemo(() => {
    return {
      ranger: getHeroSanctuaryBackdropUrl('ranger'),
      pyro: getHeroSanctuaryBackdropUrl('pyro'),
      volt: getHeroSanctuaryBackdropUrl('volt'),
      reaper: getHeroSanctuaryBackdropUrl('reaper'),
      paladin: getHeroSanctuaryBackdropUrl('paladin'),
    } as Record<HeroId, string>;
  }, []);

  const arenaBackdrops = useMemo(() => {
    return {
      courtyard: getArenaBackdropUrl('courtyard'),
      cathedral: getArenaBackdropUrl('cathedral'),
      caverns: getArenaBackdropUrl('caverns'),
      foundry: getArenaBackdropUrl('foundry'),
      tundra: getArenaBackdropUrl('tundra'),
    } as Record<MapId, string>;
  }, []);

  const totalMetaRanks = ALL_META_UPGRADE_IDS.reduce((acc, id) => acc + (metaUpgrades[id] || 0), 0);
  const maxMetaRanks = MAX_META_RANK * ALL_META_UPGRADE_IDS.length;
  const unlockedCount = ALL_UNLOCK_IDS.filter((id) => unlocks[id]).length;

  const getMapBonusLabel = (mapId: MapId) => {
    switch (mapId) {
      case 'cathedral':
        return language === 'vi' ? '+20% Vàng' : '+20% Gold';
      case 'caverns':
        return language === 'vi' ? '+30% Vàng' : '+30% Gold';
      case 'foundry':
        return language === 'vi' ? '+40% Vàng' : '+40% Gold';
      case 'tundra':
        return language === 'vi' ? '+50% Vàng' : '+50% Gold';
      default:
        return language === 'vi' ? 'Tiêu chuẩn' : 'Standard';
    }
  };

  const activeHeroIdx = HERO_IDS.indexOf(selectedHero);
  const activeMapIdx = MAP_IDS.indexOf(selectedMap);

  const [heroNav, setHeroNav] = useState({ cur: activeHeroIdx, prev: activeHeroIdx });
  if (heroNav.cur !== activeHeroIdx) {
    setHeroNav({ cur: activeHeroIdx, prev: heroNav.cur });
  }

  const [mapNav, setMapNav] = useState({ cur: activeMapIdx, prev: activeMapIdx });
  if (mapNav.cur !== activeMapIdx) {
    setMapNav({ cur: activeMapIdx, prev: mapNav.cur });
  }

  const cycleHero = (delta: number) => {
    retroAudio.playUiClick();
    const nextIdx = (activeHeroIdx + delta + HERO_IDS.length) % HERO_IDS.length;
    onSelectHero(HERO_IDS[nextIdx]);
  };

  const cycleMap = (delta: number) => {
    retroAudio.playUiClick();
    const nextIdx = (activeMapIdx + delta + MAP_IDS.length) % MAP_IDS.length;
    onSelectMap(MAP_IDS[nextIdx]);
  };

  const focusedHeroDef = HEROES[selectedHero];
  const focusedHeroText = t.heroes[selectedHero];
  const focusedHeroHp = computeHeroMaxHp(selectedHero, metaUpgrades);
  const focusedHeroDmg = computeHeroStartingDamage(selectedHero, metaUpgrades);
  const focusedHeroCrit = Math.round(
    (focusedHeroDef.critChance + metaUpgrades.crown * 0.03) * 100
  );

  const focusedMapText = t.maps[selectedMap];

  const carouselStepX = layout.deployCarouselStepX;
  const heroCardW = layout.deployCardW;
  const heroCardH = layout.deployHeroCardH;
  const mapCardW = layout.deployCardW;
  const mapCardH = layout.deployMapCardH;

  const baseSlideSrc = menuSlides[displaySlideIdx]?.src || MENU_PLACEHOLDER_SVG_URI;
  const incomingSlideSrc =
    incomingSlideIdx !== null ? menuSlides[incomingSlideIdx]?.src || null : null;
  const activeSlideMeta = menuSlides[incomingSlideIdx ?? displaySlideIdx] ?? menuSlides[0];

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between overflow-hidden select-none ${
        menuStep === 'deploy' ? 'bg-[#0a0b10] font-chakra' : ''
      }`}
    >
      {/* Animated Pixel-Art Citadel Backdrop (Instant Slide 0 + Decoded Crossfade + GPU Motes) */}
      {menuStep === 'home' && (
        <div
          data-testid="menu-backdrop"
          data-slide-id={activeSlideMeta?.id ?? 'sanctum_moon'}
          className="fixed inset-0 -z-10 overflow-hidden bg-[#070a10] pointer-events-none"
          aria-hidden="true"
        >
          <img
            src={baseSlideSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="menu-kenburns absolute inset-0 w-full h-full object-cover object-center opacity-100 brightness-[0.92] contrast-[1.06]"
            style={{ imageRendering: 'pixelated' }}
          />

          {incomingSlideSrc && (
            <img
              key={incomingSlideIdx}
              src={incomingSlideSrc}
              alt=""
              referrerPolicy="no-referrer"
              className="menu-kenburns absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-900 ease-out opacity-100 brightness-[0.92] contrast-[1.06]"
              style={{ imageRendering: 'pixelated' }}
            />
          )}

          {/* Soft dark left contrast scrim so menu stack reads clearly while right scene breathes */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(6,7,11,0.9) 0%, rgba(6,7,11,0.62) 38%, rgba(6,7,11,0.16) 72%, rgba(6,7,11,0.48) 100%), linear-gradient(180deg, rgba(6,7,11,0.52) 0%, rgba(6,7,11,0.06) 44%, rgba(6,7,11,0.66) 100%)',
            }}
          />

          {/* Subtle right-side GPU drifting ambient spores/embers */}
          {MENU_AMBIENT_MOTES.map((mote, idx) => (
            <span
              key={idx}
              className="menu-mote-drift absolute pointer-events-none"
              style={{
                right: mote.right,
                bottom: mote.bottom,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                backgroundColor: mote.color,
                animationDelay: mote.delay,
                animationDuration: mote.duration,
              }}
            />
          ))}
        </div>
      )}

      {menuStep === 'home' ? (
        /* =========================================================================
           STEP 1: CINEMATIC LEFT-COLUMN TITLE SCREEN
           ========================================================================= */
        (() => {
          const hasContinue = Boolean(continueSummary && onContinue);
          const homeNavWidth =
            isCompact && hasContinue ? Math.max(layout.navWidth, 240) : layout.navWidth;
          return (
            <div
              key="step-home"
              className="screen-step-enter relative w-full h-full flex flex-col justify-between box-border"
              style={{
                paddingTop: computeSafeEdgeCss('top', isCompact ? (hasContinue ? 6 : 10) : 20),
                paddingBottom: computeSafeEdgeCss('bottom', isCompact ? (hasContinue ? 6 : 10) : 20),
                paddingLeft: computeSafeEdgeCss('left', isCompact ? 12 : 28),
                paddingRight: computeSafeEdgeCss('right', isCompact ? 10 : 24),
              }}
            >
              {/* Top Row: Clean Top-Left Logo & Top-Right Gold/Record Badges */}
              <div className="flex items-start justify-between gap-3">
                <AnimatedLogoBanner
                  subtitle={t.titleSubtitle}
                  compact={isCompact}
                  align="left"
                  widthPx={layout.logoWidth}
                  heightPx={layout.logoHeight}
                />

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
                  <div
                    className={`ornate-frame font-mono-num flex items-center gap-1.5 ${
                      isCompact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                    }`}
                  >
                    <PixelSprite name="coin" scale={isCompact ? 1 : 2} />
                    <span className="text-[#94a3b8] uppercase">{t.goldLabel}</span>
                    <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
                  </div>
                  <div
                    className={`ornate-frame font-mono-num flex items-center gap-1.5 ${
                      isCompact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                    }`}
                  >
                    <PixelSprite name="trophy" scale={isCompact ? 1 : 2} />
                    <span className="text-[#94a3b8] uppercase">{t.bestScore}</span>
                    <span className="text-[#f8fafc] font-bold">{bestScore.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Left Navigation Stack */}
              <nav
                aria-label="Main menu"
                className={`flex flex-col my-auto ${
                  isCompact ? (hasContinue ? 'gap-1' : 'gap-1.5') : 'gap-2.5'
                }`}
                style={{ width: `${homeNavWidth}px`, maxWidth: '100%' }}
              >
                {hasContinue && continueSummary && onContinue && (
                  <button
                    type="button"
                    data-testid="menu-continue-btn"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onContinue();
                    }}
                    className={`btn-forge-start glass-hover w-full font-pixel tracking-wider cursor-pointer flex items-center justify-between whitespace-nowrap ${
                      isCompact
                        ? 'min-h-[44px] h-11 px-3 text-[11px]'
                        : 'min-h-[64px] py-2 px-5 text-lg sm:text-xl'
                    }`}
                  >
                    {isCompact ? (
                      <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                        <span aria-hidden="true">▶</span>
                        <span className="truncate">
                          {formatContinueCompactLabel(
                            t.continueBtn,
                            continueSummary.level,
                            continueSummary.elapsedSeconds
                          )}
                        </span>
                      </span>
                    ) : (
                      <>
                        <span className="flex flex-col items-start gap-1 min-w-0">
                          <span className="inline-flex items-center gap-2.5 leading-none">
                            <span aria-hidden="true">▶</span>
                            <span>{t.continueBtn}</span>
                          </span>
                          <span className="font-mono-num text-[11px] font-semibold tracking-normal text-[#ffcb57] bg-[#101218]/90 border border-black/60 px-2 py-0.5 leading-tight shadow-[inset_0_1px_0_rgba(255,203,87,0.2)] truncate max-w-full">
                            {formatContinueDetail(
                              t.maps[continueSummary.mapId].name,
                              continueSummary.level,
                              continueSummary.elapsedSeconds
                            )}
                          </span>
                        </span>
                        <kbd className="font-mono-num text-[11px] bg-black/20 px-1.5 py-0.5 text-[#140e06] border border-black/45 shrink-0">
                          ENTER
                        </kbd>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  data-testid="menu-open-deploy"
                  onMouseEnter={() => retroAudio.playUiHover()}
                  onClick={() => {
                    retroAudio.playUiClick();
                    onEnterDeploy();
                  }}
                  className={`${
                    hasContinue ? 'btn-iron-nav' : 'btn-forge-start'
                  } glass-hover w-full font-pixel tracking-wider cursor-pointer flex items-center justify-between whitespace-nowrap ${
                    hasContinue
                      ? isCompact
                        ? 'min-h-[44px] h-11 px-3.5 text-xs'
                        : 'h-11 sm:h-12 px-4 text-xs sm:text-sm'
                      : isCompact
                        ? 'min-h-[44px] h-11 px-4 text-sm'
                        : 'h-[58px] sm:h-[64px] px-5 text-lg sm:text-xl'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span aria-hidden="true">▶</span>
                    <span>{t.startRun}</span>
                  </span>
                  {!isCompact && !hasContinue && (
                    <kbd className="font-mono-num text-[11px] bg-black/20 px-1.5 py-0.5 text-[#140e06] border border-black/45">
                      ENTER
                    </kbd>
                  )}
                </button>

            <button
              type="button"
              data-testid="menu-armory-btn"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onOpenArmory();
              }}
              className={`btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center justify-between whitespace-nowrap ${
                isCompact ? 'min-h-[44px] h-11 px-3.5 text-xs' : 'h-11 sm:h-12 px-4 text-xs sm:text-sm'
              }`}
            >
              <span>{t.armoryBtn}</span>
              <span className="font-mono-num text-[11px] text-[#ffcb57] font-semibold">
                {totalMetaRanks}/{maxMetaRanks}
              </span>
            </button>

            {isCompact ? (
              <>
                <div className="grid grid-cols-2 gap-1 w-full">
                  <button
                    type="button"
                    data-testid="menu-handbook-btn"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onOpenHandbook();
                    }}
                    className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center justify-center whitespace-nowrap min-h-[44px] h-11 px-2 text-[11px]"
                  >
                    <span className="truncate">{t.handbookBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="menu-tutorial-btn"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onOpenTutorial();
                    }}
                    className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center justify-center whitespace-nowrap min-h-[44px] h-11 px-2 text-[11px]"
                  >
                    <span className="truncate">{t.tutorialBtn}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1 w-full">
                  <button
                    type="button"
                    data-testid="menu-unlocks-btn"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onOpenUnlocks();
                    }}
                    className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center justify-between whitespace-nowrap min-h-[44px] h-11 px-2.5 text-[11px]"
                  >
                    <span className="truncate">{t.unlocksBtn}</span>
                    <span className="font-mono-num text-[10px] text-[#ffcb57] font-semibold">
                      {unlockedCount}/{ALL_UNLOCK_IDS.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="menu-settings-btn"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onOpenSettings();
                    }}
                    className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center whitespace-nowrap min-h-[44px] h-11 px-2.5 text-[11px]"
                  >
                    <span className="truncate">{t.settings}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="menu-unlocks-btn"
                  onMouseEnter={() => retroAudio.playUiHover()}
                  onClick={() => {
                    retroAudio.playUiClick();
                    onOpenUnlocks();
                  }}
                  className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center justify-between whitespace-nowrap h-11 sm:h-12 px-4 text-xs sm:text-sm"
                >
                  <span>{t.unlocksBtn}</span>
                  <span className="font-mono-num text-[11px] text-[#ffcb57] font-semibold">
                    {unlockedCount}/{ALL_UNLOCK_IDS.length}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    type="button"
                    data-testid="menu-handbook-btn"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onOpenHandbook();
                    }}
                    className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center whitespace-nowrap h-11 sm:h-12 px-3 text-xs sm:text-sm"
                  >
                    <span className="truncate">{t.handbookBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="menu-tutorial-btn"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onOpenTutorial();
                    }}
                    className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center whitespace-nowrap h-11 sm:h-12 px-3 text-xs sm:text-sm"
                  >
                    <span className="truncate">{t.tutorialBtn}</span>
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="menu-settings-btn"
                  onMouseEnter={() => retroAudio.playUiHover()}
                  onClick={() => {
                    retroAudio.playUiClick();
                    onOpenSettings();
                  }}
                  className="btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center whitespace-nowrap h-11 sm:h-12 px-4 text-xs sm:text-sm"
                >
                  <span>{t.settings}</span>
                </button>
              </>
            )}
          </nav>

          {/* Bottom-Left Slide Progress + Bottom-Right Version Tag */}
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-center gap-1" aria-hidden="true">
              {menuSlides.map((s, idx) => {
                const active = idx === (incomingSlideIdx ?? displaySlideIdx);
                return (
                  <span
                    key={s.id}
                    className={`h-1 transition-all duration-300 ${
                      active ? 'w-4 bg-[#ffcb57]' : 'w-1.5 bg-[#475569]/75'
                    }`}
                  />
                );
              })}
            </div>

            <span
              data-testid="version-tag"
              className={`font-mono-num text-[#cbd5e1] hud-text-stroke tracking-wide ${
                isCompact ? 'text-[11px]' : 'text-xs'
              }`}
            >
              {t.versionTag}
            </span>
          </div>
        </div>
          );
        })()
      ) : (
        /* =========================================================================
           STEP 2: PIXEL SWARM PREPARE SCREEN (CHARACTER & IN-GAME ARENA CAROUSELS)
           ========================================================================= */
        <div
          key="step-deploy"
          className={`screen-step-enter font-chakra relative w-full h-full flex flex-col text-white overflow-hidden box-border ${
            isTight ? 'gap-1.5' : 'gap-4'
          }`}
          style={{
            paddingTop: computeSafeEdgeCss('top', isTight ? 8 : 14),
            paddingBottom: computeSafeEdgeCss('bottom', isTight ? 8 : 14),
            paddingLeft: computeSafeEdgeCss('left', isTight ? 10 : 20),
            paddingRight: computeSafeEdgeCss('right', isTight ? 10 : 20),
            background:
              'radial-gradient(circle at 25% 32%, rgba(44, 34, 24, 0.32) 0%, transparent 52%), radial-gradient(circle at 75% 32%, rgba(28, 36, 52, 0.34) 0%, transparent 52%), #08090e',
          }}
        >
          {/* Top Header: Back · Title · Gold */}
          <header
            className={`flex items-center justify-between gap-2 shrink-0 ${
              isTight ? 'min-h-[44px]' : 'h-[44px]'
            }`}
          >
            <button
              type="button"
              data-testid="deploy-back-btn"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onBackHome();
              }}
              className={`deploy-btn-sm btn-iron-nav font-bold cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isTight ? 'min-w-[44px] min-h-[44px] h-[44px] px-3 text-xs' : 'h-[44px] px-[18px] text-[15px]'
              }`}
            >
              <span aria-hidden="true">&lt;</span>
              <span>{t.backLabel}</span>
            </button>

            <h1
              className={`m-0 font-bold tracking-wider text-[#fff7e6] hud-text-stroke text-center truncate ${
                isTight ? 'text-[15px]' : 'text-[28px]'
              }`}
            >
              {t.prepareTitle}
            </h1>

            <div
              className={`ornate-frame flex items-center gap-1.5 text-[#ffd35a] font-bold shrink-0 ${
                isTight ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-[17px]'
              }`}
            >
              <PixelSprite name="coin" scale={isTight ? 1 : 2} />
              <span>
                {t.goldLabel} {gold.toLocaleString()}
              </span>
            </div>
          </header>

          {/* Center Dual Equal Panels: 1 · Hero Carousel & 2 · In-Game Arena Carousel */}
          <div className={`grid grid-cols-2 flex-1 min-h-0 ${isTight ? 'gap-2' : 'gap-6'}`}>
            {/* LEFT PANEL: 1 · CHỌN NHÂN VẬT */}
            <section
              aria-label={t.sectionHero}
              className="forge-panel-shell rivets relative flex flex-col justify-between min-h-0 overflow-hidden"
            >
              <img
                src={heroSanctuaries[selectedHero]}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-85 pointer-events-none transition-opacity duration-300"
                style={{ imageRendering: 'pixelated' }}
              />
              <div
                className="relative flex items-center justify-between shrink-0 z-10 bg-gradient-to-b from-[#0b0d13]/85 to-transparent pb-1"
                style={{
                  paddingLeft: isTight ? 10 : 18,
                  paddingRight: isTight ? 10 : 18,
                  paddingTop: isTight ? 5 : 14,
                }}
              >
                <h2
                  className={`m-0 font-bold tracking-wide text-[#ffd35a] hud-text-stroke truncate ${
                    isTight ? 'text-[11px]' : 'text-[16px]'
                  }`}
                >
                  {t.sectionHero}
                </h2>
                <div className="flex items-center gap-1 shrink-0" aria-hidden={isTight}>
                  {HERO_IDS.map((id, idx) =>
                    isTight ? (
                      <span
                        key={id}
                        className={`h-1.5 ${
                          idx === activeHeroIdx ? 'w-4 bg-[#ffd35a]' : 'w-2 bg-[#4a5168] opacity-80'
                        }`}
                      />
                    ) : (
                      <button
                        key={id}
                        type="button"
                        aria-label={t.heroes[id].name}
                        onClick={() => {
                          retroAudio.playUiClick();
                          onSelectHero(id);
                        }}
                        className={`h-1.5 cursor-pointer transition-opacity ${
                          idx === activeHeroIdx
                            ? 'w-5 bg-[#ffd35a]'
                            : 'w-2 bg-[#4a5168] opacity-80 hover:opacity-100'
                        }`}
                      />
                    )
                  )}
                </div>
              </div>

              {/* Pseudo-3D Hero Carousel Stage */}
              <div
                data-testid="hero-carousel-stage"
                onPointerDown={(e) => {
                  heroSwipeStartX.current = e.clientX;
                }}
                onPointerUp={(e) => {
                  if (heroSwipeStartX.current === null) return;
                  const dx = e.clientX - heroSwipeStartX.current;
                  heroSwipeStartX.current = null;
                  if (Math.abs(dx) > 36) {
                    cycleHero(dx < 0 ? 1 : -1);
                  }
                }}
                role="radiogroup"
                aria-label={t.chooseHeroLabel}
                className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden touch-pan-y z-10"
              >
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 50% 54%, ${focusedHeroDef.accentColor}2e 0%, transparent 56%)`,
                  }}
                  aria-hidden="true"
                />
                <span
                  className="deploy-ember-float absolute left-[24%] top-[28%] w-1 h-1 pointer-events-none"
                  style={{ backgroundColor: focusedHeroDef.accentColor }}
                  aria-hidden="true"
                />
                <span
                  className="deploy-ember-float absolute right-[25%] top-[34%] w-1 h-1 pointer-events-none"
                  style={{ backgroundColor: '#ffd35a', animationDelay: '1.1s' }}
                  aria-hidden="true"
                />

                {/* Flush Left < Arrow */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 z-20"
                  style={{ left: isTight ? 4 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="hero-prev-btn"
                    aria-label="Previous hero"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleHero(-1)}
                    className={`cursor-pointer flex items-center justify-center ${
                      isTight
                        ? 'min-w-[44px] min-h-[44px]'
                        : 'deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    {isTight ? (
                      <span className="deploy-btn-sm bg-[#0a0c12]/85 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[32px] h-[42px] text-[16px] flex items-center justify-center">
                        &lt;
                      </span>
                    ) : (
                      '<'
                    )}
                  </button>
                </div>

                {/* 5 Cyclic Hero Cards */}
                {HERO_IDS.map((id, idx) => {
                  const d = getCyclicOffset(idx, activeHeroIdx, HERO_IDS.length);
                  const prevD = getCyclicOffset(idx, heroNav.prev, HERO_IDS.length);
                  const wrap = Math.abs(d - prevD) > 2;
                  const absD = Math.abs(d);
                  const active = d === 0;
                  const heroDef = HEROES[id];

                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={t.heroes[id].name}
                      data-testid={`deploy-hero-${id}`}
                      onClick={() => {
                        if (!active) {
                          retroAudio.playUiClick();
                          onSelectHero(id);
                        }
                      }}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        width: heroCardW,
                        height: heroCardH,
                        marginLeft: -heroCardW / 2,
                        padding: 0,
                        border: 0,
                        background: 'transparent',
                        zIndex: 10 - absD,
                        opacity: CAROUSEL_OPACITIES[absD],
                        transform: `translate3d(${d * carouselStepX}px, 0, 0) scale(${CAROUSEL_SCALES[absD]})`,
                        transition: wrap
                          ? 'none'
                          : 'transform .42s cubic-bezier(.22,1,.36,1), opacity .42s ease',
                        willChange: 'transform, opacity',
                      }}
                      className="deploy-carousel-item flex items-center justify-center cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`flex flex-col items-center justify-center ${
                          active ? 'deploy-hero-bob' : ''
                        }`}
                      >
                        <span className="relative z-10 flex items-end justify-center">
                          <PixelSprite
                            name={HERO_SPRITES[id]}
                            scale={layout.deployHeroScale}
                            frame={active ? walkFrame : 0}
                            alt={t.heroes[id].name}
                          />
                          {active && (
                            <span className="ml-1.5 mb-1 drop-shadow-[0_3px_0_#070907]">
                              <PixelSprite
                                name={WEAPON_SPRITES[heroDef.startingWeapon]}
                                scale={isTight ? 2 : 4}
                              />
                            </span>
                          )}
                        </span>
                        <span
                          className={`mt-1 block border-2 ${
                            isTight ? 'w-14 h-2' : 'w-28 h-3.5'
                          }`}
                          style={{
                            borderColor: active ? '#ffd35a' : '#353a4c',
                            backgroundColor: active ? `${heroDef.accentColor}38` : '#0d0f16',
                          }}
                        />
                      </span>
                    </button>
                  );
                })}

                {/* Flush Right > Arrow */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 z-20"
                  style={{ right: isTight ? 4 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="hero-next-btn"
                    aria-label="Next hero"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleHero(1)}
                    className={`cursor-pointer flex items-center justify-center ${
                      isTight
                        ? 'min-w-[44px] min-h-[44px]'
                        : 'deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    {isTight ? (
                      <span className="deploy-btn-sm bg-[#0a0c12]/85 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[32px] h-[42px] text-[16px] flex items-center justify-center">
                        &gt;
                      </span>
                    ) : (
                      '>'
                    )}
                  </button>
                </div>
              </div>

              {/* Hero Bottom Info Box */}
              <div
                className={`relative z-10 bg-[#0d0f16]/95 border-2 border-[#353a4c] box-border flex flex-col justify-center shrink-0 ${
                  isTight
                    ? 'mx-1.5 mb-1.5 px-2.5 py-1 gap-1'
                    : 'mx-4 mb-4 px-[18px] py-2.5 gap-1.5 min-h-[104px]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-bold text-white truncate ${
                          isTight ? 'text-[11px]' : 'text-[20px]'
                        }`}
                      >
                        {focusedHeroText.name}
                      </span>
                      {!isTight && (
                        <span
                          className="uppercase font-bold px-1 border border-[#353a4c] bg-[#171a24] shrink-0 text-[10px]"
                          style={{ color: ROLE_COLORS[selectedHero] }}
                        >
                          {focusedHeroText.role}
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-[#ffd35a] font-semibold truncate ${
                        isTight ? 'text-[11px]' : 'text-[14px]'
                      }`}
                    >
                      {focusedHeroText.weaponLine}
                    </div>
                  </div>

                  <div
                    className={`flex items-center shrink-0 ${
                      isTight ? 'gap-1.5 text-[11px]' : 'gap-5 text-[15px]'
                    }`}
                  >
                    <span className="text-[#9aa1b5] whitespace-nowrap">
                      {t.hpLabel} <b className="text-white">{focusedHeroHp}</b>
                    </span>
                    <span className="text-[#9aa1b5] whitespace-nowrap">
                      {isTight ? (language === 'vi' ? 'ST' : 'DMG') : t.dmgLabel}{' '}
                      <b className="text-white">{focusedHeroDmg}</b>
                    </span>
                    <span className="text-[#9aa1b5] whitespace-nowrap">
                      {t.critLabel} <b className="text-[#ffd35a]">{focusedHeroCrit}%</b>
                    </span>
                  </div>
                </div>

                {/* Active Skills & Combo Preview Row */}
                <div
                  data-testid="deploy-hero-skills"
                  className="flex items-center gap-2 border-t border-[#262b3b] pt-1 min-w-0"
                >
                  <div className="flex items-center gap-1 shrink-0">
                    {HERO_SKILL_SLOTS.map((slot) => {
                      const skillId = HERO_SKILL_IDS[selectedHero][slot];
                      const active = previewSkill === slot;
                      const skillMeta = t.heroSkills[skillId];
                      const keyLabel = t.skillsUi.keys[slot];
                      return (
                        <button
                          key={slot}
                          type="button"
                          data-testid={`deploy-skill-${slot}`}
                          aria-pressed={active}
                          aria-label={`[${keyLabel}] ${skillMeta.name}: ${skillMeta.desc}`}
                          title={`[${keyLabel}] ${skillMeta.name} — ${skillMeta.desc}`}
                          onMouseEnter={() => setPreviewSkill(slot)}
                          onFocus={() => setPreviewSkill(slot)}
                          onClick={() => {
                            retroAudio.playUiClick();
                            setPreviewSkill(slot);
                          }}
                          className={`relative w-[28px] h-[28px] p-[3px] border cursor-pointer flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? 'bg-[#221d12] border-[#f2cf7e]'
                              : 'bg-[#141713] border-[#595241] hover:border-[#d99b38]'
                          }`}
                        >
                          <SkillPixelIcon skillId={skillId} />
                          <span className="absolute -top-[1px] -left-[1px] px-[2px] bg-[#080a08]/95 font-mono-num text-[8px] font-bold text-[#f2cf7e] leading-none pointer-events-none">
                            {keyLabel}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      data-testid="deploy-skill-combo"
                      aria-pressed={previewSkill === 'combo'}
                      aria-label={`${t.skillsUi.comboLabel}: ${t.heroCombos[selectedHero]}`}
                      title={`${t.skillsUi.comboLabel} — ${t.heroCombos[selectedHero]}`}
                      onMouseEnter={() => setPreviewSkill('combo')}
                      onFocus={() => setPreviewSkill('combo')}
                      onClick={() => {
                        retroAudio.playUiClick();
                        setPreviewSkill('combo');
                      }}
                      className={`h-[28px] px-1.5 border font-pixel text-[9px] font-bold cursor-pointer flex items-center justify-center shrink-0 transition-colors ${
                        previewSkill === 'combo'
                          ? 'bg-[#2b210e] border-[#f2cf7e] text-[#ffd35a]'
                          : 'bg-[#141713] border-[#595241] text-[#d99b38] hover:border-[#d99b38]'
                      }`}
                    >
                      ★
                    </button>
                  </div>

                  {(() => {
                    const isCombo = previewSkill === 'combo';
                    const activeTitle = isCombo
                      ? t.skillsUi.comboLabel
                      : `[${t.skillsUi.keys[previewSkill]}] ${
                          t.heroSkills[HERO_SKILL_IDS[selectedHero][previewSkill]].name
                        }`;
                    const activeDesc = isCombo
                      ? t.heroCombos[selectedHero]
                      : t.heroSkills[HERO_SKILL_IDS[selectedHero][previewSkill]].desc;
                    return (
                      <div
                        data-testid="deploy-skill-summary"
                        title={`${activeTitle}: ${activeDesc}`}
                        className="min-w-0 flex-1 flex flex-col justify-center text-left leading-tight"
                      >
                        <div
                          className={`font-bold text-[#f2cf7e] truncate ${
                            isTight ? 'text-[10.5px]' : 'text-[12.5px]'
                          }`}
                        >
                          {activeTitle}
                        </div>
                        <div
                          className={`text-[#cbd5e1] truncate ${
                            isTight ? 'text-[10px]' : 'text-[11.5px]'
                          }`}
                        >
                          {activeDesc}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </section>

            {/* RIGHT PANEL: 2 · CHỌN ĐẤU TRƯỜNG */}
            <section
              aria-label={t.sectionArena}
              className="forge-panel-shell rivets relative flex flex-col justify-between min-h-0 overflow-hidden"
            >
              <img
                src={arenaBackdrops[selectedMap]}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-88 pointer-events-none transition-opacity duration-300"
                style={{ imageRendering: 'pixelated' }}
              />
              <div
                className="relative flex items-center justify-between shrink-0 z-10 bg-gradient-to-b from-[#0b0d13]/85 to-transparent pb-1"
                style={{
                  paddingLeft: isTight ? 10 : 18,
                  paddingRight: isTight ? 10 : 18,
                  paddingTop: isTight ? 5 : 14,
                }}
              >
                <h2
                  className={`m-0 font-bold tracking-wide text-[#ffd35a] hud-text-stroke truncate ${
                    isTight ? 'text-[11px]' : 'text-[16px]'
                  }`}
                >
                  {t.sectionArena}
                </h2>
                <div className="flex items-center gap-1 shrink-0" aria-hidden={isTight}>
                  {MAP_IDS.map((mapId, idx) =>
                    isTight ? (
                      <span
                        key={mapId}
                        className={`h-1.5 ${
                          idx === activeMapIdx ? 'w-4 bg-[#ffd35a]' : 'w-2 bg-[#4a5168] opacity-80'
                        }`}
                      />
                    ) : (
                      <button
                        key={mapId}
                        type="button"
                        aria-label={t.maps[mapId].name}
                        onClick={() => {
                          retroAudio.playUiClick();
                          onSelectMap(mapId);
                        }}
                        className={`h-1.5 cursor-pointer transition-opacity ${
                          idx === activeMapIdx
                            ? 'w-5 bg-[#ffd35a]'
                            : 'w-2 bg-[#4a5168] opacity-80 hover:opacity-100'
                        }`}
                      />
                    )
                  )}
                </div>
              </div>

              {/* Pseudo-3D In-Game Arena Scene Carousel Stage */}
              <div
                data-testid="map-carousel-stage"
                onPointerDown={(e) => {
                  mapSwipeStartX.current = e.clientX;
                }}
                onPointerUp={(e) => {
                  if (mapSwipeStartX.current === null) return;
                  const dx = e.clientX - mapSwipeStartX.current;
                  mapSwipeStartX.current = null;
                  if (Math.abs(dx) > 36) {
                    cycleMap(dx < 0 ? 1 : -1);
                  }
                }}
                role="radiogroup"
                aria-label={t.chooseMapLabel}
                className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden touch-pan-y z-10"
              >
                <span
                  className="deploy-ember-float absolute left-[20%] top-[24%] w-1 h-1 pointer-events-none"
                  style={{
                    backgroundColor:
                      selectedMap === 'foundry'
                        ? '#fb923c'
                        : selectedMap === 'tundra'
                          ? '#bae6fd'
                          : selectedMap === 'caverns'
                            ? '#5eead4'
                            : '#ffd35a',
                  }}
                  aria-hidden="true"
                />
                <span
                  className="deploy-ember-float absolute right-[22%] top-[30%] w-1 h-1 pointer-events-none"
                  style={{
                    backgroundColor:
                      selectedMap === 'cathedral' ? '#e879f9' : '#ffd35a',
                    animationDelay: '1.3s',
                  }}
                  aria-hidden="true"
                />

                {/* Flush Left < Arrow */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 z-20"
                  style={{ left: isTight ? 4 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="map-prev-btn"
                    aria-label="Previous arena"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleMap(-1)}
                    className={`cursor-pointer flex items-center justify-center ${
                      isTight
                        ? 'min-w-[44px] min-h-[44px]'
                        : 'deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    {isTight ? (
                      <span className="deploy-btn-sm bg-[#0a0c12]/85 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[32px] h-[42px] text-[16px] flex items-center justify-center">
                        &lt;
                      </span>
                    ) : (
                      '<'
                    )}
                  </button>
                </div>

                {/* 5 Cyclic Arena Map Cards */}
                {MAP_IDS.map((mapId, idx) => {
                  const d = getCyclicOffset(idx, activeMapIdx, MAP_IDS.length);
                  const prevD = getCyclicOffset(idx, mapNav.prev, MAP_IDS.length);
                  const wrap = Math.abs(d - prevD) > 2;
                  const absD = Math.abs(d);
                  const active = d === 0;

                  return (
                    <button
                      key={mapId}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={t.maps[mapId].name}
                      data-testid={`deploy-map-${mapId}`}
                      onClick={() => {
                        if (!active) {
                          retroAudio.playUiClick();
                          onSelectMap(mapId);
                        }
                      }}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        width: mapCardW,
                        height: mapCardH,
                        marginLeft: -mapCardW / 2,
                        padding: 0,
                        border: 0,
                        background: 'transparent',
                        zIndex: 10 - absD,
                        opacity: CAROUSEL_OPACITIES[absD],
                        transform: `translate3d(${d * carouselStepX}px, 0, 0) scale(${CAROUSEL_SCALES[absD]})`,
                        transition: wrap
                          ? 'none'
                          : 'transform .42s cubic-bezier(.22,1,.36,1), opacity .42s ease',
                        willChange: 'transform, opacity',
                      }}
                      className="deploy-carousel-item block cursor-pointer focus:outline-none"
                    >
                      <span
                        className="block w-full h-full box-border overflow-hidden relative"
                        style={{
                          border: `4px solid ${active ? '#ffd35a' : '#353a4c'}`,
                          background: '#0d0f16',
                          boxShadow: active ? '0 0 24px rgba(255, 211, 90, 0.18)' : 'none',
                        }}
                      >
                        <img
                          src={arenaPreviews[mapId]}
                          alt={t.maps[mapId].name}
                          draggable={false}
                          className="w-full h-full object-cover block"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </span>
                    </button>
                  );
                })}

                {/* Flush Right > Arrow */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 z-20"
                  style={{ right: isTight ? 4 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="map-next-btn"
                    aria-label="Next arena"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleMap(1)}
                    className={`cursor-pointer flex items-center justify-center ${
                      isTight
                        ? 'min-w-[44px] min-h-[44px]'
                        : 'deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    {isTight ? (
                      <span className="deploy-btn-sm bg-[#0a0c12]/85 text-[#ffd35a] border-2 border-[#4a5064] font-bold w-[32px] h-[42px] text-[16px] flex items-center justify-center">
                        &gt;
                      </span>
                    ) : (
                      '>'
                    )}
                  </button>
                </div>
              </div>

              {/* Arena Bottom Info Box */}
              <div
                className={`relative z-10 bg-[#0d0f16]/95 border-2 border-[#353a4c] box-border flex items-center justify-between gap-2 shrink-0 ${
                  isTight
                    ? 'mx-1.5 mb-1.5 px-2.5 py-1 min-h-[42px]'
                    : 'mx-4 mb-4 px-[18px] py-[14px] h-[84px]'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`font-bold text-white truncate ${
                      isTight ? 'text-[11px]' : 'text-[20px]'
                    }`}
                  >
                    {focusedMapText.name}
                  </div>
                  {!isTight && (
                    <div className="text-[13px] text-[#9aa1b5] truncate">
                      {focusedMapText.desc}
                    </div>
                  )}
                </div>

                <div
                  className={`text-[#ffd35a] font-bold shrink-0 whitespace-nowrap ${
                    isTight ? 'text-[11px]' : 'text-[16px]'
                  }`}
                >
                  {getMapBonusLabel(selectedMap)}
                </div>
              </div>
            </section>
          </div>

          {/* Bottom Control Row: Mode + Difficulty (left) · VÀO TRẬN CTA (right) */}
          <div className="flex items-center justify-between gap-2 sm:gap-3 shrink-0">
            <div className={`flex flex-col min-w-0 flex-1 ${isTight ? 'gap-1' : 'gap-3'}`}>
              {/* Mode Row */}
              <div className={`flex items-center ${isTight ? 'gap-1.5' : 'gap-2.5'}`}>
                <span
                  className={`font-bold text-[#9aa1b5] uppercase shrink-0 ${
                    isTight ? 'w-[54px] text-[11px]' : 'w-[80px] text-[14px]'
                  }`}
                >
                  {t.modeLabel}
                </span>
                <div
                  className={`flex items-center shrink-0 ${isTight ? 'gap-1' : 'gap-2.5'}`}
                  role="radiogroup"
                  aria-label={t.modeLabel}
                >
                  {(['standard', 'campaign', 'endless'] as const).map((mode) => {
                    const active = selectedMode === mode;
                    const label =
                      mode === 'standard'
                        ? t.modeStandard
                        : mode === 'campaign'
                          ? t.modeCampaign
                          : t.modeEndless;
                    return (
                      <button
                        key={mode}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`mode-${mode}`}
                        onMouseEnter={() => retroAudio.playUiHover()}
                        onClick={() => {
                          retroAudio.playUiClick();
                          onSelectMode(mode);
                        }}
                        style={{
                          width: `${layout.deployRuleBtnW}px`,
                          height: `${isTight ? Math.max(44, layout.deployRuleBtnH) : layout.deployRuleBtnH}px`,
                          background: active ? '#ffd35a' : '#171a24',
                          color: active ? '#1a1204' : '#ffffff',
                        }}
                        className={`deploy-btn-sm border-2 border-[#4a5064] font-bold cursor-pointer whitespace-nowrap flex items-center justify-center ${
                          isTight ? 'text-[11px] px-1' : 'text-[15px]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                {showRuleDescriptions && (
                  <span
                    data-testid="mode-description"
                    className="text-[12.5px] text-[#9aa1b5] min-w-0 flex-1 truncate pl-1"
                  >
                    {t.modeDescriptions[selectedMode]}
                  </span>
                )}
              </div>

              {/* Difficulty Row */}
              <div className={`flex items-center ${isTight ? 'gap-1.5' : 'gap-2.5'}`}>
                <span
                  className={`font-bold text-[#9aa1b5] uppercase shrink-0 ${
                    isTight ? 'w-[54px] text-[11px]' : 'w-[80px] text-[14px]'
                  }`}
                >
                  {t.difficultyLabel}
                </span>
                <div
                  className={`flex items-center shrink-0 ${isTight ? 'gap-1' : 'gap-2.5'}`}
                  role="radiogroup"
                  aria-label={t.difficultyLabel}
                >
                  {(['easy', 'medium', 'hard'] as const).map((diffId) => {
                    const active = selectedDifficulty === diffId;
                    const diffInfo = t.difficulties[diffId];
                    const skullCount = DIFFICULTY_SKULL_COUNTS[diffId];
                    return (
                      <button
                        key={diffId}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`difficulty-${diffId}`}
                        onMouseEnter={() => retroAudio.playUiHover()}
                        onClick={() => {
                          retroAudio.playUiClick();
                          onSelectDifficulty(diffId);
                        }}
                        style={{
                          width: `${layout.deployRuleBtnW}px`,
                          height: `${isTight ? Math.max(44, layout.deployRuleBtnH) : layout.deployRuleBtnH}px`,
                          background: active ? '#ffd35a' : '#171a24',
                          color: active ? '#1a1204' : '#ffffff',
                        }}
                        className={`deploy-btn-sm border-2 border-[#4a5064] font-bold cursor-pointer whitespace-nowrap flex items-center justify-center ${
                          isTight ? 'text-[11px] px-1' : 'text-[15px]'
                        }`}
                      >
                        <span className="flex items-center justify-center gap-0.5">
                          {Array.from({ length: skullCount }).map((_, skIdx) => (
                            <svg
                              key={skIdx}
                              width={isTight ? 9 : 14}
                              height={isTight ? 9 : 14}
                              viewBox="0 0 8 8"
                              shapeRendering="crispEdges"
                              aria-hidden="true"
                              className="shrink-0"
                            >
                              <path
                                fill="currentColor"
                                fillRule="evenodd"
                                d="M1 0h6v1h1v4H6v3H5V7H4v1H3V7H2V5H0V1h1zM1 2v2h2V2zM5 2v2h2V2z"
                              />
                            </svg>
                          ))}
                          <span className="ml-0.5">{diffInfo.name}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {showRuleDescriptions && (
                  <span
                    data-testid="difficulty-description"
                    className="text-[12.5px] text-[#9aa1b5] min-w-0 flex-1 truncate pl-1"
                  >
                    {t.difficulties[selectedDifficulty].desc}
                  </span>
                )}
              </div>
            </div>

            {/* Right: VÀO TRẬN Pulsing Orange Pixel CTA */}
            <button
              type="button"
              data-start="true"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onStart();
              }}
              style={{
                width: `${layout.deployCtaW}px`,
                height: `${layout.deployCtaH}px`,
              }}
              className={`deploy-cta-pulse font-bold tracking-wide cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap ${
                isTight ? 'text-[15px]' : 'text-[28px]'
              }`}
            >
              {t.enterBattleBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
