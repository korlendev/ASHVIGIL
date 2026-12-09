import { useEffect, useMemo, useRef, useState } from 'react';
import { retroAudio } from '../game/audio';
import { createBossSprite, type BossSpriteKey } from '../game/bossMoi';
import '../game/bossCu';
import { getModalBannerUrl } from '../game/deployBackdrops';
import {
  HERO_SKILL_IDS,
  HERO_SKILL_SLOTS,
  SKILL_UNLOCK_MILESTONES,
} from '../game/heroSkills';
import { TRANSLATIONS } from '../game/i18n';
import {
  ALL_META_UPGRADE_IDS,
  ALL_UNLOCK_IDS,
  FLAME_FORGE_COST,
  FLAME_REROLL_COST,
  HEROES,
  MAX_META_RANK,
  MAX_SIGILS,
  SIGIL_COLORS,
  WEAPON_BRANCH_TABLE,
  canForgeUpgradeOption,
  getForgedTargetLevel,
  getMetaUpgradeCost,
} from '../game/rules';
import {
  EVOLVED_WEAPON_SPRITES,
  HERO_SPRITES,
  MAP_SPRITES,
  META_SPRITES,
  PASSIVE_SPRITES,
  WEAPON_SPRITES,
  type SpriteName,
} from '../game/sprites';
import type {
  BonfireChoiceId,
  BonusUpgradeId,
  BossVariant,
  FlameTier,
  HeroId,
  Language,
  MetaUnlocks,
  MetaUpgradeId,
  MetaUpgrades,
  PassiveId,
  RunSummary,
  SigilId,
  StageClearSummary,
  TouchControlMode,
  UnlockId,
  UpgradeOption,
  WeaponBranchChoice,
  WeaponBranches,
  WeaponId,
} from '../game/types';
import { useViewportProfile } from '../game/viewport';
import {
  TUTORIAL_PAGE_IDS,
  resolveTutorialSwipeDelta,
  type TutorialPageId,
} from '../game/tutorial';
import { SkillPixelIcon } from './HeroSkillBar';
import { PixelSprite } from './PixelSprite';

const BOSS_HANDBOOK_KEY_MAP: Record<BossVariant, BossSpriteKey> = {
  treantBoss: 'mocVuong',
  crimsonBoss: 'huyetGiap',
  overlord: 'nhatThuc',
  boss: 'hacVuong',
  bangHau: 'bangHau',
  viemMa: 'viemMa',
  docHau: 'docHau',
  loiVuong: 'loiVuong',
};

function isBossHandbookId(id: string): id is BossVariant {
  return (
    id === 'treantBoss' ||
    id === 'crimsonBoss' ||
    id === 'overlord' ||
    id === 'boss' ||
    id === 'bangHau' ||
    id === 'viemMa' ||
    id === 'docHau' ||
    id === 'loiVuong'
  );
}

function BossSpriteCanvas({
  bossKey,
  compact,
  alt,
}: {
  bossKey: BossSpriteKey;
  compact: boolean;
  alt: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayPx = compact ? 36 : 54;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const sprite = createBossSprite(bossKey);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = false;
    sprite.draw(ctx, cv.width / 2, cv.height / 2, 2, { t: 0, attack: 0, hit: false });
  }, [bossKey]);

  return (
    <canvas
      ref={canvasRef}
      width={64}
      height={64}
      role="img"
      aria-label={alt}
      style={{
        width: `${displayPx}px`,
        height: `${displayPx}px`,
        imageRendering: 'pixelated',
      }}
      className="block shrink-0"
    />
  );
}

function useAnimatedClose(defaultCb?: () => void) {
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const trigger = (fn?: () => void) => {
    if (closing) return;
    const target = fn ?? defaultCb;
    if (!target) return;
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      target();
    }, 150);
  };

  return { closing, trigger };
}

interface LevelUpModalProps {
  language: Language;
  level: number;
  options: UpgradeOption[];
  flame: number;
  flameTier: FlameTier;
  canReroll: boolean;
  forgeMode: boolean;
  onToggleForgeMode: () => void;
  onReroll: () => void;
  onPick: (option: UpgradeOption, forge?: boolean) => void;
}

