import { useState } from 'react';
import { retroAudio } from '../game/audio';
import { TRANSLATIONS } from '../game/i18n';
import { ALL_META_UPGRADE_IDS, MAX_META_RANK, getMetaUpgradeCost } from '../game/rules';
import {
  EVOLVED_WEAPON_SPRITES,
  HERO_SPRITES,
  META_SPRITES,
  PASSIVE_SPRITES,
  WEAPON_SPRITES,
  type SpriteName,
} from '../game/sprites';
import type {
  HeroId,
  Language,
  MetaUpgradeId,
  MetaUpgrades,
  PassiveId,
  RunSummary,
  StageClearSummary,
  TouchControlMode,
  UpgradeOption,
  WeaponId,
} from '../game/types';
import { PixelSprite } from './PixelSprite';

interface LevelUpModalProps {
  language: Language;
  level: number;
  options: UpgradeOption[];
  onPick: (option: UpgradeOption) => void;
}

export function LevelUpModal({ language, level, options, onPick }: LevelUpModalProps) {
  const t = TRANSLATIONS[language];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/80 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={t.chooseUpgrade}
    >
      <div className="ornate-gold rivets modal-panel-enter w-full max-w-2xl p-4 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="text-center mb-3 sm:mb-5">
          <div className="font-pixel text-xs text-[#86efac] mb-1">
            {t.levelReached} {level}
          </div>
          <h2 className="font-pixel text-lg sm:text-2xl text-[#ffcb57]">{t.chooseUpgrade}</h2>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {options.map((opt, idx) => {
            let title = '';
            let subtitle = '';
            let tagLabel = opt.isNew ? t.newTag : `${t.lvShortPrefix}${opt.nextLevel}`;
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
              subtitle = opt.isNew
                ? `${t.newWeaponPrefix} · ${w.role}`
                : `${t.lvShortPrefix}${opt.nextLevel} · ${t.upgradeBoostLabel}`;
              if (opt.pairedPassive) {
                synergyLine = `${t.evolveHintPrefix}: ${t.passives[opt.pairedPassive].name}`;
              }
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
                subtitle = `${p.role} (${t.lvShortPrefix}${opt.nextLevel})`;
              }
            }

            const isEvolution = opt.kind === 'evolution';

            return (
              <button
                key={opt.id}
                type="button"
                onMouseEnter={() => retroAudio.playUiHover()}
                onClick={() => {
                  retroAudio.playUiClick();
                  onPick(opt);
                }}
                className={`glass-hover text-left p-2.5 sm:p-4 cursor-pointer flex flex-col justify-between gap-2 transition-transform hover:-translate-y-0.5 ${
                  isEvolution ? 'ornate-gold' : 'btn-iron-nav'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 mb-2">
                    <div className="icon-recess w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center shrink-0">
                      <PixelSprite name={spriteName} scale={3} />
                    </div>
                    <span
                      className={`font-mono-num text-[10px] sm:text-[11px] font-bold ${
                        isEvolution ? 'text-[#fef08a]' : 'text-[#ffcb57]'
                      }`}
                    >
                      [{idx + 1}] {tagLabel}
                    </span>
                  </div>
                  <div className="font-pixel text-xs sm:text-sm text-white mb-1 leading-snug">
                    {title}
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#cbd5e1] leading-snug">{subtitle}</p>
                </div>

                <div>
                  {synergyLine && (
                    <div className="text-[10px] text-[#94a3b8] mb-1 truncate">{synergyLine}</div>
                  )}
                  <div className="text-[10px] sm:text-[11px] font-pixel text-[#86efac]">
                    {t.selectAction}
                  </div>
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
    <div className="flex flex-col gap-3 min-h-0 flex-1">
      {/* Category Tabs */}
      <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-1 bg-[#0b0c10] p-1 border border-[#2f3542]" role="tablist">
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
                className={`glass-hover px-2.5 sm:px-3 py-1 font-pixel text-[10px] sm:text-xs cursor-pointer transition-colors ${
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

        <div className="font-mono-num text-[11px] text-[#94a3b8]">
          {ALL_META_UPGRADE_IDS.reduce((s, id) => s + (upgrades[id] || 0), 0)}/
          {MAX_META_RANK * ALL_META_UPGRADE_IDS.length}
        </div>
      </div>

      {/* 2-Pane Forge Workshop: Compact Relic Socket Grid + Selected Relic Forge Altar */}
      <div
        className={`grid gap-3 min-h-0 flex-1 ${
          compact
            ? 'grid-cols-1 md:grid-cols-[1.25fr_1fr]'
            : 'grid-cols-1 md:grid-cols-[1.35fr_1fr]'
        }`}
      >
        {/* Left: Clean Relic Sockets */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 overflow-y-auto pr-0.5 content-start max-h-[260px] md:max-h-[340px]">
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
                className={`forge-socket-tile glass-hover p-2 text-left flex flex-col gap-1.5 cursor-pointer relative ${
                  selected ? 'active' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="icon-recess w-9 h-9 shrink-0 flex items-center justify-center relative">
                    <PixelSprite name={META_SPRITES[id]} scale={2} />
                    {canAfford && (
                      <span
                        className="absolute -top-1 -right-1 w-2 h-2 bg-[#ffcb57] border border-black"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-pixel text-[11px] text-white truncate leading-tight">
                      {info.name}
                    </div>
                    <div
                      className={`font-mono-num text-[10px] font-bold mt-0.5 ${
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
          className="ornate-frame rivets p-3.5 sm:p-4 flex flex-col justify-between gap-3 bg-[#101319]"
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-3">
              <div className="icon-recess w-14 h-14 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center">
                <PixelSprite
                  name={META_SPRITES[activeId]}
                  scale={3}
                  className="animate-pixel-bob"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block font-mono-num text-[9px] uppercase tracking-wider px-1.5 py-0.5 bg-[#0a0b0f] border border-[#363d4a] text-[#ffcb57] mb-1">
                  {t.armoryCategories[activeCat]}
                </span>
                <h3 className="font-pixel text-sm sm:text-base text-white leading-snug">
                  {activeInfo.name}
                </h3>
                <div className="font-mono-num text-xs text-[#94a3b8]">
                  {activeRank}/{MAX_META_RANK}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#cbd5e1] leading-relaxed bg-[#0c0e13] border border-[#242933] px-2.5 py-2">
              {activeInfo.desc}
            </p>

            <div className="grid grid-cols-2 gap-2 font-mono-num text-[11px]">
              <div className="bg-[#0c0e13] border border-[#242933] px-2.5 py-1.5">
                <div className="text-[9px] text-[#94a3b8] uppercase">{t.armoryCurrentLabel}</div>
                <div className="text-white font-bold mt-0.5 truncate">
                  {formatMetaRankStat(activeId, activeRank, language)}
                </div>
              </div>
              <div className="bg-[#0c0e13] border border-[#3a311e] px-2.5 py-1.5">
                <div className="text-[9px] text-[#ffcb57] uppercase">{t.armoryNextLabel}</div>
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
            className={`w-full py-2.5 px-3 font-pixel text-xs sm:text-sm whitespace-nowrap flex items-center justify-center gap-2 ${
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
                <PixelSprite name="coin" scale={2} />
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

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/82 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={t.armoryTitle}
    >
      <div className="ornate-gold rivets modal-panel-enter w-full max-w-4xl p-4 sm:p-5 max-h-[92vh] flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3 pb-2.5 border-b-2 border-[#272b35] shrink-0">
          <div>
            <h2 className="font-pixel text-lg sm:text-2xl text-[#ffcb57]">{t.armoryTitle}</h2>
            <p className="text-xs text-[#94a3b8] mt-0.5">{t.armorySubtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="ornate-frame px-2.5 py-1.5 font-mono-num text-xs flex items-center gap-1.5">
              <PixelSprite name="coin" scale={2} />
              <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                onClose();
              }}
              aria-label={t.close}
              className="close-x-btn glass-hover w-9 h-9 font-pixel text-sm flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        <ArmoryWorkshop
          language={language}
          gold={gold}
          upgrades={upgrades}
          onUpgrade={onUpgrade}
        />

        <button
          type="button"
          onClick={() => {
            retroAudio.playUiClick();
            onClose();
          }}
          className="btn-iron-nav glass-hover w-full py-2 px-4 font-pixel text-xs cursor-pointer shrink-0"
        >
          {t.close}
        </button>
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
  const [activeTab, setActiveTab] = useState<'reward' | 'armory'>('reward');
  const [selectedOptId, setSelectedOptId] = useState<string | null>(
    summary.draftOptions[0]?.id ?? null
  );

  const selectedOption =
    summary.draftOptions.find((opt) => opt.id === selectedOptId) ?? summary.draftOptions[0];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/82 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={t.stageClear.title}
    >
      <div className="ornate-gold rivets modal-panel-enter w-full max-w-4xl p-4 sm:p-5 max-h-[92vh] flex flex-col gap-3">
        {/* Header Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-[#272b35] shrink-0">
          <div>
            <div className="font-mono-num text-[10px] sm:text-xs font-bold text-[#86efac]">
              {t.stageClear.badge} {summary.clearedStage}/{summary.maxStages} ·{' '}
              {t.maps[summary.clearedMapId].name}
            </div>
            <h2 className="font-pixel text-lg sm:text-2xl text-[#ffcb57]">{t.stageClear.title}</h2>
            <p className="text-[11px] sm:text-xs text-[#94a3b8] mt-0.5">{t.stageClear.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 font-mono-num text-xs">
            <div className="ornate-frame px-2.5 py-1.5 flex items-center gap-1.5">
              <span className="text-[#94a3b8]">{t.stageClear.bonusGoldLabel}</span>
              <span className="text-[#86efac] font-bold">+{summary.stageGoldBonus}</span>
            </div>
            <div className="ornate-frame px-2.5 py-1.5 flex items-center gap-1.5">
              <PixelSprite name="coin" scale={2} />
              <span className="text-[#ffcb57] font-bold">{gold.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Next Stage Preview + Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-[#0b0c10] p-1 border border-[#2f3542]">
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                setActiveTab('reward');
              }}
              className={`glass-hover px-3 py-1.5 font-pixel text-xs cursor-pointer ${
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
              className={`glass-hover px-3 py-1.5 font-pixel text-xs cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'armory'
                  ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              <PixelSprite name="edge" scale={1} />
              <span>{t.stageClear.armoryTab}</span>
            </button>
          </div>

          <div className="text-[11px] font-mono-num text-[#cbd5e1] flex items-center gap-2">
            <span>
              {t.stageClear.nextArenaLabel}:{' '}
              <strong className="text-[#ffcb57]">{t.maps[summary.nextMapId].name}</strong>
            </span>
            <span className="hidden sm:inline text-[#64748b]">·</span>
            <span className="hidden sm:inline text-[#86efac]">{t.stageClear.healNote}</span>
          </div>
        </div>

        {/* Body Content */}
        {activeTab === 'reward' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 overflow-y-auto pr-0.5 py-1">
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
                  className={`glass-hover text-left p-3 sm:p-4 cursor-pointer flex flex-col justify-between gap-2 transition-transform ${
                    selected ? 'ornate-gold -translate-y-0.5' : 'btn-iron-nav opacity-85 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="icon-recess w-10 h-10 flex items-center justify-center shrink-0">
                        <PixelSprite name={spriteName} scale={3} />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold text-[#ffcb57]">
                        {tagLabel}
                      </span>
                    </div>
                    <div className="font-pixel text-xs sm:text-sm text-white mb-1">{title}</div>
                    <p className="text-[11px] text-[#cbd5e1] leading-snug">{subtitle}</p>
                  </div>
                  <div className="text-[10px] font-pixel text-[#86efac]">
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
            onAdvanceStage(selectedOption);
          }}
          className="btn-forge-start glass-hover w-full py-2.5 sm:py-3 px-4 font-pixel text-xs sm:text-sm cursor-pointer shrink-0"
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

export function HandbookModal({ language, onClose }: HandbookModalProps) {
  const t = TRANSLATIONS[language];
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
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/82 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={t.handbookTitle}
    >
      <div className="ornate-gold rivets modal-panel-enter w-full max-w-3xl p-4 sm:p-6 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 pb-2.5 mb-3 border-b-2 border-[#272b35] shrink-0">
          <h2 className="font-pixel text-lg sm:text-xl text-[#ffcb57]">{t.handbookTitle}</h2>
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              onClose();
            }}
            aria-label={t.close}
            className="close-x-btn glass-hover w-9 h-9 font-pixel text-sm flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto pr-1 space-y-4 text-left">
          <div className="ornate-frame p-3 text-xs text-[#cbd5e1] leading-relaxed">
            {t.handbookTip}
          </div>

          <section>
            <h3 className="font-pixel text-xs text-[#ffcb57] mb-2">{t.handbookSections.heroes}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {heroIds.map((id) => (
                <div
                  key={id}
                  className="forge-socket-card p-2 flex flex-col items-center text-center gap-1.5"
                >
                  <div className="icon-recess w-full h-14 flex items-center justify-center gap-1.5">
                    <PixelSprite name={HERO_SPRITES[id]} scale={3} frame={0} />
                    <PixelSprite name={HERO_SPRITES[id]} scale={3} frame={1} />
                  </div>
                  <div className="font-pixel text-[11px] text-white">{t.heroes[id].name}</div>
                  <div className="text-[10px] text-[#94a3b8]">{t.heroes[id].weaponLine}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-pixel text-xs text-[#ffcb57] mb-2">
              {t.handbookSections.enemies}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {enemyIds.map((id) => (
                <div
                  key={id}
                  className="forge-socket-card p-2 text-center flex flex-col items-center"
                >
                  <div className="icon-recess w-full h-14 flex items-center justify-center gap-1 mb-1.5">
                    <PixelSprite name={id} scale={3} />
                    {id === 'slime' && <PixelSprite name="slimeAsh" scale={2} />}
                    {id === 'slime' && <PixelSprite name="slimeFog" scale={2} />}
                  </div>
                  <div className="font-pixel text-[11px] text-white">
                    {t.handbookEnemies[id].name}
                  </div>
                  <div className="text-[10px] text-[#94a3b8] leading-tight mt-0.5">
                    {t.handbookEnemies[id].desc}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-pixel text-xs text-[#ffcb57] mb-2">
              {t.handbookSections.pickups}
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-2">
              {pickupIds.map((id) => (
                <div
                  key={id}
                  className="forge-socket-card p-2 text-center flex flex-col items-center"
                >
                  <div className="icon-recess w-full h-12 flex items-center justify-center mb-1">
                    <PixelSprite name={id} scale={3} />
                  </div>
                  <div className="font-pixel text-[11px] text-white">
                    {t.handbookPickups[id].name}
                  </div>
                  <div className="text-[10px] text-[#94a3b8] leading-tight mt-0.5">
                    {t.handbookPickups[id].desc}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {envSprites.map((item) => (
                <div
                  key={item.sprite}
                  className="forge-socket-card p-1.5 text-center flex flex-col items-center"
                >
                  <div className="icon-recess w-full h-10 flex items-center justify-center mb-1">
                    <PixelSprite name={item.sprite} scale={2} />
                  </div>
                  <span className="text-[9px] text-[#cbd5e1] leading-tight">
                    {language === 'vi' ? item.labelVi : item.labelEn}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-pixel text-xs text-[#ffcb57] mb-2">
              {t.handbookSections.weapons}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {weaponIds.map((id) => (
                <div
                  key={id}
                  className="forge-socket-card p-2 text-center flex flex-col items-center"
                >
                  <div className="icon-recess w-full h-12 flex items-center justify-center gap-1.5 mb-1">
                    <PixelSprite name={WEAPON_SPRITES[id]} scale={2} />
                    <PixelSprite name={EVOLVED_WEAPON_SPRITES[id]} scale={2} />
                  </div>
                  <div className="font-pixel text-[11px] text-white">{t.weapons[id].name}</div>
                  <div className="text-[10px] text-[#ffcb57] mt-0.5">
                    ★ {t.weapons[id].evolvedName}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-pixel text-xs text-[#ffcb57] mb-2">
              {t.handbookSections.passivesAndArmory}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {passiveIds.map((id) => (
                <div key={id} className="forge-socket-card p-2 flex items-center gap-2">
                  <div className="icon-recess w-10 h-10 flex items-center justify-center shrink-0">
                    <PixelSprite name={PASSIVE_SPRITES[id]} scale={2} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel text-[11px] text-white truncate">
                      {t.passives[id].name}
                    </div>
                    <div className="text-[10px] text-[#94a3b8] truncate">
                      {t.passives[id].role}
                    </div>
                  </div>
                </div>
              ))}
              {ALL_META_UPGRADE_IDS.map((id) => (
                <div key={id} className="forge-socket-card p-2 flex items-center gap-2">
                  <div className="icon-recess w-10 h-10 flex items-center justify-center shrink-0">
                    <PixelSprite name={META_SPRITES[id]} scale={2} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel text-[11px] text-white truncate">
                      {t.metaUpgrades[id].name}
                    </div>
                    <div className="text-[10px] text-[#94a3b8] truncate">
                      {t.metaUpgrades[id].desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <button
          type="button"
          onClick={() => {
            retroAudio.playUiClick();
            onClose();
          }}
          className="btn-iron-nav glass-hover w-full py-2.5 px-4 font-pixel text-xs cursor-pointer mt-3 shrink-0"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}

interface PauseModalProps {
  language: Language;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onTitle: () => void;
}

export function PauseModal({
  language,
  onResume,
  onRestart,
  onOpenSettings,
  onTitle,
}: PauseModalProps) {
  const t = TRANSLATIONS[language];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/80 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={t.pausedTitle}
    >
      <div className="ornate-gold rivets modal-panel-enter w-full max-w-sm p-5 sm:p-6 text-center max-h-[92vh] overflow-y-auto">
        <h2 className="font-pixel text-2xl text-[#ffcb57] mb-1.5">{t.pausedTitle}</h2>
        <p className="text-xs text-[#94a3b8] mb-4">{t.pausedHint}</p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              onResume();
            }}
            className="btn-forge-start glass-hover py-2.5 sm:py-3 px-4 font-pixel text-sm cursor-pointer whitespace-nowrap"
          >
            {t.resume}
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              onOpenSettings();
            }}
            className="btn-iron-nav glass-hover py-2.5 px-4 font-pixel text-xs cursor-pointer whitespace-nowrap"
          >
            {t.settings}
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              onRestart();
            }}
            className="btn-iron-nav glass-hover py-2.5 px-4 font-pixel text-xs cursor-pointer whitespace-nowrap"
          >
            {t.restartRun}
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              onTitle();
            }}
            className="btn-iron-nav glass-hover py-2.5 px-4 font-pixel text-xs cursor-pointer whitespace-nowrap"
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
  screenShake: boolean;
  touchControlMode: TouchControlMode;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onToggleScreenShake: () => void;
  onChangeTouchControlMode: (mode: TouchControlMode) => void;
  onClose: () => void;
}

export function SettingsModal({
  language,
  muted,
  screenShake,
  touchControlMode,
  onChangeLanguage,
  onToggleMute,
  onToggleScreenShake,
  onChangeTouchControlMode,
  onClose,
}: SettingsModalProps) {
  const t = TRANSLATIONS[language];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/82 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
    >
      <div className="ornate-gold rivets modal-panel-enter w-full max-w-md p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#272b35]">
          <h2 className="font-pixel text-xl text-[#ffcb57]">{t.settingsTitle}</h2>
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              onClose();
            }}
            aria-label={t.close}
            className="close-x-btn glass-hover w-9 h-9 font-pixel text-sm flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-3 mb-5">
          <div className="forge-socket-card p-3 flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-white">{t.languageLabel}</span>
            <div className="flex items-center gap-1 p-1 bg-[#0b0c10] border border-[#2f3542]">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playUiClick();
                  onChangeLanguage('vi');
                }}
                className={`glass-hover px-3 py-1.5 text-xs font-pixel cursor-pointer transition-colors ${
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
                className={`glass-hover px-3 py-1.5 text-xs font-pixel cursor-pointer transition-colors ${
                  language === 'en'
                    ? 'bg-gradient-to-b from-[#e59e28] to-[#b86f11] text-[#140e06] font-bold'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="forge-socket-card p-3 flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-white">{t.audioLabel}</span>
            <button
              type="button"
              onClick={() => {
                onToggleMute();
                retroAudio.playUiClick();
              }}
              className={`glass-hover px-4 py-1.5 text-xs font-pixel cursor-pointer border-2 ${
                !muted
                  ? 'bg-[#2a3f28] border-[#56a847] text-[#dcfce7]'
                  : 'bg-[#1a1d23] border-[#383f4d] text-[#94a3b8]'
              }`}
            >
              {!muted ? t.audioOn : t.audioOff}
            </button>
          </div>

          <div className="forge-socket-card p-3 flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-white">{t.screenShakeLabel}</span>
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                onToggleScreenShake();
              }}
              className={`glass-hover px-4 py-1.5 text-xs font-pixel cursor-pointer border-2 ${
                screenShake
                  ? 'bg-[#2a3f28] border-[#56a847] text-[#dcfce7]'
                  : 'bg-[#1a1d23] border-[#383f4d] text-[#94a3b8]'
              }`}
            >
              {screenShake ? t.onLabel : t.offLabel}
            </button>
          </div>

          <div className="forge-socket-card p-3 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-white">{t.touchControlsLabel}</span>
            <div className="flex items-center gap-1 p-1 bg-[#0b0c10] border border-[#2f3542] shrink-0">
              {(['auto', 'on', 'off'] as const).map((mode) => {
                const label =
                  mode === 'auto' ? t.touchAuto : mode === 'on' ? t.touchOn : t.touchOff;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      retroAudio.playUiClick();
                      onChangeTouchControlMode(mode);
                    }}
                    className={`glass-hover px-2.5 py-1 text-[11px] font-pixel cursor-pointer transition-colors ${
                      touchControlMode === mode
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
        </div>

        <button
          type="button"
          onClick={() => {
            retroAudio.playUiClick();
            onClose();
          }}
          className="btn-forge-start glass-hover w-full py-2.5 px-4 font-pixel text-sm cursor-pointer"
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
  const isVictory = summary.outcome === 'victory';
  const sortedWeapons = [...summary.weapons].sort((a, b) => b.damageDealt - a.damageDealt);
  const maxWeaponDmg = Math.max(1, ...sortedWeapons.map((w) => w.damageDealt));

  const modeLabel =
    summary.mode === 'endless'
      ? t.modeEndless
      : summary.mode === 'campaign'
        ? `${t.modeCampaign} (${t.stageLabel} ${summary.campaignStage}/5)`
        : t.modeStandard;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/82 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? t.dawnTitle : t.flameOutTitle}
    >
      <div className="ornate-gold rivets modal-panel-enter w-full max-w-lg p-4 sm:p-6 text-center max-h-[92vh] overflow-y-auto">
        <div className="flex flex-col items-center mb-3">
          <PixelSprite name={isVictory ? 'torch' : 'torchOut'} scale={5} className="mb-1.5" />
          <h2
            className={`font-pixel text-2xl sm:text-3xl tracking-wider ${
              isVictory ? 'text-[#ffcb57]' : 'text-[#cbd5e1]'
            }`}
          >
            {isVictory ? t.dawnTitle : t.flameOutTitle}
          </h2>
          <p className="text-xs text-[#cbd5e1] mt-0.5">{t.reasons[summary.reasonKey]}</p>
          <div className="text-[10px] text-[#94a3b8] mt-1 font-mono-num">
            {t.maps[summary.mapId].name} · {modeLabel} · {t.difficulties[summary.difficulty].name}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-3.5">
          <div className="forge-socket-card p-2">
            <div className="text-[9px] font-pixel text-[#94a3b8] mb-0.5">{t.timeStat}</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-white">
              {formatClock(summary.elapsedSeconds)}
            </div>
          </div>
          <div className="forge-socket-card p-2">
            <div className="text-[9px] font-pixel text-[#94a3b8] mb-0.5">{t.killsStat}</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-[#86efac]">
              {summary.kills}
            </div>
          </div>
          <div className="forge-socket-card p-2">
            <div className="text-[9px] font-pixel text-[#94a3b8] mb-0.5">{t.scoreStat}</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-[#ffcb57]">
              {summary.score.toLocaleString()}
            </div>
          </div>
          <div className="forge-socket-card p-2">
            <div className="text-[9px] font-pixel text-[#94a3b8] mb-0.5">{t.goldStat}</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-[#f59e0b] inline-flex items-center justify-center gap-1">
              <PixelSprite name="coin" scale={2} />
              <span>+{summary.goldEarned.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {sortedWeapons.length > 0 && (
          <div className="forge-socket-card text-left p-3 mb-3.5">
            <div className="font-pixel text-[11px] text-[#ffcb57] mb-2">
              {t.damageBreakdownTitle}
            </div>
            <div className="flex flex-col gap-2">
              {sortedWeapons.map((w) => {
                const weaponText = t.weapons[w.id];
                const name = w.evolved ? weaponText.evolvedName : weaponText.name;
                const spriteName = w.evolved
                  ? EVOLVED_WEAPON_SPRITES[w.id]
                  : WEAPON_SPRITES[w.id];
                const pct = Math.max(4, Math.round((w.damageDealt / maxWeaponDmg) * 100));
                return (
                  <div key={w.id} className="grid grid-cols-[36px_1fr_64px] items-center gap-2.5">
                    <div className="icon-recess w-9 h-9 flex items-center justify-center">
                      <PixelSprite name={spriteName} scale={2} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs mb-1">
                        <span className="text-white font-semibold truncate">{name}</span>
                        {w.evolved ? (
                          <span className="font-mono-num text-[9px] font-bold bg-[#d99b26] text-[#140e06] px-1">
                            {t.evolveTag}
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono-num text-[#94a3b8]">
                            {t.lvShortPrefix}
                            {w.level}
                          </span>
                        )}
                      </div>
                      <div className="h-2 w-full bg-[#090a0d] border border-black">
                        <div
                          className="h-full"
                          style={{
                            width: `${w.damageDealt > 0 ? pct : 0}%`,
                            backgroundColor: w.evolved ? '#d99b26' : w.color,
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-right font-mono-num text-xs text-[#ffcb57] font-bold">
                      {w.damageDealt.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="text-[11px] font-mono-num text-[#cbd5e1] mb-3.5">
          {t.waveLabel} {summary.wave} · {t.lvShortPrefix}
          {summary.level} · {t.bestScore} {summary.bestScore.toLocaleString()}
          {summary.bossHpRemainingRatio > 0 && !isVictory
            ? ` · ${t.bossHpRemaining} ${Math.round(summary.bossHpRemainingRatio * 100)}%`
            : ''}
        </div>

        <div className="flex flex-row gap-2.5">
          {isVictory && summary.mode === 'standard' && onContinueEndless && (
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                onContinueEndless();
              }}
              className="btn-forge-start glass-hover flex-1 py-2.5 px-3 font-pixel text-xs sm:text-sm cursor-pointer whitespace-nowrap"
            >
              {t.continueEndless}
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={() => {
              retroAudio.playUiClick();
              onPlayAgain();
            }}
            className={`${
              isVictory && summary.mode === 'standard' && onContinueEndless
                ? 'btn-iron-nav'
                : 'btn-forge-start flex-1'
            } glass-hover py-2.5 px-4 font-pixel text-xs sm:text-sm cursor-pointer whitespace-nowrap`}
          >
            {t.playAgain}
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playUiClick();
              onTitle();
            }}
            className="btn-iron-nav glass-hover py-2.5 px-4 font-pixel text-xs cursor-pointer whitespace-nowrap"
          >
            {t.titleBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
