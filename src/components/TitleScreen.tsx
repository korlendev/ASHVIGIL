import { useEffect, useMemo, useRef, useState } from 'react';
import titleBgUrl from '../assets/images/title_bg_1796302245641.jpg';
import { getArenaPreviewDataUrl } from '../game/arenaPreview';
import { retroAudio } from '../game/audio';
import {
  getArenaBackdropUrl,
  getHeroSanctuaryBackdropUrl,
} from '../game/deployBackdrops';
import { TRANSLATIONS } from '../game/i18n';
import {
  ALL_META_UPGRADE_IDS,
  HEROES,
  MAX_META_RANK,
  computeHeroMaxHp,
  computeHeroStartingDamage,
} from '../game/rules';
import { HERO_SPRITES, WEAPON_SPRITES } from '../game/sprites';
import type {
  DifficultyId,
  GameMode,
  HeroId,
  Language,
  MapId,
  MetaUpgrades,
} from '../game/types';
import { useViewportProfile } from '../game/viewport';
import { AnimatedLogoBanner } from './AnimatedLogoBanner';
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
  bestScore: number;
  gold: number;
  onEnterDeploy: () => void;
  onBackHome: () => void;
  onSelectHero: (heroId: HeroId) => void;
  onSelectMap: (mapId: MapId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onStart: () => void;
  onOpenArmory: () => void;
  onOpenHandbook: () => void;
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
  bestScore,
  gold,
  onEnterDeploy,
  onBackHome,
  onSelectHero,
  onSelectMap,
  onSelectMode,
  onSelectDifficulty,
  onStart,
  onOpenArmory,
  onOpenHandbook,
  onOpenSettings,
}: TitleScreenProps) {
  const t = TRANSLATIONS[language];
  const { isCompact, vw, vh } = useViewportProfile();
  const isTight = isCompact || vh < 650 || vw < 1024;
  const showRuleDescriptions = vw >= 1180 && vh >= 640;

  const [walkFrame, setWalkFrame] = useState(0);
  const heroSwipeStartX = useRef<number | null>(null);
  const mapSwipeStartX = useRef<number | null>(null);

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

  const carouselStepX = isTight ? Math.max(88, Math.round(vw * 0.115)) : 170;
  const heroCardW = isTight ? 168 : 280;
  const heroCardH = isTight ? 148 : 250;
  const mapCardW = isTight ? 164 : 280;
  const mapCardH = isTight ? 118 : 200;

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between overflow-hidden select-none ${
        menuStep === 'deploy' ? 'bg-[#0a0b10] font-chakra' : ''
      }`}
    >
      {/* Static Cinematic Gothic Hall Artwork Backdrop (Title Step) */}
      {menuStep === 'home' && (
        <div
          className="fixed inset-0 -z-10 overflow-hidden bg-[#06070a] pointer-events-none"
          aria-hidden="true"
        >
          <img
            src={titleBgUrl}
            alt=""
            className="w-full h-full object-cover object-center opacity-92 brightness-[0.86] contrast-[1.06]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(6,7,11,0.88) 0%, rgba(6,7,11,0.58) 38%, rgba(6,7,11,0.14) 72%, rgba(6,7,11,0.52) 100%), linear-gradient(180deg, rgba(6,7,11,0.55) 0%, rgba(6,7,11,0.08) 45%, rgba(6,7,11,0.68) 100%)',
            }}
          />
        </div>
      )}

      {menuStep === 'home' ? (
        /* =========================================================================
           STEP 1: CINEMATIC LEFT-COLUMN TITLE SCREEN
           ========================================================================= */
        <div
          key="step-home"
          className={`screen-step-enter relative w-full h-full flex flex-col justify-between ${
            isCompact ? 'px-5 py-3.5' : 'px-6 sm:px-11 py-5 sm:py-8'
          }`}
        >
          {/* Top Row: Clean Top-Left Logo & Top-Right Gold/Record Badges */}
          <div className="flex items-start justify-between gap-4">
            <AnimatedLogoBanner subtitle={t.titleSubtitle} compact={isCompact} align="left" />

            <div className="flex items-center gap-2 shrink-0">
              <div
                className={`ornate-frame font-mono-num flex items-center gap-1.5 ${
                  isCompact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
                }`}
              >
                <PixelSprite name="coin" scale={isCompact ? 1 : 2} />
                <span className="text-[#94a3b8] uppercase">{t.goldLabel}</span>
                <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
              </div>
              <div
                className={`ornate-frame font-mono-num flex items-center gap-1.5 ${
                  isCompact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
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
              isCompact ? 'w-[248px] gap-1.5' : 'w-[300px] sm:w-[348px] gap-2.5'
            }`}
          >
            <button
              type="button"
              data-testid="menu-open-deploy"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onEnterDeploy();
              }}
              className={`btn-forge-start glass-hover w-full font-pixel tracking-wider cursor-pointer flex items-center justify-between whitespace-nowrap ${
                isCompact ? 'h-11 px-4 text-sm' : 'h-[58px] sm:h-[64px] px-5 text-lg sm:text-xl'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <span aria-hidden="true">▶</span>
                <span>{t.startRun}</span>
              </span>
              <kbd className="font-mono-num text-[10px] bg-black/20 px-1.5 py-0.5 text-[#140e06] border border-black/45">
                ENTER
              </kbd>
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
                isCompact ? 'h-8 px-3.5 text-[11px]' : 'h-11 sm:h-12 px-4 text-xs sm:text-sm'
              }`}
            >
              <span>{t.armoryBtn}</span>
              <span className="font-mono-num text-[11px] text-[#ffcb57] font-semibold">
                {totalMetaRanks}/{maxMetaRanks}
              </span>
            </button>

            <button
              type="button"
              data-testid="menu-handbook-btn"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onOpenHandbook();
              }}
              className={`btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center whitespace-nowrap ${
                isCompact ? 'h-8 px-3.5 text-[11px]' : 'h-11 sm:h-12 px-4 text-xs sm:text-sm'
              }`}
            >
              <span>{t.handbookBtn}</span>
            </button>

            <button
              type="button"
              data-testid="menu-settings-btn"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onOpenSettings();
              }}
              className={`btn-iron-nav glass-hover w-full font-pixel cursor-pointer flex items-center whitespace-nowrap ${
                isCompact ? 'h-8 px-3.5 text-[11px]' : 'h-11 sm:h-12 px-4 text-xs sm:text-sm'
              }`}
            >
              <span>{t.settings}</span>
            </button>
          </nav>

          {/* Bottom-Right Version Tag */}
          <div className="flex items-end justify-end">
            <span
              data-testid="version-tag"
              className={`font-mono-num text-[#94a3b8] tracking-wide ${
                isCompact ? 'text-[10px]' : 'text-xs'
              }`}
            >
              {t.versionTag}
            </span>
          </div>
        </div>
      ) : (
        /* =========================================================================
           STEP 2: PIXEL SWARM PREPARE SCREEN (CHARACTER & IN-GAME ARENA CAROUSELS)
           ========================================================================= */
        <div
          key="step-deploy"
          className={`screen-step-enter font-chakra relative w-full h-full mx-auto flex flex-col text-white overflow-hidden box-border ${
            isTight ? 'px-3 py-1.5 gap-1.5' : 'max-w-[1400px] px-6 py-4 gap-4'
          }`}
          style={{
            background:
              'radial-gradient(circle at 25% 32%, rgba(44, 34, 24, 0.32) 0%, transparent 52%), radial-gradient(circle at 75% 32%, rgba(28, 36, 52, 0.34) 0%, transparent 52%), #08090e',
          }}
        >
          {/* Top Header: Back · Title · Gold */}
          <header
            className={`flex items-center justify-between gap-3 shrink-0 ${
              isTight ? 'h-[32px]' : 'h-[44px]'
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
              className={`deploy-btn-sm btn-iron-nav font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                isTight ? 'h-[30px] px-2.5 text-[11px]' : 'h-[44px] px-[18px] text-[15px]'
              }`}
            >
              <span aria-hidden="true">&lt;</span>
              <span>{t.backLabel}</span>
            </button>

            <h1
              className={`m-0 font-bold tracking-wider text-[#fff7e6] hud-text-stroke text-center truncate ${
                isTight ? 'text-[16px]' : 'text-[28px]'
              }`}
            >
              {t.prepareTitle}
            </h1>

            <div
              className={`ornate-frame flex items-center gap-1.5 text-[#ffd35a] font-bold shrink-0 ${
                isTight ? 'px-2 py-0.5 text-[12px]' : 'px-3 py-1 text-[17px]'
              }`}
            >
              <PixelSprite name="coin" scale={isTight ? 1 : 2} />
              <span>
                {t.goldLabel} {gold.toLocaleString()}
              </span>
            </div>
          </header>

          {/* Center Dual Equal Panels: 1 · Hero Carousel & 2 · In-Game Arena Carousel */}
          <div
            className={`grid grid-cols-2 flex-1 min-h-0 ${
              isTight ? 'gap-2.5' : 'gap-6'
            }`}
          >
            {/* LEFT PANEL: 1 · CHỌN NHÂN VẬT */}
            <section
              aria-label={t.sectionHero}
              className="forge-panel-shell rivets relative flex flex-col justify-between min-h-0 overflow-hidden"
            >
              {/* Rich Pixel Sanctuary Backdrop matching selected hero */}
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
                  paddingTop: isTight ? 6 : 14,
                }}
              >
                <h2
                  className={`m-0 font-bold tracking-wide text-[#ffd35a] hud-text-stroke ${
                    isTight ? 'text-[11px]' : 'text-[16px]'
                  }`}
                >
                  {t.sectionHero}
                </h2>
                <div className="flex items-center gap-1">
                  {HERO_IDS.map((id, idx) => (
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
                  ))}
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
                {/* Soft subtle radial spotlight & floating sanctuary ember motes */}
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
                  style={{ left: isTight ? 8 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="hero-prev-btn"
                    aria-label="Previous hero"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleHero(-1)}
                    className={`deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold cursor-pointer flex items-center justify-center ${
                      isTight ? 'w-[30px] h-[46px] text-[16px]' : 'w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    &lt;
                  </button>
                </div>

                {/* 5 Cyclic Hero Cards (fixed React keys for silky wrap-safe transitions) */}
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
                            scale={isTight ? 6 : 10}
                            frame={active ? walkFrame : 0}
                            alt={t.heroes[id].name}
                          />
                          {active && (
                            <span className="ml-1.5 mb-1 drop-shadow-[0_3px_0_#070907]">
                              <PixelSprite
                                name={WEAPON_SPRITES[heroDef.startingWeapon]}
                                scale={isTight ? 3 : 4}
                              />
                            </span>
                          )}
                        </span>
                        {/* Square pixel pedestal platform */}
                        <span
                          className={`mt-1 block border-2 ${
                            isTight ? 'w-16 h-2.5' : 'w-28 h-3.5'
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
                  style={{ right: isTight ? 8 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="hero-next-btn"
                    aria-label="Next hero"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleHero(1)}
                    className={`deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold cursor-pointer flex items-center justify-center ${
                      isTight ? 'w-[30px] h-[46px] text-[16px]' : 'w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    &gt;
                  </button>
                </div>
              </div>

              {/* Hero Bottom Info Box (#0d0f16, 2px #353a4c) */}
              <div
                className={`relative z-10 bg-[#0d0f16]/95 border-2 border-[#353a4c] box-border flex items-center justify-between gap-2 shrink-0 ${
                  isTight ? 'mx-2 mb-2 px-2.5 py-1.5 h-[46px]' : 'mx-4 mb-4 px-[18px] py-[14px] h-[84px]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-bold text-white truncate ${
                        isTight ? 'text-[11.5px]' : 'text-[20px]'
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
                      isTight ? 'text-[9.5px]' : 'text-[14px]'
                    }`}
                  >
                    {focusedHeroText.weaponLine}
                  </div>
                </div>

                <div
                  className={`flex items-center shrink-0 ${
                    isTight ? 'gap-2 text-[10px]' : 'gap-5 text-[15px]'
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
            </section>

            {/* RIGHT PANEL: 2 · CHỌN ĐẤU TRƯỜNG */}
            <section
              aria-label={t.sectionArena}
              className="forge-panel-shell rivets relative flex flex-col justify-between min-h-0 overflow-hidden"
            >
              {/* Atmospheric Pixel Biome Backdrop matching selected arena */}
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
                  paddingTop: isTight ? 6 : 14,
                }}
              >
                <h2
                  className={`m-0 font-bold tracking-wide text-[#ffd35a] hud-text-stroke ${
                    isTight ? 'text-[11px]' : 'text-[16px]'
                  }`}
                >
                  {t.sectionArena}
                </h2>
                <div className="flex items-center gap-1">
                  {MAP_IDS.map((mapId, idx) => (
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
                  ))}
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
                  style={{ left: isTight ? 8 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="map-prev-btn"
                    aria-label="Previous arena"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleMap(-1)}
                    className={`deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold cursor-pointer flex items-center justify-center ${
                      isTight ? 'w-[30px] h-[46px] text-[16px]' : 'w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    &lt;
                  </button>
                </div>

                {/* 5 Cyclic Arena Map Cards displaying authentic in-game arena canvas scenes */}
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
                  style={{ right: isTight ? 8 : 14 }}
                >
                  <button
                    type="button"
                    data-testid="map-next-btn"
                    aria-label="Next arena"
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => cycleMap(1)}
                    className={`deploy-btn-sm bg-[#0a0c12]/80 text-[#ffd35a] border-2 border-[#4a5064] font-bold cursor-pointer flex items-center justify-center ${
                      isTight ? 'w-[30px] h-[46px] text-[16px]' : 'w-[48px] h-[72px] text-[24px]'
                    }`}
                  >
                    &gt;
                  </button>
                </div>
              </div>

              {/* Arena Bottom Info Box (#0d0f16, 2px #353a4c) */}
              <div
                className={`relative z-10 bg-[#0d0f16]/95 border-2 border-[#353a4c] box-border flex items-center justify-between gap-2 shrink-0 ${
                  isTight ? 'mx-2 mb-2 px-2.5 py-1.5 h-[46px]' : 'mx-4 mb-4 px-[18px] py-[14px] h-[84px]'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`font-bold text-white truncate ${
                      isTight ? 'text-[11.5px]' : 'text-[20px]'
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
          <div className="flex items-center justify-between gap-3 shrink-0">
            <div className={`flex flex-col min-w-0 flex-1 ${isTight ? 'gap-1.5' : 'gap-3'}`}>
              {/* Mode Row */}
              <div className={`flex items-center ${isTight ? 'gap-1.5' : 'gap-2.5'}`}>
                <span
                  className={`font-bold text-[#9aa1b5] uppercase shrink-0 ${
                    isTight ? 'w-[54px] text-[10px]' : 'w-[80px] text-[14px]'
                  }`}
                >
                  {t.modeLabel}
                </span>
                <div
                  className={`flex items-center shrink-0 ${isTight ? 'gap-1.5' : 'gap-2.5'}`}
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
                          background: active ? '#ffd35a' : '#171a24',
                          color: active ? '#1a1204' : '#ffffff',
                        }}
                        className={`deploy-btn-sm border-2 border-[#4a5064] font-bold cursor-pointer whitespace-nowrap flex items-center justify-center ${
                          isTight ? 'w-[106px] h-[28px] text-[11px]' : 'w-[130px] h-[44px] text-[15px]'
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
                    isTight ? 'w-[54px] text-[10px]' : 'w-[80px] text-[14px]'
                  }`}
                >
                  {t.difficultyLabel}
                </span>
                <div
                  className={`flex items-center shrink-0 ${isTight ? 'gap-1.5' : 'gap-2.5'}`}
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
                          background: active ? '#ffd35a' : '#171a24',
                          color: active ? '#1a1204' : '#ffffff',
                        }}
                        className={`deploy-btn-sm border-2 border-[#4a5064] font-bold cursor-pointer whitespace-nowrap flex items-center justify-center ${
                          isTight ? 'w-[106px] h-[28px] text-[10.5px]' : 'w-[130px] h-[44px] text-[15px]'
                        }`}
                      >
                        <span className="flex items-center justify-center gap-0.5">
                          {Array.from({ length: skullCount }).map((_, skIdx) => (
                            <svg
                              key={skIdx}
                              width={isTight ? 10 : 14}
                              height={isTight ? 10 : 14}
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
                          <span className="ml-1">{diffInfo.name}</span>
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
              className={`deploy-cta-pulse font-bold tracking-wide cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap ${
                isTight ? 'w-[172px] h-[54px] text-[18px]' : 'w-[320px] h-[84px] text-[28px]'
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