export function LevelUpModal({
  language,
  level,
  options,
  flame,
  flameTier,
  canReroll,
  forgeMode,
  onToggleForgeMode,
  onReroll,
  onPick,
}: LevelUpModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose();
  const bannerUrl = useMemo(() => getModalBannerUrl('levelup'), []);
  const rerollBusyRef = useRef(false);

  useEffect(() => {
    rerollBusyRef.current = false;
  }, [options, flame]);

  const hasForgeableCard = options.some((opt) => canForgeUpgradeOption(opt));
  const rerollReady = canReroll && flame >= FLAME_REROLL_COST && !closing;
  const forgeReady = (forgeMode || (flame >= FLAME_FORGE_COST && hasForgeableCard)) && !closing;

  const flameFillClass =
    flameTier === 'blazing'
      ? 'from-[#fde047] via-[#f97316] to-[#dc2626]'
      : flameTier === 'burning'
        ? 'from-[#fbbf24] via-[#ea580c] to-[#9a3412]'
        : 'from-[#c2785c] via-[#8a4b38] to-[#4a251b]';
  const flameBadgeColor =
    flameTier === 'blazing'
      ? 'text-[#fde047]'
      : flameTier === 'burning'
        ? 'text-[#fbbf24]'
        : 'text-[#cbd5e1]';

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center bg-black/82 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.chooseUpgrade}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[590px] max-h-[90dvh] p-2'
            : 'max-w-2xl max-h-[90dvh] p-5 sm:p-6'
        }`}
      >
        {/* Atmospheric Pixel Banner behind Header */}
        <div
          className={`relative overflow-hidden border-b-2 border-[#2c3342] shrink-0 ${
            isCompact ? '-mx-2 -mt-2 mb-1.5' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 mb-2.5 sm:mb-3'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className={`relative z-10 text-center ${isCompact ? 'py-1 px-3' : 'py-3 px-5'}`}>
            <div className={`font-pixel text-[#86efac] hud-text-stroke ${isCompact ? 'text-[10.5px]' : 'text-xs mb-0.5'}`}>
              ✦ {t.levelReached} {level} ✦
            </div>
            <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-xs' : 'text-xl sm:text-2xl'}`}>
              {t.chooseUpgrade}
            </h2>
          </div>
        </div>

        {/* Flame Meter inside LevelUpModal */}
        <div
          data-testid="levelup-flame-bar"
          className={`shrink-0 border border-[#595241] bg-[#0f1312]/90 flex items-center gap-2 ${
            isCompact ? 'px-2 py-1 mb-1.5' : 'px-3 py-1.5 mb-2.5'
          }`}
        >
          <span className={`font-pixel shrink-0 ${flameBadgeColor} ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
            🔥 {t.flameLabel}: {t.flameTiers[flameTier]}
          </span>
          <div className="relative flex-1 h-2.5 bg-[#151915] border border-[#595241] overflow-hidden">
            <div
              className={`h-full bg-gradient-to-r ${flameFillClass} transition-[width] duration-200`}
              style={{ width: `${Math.max(0, Math.min(100, flame))}%` }}
            />
            <span className="absolute inset-y-0 left-[33.5%] w-[1.5px] bg-[#fff6dc]/45 pointer-events-none" />
            <span className="absolute inset-y-0 left-[66.5%] w-[1.5px] bg-[#fff6dc]/45 pointer-events-none" />
          </div>
          <span className={`font-mono-num font-bold text-[#fff6dc] shrink-0 ${isCompact ? 'text-[10.5px]' : 'text-xs'}`}>
            {flame}/100
          </span>
          <span className={`text-[#cbd5e1] shrink-0 hidden sm:inline ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
            {t.flameStats[flameTier]}
          </span>
        </div>

        <div className={`grid grid-cols-3 overflow-y-auto flex-1 min-h-0 ${isCompact ? 'gap-1.5' : 'gap-2.5 sm:gap-3'}`}>
          {options.map((opt, idx) => {
            const isForgeable = canForgeUpgradeOption(opt);
            const isForgingThis = forgeMode && isForgeable;
            const isDimmedByForge = forgeMode && !isForgeable;
            const displayLevel = isForgingThis ? getForgedTargetLevel(opt) : opt.nextLevel;

            let title = '';
            let subtitle = '';
            let tagLabel = isForgingThis
              ? `${t.lvShortPrefix}${displayLevel} (${t.forgeTargetBadge})`
              : opt.isNew
                ? t.newTag
                : `${t.lvShortPrefix}${opt.nextLevel}`;
            let synergyLine = '';
            let spriteName: SpriteName = 'xbow';

            if (opt.kind === 'evolution') {
              const wid = opt.targetId as WeaponId;
              const w = t.weapons[wid];
              spriteName = EVOLVED_WEAPON_SPRITES[wid];
              title = w.evolvedName;
              subtitle = w.evolvedRole;
              tagLabel = t.evolveTag;
              if (opt.pairedPassive) {
                synergyLine = `${t.evolveHintPrefix}: ${t.passives[opt.pairedPassive].name}`;
              }
            } else if (opt.kind === 'weapon') {
              const wid = opt.targetId as WeaponId;
              const w = t.weapons[wid];
              spriteName = WEAPON_SPRITES[wid];
              title = w.name;
              subtitle = isForgingThis
                ? `${t.lvShortPrefix}${displayLevel} · ${w.role}`
                : opt.isNew
                  ? `${t.newWeaponPrefix} · ${w.role}`
                  : `${t.lvShortPrefix}${opt.nextLevel} · ${t.upgradeBoostLabel}`;
              if (opt.pairedPassive) {
                synergyLine = `${t.evolveHintPrefix}: ${t.passives[opt.pairedPassive].name}`;
              }
            } else if (opt.kind === 'bonus') {
              const bid = opt.targetId as BonusUpgradeId;
              const bonusInfo = t.bonusCards[bid];
              title = bonusInfo.title;
              subtitle = bonusInfo.subtitle;
              tagLabel = bonusInfo.tag;
              spriteName =
                bid === 'bonus_damage' ? 'edge' : bid === 'bonus_heal' ? 'heart' : 'coin';
            } else {
              const pid = opt.targetId as PassiveId;
              const p = t.passives[pid];
              spriteName = PASSIVE_SPRITES[pid];
              if (opt.nextLevel > 5 && !opt.isNew) {
                title = t.tonicTitle;
                subtitle = t.tonicSubtitle;
                spriteName = 'heart';
              } else {
                title = p.name;
                subtitle = `${p.role} (${t.lvShortPrefix}${displayLevel})`;
              }
            }

            const isEvolution = opt.kind === 'evolution';

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isDimmedByForge || closing}
                onMouseEnter={() => {
                  if (!isDimmedByForge) retroAudio.playUiHover();
                }}
                onClick={() => {
                  if (isDimmedByForge || closing) return;
                  retroAudio.playUiClick();
                  const useForge = isForgingThis;
                  trigger(() => onPick(opt, useForge));
                }}
                className={`text-left flex flex-col justify-between transition-all ${
                  isCompact ? 'p-1.5 gap-0.5 min-h-[44px]' : 'p-3 sm:p-3.5 gap-2'
                } ${isEvolution ? 'ornate-gold' : 'btn-iron-nav'} ${
                  isDimmedByForge
                    ? 'opacity-35 grayscale cursor-not-allowed'
                    : isForgingThis
                      ? 'cursor-pointer ring-2 ring-[#fb923c] border-[#fdba74] bg-[#2a170e]/95 -translate-y-0.5 shadow-[0_0_16px_rgba(249,115,22,0.35)]'
                      : 'glass-hover cursor-pointer hover:-translate-y-0.5'
                }`}
              >
                <div>
                  <div className={`flex items-center justify-between gap-1 ${isCompact ? 'mb-0.5' : 'mb-1.5'}`}>
                    <div
                      className={`icon-recess flex items-center justify-center shrink-0 ${
                        isCompact ? 'w-7 h-7' : 'w-9 h-9 sm:w-10 sm:h-10'
                      }`}
                    >
                      <PixelSprite name={spriteName} scale={isCompact ? 2 : 3} />
                    </div>
                    <span
                      className={`font-mono-num font-bold text-right ${
                        isCompact ? 'text-[10px]' : 'text-[10px] sm:text-[11px]'
                      } ${
                        isForgingThis
                          ? 'text-[#fb923c]'
                          : isEvolution
                            ? 'text-[#fef08a]'
                            : 'text-[#ffcb57]'
                      }`}
                    >
                      [{idx + 1}] {tagLabel}
                    </span>
                  </div>
                  <div
                    className={`font-pixel text-white leading-snug ${
                      isCompact ? 'text-[11px] mb-0.5' : 'text-xs sm:text-sm mb-1'
                    }`}
                  >
                    {title}
                  </div>
                  <p
                    className={`text-[#cbd5e1] leading-snug ${
                      isCompact ? 'text-[10px] line-clamp-2' : 'text-[11px] sm:text-xs'
                    }`}
                  >
                    {subtitle}
                  </p>
                </div>

                <div>
                  {synergyLine && (
                    <div
                      className={`text-[#94a3b8] truncate ${
                        isCompact ? 'text-[9.5px] mb-0.5' : 'text-[10px] mb-1'
                      }`}
                    >
                      {synergyLine}
                    </div>
                  )}
                  <div
                    className={`font-pixel ${
                      isForgingThis ? 'text-[#fb923c]' : 'text-[#86efac]'
                    } ${isCompact ? 'text-[10px]' : 'text-[10px] sm:text-[11px]'}`}
                  >
                    {isForgingThis
                      ? `${t.forgeBtn} → ${t.lvShortPrefix}${displayLevel}`
                      : t.selectAction}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Flame Burn Actions: Đổi (Reroll) & Nung (Forge) */}
        <div className={`shrink-0 ${isCompact ? 'mt-1.5' : 'mt-2.5 sm:mt-3'}`}>
          {forgeMode && (
            <div
              className={`text-center font-pixel text-[#fdba74] ${
                isCompact ? 'text-[10px] mb-1' : 'text-xs mb-1.5'
              }`}
            >
              {t.forgeModeHint}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="levelup-reroll-btn"
              disabled={!rerollReady}
              onClick={() => {
                if (!rerollReady || rerollBusyRef.current) return;
                rerollBusyRef.current = true;
                retroAudio.playUiClick();
                onReroll();
              }}
              className={`min-h-[44px] px-2.5 py-1.5 border-2 flex items-center justify-between gap-1.5 transition-all ${
                rerollReady
                  ? 'btn-iron-nav cursor-pointer border-[#d97706] hover:border-[#fbbf24] text-[#fff6dc]'
                  : 'bg-[#141716]/80 border-[#333936] text-[#64748b] opacity-55 cursor-not-allowed'
              }`}
            >
              <span className={`font-pixel truncate ${isCompact ? 'text-[10.5px]' : 'text-xs'}`}>
                {t.rerollBtn} <span className="text-[#94a3b8] font-mono-num">[Z]</span>
              </span>
              <span className="font-mono-num font-bold text-[#fbbf24] shrink-0 text-[11px]">
                {!canReroll && flame >= FLAME_REROLL_COST
                  ? t.flameNoAlternatives
                  : `${FLAME_REROLL_COST} 🔥`}
              </span>
            </button>

            <button
              type="button"
              data-testid="levelup-forge-btn"
              disabled={!forgeReady}
              onClick={() => {
                if (!forgeReady) return;
                retroAudio.playUiClick();
                onToggleForgeMode();
              }}
              className={`min-h-[44px] px-2.5 py-1.5 border-2 flex items-center justify-between gap-1.5 transition-all ${
                forgeMode
                  ? 'cursor-pointer bg-[#3b1c0e] border-[#fb923c] text-[#fff6dc] shadow-[0_0_12px_rgba(249,115,22,0.4)]'
                  : forgeReady
                    ? 'btn-iron-nav cursor-pointer border-[#ea580c] hover:border-[#fb923c] text-[#fff6dc]'
                    : 'bg-[#141716]/80 border-[#333936] text-[#64748b] opacity-55 cursor-not-allowed'
              }`}
            >
              <span className={`font-pixel truncate ${isCompact ? 'text-[10.5px]' : 'text-xs'}`}>
                {forgeMode ? t.forgeCancelBtn : t.forgeBtn}{' '}
                <span className="text-[#94a3b8] font-mono-num">
                  {forgeMode ? '[X/Esc]' : '[X]'}
                </span>
              </span>
              <span className="font-mono-num font-bold text-[#fb923c] shrink-0 text-[11px]">
                {`${FLAME_FORGE_COST} 🔥`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface WeaponBranchModalProps {
  language: Language;
  weaponId: WeaponId;
  onPick: (choice: WeaponBranchChoice) => void;
}

export function WeaponBranchModal({
  language,
  weaponId,
  onPick,
}: WeaponBranchModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose();
  const bannerUrl = useMemo(() => getModalBannerUrl('levelup'), []);
  const cfg = WEAPON_BRANCH_TABLE[weaponId];
  const weaponName = t.weapons[weaponId].name;
  const branchTextMap = (
    t.weaponBranches as Partial<
      Record<WeaponId, { A: { name: string; desc: string }; B: { name: string; desc: string } }>
    >
  )[weaponId];

  if (!cfg || !branchTextMap) return null;

  const choices: WeaponBranchChoice[] = ['A', 'B'];

  return (
    <div
      data-testid="weapon-branch-modal"
      className={`fixed inset-0 z-30 flex items-center justify-center bg-black/82 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.weaponBranchTitle}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[560px] max-h-[90dvh] p-2.5'
            : 'max-w-xl max-h-[90dvh] p-5 sm:p-6'
        }`}
      >
        <div
          className={`relative overflow-hidden border-b-2 border-[#2c3342] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 mb-2' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 mb-3 sm:mb-4'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className={`relative z-10 text-center ${isCompact ? 'py-1.5 px-3' : 'py-3 px-5'}`}>
            <div className={`font-pixel text-[#86efac] hud-text-stroke ${isCompact ? 'text-[10.5px]' : 'text-xs mb-0.5'}`}>
              ✦ {weaponName} · {t.lvShortPrefix}{cfg.unlockLevel} ✦
            </div>
            <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-xs' : 'text-xl sm:text-2xl'}`}>
              {t.weaponBranchTitle}
            </h2>
            <p className={`text-[#cbd5e1] hud-text-stroke ${isCompact ? 'text-[10px]' : 'text-xs mt-1'}`}>
              {t.weaponBranchSubtitle}
            </p>
          </div>
        </div>

        <div className={`grid grid-cols-2 overflow-y-auto flex-1 min-h-0 ${isCompact ? 'gap-2' : 'gap-3 sm:gap-4'}`}>
          {choices.map((choice, idx) => {
            const def = cfg.branches[choice];
            const copy = branchTextMap[choice];
            return (
              <button
                key={choice}
                type="button"
                data-testid={`weapon-branch-card-${choice}`}
                disabled={closing}
                onMouseEnter={() => retroAudio.playUiHover()}
                onClick={() => {
                  if (closing) return;
                  retroAudio.playUiClick();
                  trigger(() => onPick(choice));
                }}
                className={`btn-iron-nav glass-hover cursor-pointer text-left flex flex-col justify-between transition-all hover:-translate-y-0.5 ${
                  isCompact ? 'p-2.5 gap-1.5 min-h-[44px]' : 'p-4 gap-3'
                }`}
              >
                <div>
                  <div className={`flex items-center justify-between gap-2 ${isCompact ? 'mb-1.5' : 'mb-2.5'}`}>
                    <div
                      className={`icon-recess flex items-center justify-center shrink-0 ${
                        isCompact ? 'w-8 h-8' : 'w-10 h-10'
                      }`}
                      style={{ borderColor: def.accentColor }}
                    >
                      <PixelSprite name={WEAPON_SPRITES[weaponId]} scale={isCompact ? 2 : 3} />
                    </div>
                    <span className="font-mono-num font-bold text-[#ffcb57] text-[11px]">
                      [{idx + 1}] {t.weaponBranchBadge} {choice}
                    </span>
                  </div>
                  <div
                    className={`font-pixel leading-snug ${
                      isCompact ? 'text-xs mb-1' : 'text-sm sm:text-base mb-1.5'
                    }`}
                    style={{ color: def.accentColor }}
                  >
                    {copy.name}
                  </div>
                  <p className={`text-[#e2e8f0] leading-relaxed ${isCompact ? 'text-[10.5px]' : 'text-xs sm:text-sm'}`}>
                    {copy.desc}
                  </p>
                </div>

                <div className={`font-pixel text-[#86efac] ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
                  {t.selectAction}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const SIGIL_SPRITES: Record<SigilId, SpriteName> = {
  emberTrail: 'burn',
  ashBurst: 'nova',
  vigilShield: 'relicShield',
  bloodthirst: 'relicFang',
  twinEcho: 'relicHourglass',
};

interface SigilSelectModalProps {
  language: Language;
  sigilOptions: SigilId[];
  onPick: (sigilId: SigilId) => void;
}

export function SigilSelectModal({
  language,
  sigilOptions,
  onPick,
}: SigilSelectModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose();
  const bannerUrl = useMemo(() => getModalBannerUrl('levelup'), []);

  if (sigilOptions.length === 0) return null;

  const gridColsClass =
    sigilOptions.length === 1
      ? 'grid-cols-1 max-w-sm mx-auto w-full'
      : sigilOptions.length === 2
        ? 'grid-cols-2'
        : 'grid-cols-3';

  return (
    <div
      data-testid="sigil-select-modal"
      className={`fixed inset-0 z-30 flex items-center justify-center bg-black/82 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.sigilSelectTitle}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[660px] max-h-[90dvh] p-2.5'
            : 'max-w-3xl max-h-[90dvh] p-5 sm:p-6'
        }`}
      >
        <div
          className={`relative overflow-hidden border-b-2 border-[#2c3342] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 mb-2' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 mb-3 sm:mb-4'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className={`relative z-10 text-center ${isCompact ? 'py-1.5 px-3' : 'py-3 px-5'}`}>
            <div className={`font-pixel text-[#fb923c] hud-text-stroke ${isCompact ? 'text-[10.5px]' : 'text-xs mb-0.5'}`}>
              ✦ {t.sigilSelectBadge} ✦
            </div>
            <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-xs' : 'text-xl sm:text-2xl'}`}>
              {t.sigilSelectTitle}
            </h2>
            <p className={`text-[#cbd5e1] hud-text-stroke ${isCompact ? 'text-[10px]' : 'text-xs mt-1'}`}>
              {t.sigilSelectSubtitle}
            </p>
          </div>
        </div>

        <div className={`grid ${gridColsClass} overflow-y-auto flex-1 min-h-0 ${isCompact ? 'gap-2' : 'gap-3 sm:gap-4'}`}>
          {sigilOptions.map((sigilId, idx) => {
            const copy = t.sigils[sigilId];
            const accentColor = SIGIL_COLORS[sigilId];
            return (
              <button
                key={sigilId}
                type="button"
                data-testid={`sigil-card-${sigilId}`}
                disabled={closing}
                onMouseEnter={() => retroAudio.playUiHover()}
                onClick={() => {
                  if (closing) return;
                  retroAudio.playUiClick();
                  trigger(() => onPick(sigilId));
                }}
                className={`btn-iron-nav glass-hover cursor-pointer text-left flex flex-col justify-between transition-all hover:-translate-y-0.5 ${
                  isCompact ? 'p-2 gap-1 min-h-[44px]' : 'p-4 gap-3'
                }`}
              >
                <div>
                  <div className={`flex items-center justify-between gap-1.5 ${isCompact ? 'mb-1' : 'mb-2.5'}`}>
                    <div
                      className={`icon-recess flex items-center justify-center shrink-0 ${
                        isCompact ? 'w-7 h-7' : 'w-10 h-10'
                      }`}
                      style={{ borderColor: accentColor }}
                    >
                      <PixelSprite name={SIGIL_SPRITES[sigilId]} scale={isCompact ? 2 : 3} />
                    </div>
                    <span className={`font-mono-num font-bold text-[#ffcb57] ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
                      [{idx + 1}] {t.sigilSelectBadge}
                    </span>
                  </div>
                  <div
                    className={`font-pixel leading-snug ${
                      isCompact ? 'text-[11px] mb-0.5' : 'text-sm sm:text-base mb-1.5'
                    }`}
                    style={{ color: accentColor }}
                  >
                    {copy.name}
                  </div>
                  <p className={`text-[#e2e8f0] leading-snug ${isCompact ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
                    {copy.desc}
                  </p>
                </div>

                <div className={`font-pixel text-[#86efac] ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
                  {t.selectAction}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const BONFIRE_CHOICE_META: Array<{
  choice: BonfireChoiceId;
  sprite: SpriteName;
  accentColor: string;
}> = [
  { choice: 'rest', sprite: 'heart', accentColor: '#4ade80' },
  { choice: 'kindle', sprite: 'torch', accentColor: '#fb923c' },
  { choice: 'bloodSacrifice', sprite: 'skull', accentColor: '#f87171' },
];

interface BonfireModalProps {
  language: Language;
  canSacrifice: boolean;
  onPick: (choice: BonfireChoiceId) => void;
}

export function BonfireModal({
  language,
  canSacrifice,
  onPick,
}: BonfireModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose();
  const bannerUrl = useMemo(() => getModalBannerUrl('levelup'), []);

  return (
    <div
      data-testid="bonfire-modal"
      className={`fixed inset-0 z-30 flex items-center justify-center bg-black/82 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.bonfireTitle}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[660px] max-h-[90dvh] p-2.5'
            : 'max-w-3xl max-h-[90dvh] p-5 sm:p-6'
        }`}
      >
        <div
          className={`relative overflow-hidden border-b-2 border-[#2c3342] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 mb-2' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 mb-3 sm:mb-4'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className={`relative z-10 text-center ${isCompact ? 'py-1.5 px-3' : 'py-3 px-5'}`}>
            <div className={`font-pixel text-[#fb923c] hud-text-stroke ${isCompact ? 'text-[10.5px]' : 'text-xs mb-0.5'}`}>
              ✦ {t.bonfireBadge} ✦
            </div>
            <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-xs' : 'text-xl sm:text-2xl'}`}>
              {t.bonfireTitle}
            </h2>
            <p className={`text-[#cbd5e1] hud-text-stroke ${isCompact ? 'text-[10px]' : 'text-xs mt-1'}`}>
              {t.bonfireSubtitle}
            </p>
          </div>
        </div>

        <div className={`grid grid-cols-3 overflow-y-auto flex-1 min-h-0 ${isCompact ? 'gap-2' : 'gap-3 sm:gap-4'}`}>
          {BONFIRE_CHOICE_META.map(({ choice, sprite, accentColor }, idx) => {
            const copy = t.bonfireChoices[choice];
            const disabled = closing || (choice === 'bloodSacrifice' && !canSacrifice);
            return (
              <button
                key={choice}
                type="button"
                data-testid={`bonfire-choice-${choice}`}
                disabled={disabled}
                onMouseEnter={() => {
                  if (!disabled) retroAudio.playUiHover();
                }}
                onClick={() => {
                  if (disabled) return;
                  retroAudio.playUiClick();
                  trigger(() => onPick(choice));
                }}
                className={`btn-iron-nav text-left flex flex-col justify-between transition-all ${
                  isCompact ? 'p-2 gap-1 min-h-[44px]' : 'p-4 gap-3'
                } ${
                  choice === 'bloodSacrifice' && !canSacrifice
                    ? 'opacity-45 grayscale cursor-not-allowed'
                    : 'glass-hover cursor-pointer hover:-translate-y-0.5'
                }`}
              >
                <div>
                  <div className={`flex items-center justify-between gap-1.5 ${isCompact ? 'mb-1' : 'mb-2.5'}`}>
                    <div
                      className={`icon-recess flex items-center justify-center shrink-0 ${
                        isCompact ? 'w-7 h-7' : 'w-10 h-10'
                      }`}
                      style={{ borderColor: accentColor }}
                    >
                      <PixelSprite name={sprite} scale={isCompact ? 2 : 3} />
                    </div>
                    <span
                      className={`font-mono-num font-bold ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}
                      style={{ color: accentColor }}
                    >
                      [{idx + 1}] {copy.tag}
                    </span>
                  </div>
                  <div
                    className={`font-pixel leading-snug ${
                      isCompact ? 'text-[11px] mb-0.5' : 'text-sm sm:text-base mb-1.5'
                    }`}
                    style={{ color: accentColor }}
                  >
                    {copy.name}
                  </div>
                  <p className={`text-[#e2e8f0] leading-snug ${isCompact ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
                    {copy.desc}
                  </p>
                </div>

                <div
                  className={`font-pixel ${
                    choice === 'bloodSacrifice' && !canSacrifice
                      ? 'text-[#f87171]'
                      : 'text-[#86efac]'
                  } ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}
                >
                  {choice === 'bloodSacrifice' && !canSacrifice
                    ? t.bonfireFullSigilsNote
                    : t.selectAction}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type ArmoryCategory = 'all' | 'combat' | 'survival' | 'utility';

const ARMORY_CATEGORY_MAP: Record<MetaUpgradeId, Exclude<ArmoryCategory, 'all'>> = {
  edge: 'combat',
  crown: 'combat',
  hourglass: 'combat',
  bell: 'combat',
  armor: 'survival',
  shield: 'survival',
  fang: 'survival',
  feather: 'survival',
  stride: 'utility',
  greed: 'utility',
  soulLamp: 'utility',
  skull: 'utility',
};

function formatMetaRankStat(id: MetaUpgradeId, rank: number, language: Language): string {
  const isVi = language === 'vi';
  switch (id) {
    case 'armor':
      return `+${rank * 15} HP`;
    case 'edge':
      return `+${rank * 6}% ${isVi ? 'Sát thương' : 'Damage'}`;
    case 'stride':
      return `+${rank * 6}% ${isVi ? 'Tốc độ' : 'Speed'}`;
    case 'greed':
      return `+${rank * 15}% ${isVi ? 'Vàng & XP' : 'Gold & XP'}`;
    case 'fang':
      return rank > 0 ? `+${rank} HP / 12 ${isVi ? 'hạ' : 'kills'}` : '0 HP';
    case 'hourglass':
      return `-${rank * 4}% ${isVi ? 'Hồi chiêu' : 'Cooldown'}`;
    case 'crown':
      return `+${rank * 5}% DMG · +${rank * 3}% Crit`;
    case 'bell':
      return `+${rank * 10}% AoE`;
    case 'soulLamp':
      return `+${rank * 18}px · +${rank * 12}% ${isVi ? 'Hút XP' : 'Magnet'}`;
    case 'skull':
      return `+${rank * 10}% ${isVi ? 'Quái' : 'Swarm'} · +${rank * 12}% ${isVi ? 'Điểm' : 'Score'}`;
    case 'feather':
      return `+${rank * 10} STA · +${rank * 8}% ${isVi ? 'Hồi' : 'Regen'}`;
    case 'shield':
      return `-${rank} ${isVi ? 'ST nhận' : 'DMG taken'}`;
  }
}

interface ArmoryWorkshopProps {
  language: Language;
  gold: number;
  upgrades: MetaUpgrades;
  onUpgrade: (id: MetaUpgradeId) => void;
  compact?: boolean;
}

export function ArmoryWorkshop({
  language,
  gold,
  upgrades,
  onUpgrade,
  compact = false,
}: ArmoryWorkshopProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const isTight = compact || isCompact;
  const [category, setCategory] = useState<ArmoryCategory>('all');
  const [selectedId, setSelectedId] = useState<MetaUpgradeId>('armor');

  const filteredIds = ALL_META_UPGRADE_IDS.filter(
    (id) => category === 'all' || ARMORY_CATEGORY_MAP[id] === category
  );
  const activeId = filteredIds.includes(selectedId) ? selectedId : (filteredIds[0] ?? 'armor');
  const activeRank = upgrades[activeId] || 0;
  const activeIsMax = activeRank >= MAX_META_RANK;
  const activeCost = getMetaUpgradeCost(activeId, activeRank);
  const activeCanAfford = !activeIsMax && gold >= activeCost;
  const activeInfo = t.metaUpgrades[activeId];
  const activeCat = ARMORY_CATEGORY_MAP[activeId];

  return (
    <div className={`flex flex-col min-h-0 flex-1 ${isTight ? 'gap-1.5' : 'gap-3'}`}>
      {/* Category Tabs */}
      <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div
          className={`flex items-center gap-1 bg-[#0b0c10] border border-[#2f3542] ${
            isTight ? 'p-0.5' : 'p-1'
          }`}
          role="tablist"
        >
          {(['all', 'combat', 'survival', 'utility'] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  retroAudio.playUiClick();
                  setCategory(cat);
                }}
                className={`glass-hover font-pixel cursor-pointer transition-colors ${
                  isTight ? 'min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs'
                } ${
                  active
                    ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                {t.armoryCategories[cat]}
              </button>
            );
          })}
        </div>

        <div className={`font-mono-num text-[#94a3b8] ${isTight ? 'text-[11px]' : 'text-[11px]'}`}>
          {ALL_META_UPGRADE_IDS.reduce((s, id) => s + (upgrades[id] || 0), 0)}/
          {MAX_META_RANK * ALL_META_UPGRADE_IDS.length}
        </div>
      </div>

      {/* 2-Pane Forge Workshop */}
      <div
        className={`grid min-h-0 flex-1 ${
          isTight
            ? 'grid-cols-[1.15fr_1fr] gap-2'
            : 'grid-cols-1 md:grid-cols-[1.35fr_1fr] gap-3'
        }`}
      >
        {/* Left: Relic Sockets */}
        <div
          className={`grid auto-rows-max overflow-y-auto pr-0.5 content-start min-h-0 ${
            isTight
              ? 'grid-cols-2 gap-1.5 h-full'
              : 'grid-cols-2 sm:grid-cols-3 gap-2 max-h-[260px] md:max-h-[340px]'
          }`}
        >
          {filteredIds.map((id) => {
            const rank = upgrades[id] || 0;
            const isMax = rank >= MAX_META_RANK;
            const cost = getMetaUpgradeCost(id, rank);
            const canAfford = !isMax && gold >= cost;
            const selected = activeId === id;
            const info = t.metaUpgrades[id];

            return (
              <button
                key={id}
                type="button"
                data-testid={`armory-item-${id}`}
                onMouseEnter={() => retroAudio.playUiHover()}
                onClick={() => {
                  retroAudio.playUiClick();
                  setSelectedId(id);
                }}
                className={`forge-socket-tile glass-hover text-left flex flex-col cursor-pointer relative ${
                  isTight ? 'p-1.5 gap-1 min-h-[46px]' : 'p-2 gap-1.5'
                } ${selected ? 'active' : ''}`}
              >
                <div className="flex items-center gap-1.5">
                  <div
                    className={`icon-recess shrink-0 flex items-center justify-center relative ${
                      isTight ? 'w-7 h-7' : 'w-9 h-9'
                    }`}
                  >
                    <PixelSprite name={META_SPRITES[id]} scale={isTight ? 1 : 2} />
                    {canAfford && (
                      <span
                        className="absolute -top-1 -right-1 w-2 h-2 bg-[#ffcb57] border border-black"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-pixel text-white leading-tight ${
                        isTight ? 'text-[11px] truncate' : 'text-[11px] truncate'
                      }`}
                    >
                      {info.name}
                    </div>
                    <div
                      className={`font-mono-num font-bold mt-0.5 ${
                        isTight ? 'text-[11px]' : 'text-[10px]'
                      } ${
                        isMax ? 'text-[#4ade80]' : canAfford ? 'text-[#ffcb57]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {isMax ? t.maxedLabel : `${rank}/${MAX_META_RANK} · ${cost}G`}
                    </div>
                  </div>
                </div>

                <div className="pips-row" aria-hidden="true">
                  {Array.from({ length: MAX_META_RANK }, (_, i) => (
                    <span key={i} className={`pip ${i < rank ? 'filled' : ''}`} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Focused Relic Forge Pedestal Inspector */}
        <div
          data-testid="armory-inspector"
          className={`forge-panel-shell rivets relative overflow-y-auto flex flex-col justify-between min-h-0 ${
            isTight ? 'p-2 gap-1' : 'p-3.5 sm:p-4 gap-3'
          }`}
          style={{
            background:
              'radial-gradient(circle at 26% 18%, rgba(249, 115, 22, 0.16) 0%, transparent 55%), linear-gradient(180deg, #161923 0%, #0d0f15 100%)',
          }}
        >
          <div className={`flex flex-col ${isTight ? 'gap-1' : 'gap-2.5'}`}>
            <div className="flex items-center gap-2">
              <div
                className={`icon-recess shrink-0 flex items-center justify-center border-[#d99b26]/55 ${
                  isTight ? 'w-8 h-8' : 'w-14 h-14 sm:w-16 sm:h-16'
                }`}
                style={{
                  background:
                    'radial-gradient(circle at 50% 55%, rgba(255, 203, 87, 0.2) 0%, #090b10 72%)',
                }}
              >
                <PixelSprite
                  name={META_SPRITES[activeId]}
                  scale={isTight ? 2 : 3}
                  className="animate-pixel-bob"
                />
              </div>
              <div className="min-w-0 flex-1">
                {!isTight && (
                  <span className="inline-block font-mono-num uppercase tracking-wider px-1.5 py-0.5 bg-[#0a0b0f] border border-[#363d4a] text-[#ffcb57] text-[9px] mb-1">
                    {t.armoryCategories[activeCat]}
                  </span>
                )}
                <div className="flex items-baseline justify-between gap-1.5">
                  <h3
                    className={`font-pixel text-white leading-snug truncate ${
                      isTight ? 'text-xs' : 'text-sm sm:text-base'
                    }`}
                  >
                    {activeInfo.name}
                  </h3>
                  <span className={`font-mono-num text-[#94a3b8] shrink-0 ${isTight ? 'text-[11px]' : 'text-xs'}`}>
                    {activeRank}/{MAX_META_RANK}
                  </span>
                </div>
              </div>
            </div>

            <p
              className={`text-[#cbd5e1] leading-snug bg-[#0c0e13] border border-[#242933] ${
                isTight ? 'text-[11px] px-2 py-1' : 'text-xs px-2.5 py-2'
              }`}
            >
              {activeInfo.desc}
            </p>

            <div className={`grid grid-cols-2 font-mono-num ${isTight ? 'gap-1.5 text-[11px]' : 'gap-2 text-[11px]'}`}>
              <div className={`bg-[#0c0e13] border border-[#242933] ${isTight ? 'px-1.5 py-1' : 'px-2.5 py-1.5'}`}>
                <div className={`${isTight ? 'text-[11px]' : 'text-[8.5px]'} text-[#94a3b8] uppercase`}>
                  {t.armoryCurrentLabel}
                </div>
                <div className="text-white font-bold mt-0.5 truncate">
                  {formatMetaRankStat(activeId, activeRank, language)}
                </div>
              </div>
              <div className={`bg-[#0c0e13] border border-[#3a311e] ${isTight ? 'px-1.5 py-1' : 'px-2.5 py-1.5'}`}>
                <div className={`${isTight ? 'text-[11px]' : 'text-[8.5px]'} text-[#ffcb57] uppercase`}>
                  {t.armoryNextLabel}
                </div>
                <div className="text-[#86efac] font-bold mt-0.5 truncate">
                  {activeIsMax
                    ? t.maxedLabel
                    : formatMetaRankStat(activeId, activeRank + 1, language)}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="armory-upgrade-btn"
            disabled={!activeCanAfford}
            onMouseEnter={() => activeCanAfford && retroAudio.playUiHover()}
            onClick={() => onUpgrade(activeId)}
            className={`w-full px-3 font-pixel whitespace-nowrap flex items-center justify-center gap-2 shrink-0 ${
              isTight ? 'min-h-[44px] py-1.5 text-[11px]' : 'py-2.5 text-xs sm:text-sm'
            } ${
              activeIsMax
                ? 'btn-iron-nav text-[#4ade80] cursor-default'
                : activeCanAfford
                  ? 'btn-forge-start glass-hover cursor-pointer'
                  : 'bg-[#1c1f26] text-[#64748b] border border-[#383f4d] cursor-not-allowed'
            }`}
          >
            {activeIsMax ? (
              t.maxedLabel
            ) : (
              <>
                <span>
                  {t.upgradeAction} · {activeCost}
                </span>
                <PixelSprite name="coin" scale={isTight ? 1 : 2} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ArmoryModalProps {
  language: Language;
  gold: number;
  upgrades: MetaUpgrades;
  onUpgrade: (id: MetaUpgradeId) => void;
  onClose: () => void;
}

export function ArmoryModal({
  language,
  gold,
  upgrades,
  onUpgrade,
  onClose,
}: ArmoryModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose(onClose);
  const bannerUrl = useMemo(() => getModalBannerUrl('armory'), []);

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/84 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.armoryTitle}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[660px] h-[92dvh] max-h-[92dvh] p-2.5 gap-1.5'
            : 'max-w-4xl max-h-[90dvh] p-5 gap-3'
        }`}
      >
        {/* Forged Smithy Atmospheric Pixel Header */}
        <div
          className={`relative overflow-hidden border-b-2 border-[#3a2a16] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 px-3 py-1.5' : '-mx-5 -mt-5 px-5 py-3.5'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div>
              <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-sm' : 'text-lg sm:text-2xl'}`}>
                {t.armoryTitle}
              </h2>
              {!isCompact && <p className="text-xs text-[#e2e8f0] hud-text-stroke mt-0.5">{t.armorySubtitle}</p>}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                className={`ornate-frame font-mono-num flex items-center gap-1.5 ${
                  isCompact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                }`}
              >
                <PixelSprite name="coin" scale={isCompact ? 1 : 2} />
                <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  retroAudio.playUiClick();
                  trigger(onClose);
                }}
                aria-label={t.close}
                className={`cursor-pointer flex items-center justify-center ${
                  isCompact ? 'min-w-[44px] min-h-[44px] -my-2 -mr-1.5' : ''
                }`}
              >
                <span
                  className={`close-x-btn glass-hover font-pixel flex items-center justify-center ${
                    isCompact ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm'
                  }`}
                >
                  ✕
                </span>
              </button>
            </div>
          </div>
        </div>

        <ArmoryWorkshop
          language={language}
          gold={gold}
          upgrades={upgrades}
          onUpgrade={onUpgrade}
          compact={isCompact}
        />

        {!isCompact && (
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onClose);
            }}
            className="btn-iron-nav glass-hover w-full px-4 py-2 font-pixel text-xs cursor-pointer shrink-0"
          >
            {t.close}
          </button>
        )}
      </div>
    </div>
  );
}

interface UnlocksModalProps {
  language: Language;
  gold: number;
  unlocks: MetaUnlocks;
  onClose: () => void;
}

const UNLOCK_ICON_SPRITES: Record<UnlockId, SpriteName> = {
  emberTrail: SIGIL_SPRITES.emberTrail,
  ashBurst: SIGIL_SPRITES.ashBurst,
  vigilShield: SIGIL_SPRITES.vigilShield,
  twinEcho: SIGIL_SPRITES.twinEcho,
  bloodthirst: SIGIL_SPRITES.bloodthirst,
  blazing30s: 'coin',
};

export function UnlocksModal({
  language,
  gold,
  unlocks,
  onClose,
}: UnlocksModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose(onClose);
  const bannerUrl = useMemo(() => getModalBannerUrl('armory'), []);
  const unlockedCount = ALL_UNLOCK_IDS.filter((id) => unlocks[id]).length;

  return (
    <div
      data-testid="unlocks-modal"
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/84 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.unlocksModal.title}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[660px] h-[92dvh] max-h-[92dvh] p-2.5 gap-1.5'
            : 'max-w-4xl max-h-[90dvh] p-5 gap-3'
        }`}
      >
        <div
          className={`relative overflow-hidden border-b-2 border-[#3a2a16] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 px-3 py-1.5' : '-mx-5 -mt-5 px-5 py-3.5'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div>
              <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-sm' : 'text-lg sm:text-2xl'}`}>
                {t.unlocksModal.title}{' '}
                <span className="font-mono-num text-[#86efac]">
                  ({unlockedCount}/{ALL_UNLOCK_IDS.length})
                </span>
              </h2>
              {!isCompact && (
                <p className="text-xs text-[#e2e8f0] hud-text-stroke mt-0.5">
                  {t.unlocksModal.subtitle}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                className={`ornate-frame font-mono-num flex items-center gap-1.5 ${
                  isCompact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                }`}
              >
                <PixelSprite name="coin" scale={isCompact ? 1 : 2} />
                <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
              </div>
              <button
                type="button"
                data-testid="unlocks-close-btn"
                onClick={() => {
                  retroAudio.playUiClick();
                  trigger(onClose);
                }}
                aria-label={t.close}
                className={`cursor-pointer flex items-center justify-center ${
                  isCompact ? 'min-w-[44px] min-h-[44px] -my-2 -mr-1.5' : ''
                }`}
              >
                <span
                  className={`close-x-btn glass-hover font-pixel flex items-center justify-center ${
                    isCompact ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm'
                  }`}
                >
                  ✕
                </span>
              </button>
            </div>
          </div>
        </div>

        <div
          className={`grid overflow-y-auto flex-1 min-h-0 pr-0.5 ${
            isCompact ? 'grid-cols-2 gap-1.5' : 'grid-cols-1 sm:grid-cols-2 gap-2.5'
          }`}
        >
          {ALL_UNLOCK_IDS.map((unlockId) => {
            const isUnlocked = Boolean(unlocks[unlockId]);
            const item = t.unlocksModal.items[unlockId];
            const accent =
              unlockId === 'blazing30s' ? '#ffcb57' : SIGIL_COLORS[unlockId];
            return (
              <div
                key={unlockId}
                data-testid={`unlock-card-${unlockId}`}
                data-unlocked={isUnlocked ? '1' : '0'}
                className={`forge-socket-card text-left flex flex-col justify-between transition-colors ${
                  isUnlocked
                    ? 'border-[#fbbf24]/60 bg-[#12161f]'
                    : 'border-[#334155]/80 bg-[#0b0d13]/90 opacity-90'
                } ${isCompact ? 'p-2 gap-1' : 'p-3.5 gap-2'}`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`icon-recess flex items-center justify-center shrink-0 ${
                      isCompact ? 'w-8 h-8' : 'w-11 h-11'
                    } ${isUnlocked ? '' : 'grayscale opacity-70'}`}
                    style={{ borderColor: isUnlocked ? accent : '#475569' }}
                  >
                    <PixelSprite
                      name={UNLOCK_ICON_SPRITES[unlockId]}
                      scale={isCompact ? 2 : 3}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <span
                        className={`font-pixel leading-tight ${
                          isCompact ? 'text-[11px]' : 'text-xs sm:text-sm'
                        }`}
                        style={{ color: isUnlocked ? accent : '#cbd5e1' }}
                      >
                        {item.name}
                      </span>
                      <span
                        className={`font-mono-num font-bold px-1.5 py-0.5 border text-[10px] ${
                          isUnlocked
                            ? 'bg-[#14532d]/85 border-[#4ade80]/70 text-[#86efac]'
                            : 'bg-[#1e293b]/90 border-[#64748b] text-[#cbd5e1]'
                        }`}
                      >
                        {isUnlocked
                          ? t.unlocksModal.unlockedBadge
                          : t.unlocksModal.lockedBadge}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span className="font-mono-num text-[10px] text-[#94a3b8] uppercase">
                        {item.tag}
                      </span>
                      {unlockId === 'blazing30s' && (
                        <span className="font-mono-num text-[10px] font-bold bg-[#d99b26] text-[#140e06] px-1">
                          {t.unlocksModal.rewardTag}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <p className={`text-[#e2e8f0] leading-relaxed ${isCompact ? 'text-[10.5px]' : 'text-xs'}`}>
                  {item.desc}
                </p>

                <div
                  className={`border-t border-[#262b3b] pt-1 font-mono-num leading-snug ${
                    isCompact ? 'text-[10px]' : 'text-[11px]'
                  } ${isUnlocked ? 'text-[#86efac]' : 'text-[#fbbf24]'}`}
                >
                  <span className="text-[#94a3b8]">{t.unlocksModal.conditionLabel}: </span>
                  <span>{item.condition}</span>
                </div>
              </div>
            );
          })}
        </div>

        {!isCompact && (
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onClose);
            }}
            className="btn-iron-nav glass-hover w-full px-4 py-2 font-pixel text-xs cursor-pointer shrink-0"
          >
            {t.close}
          </button>
        )}
      </div>
    </div>
  );
}

interface StageClearModalProps {
  language: Language;
  summary: StageClearSummary;
  gold: number;
  upgrades: MetaUpgrades;
  onUpgradeMeta: (id: MetaUpgradeId) => void;
  onAdvanceStage: (chosenOption?: UpgradeOption) => void;
}

export function StageClearModal({
  language,
  summary,
  gold,
  upgrades,
  onUpgradeMeta,
  onAdvanceStage,
}: StageClearModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose();
  const [activeTab, setActiveTab] = useState<'reward' | 'armory'>('reward');
  const [selectedOptId, setSelectedOptId] = useState<string | null>(
    summary.draftOptions[0]?.id ?? null
  );
  const bannerUrl = useMemo(() => getModalBannerUrl('victory'), []);

  const selectedOption =
    summary.draftOptions.find((opt) => opt.id === selectedOptId) ?? summary.draftOptions[0];

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center bg-black/84 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.stageClear.title}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[680px] h-[92dvh] max-h-[92dvh] p-2.5 gap-1.5'
            : 'max-w-4xl max-h-[90dvh] p-5 gap-3'
        }`}
      >
        {/* Atmospheric Dawn Header Summary */}
        <div
          className={`relative overflow-hidden border-b-2 border-[#3b2f19] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 px-3 py-1.5' : '-mx-5 -mt-5 px-5 py-3.5'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className={`font-mono-num font-bold text-[#86efac] hud-text-stroke ${isCompact ? 'text-[11px]' : 'text-[10px] sm:text-xs'}`}>
                {t.stageClear.badge} {summary.clearedStage}/{summary.maxStages} ·{' '}
                {t.maps[summary.clearedMapId].name}
              </div>
              <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-sm' : 'text-lg sm:text-2xl'}`}>
                {t.stageClear.title}
              </h2>
              {!isCompact && <p className="text-xs text-[#e2e8f0] hud-text-stroke mt-0.5">{t.stageClear.subtitle}</p>}
            </div>

            <div className={`flex items-center gap-1.5 font-mono-num ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
              <div className="ornate-frame px-2 py-1 flex items-center gap-1.5">
                <span className="text-[#94a3b8]">{t.stageClear.bonusGoldLabel}</span>
                <span className="text-[#86efac] font-bold">+{summary.stageGoldBonus}</span>
              </div>
              <div className="ornate-frame px-2 py-1 flex items-center gap-1.5">
                <PixelSprite name="coin" scale={isCompact ? 1 : 2} />
                <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Next Stage Preview + Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-[#0b0c10] p-0.5 border border-[#2f3542]">
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                setActiveTab('reward');
              }}
              className={`glass-hover font-pixel cursor-pointer ${
                isCompact ? 'min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-3 py-1.5 text-xs'
              } ${
                activeTab === 'reward'
                  ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              {t.stageClear.rewardTab}
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                setActiveTab('armory');
              }}
              className={`glass-hover font-pixel cursor-pointer flex items-center gap-1.5 ${
                isCompact ? 'min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-3 py-1.5 text-xs'
              } ${
                activeTab === 'armory'
                  ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              <PixelSprite name="edge" scale={1} />
              <span>{t.stageClear.armoryTab}</span>
            </button>
          </div>

          <div className={`font-mono-num text-[#cbd5e1] flex items-center gap-1.5 ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
            <span>{t.stageClear.nextArenaLabel}:</span>
            <PixelSprite name={MAP_SPRITES[summary.nextMapId]} scale={isCompact ? 1 : 2} />
            <strong className="text-[#ffcb57]">{t.maps[summary.nextMapId].name}</strong>
            <span className="hidden sm:inline text-[#64748b]">·</span>
            <span className="hidden sm:inline text-[#86efac]">{t.stageClear.healNote}</span>
          </div>
        </div>

        {/* Body Content */}
        {activeTab === 'reward' ? (
          <div className={`grid grid-cols-3 overflow-y-auto flex-1 min-h-0 pr-0.5 py-0.5 ${isCompact ? 'gap-1.5' : 'gap-2.5'}`}>
            {summary.draftOptions.map((opt) => {
              let title = '';
              let subtitle = '';
              let tagLabel = opt.isNew ? t.newTag : `${t.lvShortPrefix}${opt.nextLevel}`;
              let spriteName: SpriteName = 'xbow';

              if (opt.kind === 'evolution') {
                const wid = opt.targetId as WeaponId;
                spriteName = EVOLVED_WEAPON_SPRITES[wid];
                title = t.weapons[wid].evolvedName;
                subtitle = t.weapons[wid].evolvedRole;
                tagLabel = t.evolveTag;
              } else if (opt.kind === 'weapon') {
                const wid = opt.targetId as WeaponId;
                spriteName = WEAPON_SPRITES[wid];
                title = t.weapons[wid].name;
                subtitle = opt.isNew
                  ? `${t.newWeaponPrefix} · ${t.weapons[wid].role}`
                  : `${t.lvShortPrefix}${opt.nextLevel} · ${t.upgradeBoostLabel}`;
              } else if (opt.kind === 'bonus') {
                const bid = opt.targetId as BonusUpgradeId;
                const bonusInfo = t.bonusCards[bid];
                title = bonusInfo.title;
                subtitle = bonusInfo.subtitle;
                tagLabel = bonusInfo.tag;
                spriteName =
                  bid === 'bonus_damage' ? 'edge' : bid === 'bonus_heal' ? 'heart' : 'coin';
              } else {
                const pid = opt.targetId as PassiveId;
                spriteName = PASSIVE_SPRITES[pid];
                if (opt.nextLevel > 5 && !opt.isNew) {
                  title = t.tonicTitle;
                  subtitle = t.tonicSubtitle;
                  spriteName = 'heart';
                } else {
                  title = t.passives[pid].name;
                  subtitle = `${t.passives[pid].role} (${t.lvShortPrefix}${opt.nextLevel})`;
                }
              }

              const selected = selectedOption?.id === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onMouseEnter={() => retroAudio.playUiHover()}
                  onClick={() => {
                    retroAudio.playUiClick();
                    setSelectedOptId(opt.id);
                  }}
                  className={`glass-hover text-left cursor-pointer flex flex-col justify-between transition-transform ${
                    isCompact ? 'p-2 gap-1 min-h-[44px]' : 'p-3 sm:p-4 gap-2'
                  } ${
                    selected ? 'ornate-gold -translate-y-0.5' : 'btn-iron-nav opacity-85 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div className={`flex items-center justify-between gap-1 ${isCompact ? 'mb-1' : 'mb-2'}`}>
                      <div
                        className={`icon-recess flex items-center justify-center shrink-0 ${
                          isCompact ? 'w-7 h-7' : 'w-10 h-10'
                        }`}
                      >
                        <PixelSprite name={spriteName} scale={isCompact ? 2 : 3} />
                      </div>
                      <span className={`font-mono-num font-bold text-[#ffcb57] ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                        {tagLabel}
                      </span>
                    </div>
                    <div className={`font-pixel text-white mb-0.5 ${isCompact ? 'text-[11.5px]' : 'text-xs sm:text-sm'}`}>
                      {title}
                    </div>
                    <p className={`text-[#cbd5e1] leading-snug ${isCompact ? 'text-[11px] line-clamp-2' : 'text-[11px]'}`}>
                      {subtitle}
                    </p>
                  </div>
                  <div className={`font-pixel text-[#86efac] ${isCompact ? 'text-[11px]' : 'text-[10px]'}`}>
                    {selected ? `✦ ${t.selectedBadge}` : t.selectAction}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <ArmoryWorkshop
            language={language}
            gold={gold}
            upgrades={upgrades}
            onUpgrade={onUpgradeMeta}
            compact
          />
        )}

        <button
          type="button"
          data-start="true"
          onMouseEnter={() => retroAudio.playUiHover()}
          onClick={() => {
            retroAudio.playUiClick();
            trigger(() => onAdvanceStage(selectedOption));
          }}
          className={`btn-forge-start glass-hover w-full px-4 font-pixel cursor-pointer shrink-0 ${
            isCompact ? 'min-h-[44px] py-2 text-xs' : 'py-2.5 sm:py-3 text-xs sm:text-sm'
          }`}
        >
          ▸ {t.stageClear.continueBtn} ({t.stageLabel} {summary.clearedStage + 1}/{summary.maxStages})
        </button>
      </div>
    </div>
  );
}

interface HandbookModalProps {
  language: Language;
  onClose: () => void;
}

type HandbookTabId = 'all' | 'skills' | 'enemies' | 'weapons';

export function HandbookModal({ language, onClose }: HandbookModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose(onClose);
  const bannerUrl = useMemo(() => getModalBannerUrl('handbook'), []);
  const [activeTab, setActiveTab] = useState<HandbookTabId>('all');
  const heroIds: HeroId[] = ['ranger', 'pyro', 'volt', 'reaper', 'paladin'];
  const enemyIds: Array<keyof typeof t.handbookEnemies> = [
    'slime',
    'bat',
    'wasp',
    'spider',
    'bomber',
    'skeleton',
    'shieldman',
    'wraith',
    'leech',
    'mender',
    'mage',
    'golem',
    'treantBoss',
    'crimsonBoss',
    'overlord',
    'boss',
    'bangHau',
    'viemMa',
    'docHau',
    'loiVuong',
  ];
  const pickupIds: Array<'gem' | 'coin' | 'heart' | 'chest' | 'magnet' | 'torch'> = [
    'gem',
    'coin',
    'heart',
    'chest',
    'magnet',
    'torch',
  ];
  const weaponIds: WeaponId[] = [
    'pulse',
    'blades',
    'arc',
    'nova',
    'seeker',
    'cleaver',
    'mine',
    'lance',
    'flail',
    'lamp',
  ];
  const passiveIds: PassiveId[] = [
    'haste',
    'magnet',
    'might',
    'vitality',
    'ward',
    'eye',
    'horn',
    'regen',
    'clover',
  ];
  const envSprites: Array<{ sprite: SpriteName; labelVi: string; labelEn: string }> = [
    { sprite: 'bellTower', labelVi: 'Chuông Trấn Hồn', labelEn: 'Soul Bell' },
    { sprite: 'lavaForge', labelVi: 'Lò Dung Nham', labelEn: 'Lava Forge' },
    { sprite: 'crystalNode', labelVi: 'Tinh Thể Sét', labelEn: 'Arc Crystal' },
    { sprite: 'candelabra', labelVi: 'Giá Nến Cổ', labelEn: 'Candelabra' },
    { sprite: 'stainedGlass', labelVi: 'Kính Màu Đỏ', labelEn: 'Stained Glass' },
    { sprite: 'crystalTeal', labelVi: 'Tinh Thể Băng', labelEn: 'Teal Crystal' },
    { sprite: 'furnace', labelVi: 'Lò Rèn Hắc Ám', labelEn: 'Smelter' },
    { sprite: 'campfire', labelVi: 'Lửa Trại Băng', labelEn: 'Campfire' },
  ];

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/84 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.handbookTitle}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[660px] h-[92dvh] max-h-[92dvh] p-2.5'
            : 'max-w-3xl max-h-[88dvh] p-5 sm:p-6'
        }`}
      >
        {/* Candlelit Library Archive Pixel Header */}
        <div
          className={`relative overflow-hidden border-b-2 border-[#2a3346] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 px-3 py-1.5 mb-2' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 py-3.5 mb-3'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="relative z-10 flex items-center justify-between gap-3">
            <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-sm' : 'text-lg sm:text-xl'}`}>
              {t.handbookTitle}
            </h2>
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                trigger(onClose);
              }}
              aria-label={t.close}
              className={`cursor-pointer flex items-center justify-center ${
                isCompact ? 'min-w-[44px] min-h-[44px] -my-2 -mr-1.5' : ''
              }`}
            >
              <span
                className={`close-x-btn glass-hover font-pixel flex items-center justify-center ${
                  isCompact ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm'
                }`}
              >
                ✕
              </span>
            </button>
          </div>
        </div>

        {/* Quick Filter Bar (All / Hero Skills / Enemies / Weapons) */}
        <div
          className={`flex items-center gap-1.5 shrink-0 flex-wrap ${
            isCompact ? 'mb-1.5' : 'mb-2.5'
          }`}
          role="tablist"
          aria-label={t.handbookTitle}
        >
          {(
            [
              { id: 'all', label: t.skillsUi.allTabLabel },
              { id: 'skills', label: t.skillsUi.heroSkillsSection },
              { id: 'enemies', label: t.skillsUi.enemiesTabLabel },
              { id: 'weapons', label: t.skillsUi.weaponsTabLabel },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`handbook-tab-${tab.id}`}
                onClick={() => {
                  retroAudio.playUiClick();
                  setActiveTab(tab.id);
                }}
                className={`border font-pixel cursor-pointer whitespace-nowrap transition-colors ${
                  isCompact ? 'px-2 py-1 text-[10.5px] min-h-[30px]' : 'px-2.5 py-1 text-[11px]'
                } ${
                  active
                    ? 'bg-[#2b210e] border-[#f2cf7e] text-[#ffcb57]'
                    : 'bg-[#141713] border-[#595241] text-[#cbd5e1] hover:border-[#d99b38]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className={`overflow-y-auto flex-1 min-h-0 pr-1 text-left ${isCompact ? 'space-y-2.5' : 'space-y-4'}`}>
          <div
            className={`forge-panel-shell text-[#e2e8f0] leading-relaxed border-l-4 border-l-[#d99b26] ${
              isCompact ? 'p-2 text-[11px]' : 'p-3 text-xs'
            }`}
          >
            {t.handbookTip}
          </div>

          {activeTab === 'all' && (
            <section>
              <h3 className={`font-pixel text-[#ffcb57] mb-1.5 ${isCompact ? 'text-xs' : 'text-xs'}`}>
                {t.handbookSections.heroes}
              </h3>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {heroIds.map((id) => (
                  <div
                    key={id}
                    className={`forge-socket-card flex flex-col items-center text-center gap-1 ${
                      isCompact ? 'p-1.5' : 'p-2'
                    }`}
                  >
                    <div
                      className={`icon-recess w-full flex items-center justify-center gap-1 ${
                        isCompact ? 'h-9' : 'h-14'
                      }`}
                    >
                      <PixelSprite name={HERO_SPRITES[id]} scale={isCompact ? 2 : 3} frame={0} />
                      {!isCompact && <PixelSprite name={HERO_SPRITES[id]} scale={3} frame={1} />}
                    </div>
                    <div className={`font-pixel text-white leading-tight ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                      {t.heroes[id].name}
                    </div>
                    <div className={`text-[#94a3b8] ${isCompact ? 'text-[11px]' : 'text-[10px]'}`}>
                      {t.heroes[id].weaponLine}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'skills') && (
            <section data-testid="handbook-hero-skills">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <h3 className={`font-pixel text-[#ffcb57] ${isCompact ? 'text-xs' : 'text-xs'}`}>
                  {t.skillsUi.heroSkillsSection}
                </h3>
                <span
                  className={`font-mono-num text-[#f2cf7e] bg-[#141713] border border-[#595241] px-2 py-0.5 ${
                    isCompact ? 'text-[11px]' : 'text-[11px]'
                  }`}
                >
                  {t.skillsUi.unlockScheduleLabel}
                </span>
              </div>
              <div
                data-testid="handbook-aim-hint"
                className="mb-2 bg-[#0e110e] border border-[#595241]/80 px-2.5 py-1.5 text-[11px] text-[#cbd5e1] leading-snug space-y-0.5"
              >
                <div>{t.skillsUi.aimControlHintPc}</div>
                <div className="text-[#f2cf7e]">{t.skillsUi.aimControlHintMobile}</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {heroIds.map((id) => (
                  <div
                    key={id}
                    className={`forge-socket-card flex flex-col gap-1.5 ${
                      isCompact ? 'p-2' : 'p-2.5'
                    }`}
                  >
                    <div className="flex items-center gap-2 border-b border-[#2a3346] pb-1.5">
                      <div className="icon-recess w-9 h-9 flex items-center justify-center shrink-0">
                        <PixelSprite name={HERO_SPRITES[id]} scale={2} frame={0} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel text-xs text-white truncate">
                          {t.heroes[id].name}
                        </div>
                        <div className="text-[10.5px] text-[#94a3b8] truncate">
                          {t.heroes[id].role}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {HERO_SKILL_SLOTS.map((slot) => {
                        const skillId = HERO_SKILL_IDS[id][slot];
                        const skillMeta = t.heroSkills[skillId];
                        const keyLabel = t.skillsUi.keys[slot];
                        const rankText = SKILL_UNLOCK_MILESTONES[slot].rankLevels
                          .map((lv) => `${t.skillsUi.unlockAtPrefix}${lv}`)
                          .join('/');
                        return (
                          <div key={slot} className="flex items-start gap-2">
                            <div className="icon-recess relative w-7 h-7 p-1 flex items-center justify-center shrink-0">
                              <SkillPixelIcon skillId={skillId} />
                              <span className="absolute -top-[1px] -left-[1px] px-[2px] bg-[#080a08]/95 font-mono-num text-[8px] font-bold text-[#f2cf7e] leading-none">
                                {keyLabel}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-pixel text-[11px] text-[#f2cf7e] truncate">
                                  {skillMeta.name}
                                </span>
                                <span className="font-mono-num text-[10px] text-[#94a3b8] shrink-0">
                                  {rankText}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#cbd5e1] leading-snug">
                                {skillMeta.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="bg-[#0b0e0b] border border-[#595241]/70 px-2 py-1 text-[11px] leading-snug">
                      <span className="font-pixel text-[#ffd35a] mr-1.5">
                        ★ {t.skillsUi.comboLabel}:
                      </span>
                      <span className="text-[#e2e8f0]">{t.heroCombos[id]}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'enemies') && (
            <section>
            <h3 className={`font-pixel text-[#ffcb57] mb-1.5 ${isCompact ? 'text-xs' : 'text-xs'}`}>
              {t.handbookSections.enemies}
            </h3>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {enemyIds.map((id) => (
                <div
                  key={id}
                  className={`forge-socket-card text-center flex flex-col items-center ${
                    isCompact ? 'p-1.5' : 'p-2'
                  }`}
                >
                  <div
                    className={`icon-recess w-full flex items-center justify-center gap-1 mb-1 ${
                      isCompact ? 'h-10' : 'h-14'
                    }`}
                  >
                    {isBossHandbookId(id) ? (
                      <BossSpriteCanvas
                        bossKey={BOSS_HANDBOOK_KEY_MAP[id]}
                        compact={isCompact}
                        alt={t.handbookEnemies[id].name}
                      />
                    ) : (
                      <PixelSprite name={id as SpriteName} scale={isCompact ? 2 : 3} />
                    )}
                  </div>
                  <div className={`font-pixel text-white ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                    {t.handbookEnemies[id].name}
                  </div>
                  <div className={`text-[#94a3b8] leading-tight mt-0.5 ${isCompact ? 'text-[11px]' : 'text-[10px]'}`}>
                    {t.handbookEnemies[id].desc}
                  </div>
                </div>
              ))}
            </div>
          </section>
          )}

          {activeTab === 'all' && (
            <section>
            <h3 className={`font-pixel text-[#ffcb57] mb-1.5 ${isCompact ? 'text-xs' : 'text-xs'}`}>
              {t.handbookSections.pickups}
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2 mb-1.5">
              {pickupIds.map((id) => (
                <div
                  key={id}
                  className={`forge-socket-card text-center flex flex-col items-center ${
                    isCompact ? 'p-1.5' : 'p-2'
                  }`}
                >
                  <div
                    className={`icon-recess w-full flex items-center justify-center mb-1 ${
                      isCompact ? 'h-8' : 'h-12'
                    }`}
                  >
                    <PixelSprite name={id} scale={isCompact ? 2 : 3} />
                  </div>
                  <div className={`font-pixel text-white ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                    {t.handbookPickups[id].name}
                  </div>
                  <div className={`text-[#94a3b8] leading-tight mt-0.5 ${isCompact ? 'text-[11px]' : 'text-[10px]'}`}>
                    {t.handbookPickups[id].desc}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {envSprites.map((item) => (
                <div
                  key={item.sprite}
                  className="forge-socket-card p-1 text-center flex flex-col items-center"
                >
                  <div className={`icon-recess w-full flex items-center justify-center mb-0.5 ${isCompact ? 'h-7' : 'h-10'}`}>
                    <PixelSprite name={item.sprite} scale={isCompact ? 1 : 2} />
                  </div>
                  <span className={`${isCompact ? 'text-[11px]' : 'text-[8.5px]'} text-[#cbd5e1] leading-tight`}>
                    {language === 'vi' ? item.labelVi : item.labelEn}
                  </span>
                </div>
              ))}
            </div>
          </section>
          )}

          {(activeTab === 'all' || activeTab === 'weapons') && (
            <section>
            <h3 className={`font-pixel text-[#ffcb57] mb-1.5 ${isCompact ? 'text-xs' : 'text-xs'}`}>
              {t.handbookSections.weapons}
            </h3>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {weaponIds.map((id) => (
                <div
                  key={id}
                  className={`forge-socket-card text-center flex flex-col items-center ${
                    isCompact ? 'p-1.5' : 'p-2'
                  }`}
                >
                  <div
                    className={`icon-recess w-full flex items-center justify-center gap-1 mb-1 ${
                      isCompact ? 'h-8' : 'h-12'
                    }`}
                  >
                    <PixelSprite name={WEAPON_SPRITES[id]} scale={isCompact ? 1 : 2} />
                    <PixelSprite name={EVOLVED_WEAPON_SPRITES[id]} scale={isCompact ? 1 : 2} />
                  </div>
                  <div className={`font-pixel text-white leading-tight ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                    {t.weapons[id].name}
                  </div>
                  <div className={`text-[#ffcb57] mt-0.5 leading-tight ${isCompact ? 'text-[11px]' : 'text-[10px]'}`}>
                    ★ {t.weapons[id].evolvedName}
                  </div>
                </div>
              ))}
            </div>
          </section>
          )}

          {(activeTab === 'all' || activeTab === 'weapons') && (
            <section>
            <h3 className={`font-pixel text-[#ffcb57] mb-1.5 ${isCompact ? 'text-xs' : 'text-xs'}`}>
              {t.handbookSections.passivesAndArmory}
            </h3>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {passiveIds.map((id) => (
                <div key={id} className={`forge-socket-card flex items-center gap-1.5 ${isCompact ? 'p-1.5' : 'p-2'}`}>
                  <div className={`icon-recess flex items-center justify-center shrink-0 ${isCompact ? 'w-7 h-7' : 'w-10 h-10'}`}>
                    <PixelSprite name={PASSIVE_SPRITES[id]} scale={isCompact ? 1 : 2} />
                  </div>
                  <div className="min-w-0">
                    <div className={`font-pixel text-white truncate ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                      {t.passives[id].name}
                    </div>
                    <div className={`text-[#94a3b8] truncate ${isCompact ? 'text-[11px]' : 'text-[10px]'}`}>
                      {t.passives[id].role}
                    </div>
                  </div>
                </div>
              ))}
              {ALL_META_UPGRADE_IDS.map((id) => (
                <div key={id} className={`forge-socket-card flex items-center gap-1.5 ${isCompact ? 'p-1.5' : 'p-2'}`}>
                  <div className={`icon-recess flex items-center justify-center shrink-0 ${isCompact ? 'w-7 h-7' : 'w-10 h-10'}`}>
                    <PixelSprite name={META_SPRITES[id]} scale={isCompact ? 1 : 2} />
                  </div>
                  <div className="min-w-0">
                    <div className={`font-pixel text-white truncate ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                      {t.metaUpgrades[id].name}
                    </div>
                    <div className={`text-[#94a3b8] truncate ${isCompact ? 'text-[11px]' : 'text-[10px]'}`}>
                      {t.metaUpgrades[id].desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
          )}
        </div>

        {!isCompact && (
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onClose);
            }}
            className="btn-iron-nav glass-hover w-full px-4 py-2.5 font-pixel text-xs mt-3 cursor-pointer shrink-0"
          >
            {t.close}
          </button>
        )}
      </div>
    </div>
  );
}

interface PauseModalProps {
  language: Language;
  weaponBranches?: WeaponBranches;
  sigils?: SigilId[];
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onOpenTutorial?: () => void;
  onTitle: () => void;
}

export function PauseModal({
  language,
  weaponBranches,
  sigils,
  onResume,
  onRestart,
  onOpenSettings,
  onOpenTutorial,
  onTitle,
}: PauseModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact, isMobile } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose();
  const bannerUrl = useMemo(() => getModalBannerUrl('pause'), []);
  const branchEntries = (
    Object.entries(weaponBranches ?? {}) as Array<[WeaponId, WeaponBranchChoice]>
  ).filter(([, choice]) => choice === 'A' || choice === 'B');
  const branchTextDict = t.weaponBranches as Partial<
    Record<WeaponId, { A: { name: string; desc: string }; B: { name: string; desc: string } }>
  >;

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center safe-modal-pad-lg bg-black/82 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t.pausedTitle}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full text-center flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[360px] max-h-[92dvh] p-3'
            : 'max-w-sm max-h-[90dvh] p-5 sm:p-6'
        }`}
      >
        {/* Sanctuary Torchlit Banner */}
        <div
          className={`relative overflow-hidden border-b-2 border-[#343b48] shrink-0 ${
            isCompact ? '-mx-3 -mt-3 px-3 pt-2 pb-1.5 mb-2' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 pt-4 pb-3.5 mb-4'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="relative z-10 flex flex-col items-center">
            <div className="flex items-center justify-center gap-2.5 mb-1">
              <PixelSprite name="torch" scale={isCompact ? 1 : 2} className="animate-pixel-bob" />
              <PixelSprite name="relicShield" scale={isCompact ? 2 : 3} />
              <PixelSprite name="torch" scale={isCompact ? 1 : 2} className="animate-pixel-bob" />
            </div>
            <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-base' : 'text-2xl mb-0.5'}`}>
              {t.pausedTitle}
            </h2>
            <p className={`text-[#cbd5e1] hud-text-stroke ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
              {t.pausedHint}
            </p>
            <div
              data-testid="pause-skill-hint"
              className={`mt-1 px-2 py-0.5 bg-[#080a08]/80 border border-[#595241] font-mono-num text-[#f2cf7e] hud-text-stroke leading-snug ${
                isCompact ? 'text-[11px]' : 'text-[11px]'
              }`}
            >
              <div>{t.skillsUi.pauseSkillHint}</div>
              <div className="text-[#cbd5e1] font-sans">
                {isMobile ? t.skillsUi.aimControlHintMobile : t.skillsUi.aimControlHintPc}
              </div>
              {branchEntries.length > 0 && (
                <div
                  data-testid="pause-weapon-branches"
                  className="mt-0.5 pt-0.5 border-t border-[#595241]/60 text-[#86efac] font-sans"
                >
                  {t.pauseBranchLabel}:{' '}
                  {branchEntries
                    .map(([wid, choice]) => {
                      const bName = branchTextDict[wid]?.[choice]?.name ?? `${choice}`;
                      return `${t.weapons[wid].name} (${bName})`;
                    })
                    .join(' · ')}
                </div>
              )}
              {sigils && sigils.length > 0 && (
                <div
                  data-testid="pause-sigils"
                  className="mt-0.5 pt-0.5 border-t border-[#595241]/60 text-left font-sans space-y-0.5"
                >
                  <div className="text-[#fb923c] font-semibold">
                    {t.pauseSigilsLabel} ({sigils.length}/{MAX_SIGILS}):
                  </div>
                  {sigils.map((sid) => (
                    <div key={sid} className="text-[#e2e8f0] leading-tight">
                      <span className="font-semibold" style={{ color: SIGIL_COLORS[sid] }}>
                        {t.sigils[sid].name}:
                      </span>{' '}
                      {t.sigils[sid].desc}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`flex flex-col overflow-y-auto flex-1 min-h-0 ${isCompact ? 'gap-1.5' : 'gap-2.5'}`}>
          <button
            type="button"
            onMouseEnter={() => retroAudio.playUiHover()}
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onResume);
            }}
            className={`btn-forge-start glass-hover px-4 font-pixel cursor-pointer whitespace-nowrap shrink-0 ${
              isCompact ? 'min-h-[44px] py-2 text-xs' : 'py-2.5 sm:py-3 text-sm'
            }`}
          >
            ▶ {t.resume}
          </button>
          {onOpenTutorial ? (
            <div className="grid grid-cols-2 gap-1.5 shrink-0">
              <button
                type="button"
                onMouseEnter={() => retroAudio.playUiHover()}
                onClick={() => {
                  retroAudio.playUiClick();
                  onOpenSettings();
                }}
                className={`btn-iron-nav glass-hover px-3 font-pixel cursor-pointer whitespace-nowrap min-h-[44px] ${
                  isCompact ? 'py-1.5 text-[11px]' : 'py-2.5 text-xs'
                }`}
              >
                {t.settings}
              </button>
              <button
                type="button"
                data-testid="pause-tutorial-btn"
                onMouseEnter={() => retroAudio.playUiHover()}
                onClick={() => {
                  retroAudio.playUiClick();
                  onOpenTutorial();
                }}
                className={`btn-iron-nav glass-hover px-3 font-pixel cursor-pointer whitespace-nowrap min-h-[44px] ${
                  isCompact ? 'py-1.5 text-[11px]' : 'py-2.5 text-xs'
                }`}
              >
                {t.tutorialBtn}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onMouseEnter={() => retroAudio.playUiHover()}
              onClick={() => {
                retroAudio.playUiClick();
                onOpenSettings();
              }}
              className={`btn-iron-nav glass-hover px-4 font-pixel cursor-pointer whitespace-nowrap shrink-0 ${
                isCompact ? 'min-h-[44px] py-1.5 text-[11px]' : 'py-2.5 text-xs'
              }`}
            >
              {t.settings}
            </button>
          )}
          <button
            type="button"
            onMouseEnter={() => retroAudio.playUiHover()}
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onRestart);
            }}
            className={`btn-iron-nav glass-hover px-4 font-pixel cursor-pointer whitespace-nowrap shrink-0 ${
              isCompact ? 'min-h-[44px] py-1.5 text-[11px]' : 'py-2.5 text-xs'
            }`}
          >
            {t.restartRun}
          </button>
          <button
            type="button"
            onMouseEnter={() => retroAudio.playUiHover()}
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onTitle);
            }}
            className={`btn-iron-nav glass-hover px-4 font-pixel cursor-pointer whitespace-nowrap shrink-0 ${
              isCompact ? 'min-h-[44px] py-1.5 text-[11px]' : 'py-2.5 text-xs'
            }`}
          >
            {t.backToTitle}
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  language: Language;
  muted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  screenShake: boolean;
  touchMode: TouchControlMode;
  showSaveIndicator: boolean;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onToggleScreenShake: () => void;
  onChangeTouchMode: (mode: TouchControlMode) => void;
  onToggleShowSaveIndicator: () => void;
  onClose: () => void;
}

export function SettingsModal({
  language,
  muted,
  musicEnabled,
  sfxEnabled,
  musicVolume,
  sfxVolume,
  screenShake,
  touchMode,
  showSaveIndicator,
  onChangeLanguage,
  onToggleMute,
  onToggleMusic,
  onToggleSfx,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleScreenShake,
  onChangeTouchMode,
  onToggleShowSaveIndicator,
  onClose,
}: SettingsModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose(onClose);
  const bannerUrl = useMemo(() => getModalBannerUrl('pause'), []);
  const musicPct = Math.round(musicVolume * 100);
  const sfxPct = Math.round(sfxVolume * 100);

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/84 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
    >
      <div
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[600px] max-h-[94dvh] p-2.5 gap-1.5'
            : 'max-w-lg max-h-[90dvh] p-5 sm:p-6'
        }`}
      >
        <div
          className={`relative overflow-hidden border-b-2 border-[#343b48] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 px-3 py-1.5' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 py-3 mb-4'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="relative z-10 flex items-center justify-between">
            <h2 className={`font-pixel text-[#ffcb57] hud-text-stroke ${isCompact ? 'text-sm' : 'text-xl'}`}>
              {t.settingsTitle}
            </h2>
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                trigger(onClose);
              }}
              aria-label={t.close}
              className={`cursor-pointer flex items-center justify-center ${
                isCompact ? 'min-w-[44px] min-h-[44px] -my-2 -mr-1.5' : ''
              }`}
            >
              <span
                className={`close-x-btn glass-hover font-pixel flex items-center justify-center ${
                  isCompact ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm'
                }`}
              >
                ✕
              </span>
            </button>
          </div>
        </div>

        <div
          className={`overflow-y-auto flex-1 min-h-0 pr-0.5 ${
            isCompact ? 'grid grid-cols-2 gap-1.5' : 'flex flex-col gap-2.5 mb-4'
          }`}
        >
          <div
            className={`forge-socket-card flex items-center justify-between gap-2 ${
              isCompact ? 'col-span-2 px-2.5 py-1.5' : 'p-3'
            }`}
          >
            <span className={`font-semibold text-white ${isCompact ? 'text-[11px]' : 'text-sm'}`}>
              {t.languageLabel}
            </span>
            <div className="flex items-center gap-1 p-0.5 bg-[#0b0c10] border border-[#2f3542] shrink-0">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playUiClick();
                  onChangeLanguage('vi');
                }}
                className={`deploy-btn-sm glass-hover font-pixel cursor-pointer ${
                  isCompact ? 'min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-3 py-1.5 text-xs'
                } ${
                  language === 'vi'
                    ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.playUiClick();
                  onChangeLanguage('en');
                }}
                className={`deploy-btn-sm glass-hover font-pixel cursor-pointer ${
                  isCompact ? 'min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-3 py-1.5 text-xs'
                } ${
                  language === 'en'
                    ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Music Toggle + 0-100% Volume Slider */}
          <div className={`forge-socket-card flex flex-col ${isCompact ? 'gap-1 px-2.5 py-1.5' : 'gap-1.5 p-3'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`font-semibold text-white ${isCompact ? 'text-[11px]' : 'text-sm'}`}>
                {t.bgMusicLabel}
              </span>
              <button
                type="button"
                data-testid="toggle-music-btn"
                onClick={() => {
                  onToggleMusic();
                  retroAudio.playUiClick();
                }}
                className={`deploy-btn-sm glass-hover font-pixel cursor-pointer border-2 shrink-0 ${
                  isCompact ? 'min-w-[48px] min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-4 py-1 text-xs'
                } ${
                  musicEnabled && !muted
                    ? 'bg-[#2a3f28] border-[#56a847] text-[#dcfce7]'
                    : 'bg-[#1a1d23] border-[#383f4d] text-[#94a3b8]'
                }`}
              >
                {musicEnabled ? t.audioOn : t.audioOff}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`text-[#94a3b8] shrink-0 ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                {t.musicVolumeLabel}
              </span>
              <input
                type="range"
                data-testid="slider-music-volume"
                min={0}
                max={100}
                step={5}
                value={musicPct}
                aria-label={t.musicVolumeLabel}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="flex-1 min-w-0 accent-[#ffcb57] cursor-pointer h-5"
              />
              <span className={`font-mono-num text-[#ffcb57] font-bold w-9 text-right shrink-0 ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                {musicPct}%
              </span>
            </div>
          </div>

          {/* SFX Toggle + 0-100% Volume Slider */}
          <div className={`forge-socket-card flex flex-col ${isCompact ? 'gap-1 px-2.5 py-1.5' : 'gap-1.5 p-3'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`font-semibold text-white ${isCompact ? 'text-[11px] leading-tight' : 'text-sm'}`}>
                {t.sfxSoundLabel}
              </span>
              <button
                type="button"
                data-testid="toggle-sfx-btn"
                onClick={() => {
                  onToggleSfx();
                  retroAudio.playUiClick();
                }}
                className={`deploy-btn-sm glass-hover font-pixel cursor-pointer border-2 shrink-0 ${
                  isCompact ? 'min-w-[48px] min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-4 py-1 text-xs'
                } ${
                  sfxEnabled && !muted
                    ? 'bg-[#2a3f28] border-[#56a847] text-[#dcfce7]'
                    : 'bg-[#1a1d23] border-[#383f4d] text-[#94a3b8]'
                }`}
              >
                {sfxEnabled ? t.audioOn : t.audioOff}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`text-[#94a3b8] shrink-0 ${isCompact ? 'text-[11px]' : 'text-[11px]'}`}>
                {t.sfxVolumeLabel}
              </span>
              <input
                type="range"
                data-testid="slider-sfx-volume"
                min={0}
                max={100}
                step={5}
                value={sfxPct}
                aria-label={t.sfxVolumeLabel}
                onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                className="flex-1 min-w-0 accent-[#ffcb57] cursor-pointer h-5"
              />
              <span className={`font-mono-num text-[#ffcb57] font-bold w-9 text-right shrink-0 ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                {sfxPct}%
              </span>
            </div>
          </div>

          <div className={`forge-socket-card flex items-center justify-between gap-2 ${isCompact ? 'px-2.5 py-1.5' : 'p-3'}`}>
            <span className={`font-semibold text-white ${isCompact ? 'text-[11px]' : 'text-sm'}`}>
              {t.audioLabel}
            </span>
            <button
              type="button"
              data-testid="toggle-master-audio-btn"
              onClick={() => {
                onToggleMute();
                retroAudio.playUiClick();
              }}
              className={`deploy-btn-sm glass-hover font-pixel cursor-pointer border-2 shrink-0 ${
                isCompact ? 'min-w-[48px] min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-4 py-1 text-xs'
              } ${
                !muted
                  ? 'bg-[#2a3f28] border-[#56a847] text-[#dcfce7]'
                  : 'bg-[#1a1d23] border-[#383f4d] text-[#94a3b8]'
              }`}
            >
              {!muted ? t.audioOn : t.audioOff}
            </button>
          </div>

          <div className={`forge-socket-card flex items-center justify-between gap-2 ${isCompact ? 'px-2.5 py-1.5' : 'p-3'}`}>
            <span className={`font-semibold text-white ${isCompact ? 'text-[11px]' : 'text-sm'}`}>
              {t.screenShakeLabel}
            </span>
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                onToggleScreenShake();
              }}
              className={`deploy-btn-sm glass-hover font-pixel cursor-pointer border-2 shrink-0 ${
                isCompact ? 'min-w-[48px] min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-4 py-1 text-xs'
              } ${
                screenShake
                  ? 'bg-[#2a3f28] border-[#56a847] text-[#dcfce7]'
                  : 'bg-[#1a1d23] border-[#383f4d] text-[#94a3b8]'
              }`}
            >
              {screenShake ? t.onLabel : t.offLabel}
            </button>
          </div>

          {/* Touch Joystick / Mobile Control Override for AI Studio Preview Testing */}
          <div
            className={`forge-socket-card flex items-center justify-between gap-2 ${
              isCompact ? 'col-span-2 px-2.5 py-1.5' : 'p-3'
            }`}
          >
            <span className={`font-semibold text-white ${isCompact ? 'text-[11px]' : 'text-sm'}`}>
              {t.touchControlsLabel}
            </span>
            <div
              className="flex items-center gap-1 p-0.5 bg-[#0b0c10] border border-[#2f3542] shrink-0"
              role="radiogroup"
              aria-label={t.touchControlsLabel}
            >
              {(['auto', 'on', 'off'] as const).map((mode) => {
                const active = touchMode === mode;
                const label =
                  mode === 'auto'
                    ? t.touchAuto
                    : mode === 'on'
                      ? t.touchOn
                      : t.touchOff;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`touch-mode-${mode}`}
                    onMouseEnter={() => retroAudio.playUiHover()}
                    onClick={() => {
                      retroAudio.playUiClick();
                      onChangeTouchMode(mode);
                    }}
                    className={`deploy-btn-sm glass-hover font-pixel cursor-pointer ${
                      isCompact ? 'min-w-[46px] min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-2.5 py-1 text-xs'
                    } ${
                      active
                        ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                        : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`forge-socket-card flex items-center justify-between gap-2 ${
              isCompact ? 'col-span-2 px-2.5 py-1.5' : 'p-3'
            }`}
          >
            <span className={`font-semibold text-white ${isCompact ? 'text-[11px]' : 'text-sm'}`}>
              {t.settingSaveIndicator}
            </span>
            <button
              type="button"
              data-testid="toggle-save-indicator-btn"
              onClick={() => {
                retroAudio.playUiClick();
                onToggleShowSaveIndicator();
              }}
              className={`deploy-btn-sm glass-hover font-pixel cursor-pointer border-2 shrink-0 ${
                isCompact ? 'min-w-[48px] min-h-[44px] -my-2 px-2.5 text-[11px]' : 'px-4 py-1 text-xs'
              } ${
                showSaveIndicator
                  ? 'bg-[#2a3f28] border-[#56a847] text-[#dcfce7]'
                  : 'bg-[#1a1d23] border-[#383f4d] text-[#94a3b8]'
              }`}
            >
              {showSaveIndicator ? t.onLabel : t.offLabel}
            </button>
          </div>
        </div>

        <button
          type="button"
          data-testid="settings-close-btn"
          onMouseEnter={() => retroAudio.playUiHover()}
          onClick={() => {
            retroAudio.playUiClick();
            trigger(onClose);
          }}
          className={`btn-forge-start glass-hover w-full px-4 font-pixel cursor-pointer shrink-0 ${
            isCompact ? 'min-h-[44px] py-1.5 text-xs' : 'py-2.5 text-sm'
          }`}
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  language: Language;
  summary: RunSummary;
  onContinueEndless?: () => void;
  onPlayAgain: () => void;
  onTitle: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GameOverModal({
  language,
  summary,
  onContinueEndless,
  onPlayAgain,
  onTitle,
}: GameOverModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose();
  const isVictory = summary.outcome === 'victory';
  const isNewRecord = summary.score > 0 && summary.score >= summary.bestScore;
  const sortedWeapons = [...summary.weapons].sort((a, b) => b.damageDealt - a.damageDealt);
  const skillDamageTotal = Math.max(0, Math.round(summary.skillDamageDealt ?? 0));
  const maxWeaponDmg = Math.max(
    1,
    skillDamageTotal,
    ...sortedWeapons.map((w) => w.damageDealt)
  );
  const bannerUrl = useMemo(
    () => getModalBannerUrl(isVictory ? 'victory' : 'defeat'),
    [isVictory]
  );

  const modeLabel =
    summary.mode === 'endless'
      ? t.modeEndless
      : summary.mode === 'campaign'
        ? `${t.modeCampaign} (${t.stageLabel} ${summary.campaignStage}/5)`
        : t.modeStandard;

  return (
    <div
      data-testid="gameover-modal"
      className={`fixed inset-0 z-30 flex items-center justify-center bg-black/84 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? t.dawnTitle : t.flameOutTitle}
    >
      <div
        className={`relative w-full text-center overflow-hidden flex flex-col rivets ${
          isVictory ? 'pixel-frame-gold' : 'pixel-frame-crimson'
        } ${closing ? 'modal-panel-exit' : 'modal-panel-enter'} ${
          isCompact
            ? 'max-w-[540px] max-h-[94dvh] p-2.5 gap-1.5'
            : 'max-w-xl max-h-[92dvh] p-5 sm:p-6'
        }`}
      >
        {/* Full-Bleed Atmospheric Dawn / Blood-Moon Scene Header */}
        <div
          className={`relative overflow-hidden border-b-2 shrink-0 ${
            isVictory ? 'border-[#5a4114]' : 'border-[#4a151b]'
          } ${isCompact ? '-mx-2.5 -mt-2.5 px-2.5 pt-1.5 pb-1' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 pt-4 pb-3.5 mb-3.5'}`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-90 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div
            className="victory-aura-spin absolute left-1/2 top-1/2 w-80 h-80 pointer-events-none opacity-25"
            style={{
              background: isVictory
                ? 'repeating-conic-gradient(from 0deg, rgba(255,203,87,0.48) 0deg 12deg, transparent 12deg 30deg)'
                : 'repeating-conic-gradient(from 0deg, rgba(239,68,68,0.38) 0deg 10deg, transparent 10deg 30deg)',
              maskImage: 'radial-gradient(circle, black 16%, transparent 66%)',
              WebkitMaskImage: 'radial-gradient(circle, black 16%, transparent 66%)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col items-center">
            <div className="flex items-center gap-2 mb-0.5">
              <span
                className={`px-2 py-0.5 border font-pixel uppercase tracking-widest ${
                  isCompact ? 'text-[11px]' : 'text-[10px]'
                } ${
                  isVictory
                    ? 'bg-[#2b2316]/95 border-[#ffcb57] text-[#fef08a]'
                    : 'bg-[#2a0c0e]/95 border-[#ef4444] text-[#fecaca]'
                }`}
              >
                {isVictory ? t.victoryTitle : t.defeatTitle}
              </span>
              {isNewRecord && (
                <span
                  className={`px-1.5 py-0.5 bg-[#422006]/95 border border-[#fde047] font-mono-num font-bold text-[#fde047] ${
                    isCompact ? 'text-[11px]' : 'text-[9.5px]'
                  }`}
                >
                  ★ {t.bestScore}
                </span>
              )}
            </div>

            {/* Pixel Framed Crest Trio */}
            {!isCompact && (
              <div className="flex items-center justify-center gap-3 my-0.5">
                <PixelSprite
                  name={isVictory ? 'torch' : 'torchOut'}
                  scale={3}
                  className={isVictory ? 'animate-pixel-bob' : 'opacity-80'}
                />
                <div
                  className={`icon-recess flex items-center justify-center border-2 w-14 h-14 ${
                    isVictory ? 'border-[#ffcb57] bg-[#211a0e]' : 'border-[#b91c1c] bg-[#1a0b0e]'
                  }`}
                >
                  <PixelSprite
                    name={isVictory ? 'trophy' : 'skull'}
                    scale={4}
                    className={isVictory ? 'animate-pixel-bob' : ''}
                  />
                </div>
                <PixelSprite
                  name={isVictory ? 'torch' : 'torchOut'}
                  scale={3}
                  className={isVictory ? 'animate-pixel-bob' : 'opacity-80'}
                />
              </div>
            )}

            <h2
              className={`font-pixel tracking-wider hud-text-stroke mt-0.5 ${
                isCompact ? 'text-base' : 'text-2xl sm:text-3xl'
              } ${isVictory ? 'text-[#ffcb57]' : 'text-[#fca5a5]'}`}
            >
              {isVictory ? t.dawnTitle : t.flameOutTitle}
            </h2>
            <p className={`text-[#f1f5f9] hud-text-stroke mt-0.5 ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
              {t.reasons[summary.reasonKey]}
            </p>
            <div className={`text-[#cbd5e1] hud-text-stroke mt-0.5 font-mono-num ${isCompact ? 'text-[11px]' : 'text-[10.5px]'}`}>
              {t.maps[summary.mapId].name} · {modeLabel} · {t.difficulties[summary.difficulty].name}
            </div>
          </div>
        </div>

        <div className="relative z-10 overflow-y-auto flex-1 min-h-0 pr-0.5 flex flex-col gap-1.5">
          {/* 4 Pixel Stat Plaques */}
          <div className={`grid grid-cols-4 ${isCompact ? 'gap-1' : 'gap-2 mb-2'}`}>
            <div className={`forge-socket-card ${isCompact ? 'p-1' : 'p-2.5'}`}>
              <div className={`${isCompact ? 'text-[11px]' : 'text-[8px]'} font-pixel text-[#94a3b8] mb-0.5`}>{t.timeStat}</div>
              <div className={`font-mono-num font-bold text-white ${isCompact ? 'text-xs' : 'text-sm sm:text-base'}`}>
                {formatClock(summary.elapsedSeconds)}
              </div>
            </div>
            <div className={`forge-socket-card ${isCompact ? 'p-1' : 'p-2.5'}`}>
              <div className={`${isCompact ? 'text-[11px]' : 'text-[8px]'} font-pixel text-[#94a3b8] mb-0.5`}>{t.killsStat}</div>
              <div className={`font-mono-num font-bold text-[#86efac] ${isCompact ? 'text-xs' : 'text-sm sm:text-base'}`}>
                {summary.kills.toLocaleString()}
              </div>
            </div>
            <div className={`forge-socket-card ${isCompact ? 'p-1' : 'p-2.5'}`}>
              <div className={`${isCompact ? 'text-[11px]' : 'text-[8px]'} font-pixel text-[#94a3b8] mb-0.5`}>{t.scoreStat}</div>
              <div className={`font-mono-num font-bold text-[#ffcb57] ${isCompact ? 'text-xs' : 'text-sm sm:text-base'}`}>
                {summary.score.toLocaleString()}
              </div>
            </div>
            <div className={`forge-socket-card ${isCompact ? 'p-1' : 'p-2.5'}`}>
              <div className={`${isCompact ? 'text-[11px]' : 'text-[8px]'} font-pixel text-[#94a3b8] mb-0.5`}>{t.goldStat}</div>
              <div className={`font-mono-num font-bold text-[#fbbf24] inline-flex items-center justify-center gap-1 ${isCompact ? 'text-xs' : 'text-sm sm:text-base'}`}>
                <PixelSprite name="coin" scale={isCompact ? 1 : 2} />
                <span>+{summary.goldEarned.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Pixel Weapon & Hero Skill Damage Breakdown */}
          {(sortedWeapons.length > 0 || summary.skillDamageDealt !== undefined) && (
            <div className={`forge-socket-card text-left ${isCompact ? 'p-1.5' : 'p-3 mb-2'}`}>
              <div className={`font-pixel text-[#ffcb57] ${isCompact ? 'text-[11px] mb-1' : 'text-[11px] mb-2'}`}>
                {t.damageBreakdownTitle}
              </div>
              <div className={`flex flex-col overflow-y-auto ${isCompact ? 'gap-1 max-h-[82px]' : 'gap-2 max-h-[156px]'}`}>
                {sortedWeapons.map((w) => {
                  const weaponText = t.weapons[w.id];
                  const name = w.evolved ? weaponText.evolvedName : weaponText.name;
                  const spriteName = w.evolved
                    ? EVOLVED_WEAPON_SPRITES[w.id]
                    : WEAPON_SPRITES[w.id];
                  const pct = Math.max(4, Math.round((w.damageDealt / maxWeaponDmg) * 100));
                  return (
                    <div
                      key={w.id}
                      className={`grid items-center ${
                        isCompact ? 'grid-cols-[26px_1fr_56px] gap-1.5' : 'grid-cols-[34px_1fr_64px] gap-2.5'
                      }`}
                    >
                      <div
                        className={`icon-recess flex items-center justify-center ${
                          isCompact ? 'w-6 h-6' : 'w-8 h-8'
                        }`}
                      >
                        <PixelSprite name={spriteName} scale={isCompact ? 1 : 2} />
                      </div>
                      <div className="min-w-0">
                        <div className={`flex items-center gap-1.5 mb-0.5 ${isCompact ? 'text-[11px]' : 'text-xs mb-1'}`}>
                          <span className="text-white font-semibold truncate">{name}</span>
                          {w.evolved ? (
                            <span className={`font-mono-num font-bold bg-[#d99b26] text-[#140e06] px-1 ${isCompact ? 'text-[11px]' : 'text-[8.5px]'}`}>
                              ★ {t.evolveTag}
                            </span>
                          ) : (
                            <span className={`${isCompact ? 'text-[11px]' : 'text-[9px]'} font-mono-num text-[#94a3b8]`}>
                              {t.lvShortPrefix}
                              {w.level}
                            </span>
                          )}
                        </div>
                        <div className="h-2 w-full bg-[#090a0d] border border-[#272b35] p-[1px]">
                          <div
                            className="h-full transition-[width] duration-300"
                            style={{
                              width: `${w.damageDealt > 0 ? pct : 0}%`,
                              backgroundColor: w.evolved ? '#fbbf24' : w.color,
                            }}
                          />
                        </div>
                      </div>
                      <span className={`text-right font-mono-num text-[#ffcb57] font-bold ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                        {w.damageDealt.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>

              {summary.skillDamageDealt !== undefined && (
                <div
                  data-testid="gameover-skill-damage"
                  className={`grid items-center border-t border-[#2a3346] ${
                    isCompact
                      ? 'grid-cols-[26px_1fr_56px] gap-1.5 pt-1 mt-1'
                      : 'grid-cols-[34px_1fr_64px] gap-2.5 pt-2 mt-2'
                  }`}
                >
                  <div
                    className={`icon-recess flex items-center justify-center p-1 ${
                      isCompact ? 'w-6 h-6' : 'w-8 h-8'
                    }`}
                  >
                    <SkillPixelIcon skillId={HERO_SKILL_IDS[summary.heroId].ultimate} />
                  </div>
                  <div className="min-w-0">
                    <div className={`flex items-center gap-1.5 mb-0.5 ${isCompact ? 'text-[11px]' : 'text-xs mb-1'}`}>
                      <span className="text-[#f2cf7e] font-semibold truncate">
                        {t.skillsUi.skillDamageLabel}
                      </span>
                      <span className="font-mono-num text-[9px] text-[#94a3b8]">
                        Q/E/F
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#090a0d] border border-[#272b35] p-[1px]">
                      <div
                        className="h-full transition-[width] duration-300"
                        style={{
                          width: `${
                            skillDamageTotal > 0
                              ? Math.max(4, Math.round((skillDamageTotal / maxWeaponDmg) * 100))
                              : 0
                          }%`,
                          backgroundColor: HEROES[summary.heroId].accentColor,
                        }}
                      />
                    </div>
                  </div>
                  <span className={`text-right font-mono-num text-[#f2cf7e] font-bold ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                    {skillDamageTotal.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          )}

          {summary.newlyUnlocked && summary.newlyUnlocked.length > 0 && (
            <div
              data-testid="gameover-newly-unlocked"
              className={`forge-socket-card text-left border-[#fbbf24]/70 ${
                isCompact ? 'p-1.5' : 'p-2.5 mb-2'
              }`}
            >
              <div
                className={`font-pixel text-[#ffcb57] ${
                  isCompact ? 'text-[10.5px] mb-1' : 'text-[11px] mb-1.5'
                }`}
              >
                ✦ {t.unlocksModal.newUnlocksTitle}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {summary.newlyUnlocked.map((unlockId) => {
                  const item = t.unlocksModal.items[unlockId];
                  return (
                    <div
                      key={unlockId}
                      data-testid={`gameover-unlock-${unlockId}`}
                      className="flex items-center gap-1.5 px-2 py-1 bg-[#14171f] border border-[#fbbf24]/50"
                    >
                      <PixelSprite name={UNLOCK_ICON_SPRITES[unlockId]} scale={1} />
                      <span className="font-semibold text-[#fef08a] text-xs">{item.name}</span>
                      {unlockId === 'blazing30s' && (
                        <span className="font-mono-num text-[10px] font-bold bg-[#d99b26] text-[#140e06] px-1">
                          {t.unlocksModal.rewardTag}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className={`font-mono-num text-[#cbd5e1] ${isCompact ? 'text-[11px]' : 'text-[11px] mb-2'}`}>
            {t.waveLabel} {summary.wave} · {t.lvShortPrefix}
            {summary.level} · {t.bestScore} {summary.bestScore.toLocaleString()}
            {summary.bossHpRemainingRatio > 0 && !isVictory
              ? ` · ${t.bossHpRemaining} ${Math.round(summary.bossHpRemainingRatio * 100)}%`
              : ''}
          </div>
        </div>

        <div className="relative z-10 flex flex-row gap-2 shrink-0">
          {isVictory && summary.mode === 'standard' && onContinueEndless && (
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                trigger(onContinueEndless);
              }}
              className={`btn-forge-start glass-hover flex-1 px-3 font-pixel cursor-pointer whitespace-nowrap ${
                isCompact ? 'min-h-[44px] py-1.5 text-[11px]' : 'py-2.5 text-xs sm:text-sm'
              }`}
            >
              {t.continueEndless}
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onPlayAgain);
            }}
            className={`${
              isVictory && summary.mode === 'standard' && onContinueEndless
                ? 'btn-iron-nav'
                : 'btn-forge-start flex-1'
            } glass-hover px-4 font-pixel cursor-pointer whitespace-nowrap ${
              isCompact ? 'min-h-[44px] py-1.5 text-[11px]' : 'py-2.5 text-xs sm:text-sm'
            }`}
          >
            {t.playAgain}
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              trigger(onTitle);
            }}
            className={`btn-iron-nav glass-hover px-4 font-pixel cursor-pointer whitespace-nowrap ${
              isCompact ? 'min-h-[44px] py-1.5 text-[11px]' : 'py-2.5 text-xs'
            }`}
          >
            {t.titleBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

function TutorialPixelScene({
  pageId,
  language,
  compact,
}: {
  pageId: TutorialPageId;
  language: Language;
  compact: boolean;
}) {
  const spriteScale = compact ? 2 : 3;
  const smallScale = compact ? 1 : 2;
  const isVi = language === 'vi';

  return (
    <div
      data-testid={`tutorial-scene-${pageId}`}
      aria-hidden="true"
      className={`relative overflow-hidden border-2 border-[#343b48] bg-[#090c10] flex items-center justify-center shrink-0 select-none ${
        compact ? 'h-[124px] w-full' : 'h-[138px] w-full'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 48%, rgba(217, 155, 56, 0.14) 0%, rgba(9, 12, 16, 0.96) 76%)',
      }}
    >
      {/* Corner pixel floor grid accent */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #232a36 1px, transparent 1px), linear-gradient(to bottom, #232a36 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      />

      {pageId === 'goal' && (
        <div className="relative z-10 flex flex-col items-center gap-2">
          <div className="flex items-end gap-3">
            <div className="tut-flame-flicker">
              <PixelSprite name="torch" scale={smallScale} />
            </div>
            <div className="tut-bob">
              <PixelSprite name="archer" scale={spriteScale} />
            </div>
            <div className="flex items-end gap-2 tut-patrol">
              <PixelSprite name="slime" scale={smallScale} />
              <PixelSprite name="skeleton" scale={smallScale} />
            </div>
          </div>
          <div className="font-mono-num text-[10px] font-bold tracking-wide text-[#ffcb57] bg-[#12161c]/90 border border-[#475569] px-2 py-0.5">
            420s · 5 {isVi ? 'Ải' : 'Stages'} · ∞
          </div>
        </div>
      )}

      {pageId === 'controls' && (
        <div className="relative z-10 flex items-center justify-around w-full px-3 gap-2">
          {/* Left: Joystick / WASD + Hero */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-full border-2 border-[#64748b] bg-[#0f1318] flex items-center justify-center relative">
              <div className="w-4 h-4 rounded-full bg-[#ffd35a] border border-[#140e06] tut-patrol" />
            </div>
            <span className="font-mono-num text-[9.5px] font-bold text-[#cbd5e1]">
              WASD / JOYSTICK
            </span>
          </div>

          {/* Center: Hero dashing */}
          <div className="tut-dash-slide flex items-center gap-1">
            <span className="w-2 h-2 bg-[#f59e0b]/40 inline-block" />
            <span className="w-2.5 h-2.5 bg-[#fbbf24]/70 inline-block" />
            <PixelSprite name="knight" scale={spriteScale} />
          </div>

          {/* Right: Dash + Skill slots */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-1">
              {(['Q', 'E', 'F'] as const).map((k) => (
                <span
                  key={k}
                  className="font-mono-num text-[9.5px] font-bold px-1.5 py-0.5 bg-[#1a2029] border border-[#d99b38] text-[#ffcb57]"
                >
                  {k}
                </span>
              ))}
            </div>
            <span className="font-mono-num text-[9.5px] font-bold text-[#86efac]">
              {isVi ? 'SPACE · LƯỚT/CHẠY' : 'SPACE · DASH/SPRINT'}
            </span>
          </div>
        </div>
      )}

      {pageId === 'pickups' && (
        <div className="relative z-10 flex flex-col items-center gap-2">
          <div className="flex items-center gap-3">
            <div className="tut-bob" style={{ animationDelay: '0ms' }}>
              <PixelSprite name="gem" scale={spriteScale} />
            </div>
            <div className="tut-bob" style={{ animationDelay: '180ms' }}>
              <PixelSprite name="coin" scale={spriteScale} />
            </div>
            <div className="tut-bob" style={{ animationDelay: '360ms' }}>
              <PixelSprite name="heart" scale={spriteScale} />
            </div>
            <div className="tut-bob" style={{ animationDelay: '540ms' }}>
              <PixelSprite name="magnet" scale={spriteScale} />
            </div>
            <div className="tut-bob relative" style={{ animationDelay: '720ms' }}>
              <PixelSprite name="chest" scale={spriteScale} />
            </div>
          </div>
          <div className="font-mono-num text-[10px] font-semibold text-[#cbd5e1] bg-[#12161c]/90 border border-[#3c4356] px-2 py-0.5">
            XP · {isVi ? 'Vàng' : 'Gold'} · HP · {isVi ? 'Rương Boss' : 'Boss Chest'}
          </div>
        </div>
      )}

      {pageId === 'levelup' && (
        <div className="relative z-10 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <div className="flex flex-col items-center p-1 bg-[#141920] border border-[#475569]">
              <PixelSprite name="xbow" scale={smallScale} />
              <span className="font-mono-num text-[9px] text-[#ffcb57] font-bold">Lv.5</span>
            </div>
            <span className="font-pixel text-xs text-[#94a3b8]">+</span>
            <div className="flex flex-col items-center p-1 bg-[#141920] border border-[#475569]">
              <PixelSprite name="boots" scale={smallScale} />
              <span className="font-mono-num text-[9px] text-[#86efac] font-bold">Lv.1</span>
            </div>
            <span className="font-pixel text-xs text-[#ffcb57]">▸</span>
            <div className="tut-bob flex flex-col items-center p-1 bg-[#2b1f0e] border-2 border-[#fbbf24]">
              <PixelSprite name="bignbow" scale={smallScale} />
              <span className="font-pixel text-[8.5px] text-[#fde047]">
                {isVi ? 'THỨC TỈNH' : 'EVOLVE'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 font-mono-num text-[9.5px] text-[#cbd5e1]">
            <span className="inline-flex items-center gap-1">
              <PixelSprite name="edge" scale={1} /> +3%
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <PixelSprite name="heart" scale={1} /> +35
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <PixelSprite name="coin" scale={1} /> +25G
            </span>
          </div>
        </div>
      )}

      {pageId === 'flame' && (
        <div className="relative z-10 flex flex-col items-center w-[86%] gap-2">
          <div className="flex items-center gap-2">
            <div className="tut-flame-flicker">
              <PixelSprite name="burn" scale={smallScale} />
            </div>
            <span className="font-mono-num text-xs font-bold text-[#fde047]">
              0 ── 33 ── 66 ── 100
            </span>
          </div>
          <div className="relative w-full h-4 bg-[#14161a] border-2 border-[#595241] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#9a3412] via-[#f97316] to-[#fde047] tut-flame-flicker"
              style={{ width: '82%' }}
            />
            <span className="absolute inset-y-0 left-[33.3%] w-[2px] bg-[#0b0c10]" />
            <span className="absolute inset-y-0 left-[66.6%] w-[2px] bg-[#0b0c10]" />
          </div>
          <div className="grid grid-cols-3 w-full text-center font-mono-num text-[9.5px] font-bold">
            <span className="text-[#94a3b8]">
              {isVi ? 'Tàn x0.7 Sáng' : 'Ember 0.7x'}
            </span>
            <span className="text-[#fbbf24]">
              {isVi ? 'Cháy x1.1 ST' : 'Burn 1.1x'}
            </span>
            <span className="text-[#fde047]">
              {isVi ? 'Bùng x1.2 ST' : 'Blaze 1.2x'}
            </span>
          </div>
        </div>
      )}

      {pageId === 'flameActions' && (
        <div className="relative z-10 flex items-center justify-center gap-2.5 w-full px-3">
          <div className="flex flex-col items-center px-2 py-1.5 bg-[#181c22] border-2 border-[#d97706]">
            <span className="font-pixel text-[10px] text-[#fff6dc]">[Z] {isVi ? 'ĐỔI' : 'REROLL'}</span>
            <span className="font-mono-num text-[9.5px] font-bold text-[#fbbf24]">-20 🔥</span>
          </div>
          <div className="tut-bob flex flex-col items-center px-2.5 py-1.5 bg-[#261a0e] border-2 border-[#fbbf24]">
            <PixelSprite name="saw" scale={smallScale} />
            <span className="font-mono-num text-[10px] font-bold text-[#86efac]">
              Lv.2 ▸ Lv.4
            </span>
          </div>
          <div className="flex flex-col items-center px-2 py-1.5 bg-[#2a150c] border-2 border-[#ea580c]">
            <span className="font-pixel text-[10px] text-[#fff6dc]">[X] {isVi ? 'NUNG' : 'FORGE'}</span>
            <span className="font-mono-num text-[9.5px] font-bold text-[#fb923c]">-40 🔥</span>
          </div>
        </div>
      )}

      {pageId === 'branches' && (
        <div className="relative z-10 flex items-center justify-center gap-2 w-full px-2">
          <div className="flex flex-col items-center p-1 bg-[#141920] border border-[#595241]">
            <PixelSprite name="xbow" scale={smallScale} />
            <span className="font-mono-num text-[9.5px] font-bold text-[#ffcb57]">Lv.3</span>
          </div>
          <span className="font-pixel text-xs text-[#94a3b8]">▸</span>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-[#131d29] border border-[#60a5fa] tut-bob">
              <span className="font-mono-num text-[9.5px] font-bold text-[#60a5fa]">[1] A</span>
              <span className="font-mono-num text-[9.5px] text-[#e2e8f0]">
                {isVi ? 'Xuyên +3' : 'Pierce +3'}
              </span>
            </div>
            <div
              className="flex items-center gap-1.5 px-2 py-1 bg-[#12211a] border border-[#4ade80] tut-bob"
              style={{ animationDelay: '350ms' }}
            >
              <span className="font-mono-num text-[9.5px] font-bold text-[#4ade80]">[2] B</span>
              <span className="font-mono-num text-[9.5px] text-[#e2e8f0]">
                {isVi ? 'Nảy x2 (160px)' : 'Bounce x2 (160px)'}
              </span>
            </div>
          </div>
        </div>
      )}

      {pageId === 'boss' && (
        <div className="relative z-10 flex items-center justify-between w-full px-4">
          <div className="relative flex items-center">
            {/* Boss + floating golden crown */}
            <div className="relative flex flex-col items-center">
              <div className="tut-bob -mb-1 z-10">
                <PixelSprite name="relicCrown" scale={1} />
              </div>
              <BossSpriteCanvas bossKey="hacVuong" compact={true} alt="" />
            </div>
            {/* 110 degree / 110px red warning cone */}
            <svg
              width="66"
              height="68"
              viewBox="0 0 66 68"
              className="tut-cone-warn -ml-2 pointer-events-none origin-left"
              aria-hidden="true"
            >
              <path
                d="M 2 34 L 58 6 A 64 64 0 0 1 58 62 Z"
                fill="rgba(239, 68, 68, 0.34)"
                stroke="#ef4444"
                strokeWidth="2"
              />
            </svg>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="tut-dash-slide">
              <PixelSprite name="archer" scale={smallScale} />
            </div>
            <span className="font-mono-num text-[9.5px] font-bold text-[#fca5a5]">
              110° · 110px · &gt;260px
            </span>
          </div>
        </div>
      )}

      {pageId === 'sigils' && (
        <div className="relative z-10 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <PixelSprite name="chest" scale={smallScale} />
            <span className="font-mono-num text-[10px] font-bold text-[#ffcb57]">
              ▸ 3/3 {isVi ? 'ẤN BOSS' : 'SIGILS'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {(
              [
                ['burn', '#fb923c'],
                ['nova', '#f87171'],
                ['relicShield', '#7dd3fc'],
                ['relicFang', '#e11d48'],
                ['relicHourglass', '#c084fc'],
              ] as const
            ).map(([sprite, color], idx) => (
              <div
                key={sprite}
                className="tut-bob p-1 bg-[#14171f] border"
                style={{ borderColor: color, animationDelay: `${idx * 160}ms` }}
              >
                <PixelSprite name={sprite} scale={smallScale} />
              </div>
            ))}
          </div>
        </div>
      )}

      {pageId === 'bonfire' && (
        <div className="relative z-10 flex items-center justify-around w-full px-4">
          <div className="flex items-center gap-1 tut-arrow-beacon">
            <span className="font-pixel text-xs text-[#fb923c]">▶</span>
            <PixelSprite name="burn" scale={1} />
          </div>
          <div className="relative flex items-center justify-center w-20 h-20">
            <div className="tut-ring-pulse absolute inset-0 rounded-full border-2 border-dashed border-[#fb923c]" />
            <div className="tut-flame-flicker">
              <PixelSprite name="campfire" scale={smallScale} />
            </div>
          </div>
          <div className="flex flex-col font-mono-num text-[9.5px] font-bold gap-0.5 text-left">
            <span className="text-[#86efac]">[1] +30% HP</span>
            <span className="text-[#fbbf24]">[2] 100 🔥</span>
            <span className="text-[#fda4af]">[3] -20% ▸ Ấn</span>
          </div>
        </div>
      )}

      {pageId === 'tips' && (
        <div className="relative z-10 flex items-center justify-between w-full px-5">
          {/* Lit torch safe pocket */}
          <div
            className="flex items-end gap-2 px-3 py-2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 210, 74, 0.28) 0%, rgba(255, 210, 74, 0) 72%)',
            }}
          >
            <div className="tut-flame-flicker">
              <PixelSprite name="torch" scale={smallScale} />
            </div>
            <PixelSprite name="archer" scale={smallScale} />
          </div>

          {/* Glowing monster eyes in outer shadow */}
          <div className="flex flex-col gap-2.5 pr-1">
            {[
              ['#ff4a3a', '0ms'],
              ['#ffd24a', '400ms'],
              ['#8ae8f0', '800ms'],
            ].map(([eyeColor, delay]) => (
              <div
                key={eyeColor}
                className="tut-eyes-blink flex items-center gap-1.5"
                style={{ animationDelay: delay }}
              >
                <span
                  className="w-2 h-1.5 inline-block"
                  style={{
                    backgroundColor: eyeColor,
                    boxShadow: `0 0 8px ${eyeColor}`,
                  }}
                />
                <span
                  className="w-2 h-1.5 inline-block"
                  style={{
                    backgroundColor: eyeColor,
                    boxShadow: `0 0 8px ${eyeColor}`,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface TutorialModalProps {
  language: Language;
  pageIndex: number;
  slideDir: 'next' | 'prev';
  onChangePage: (nextIndex: number) => void;
  onClose: () => void;
  onOpenHandbook: () => void;
}

export function TutorialModal({
  language,
  pageIndex,
  slideDir,
  onChangePage,
  onClose,
  onOpenHandbook,
}: TutorialModalProps) {
  const t = TRANSLATIONS[language];
  const { isCompact } = useViewportProfile();
  const { closing, trigger } = useAnimatedClose(onClose);
  const bannerUrl = useMemo(() => getModalBannerUrl('handbook'), []);
  const swipeStartXRef = useRef<number | null>(null);

  const totalPages = TUTORIAL_PAGE_IDS.length;
  const safeIndex = Math.max(0, Math.min(totalPages - 1, pageIndex));
  const pageId = TUTORIAL_PAGE_IDS[safeIndex];
  const pageCopy = t.tutorialModal.pages[pageId];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === totalPages - 1;

  const goPrev = () => {
    if (isFirst || closing) return;
    retroAudio.playUiClick();
    onChangePage(safeIndex - 1);
  };

  const goNext = () => {
    if (isLast || closing) return;
    retroAudio.playUiClick();
    onChangePage(safeIndex + 1);
  };

  return (
    <div
      data-testid="tutorial-modal"
      className={`fixed inset-0 z-[45] flex items-center justify-center bg-black/84 ${
        closing ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
      } ${isCompact ? 'safe-modal-pad' : 'safe-modal-pad-lg'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.tutorialModal.title}
    >
      <div
        onPointerDown={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest('button')) {
            swipeStartXRef.current = null;
            return;
          }
          swipeStartXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeStartXRef.current === null) return;
          const dx = e.clientX - swipeStartXRef.current;
          swipeStartXRef.current = null;
          const delta = resolveTutorialSwipeDelta(dx, 36);
          if (delta === 1 && !isLast) {
            goNext();
          } else if (delta === -1 && !isFirst) {
            goPrev();
          }
        }}
        className={`forge-panel-gold rivets relative overflow-hidden w-full flex flex-col touch-pan-y ${
          closing ? 'modal-panel-exit' : 'modal-panel-enter'
        } ${
          isCompact
            ? 'max-w-[630px] max-h-[92dvh] p-2.5 gap-1.5'
            : 'max-w-xl max-h-[90dvh] p-5 sm:p-6 gap-3'
        }`}
      >
        {/* Header Banner */}
        <div
          className={`relative overflow-hidden border-b-2 border-[#343b48] shrink-0 ${
            isCompact ? '-mx-2.5 -mt-2.5 px-3 py-1.5' : '-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 py-3'
          }`}
        >
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <PixelSprite name="torch" scale={isCompact ? 1 : 2} />
              <div className="min-w-0">
                <h2
                  className={`font-pixel text-[#ffcb57] hud-text-stroke truncate ${
                    isCompact ? 'text-xs' : 'text-lg sm:text-xl'
                  }`}
                >
                  {t.tutorialModal.title}
                </h2>
                <div className="font-mono-num text-[10px] text-[#cbd5e1] hud-text-stroke truncate">
                  {t.tutorialModal.pageLabel} {safeIndex + 1}/{totalPages} · {pageCopy.tag}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="tutorial-skip-btn"
                onClick={() => {
                  retroAudio.playUiClick();
                  trigger(onClose);
                }}
                className={`btn-iron-nav glass-hover font-pixel cursor-pointer flex items-center justify-center ${
                  isCompact ? 'min-h-[44px] -my-1.5 px-2.5 text-[10.5px]' : 'h-9 px-3 text-[11px]'
                }`}
              >
                {t.tutorialModal.skipBtn}
              </button>
              <button
                type="button"
                data-testid="tutorial-close-btn"
                aria-label={t.close}
                onClick={() => {
                  retroAudio.playUiClick();
                  trigger(onClose);
                }}
                className={`cursor-pointer flex items-center justify-center ${
                  isCompact ? 'min-w-[44px] min-h-[44px] -my-1.5 -mr-1.5' : ''
                }`}
              >
                <span
                  className={`close-x-btn glass-hover font-pixel flex items-center justify-center ${
                    isCompact ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm'
                  }`}
                >
                  X
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Animated Page Content (no internal scroll: fits <= 1 viewport height) */}
        <div
          key={`${pageId}-${safeIndex}`}
          className={`${slideDir === 'next' ? 'tut-slide-next' : 'tut-slide-prev'} flex-1 min-h-0 ${
            isCompact
              ? 'grid grid-cols-[195px_minmax(0,1fr)] items-center gap-2.5'
              : 'flex flex-col gap-3'
          }`}
        >
          <TutorialPixelScene pageId={pageId} language={language} compact={isCompact} />

          <div className="flex flex-col justify-center min-w-0 text-left">
            <h3
              className={`font-pixel text-[#f2cf7e] hud-text-stroke leading-snug ${
                isCompact ? 'text-xs mb-1' : 'text-base sm:text-lg mb-2'
              }`}
            >
              {pageCopy.title}
            </h3>
            <ul className={`list-none p-0 m-0 flex flex-col ${isCompact ? 'gap-1' : 'gap-2'}`}>
              {pageCopy.lines.map((line, idx) => (
                <li
                  key={idx}
                  className={`flex items-start gap-1.5 text-[#e2e8f0] leading-snug ${
                    isCompact ? 'text-[11px]' : 'text-xs sm:text-sm'
                  }`}
                >
                  <span className="text-[#fbbf24] shrink-0 font-mono-num" aria-hidden="true">
                    ▸
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Progress Dots */}
        <div className="flex items-center justify-center gap-1.5 shrink-0" role="tablist" aria-label={t.tutorialModal.pageLabel}>
          {TUTORIAL_PAGE_IDS.map((pid, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={pid}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${t.tutorialModal.pageLabel} ${idx + 1}`}
                data-testid={`tutorial-dot-${idx}`}
                onClick={() => {
                  if (idx === safeIndex || closing) return;
                  retroAudio.playUiClick();
                  onChangePage(idx);
                }}
                className={`cursor-pointer p-1 flex items-center justify-center ${
                  isCompact ? 'min-w-[22px] min-h-[24px]' : 'min-w-[24px] min-h-[24px]'
                }`}
              >
                <span
                  className={`block transition-all duration-200 ${
                    active ? 'w-5 h-2 bg-[#ffcb57]' : 'w-2 h-2 bg-[#475569] hover:bg-[#94a3b8]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Bottom Navigation Bar (44px+ touch targets) */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            data-testid="tutorial-prev-btn"
            disabled={isFirst || closing}
            onClick={goPrev}
            className={`min-h-[44px] px-3 font-pixel text-xs flex items-center justify-center whitespace-nowrap ${
              isFirst
                ? 'bg-[#12151b] border-2 border-[#2a303d] text-[#475569] cursor-not-allowed'
                : 'btn-iron-nav glass-hover cursor-pointer'
            }`}
          >
            ◀ {t.tutorialModal.prevBtn}
          </button>

          <span className="hidden sm:inline font-mono-num text-[10px] text-[#94a3b8] text-center truncate">
            {isCompact ? t.tutorialModal.swipeHint : t.tutorialModal.keysHint}
          </span>

          {isLast ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="tutorial-open-handbook-btn"
                disabled={closing}
                onClick={() => {
                  retroAudio.playUiClick();
                  trigger(onOpenHandbook);
                }}
                className={`btn-iron-nav glass-hover min-h-[44px] px-3 font-pixel cursor-pointer whitespace-nowrap ${
                  isCompact ? 'text-[11px]' : 'text-xs'
                }`}
              >
                {t.tutorialModal.openHandbookBtn}
              </button>
              <button
                type="button"
                data-testid="tutorial-finish-btn"
                disabled={closing}
                onClick={() => {
                  retroAudio.playUiClick();
                  trigger(onClose);
                }}
                className={`btn-forge-start glass-hover min-h-[44px] px-3.5 font-pixel cursor-pointer whitespace-nowrap ${
                  isCompact ? 'text-[11px]' : 'text-xs sm:text-sm'
                }`}
              >
                ▶ {t.tutorialModal.finishBtn}
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="tutorial-next-btn"
              disabled={closing}
              onClick={goNext}
              className={`btn-forge-start glass-hover min-h-[44px] px-4 font-pixel cursor-pointer whitespace-nowrap ${
                isCompact ? 'text-xs' : 'text-xs sm:text-sm'
              }`}
            >
              {t.tutorialModal.nextBtn} ▶
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
