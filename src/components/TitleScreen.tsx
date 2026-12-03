import { useEffect, useState } from 'react';
import titleBgUrl from '../assets/images/title_bg_1796302245641.jpg';
import { retroAudio } from '../game/audio';
import { TRANSLATIONS } from '../game/i18n';
import {
  ALL_META_UPGRADE_IDS,
  HEROES,
  MAX_META_RANK,
  computeHeroMaxHp,
  computeHeroStartingDamage,
  computeMoveSpeed,
  createZeroPassives,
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
import { AnimatedLogoBanner } from './AnimatedLogoBanner';
import { PixelSprite } from './PixelSprite';

interface TitleScreenProps {
  language: Language;
  selectedHero: HeroId;
  selectedMap: MapId;
  selectedMode: GameMode;
  selectedDifficulty: DifficultyId;
  metaUpgrades: MetaUpgrades;
  bestScore: number;
  gold: number;
  onSelectHero: (heroId: HeroId) => void;
  onSelectMap: (mapId: MapId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onStart: () => void;
  onOpenArmory: () => void;
  onOpenHandbook: () => void;
  onOpenSettings: () => void;
}

const MAP_ACCENTS: Record<MapId, string> = {
  courtyard: '#56a847',
  cathedral: '#e11d48',
  caverns: '#06b6d4',
  foundry: '#f97316',
  tundra: '#60a5fa',
};

const ROLE_COLORS: Record<HeroId, string> = {
  ranger: '#86efac',
  pyro: '#fdba74',
  volt: '#7dd3fc',
  reaper: '#fda4af',
  paladin: '#fde047',
};

const DIFFICULTY_ACCENTS: Record<DifficultyId, string> = {
  easy: '#6ac060',
  medium: '#ffcb57',
  hard: '#f87171',
};

export function TitleScreen({
  language,
  selectedHero,
  selectedMap,
  selectedMode,
  selectedDifficulty,
  metaUpgrades,
  bestScore,
  gold,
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
  const heroIds: HeroId[] = ['ranger', 'pyro', 'volt', 'reaper', 'paladin'];
  const mapIds: MapId[] = ['courtyard', 'cathedral', 'caverns', 'foundry', 'tundra'];
  const zeroPassives = createZeroPassives();

  const [walkFrame, setWalkFrame] = useState(0);
  const [compactLandscape, setCompactLandscape] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setWalkFrame((prev) => (prev === 0 ? 1 : 0));
    }, 180);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const checkViewport = () => {
      const vh = Math.min(
        window.innerHeight || Number.POSITIVE_INFINITY,
        document.documentElement.clientHeight || Number.POSITIVE_INFINITY
      );
      setCompactLandscape(vh <= 560);
    };
    checkViewport();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkViewport) : null;
    ro?.observe(document.documentElement);
    window.addEventListener('resize', checkViewport);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', checkViewport);
    };
  }, []);

  const activeHero = HEROES[selectedHero];
  const activeHeroText = t.heroes[selectedHero];
  const activeWeaponText = t.weapons[activeHero.startingWeapon];
  const activeHp = computeHeroMaxHp(selectedHero, metaUpgrades);
  const activeDmg = computeHeroStartingDamage(selectedHero, metaUpgrades);
  const activeSpd = computeMoveSpeed(selectedHero, zeroPassives, metaUpgrades.stride);
  const activeCritPct = Math.round((activeHero.critChance + metaUpgrades.crown * 0.03) * 100);
  const totalMetaRanks = ALL_META_UPGRADE_IDS.reduce((acc, id) => acc + (metaUpgrades[id] || 0), 0);
  const maxMetaRanks = MAX_META_RANK * ALL_META_UPGRADE_IDS.length;

  const mapModifierTag =
    selectedMap === 'cathedral'
      ? language === 'vi'
        ? '+20% VÀNG'
        : '+20% GOLD'
      : selectedMap === 'caverns'
        ? language === 'vi'
          ? '+30% VÀNG'
          : '+30% GOLD'
        : selectedMap === 'foundry'
          ? language === 'vi'
            ? '+40% VÀNG'
            : '+40% GOLD'
          : selectedMap === 'tundra'
            ? language === 'vi'
              ? '+50% VÀNG'
              : '+50% GOLD'
            : language === 'vi'
              ? 'TIÊU CHUẨN'
              : 'STANDARD';

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between pointer-events-none ${
        compactLandscape ? 'px-2.5 pt-1 pb-1' : 'px-3 pt-2.5 sm:px-5 sm:pt-3.5 pb-0'
      }`}
    >
      {/* Static Cinematic Gothic Hall Backdrop */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden bg-[#07080b] pointer-events-none select-none"
        aria-hidden="true"
      >
        <img
          src={titleBgUrl}
          alt=""
          className="w-full h-full object-cover object-center opacity-88 brightness-[0.80] contrast-[1.06]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(217,119,6,0.12) 0%, rgba(10,12,16,0.45) 48%, rgba(5,6,9,0.92) 92%), linear-gradient(180deg, rgba(6,7,10,0.72) 0%, rgba(6,7,10,0.18) 38%, rgba(6,7,10,0.82) 100%)',
          }}
        />
      </div>

      {/* Top Perimeter: Ornate Gold & Record on Left · Version on Right */}
      <div className="w-full flex items-center justify-between gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="ornate-frame rivets px-3 py-1.5 font-mono-num text-[11px] sm:text-xs flex items-center gap-2">
            <PixelSprite name="coin" scale={2} />
            <span className="text-[#94a3b8] text-[10px] sm:text-[11px]">{t.goldLabel}</span>
            <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
          </div>
          <div className="ornate-frame rivets px-3 py-1.5 font-mono-num text-[11px] sm:text-xs flex items-center gap-2">
            <PixelSprite name="trophy" scale={2} />
            <span className="text-[#94a3b8] text-[10px] sm:text-[11px]">{t.bestScore}</span>
            <span className="text-[#f8fafc] font-bold">{bestScore.toLocaleString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono-num text-[10px] sm:text-xs">
          <div className="ornate-frame px-2.5 py-1.5 flex items-center gap-1.5">
            <span className="text-[#ffcb57] font-bold">{t.versionTag}</span>
          </div>
        </div>
      </div>

      {/* Main 3-Column Ornate Forge Command Center */}
      <div
        className={`w-full max-w-6xl mx-auto flex-1 min-h-0 grid items-end my-auto ${
          compactLandscape
            ? 'grid-cols-[164px_minmax(0,1fr)_206px] gap-2 py-0.5'
            : 'grid-cols-[164px_minmax(0,1fr)_196px] sm:grid-cols-[204px_minmax(0,1fr)_250px] lg:grid-cols-[242px_minmax(0,1fr)_286px] gap-2.5 sm:gap-5 py-1 sm:py-2'
        }`}
      >
        {/* Left Ornate Dock: START / ARMORY / HANDBOOK */}
        <div className="flex flex-col pointer-events-auto pb-1">
          <div
            className={`ornate-frame rivets flex flex-col ${
              compactLandscape ? 'p-2 gap-1.5' : 'p-2.5 gap-2 sm:gap-2.5'
            }`}
          >
            <button
              type="button"
              data-start="true"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onStart();
              }}
              className={`btn-forge-start glass-hover w-full font-pixel tracking-wider cursor-pointer flex items-center justify-between whitespace-nowrap ${
                compactLandscape
                  ? 'py-1.5 px-3 text-xs'
                  : 'h-11 sm:h-[52px] px-3 sm:px-3.5 text-sm sm:text-base'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true">▸</span>
                <span>{t.startRun}</span>
              </span>
              <kbd className="hidden lg:inline-block font-mono-num text-[10px] bg-black/25 px-1.5 py-0.5 text-[#140e06] border border-black/45">
                Enter
              </kbd>
            </button>

            <button
              type="button"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onOpenArmory();
              }}
              className="btn-iron-nav glass-hover w-full h-9 sm:h-[42px] px-2.5 sm:px-3 font-pixel text-[11px] sm:text-xs cursor-pointer flex items-center justify-between whitespace-nowrap"
            >
              <span className="flex items-center gap-2">
                <PixelSprite name="edge" scale={2} />
                <span>{t.armoryBtn}</span>
              </span>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 bg-[#0d0f13] border border-[#363d4a] text-[#ffcb57]">
                {totalMetaRanks}/{maxMetaRanks}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onOpenHandbook();
              }}
              className="btn-iron-nav glass-hover w-full h-9 sm:h-[42px] px-2.5 sm:px-3 font-pixel text-[11px] sm:text-xs cursor-pointer flex items-center justify-between whitespace-nowrap"
            >
              <span className="flex items-center gap-2">
                <PixelSprite name="skull" scale={2} />
                <span>{t.handbookBtn}</span>
              </span>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 bg-[#0d0f13] border border-[#363d4a] text-[#94a3b8]">
                16
              </span>
            </button>
          </div>
        </div>

        {/* Center Spotlight: Bright Animated ASHVIGIL Emblem + Pedestal + Gold Plaque + 5 Hero Slots */}
        <div className="flex flex-col items-center justify-center text-center pointer-events-auto min-w-0 h-full">
          <AnimatedLogoBanner subtitle={t.titleSubtitle} compact={compactLandscape} />

          {/* Animated Hero Pedestal */}
          <div
            className={`relative flex items-end justify-center ${
              compactLandscape ? 'h-[44px] w-[140px]' : 'h-[86px] sm:h-[94px] w-[220px]'
            }`}
          >
            <div
              className={`absolute left-1/2 -translate-x-1/2 bottom-0.5 rounded-full pointer-events-none ${
                compactLandscape ? 'w-24 h-5' : 'w-44 h-11'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255,203,87,0.34) 0%, rgba(217,155,38,0.12) 58%, rgba(0,0,0,0) 78%)',
              }}
              aria-hidden="true"
            />
            <div
              className={`absolute left-1/2 -translate-x-1/2 bottom-1.5 rounded-full border-2 border-[#ffcb57]/80 bg-black/40 pointer-events-none ${
                compactLandscape ? 'w-14 h-3' : 'w-24 h-6'
              }`}
              aria-hidden="true"
            />
            <div
              className={`relative z-10 flex items-end gap-2 pr-3 ${
                compactLandscape ? 'pb-1' : 'pb-2 sm:pb-3 pr-4'
              }`}
            >
              <div className="opacity-95 -translate-y-1 animate-pixel-bob">
                <PixelSprite
                  name={WEAPON_SPRITES[activeHero.startingWeapon]}
                  scale={compactLandscape ? 2 : 3}
                />
              </div>
              <PixelSprite
                name={HERO_SPRITES[selectedHero]}
                scale={compactLandscape ? 3 : 6}
                frame={walkFrame}
                className="drop-shadow-[0_5px_0_rgba(0,0,0,0.75)]"
                alt={activeHeroText.name}
              />
            </div>
          </div>

          {/* Ornate Gold Hero Dossier Plaque */}
          <div
            className={`ornate-gold rivets w-full max-w-[380px] ${
              compactLandscape ? 'px-2.5 py-1.5 mb-1' : 'px-3.5 py-2.5 mb-2'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-pixel text-xs sm:text-[15px] text-white truncate">
                {activeHeroText.name}
              </span>
              <span
                className="font-mono-num text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#0d0f13]/80 border border-current shrink-0"
                style={{ color: ROLE_COLORS[selectedHero] }}
              >
                {activeHeroText.role}
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 px-2 py-1 bg-[#0d0f13] border border-[#272b34] text-[10px] sm:text-[11px] mb-1.5">
              <PixelSprite name={WEAPON_SPRITES[activeHero.startingWeapon]} scale={2} />
              <span className="font-bold text-[#ffcb57] truncate">{activeWeaponText.name}</span>
              <span className="text-[#475569]" aria-hidden="true">·</span>
              <span className="hidden sm:inline text-[#94a3b8] truncate">{activeWeaponText.role}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[9px] sm:text-[11px] font-mono-num">
              <div className="flex items-center gap-1.5">
                <span className="text-[#94a3b8] font-bold shrink-0">{t.hpLabel}</span>
                <div className="flex-1 h-2 bg-[#090a0d] border border-[#2c313c] p-px">
                  <div
                    className="h-full bg-[#d93838] transition-[width] duration-200"
                    style={{ width: `${Math.min(100, (activeHp / 215) * 100)}%` }}
                  />
                </div>
                <span className="text-white font-bold">{activeHp}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[#94a3b8] font-bold shrink-0">{t.dmgLabel}</span>
                <div className="flex-1 h-2 bg-[#090a0d] border border-[#2c313c] p-px">
                  <div
                    className="h-full bg-[#e88d25] transition-[width] duration-200"
                    style={{ width: `${Math.min(100, (activeDmg / 55) * 100)}%` }}
                  />
                </div>
                <span className="text-[#ffcb57] font-bold">{activeDmg}</span>
              </div>
            </div>

            {!compactLandscape && (
              <div className="mt-1.5 pt-1 border-t border-[#232730] flex items-center justify-center gap-3 text-[10px] font-mono-num text-[#94a3b8]">
                <span>
                  {t.critLabel} <strong className="text-[#f8fafc]">{activeCritPct}%</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.spdLabel} <strong className="text-[#f8fafc]">{activeSpd}</strong>
                </span>
              </div>
            )}
          </div>

          {/* 5 Forged Hero Selector Slots */}
          <div
            className="flex items-center justify-center gap-1.5 flex-wrap"
            role="radiogroup"
            aria-label={t.chooseHeroLabel}
          >
            {heroIds.map((id, idx) => {
              const active = selectedHero === id;
              const info = t.heroes[id];
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onMouseEnter={() => retroAudio.playUiHover()}
                  onClick={() => {
                    retroAudio.playUiClick();
                    onSelectHero(id);
                  }}
                  className={`hero-slot glass-hover relative px-2 py-1 sm:px-2.5 sm:py-1.5 flex flex-col items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffcb57] ${
                    active ? 'active' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`hidden sm:inline absolute top-0.5 right-1 font-mono-num text-[8px] ${
                      active ? 'text-[#ffcb57]' : 'text-[#64748b]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <PixelSprite name={HERO_SPRITES[id]} scale={2} />
                  <span
                    className={`hidden lg:block font-pixel text-[9px] mt-0.5 whitespace-nowrap ${
                      active ? 'text-[#ffcb57] font-bold' : 'text-[#94a3b8]'
                    }`}
                  >
                    {info.name.split(' ').slice(0, 2).join(' ')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Ornate Dock: 5 ARENAS / 3 MODES + DESC / 3 DIFFICULTIES + DESC / SETTINGS */}
        <div className="flex flex-col pointer-events-auto pb-1">
          <div
            className={`ornate-frame rivets flex flex-col ${
              compactLandscape ? 'p-1.5 gap-1' : 'p-2.5 gap-1.5'
            }`}
          >
            <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-pixel text-[#94a3b8] pb-1 border-b border-[#262a34]">
              <span>{t.chooseMapLabel.toUpperCase()}</span>
              <span className="text-[#ffcb57] font-mono-num font-bold">{mapModifierTag}</span>
            </div>

            {/* Hidden-scrollbar list for all 5 arenas */}
            <div
              className={`flex flex-col gap-1 overflow-y-auto pr-0.5 ${
                compactLandscape ? 'max-h-[72px]' : 'max-h-[146px] sm:max-h-[186px]'
              }`}
              role="radiogroup"
              aria-label={t.chooseMapLabel}
            >
              {mapIds.map((mapId) => {
                const active = selectedMap === mapId;
                const info = t.maps[mapId];
                return (
                  <button
                    key={mapId}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onSelectMap(mapId);
                    }}
                    className={`arena-card glass-hover text-left cursor-pointer shrink-0 ${
                      compactLandscape ? 'px-2 py-0.5' : 'px-2.5 py-1.5'
                    } ${active ? 'active' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block w-2 h-2 border border-black shrink-0"
                        style={{ backgroundColor: MAP_ACCENTS[mapId] }}
                        aria-hidden="true"
                      />
                      <span className="font-pixel text-[10px] sm:text-xs text-white truncate">
                        {info.name}
                      </span>
                    </div>
                    {!compactLandscape && (
                      <div className="text-[10px] text-[#94a3b8] truncate pl-4 mt-0.5">
                        {info.desc}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 3-Mode Toggle + Description */}
            <div className="bg-[#0c0e12] p-1 border border-[#282d37]">
              <div
                className="grid grid-cols-3 gap-1"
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
                      onMouseEnter={() => retroAudio.playUiHover()}
                      onClick={() => {
                        retroAudio.playUiClick();
                        onSelectMode(mode);
                      }}
                      className={`glass-hover py-1 px-1 font-pixel text-[9px] sm:text-[10px] cursor-pointer whitespace-nowrap border transition-colors truncate ${
                        active
                          ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] border-[#ffe08a] text-[#140e06] font-bold'
                          : 'border-transparent text-[#94a3b8] hover:text-white'
                      }`}
                      title={label}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <p
                data-testid="mode-description"
                className={`text-[#cbd5e1] leading-snug px-1 pt-1 ${
                  compactLandscape ? 'text-[8.5px] line-clamp-1' : 'text-[9.5px] sm:text-[10px]'
                }`}
              >
                {t.modeDescriptions[selectedMode]}
              </p>
            </div>

            {/* 3-Difficulty Selector (Easy / Medium / Hard) + Description */}
            <div className="bg-[#0c0e12] p-1 border border-[#282d37]">
              <div
                className="grid grid-cols-3 gap-1"
                role="radiogroup"
                aria-label={t.difficultyLabel}
              >
                {(['easy', 'medium', 'hard'] as const).map((diffId) => {
                  const active = selectedDifficulty === diffId;
                  const diffInfo = t.difficulties[diffId];
                  const accent = DIFFICULTY_ACCENTS[diffId];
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
                      style={
                        active
                          ? {
                              borderColor: accent,
                              color: accent,
                              backgroundColor: 'rgba(255,255,255,0.06)',
                            }
                          : undefined
                      }
                      className={`glass-hover py-0.5 sm:py-1 px-1 font-pixel text-[9px] sm:text-[10px] cursor-pointer whitespace-nowrap border transition-colors truncate ${
                        active ? 'font-bold' : 'border-transparent text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {diffInfo.name}
                    </button>
                  );
                })}
              </div>
              {!compactLandscape && (
                <p
                  data-testid="difficulty-description"
                  className="text-[9.5px] sm:text-[10px] text-[#94a3b8] leading-snug px-1 pt-1"
                >
                  {t.difficulties[selectedDifficulty].desc}
                </p>
              )}
            </div>

            <button
              type="button"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onOpenSettings();
              }}
              className="btn-iron-nav glass-hover w-full h-7 sm:h-9 px-2.5 sm:px-3 font-pixel text-[10px] sm:text-xs cursor-pointer flex items-center justify-between whitespace-nowrap"
            >
              <span className="flex items-center gap-2">
                <PixelSprite name="gear" scale={2} />
                <span>{t.settings}</span>
              </span>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 bg-[#0d0f13] border border-[#363d4a] text-[#ffcb57] uppercase">
                {language}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Controls Ribbon */}
      {!compactLandscape && (
        <div className="bottom-ribbon hidden sm:flex -mx-3 sm:-mx-5 h-7 items-center justify-center text-[10px] font-mono-num text-[#94a3b8] px-4">
          <span>{t.controlHint}</span>
        </div>
      )}
    </div>
  );
}
