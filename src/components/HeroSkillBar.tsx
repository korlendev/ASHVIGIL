import { useEffect, useRef, useState } from 'react';
import { TRANSLATIONS } from '../game/i18n';
import type {
  HeroSkillBannerEvent,
  HeroSkillHudSnapshot,
  HeroSkillId,
  HeroSkillSlot,
  HeroSkillSnapshotItem,
  Language,
} from '../game/types';
import { readSafeAreaInsetsPx, type ViewportProfile } from '../game/viewport';

interface HeroSkillBarProps {
  visible: boolean;
  language: Language;
  heroSkills: HeroSkillHudSnapshot;
  showTouchControls: boolean;
  viewport: ViewportProfile;
  bottomReservePx: number;
  onTriggerSkill: (slot: HeroSkillSlot) => void;
}

const ROMAN_RANKS = ['', 'I', 'II', 'III'] as const;

function SkillPixelIcon({
  skillId,
  locked,
}: {
  skillId: HeroSkillId;
  locked: boolean;
}) {
  const opacityClass = locked ? 'opacity-35 grayscale' : 'opacity-100';

  return (
    <svg
      viewBox="0 0 16 16"
      width="100%"
      height="100%"
      shapeRendering="crispEdges"
      className={`block pointer-events-none ${opacityClass}`}
      aria-hidden="true"
    >
      {skillId === 'volt_c1' && (
        <g>
          {/* Crescent electric blade */}
          <rect x="3" y="10" width="2" height="3" fill="#8a5f22" />
          <rect x="4" y="11" width="2" height="2" fill="#d99b38" />
          <rect x="2" y="12" width="2" height="2" fill="#595241" />
          <rect x="5" y="9" width="2" height="2" fill="#f2cf7e" />
          <rect x="6" y="7" width="3" height="2" fill="#7dd3fc" />
          <rect x="8" y="5" width="3" height="3" fill="#38bdf8" />
          <rect x="10" y="3" width="3" height="3" fill="#e0f2fe" />
          <rect x="12" y="2" width="2" height="2" fill="#fff6dc" />
          {/* Slash sparks */}
          <rect x="4" y="4" width="2" height="1" fill="#7dd3fc" />
          <rect x="11" y="9" width="2" height="1" fill="#f2cf7e" />
          <rect x="12" y="10" width="1" height="2" fill="#7dd3fc" />
        </g>
      )}

      {skillId === 'volt_c2' && (
        <g>
          {/* Lightning dash silhouette */}
          <rect x="2" y="5" width="3" height="1" fill="#38bdf8" />
          <rect x="1" y="8" width="4" height="1" fill="#7dd3fc" />
          <rect x="2" y="11" width="3" height="1" fill="#38bdf8" />
          <rect x="8" y="2" width="3" height="2" fill="#e0f2fe" />
          <rect x="7" y="4" width="3" height="3" fill="#7dd3fc" />
          <rect x="6" y="7" width="6" height="2" fill="#f2cf7e" />
          <rect x="9" y="9" width="3" height="3" fill="#7dd3fc" />
          <rect x="7" y="12" width="3" height="2" fill="#e0f2fe" />
        </g>
      )}

      {skillId === 'volt_ult' && (
        <g>
          {/* Storm cloud + 3 bolts */}
          <rect x="4" y="2" width="8" height="2" fill="#595241" />
          <rect x="2" y="3" width="12" height="3" fill="#334155" />
          <rect x="3" y="4" width="10" height="2" fill="#7dd3fc" />
          <rect x="4" y="7" width="2" height="3" fill="#f2cf7e" />
          <rect x="3" y="10" width="2" height="3" fill="#e0f2fe" />
          <rect x="7" y="6" width="2" height="4" fill="#fff6dc" />
          <rect x="8" y="10" width="2" height="4" fill="#38bdf8" />
          <rect x="11" y="7" width="2" height="3" fill="#f2cf7e" />
          <rect x="10" y="10" width="2" height="3" fill="#e0f2fe" />
        </g>
      )}

      {skillId === 'paladin_c1' && (
        <g>
          {/* Cracked iron-gold shield slam */}
          <rect x="4" y="2" width="8" height="2" fill="#f2cf7e" />
          <rect x="3" y="4" width="10" height="5" fill="#d99b38" />
          <rect x="4" y="4" width="8" height="4" fill="#222722" />
          <rect x="7" y="3" width="2" height="7" fill="#f2cf7e" />
          <rect x="5" y="5" width="6" height="2" fill="#f2cf7e" />
          <rect x="4" y="9" width="8" height="2" fill="#8a5f22" />
          <rect x="6" y="11" width="4" height="2" fill="#595241" />
          {/* Shockwave cracks at base */}
          <rect x="2" y="13" width="3" height="1" fill="#fff6dc" />
          <rect x="11" y="13" width="3" height="1" fill="#fff6dc" />
          <rect x="5" y="14" width="6" height="1" fill="#f2cf7e" />
        </g>
      )}

      {skillId === 'paladin_c2' && (
        <g>
          {/* Consecrated sanctuary cross circle */}
          <rect x="5" y="1" width="6" height="1" fill="#d99b38" />
          <rect x="5" y="14" width="6" height="1" fill="#d99b38" />
          <rect x="1" y="5" width="1" height="6" fill="#d99b38" />
          <rect x="14" y="5" width="1" height="6" fill="#d99b38" />
          <rect x="3" y="3" width="2" height="2" fill="#8a5f22" />
          <rect x="11" y="3" width="2" height="2" fill="#8a5f22" />
          <rect x="3" y="11" width="2" height="2" fill="#8a5f22" />
          <rect x="11" y="11" width="2" height="2" fill="#8a5f22" />
          <rect x="7" y="3" width="2" height="10" fill="#f2cf7e" />
          <rect x="4" y="6" width="8" height="2" fill="#f2cf7e" />
          <rect x="7" y="6" width="2" height="2" fill="#fff6dc" />
        </g>
      )}

      {skillId === 'paladin_ult' && (
        <g>
          {/* Bastion crest + silver shield halo */}
          <rect x="2" y="2" width="12" height="1" fill="#e0f2fe" />
          <rect x="2" y="3" width="1" height="7" fill="#7dd3fc" />
          <rect x="13" y="3" width="1" height="7" fill="#7dd3fc" />
          <rect x="4" y="4" width="8" height="2" fill="#f2cf7e" />
          <rect x="4" y="6" width="8" height="4" fill="#d99b38" />
          <rect x="6" y="5" width="4" height="4" fill="#fff6dc" />
          <rect x="5" y="10" width="6" height="2" fill="#8a5f22" />
          <rect x="6" y="12" width="4" height="2" fill="#7dd3fc" />
          <rect x="7" y="14" width="2" height="1" fill="#e0f2fe" />
        </g>
      )}

      {skillId === 'ranger_c1' && (
        <g>
          {/* 3-arrow barbed emerald-gold thorn fan */}
          <rect x="2" y="10" width="2" height="2" fill="#8a5f22" />
          <rect x="4" y="8" width="2" height="2" fill="#d99b38" />
          <rect x="6" y="6" width="2" height="2" fill="#8dbb74" />
          <rect x="8" y="4" width="3" height="2" fill="#bbf7d0" />
          <rect x="10" y="3" width="2" height="2" fill="#fff6dc" />

          <rect x="1" y="6" width="3" height="1" fill="#8a5f22" />
          <rect x="4" y="5" width="4" height="1" fill="#8dbb74" />
          <rect x="8" y="3" width="2" height="2" fill="#22c55e" />

          <rect x="6" y="12" width="2" height="2" fill="#8a5f22" />
          <rect x="8" y="10" width="2" height="2" fill="#8dbb74" />
          <rect x="10" y="8" width="3" height="2" fill="#22c55e" />
          <rect x="12" y="7" width="2" height="2" fill="#f2cf7e" />
        </g>
      )}

      {skillId === 'ranger_c2' && (
        <g>
          {/* Coiled thorny briar root snare */}
          <rect x="4" y="3" width="8" height="2" fill="#4d7c0f" />
          <rect x="3" y="5" width="2" height="6" fill="#4d7c0f" />
          <rect x="11" y="5" width="2" height="6" fill="#4d7c0f" />
          <rect x="4" y="11" width="8" height="2" fill="#4d7c0f" />
          <rect x="5" y="5" width="6" height="1" fill="#8dbb74" />
          <rect x="5" y="10" width="6" height="1" fill="#8dbb74" />
          <rect x="6" y="6" width="1" height="4" fill="#8dbb74" />
          <rect x="9" y="6" width="1" height="4" fill="#8dbb74" />
          {/* Thorns */}
          <rect x="2" y="4" width="2" height="1" fill="#f2cf7e" />
          <rect x="12" y="6" width="2" height="1" fill="#f2cf7e" />
          <rect x="7" y="1" width="2" height="2" fill="#bbf7d0" />
          <rect x="7" y="13" width="2" height="2" fill="#bbf7d0" />
          <rect x="7" y="7" width="2" height="2" fill="#d99b38" />
        </g>
      )}

      {skillId === 'ranger_ult' && (
        <g>
          {/* Wild Hunt gilded sky arrows */}
          <rect x="3" y="2" width="10" height="2" fill="#222722" />
          <rect x="4" y="2" width="2" height="7" fill="#f2cf7e" />
          <rect x="3" y="9" width="4" height="2" fill="#8dbb74" />
          <rect x="4" y="11" width="2" height="2" fill="#fff6dc" />

          <rect x="7" y="1" width="2" height="9" fill="#fff6dc" />
          <rect x="6" y="10" width="4" height="2" fill="#f2cf7e" />
          <rect x="7" y="12" width="2" height="3" fill="#22c55e" />

          <rect x="10" y="3" width="2" height="6" fill="#d99b38" />
          <rect x="9" y="9" width="4" height="2" fill="#8dbb74" />
          <rect x="10" y="11" width="2" height="2" fill="#fff6dc" />
        </g>
      )}

      {skillId === 'pyro_c1' && (
        <g>
          {/* 3-tongue crimson/amber flame fan */}
          <rect x="6" y="12" width="4" height="2" fill="#7c2d12" />
          <rect x="5" y="10" width="6" height="2" fill="#ea580c" />
          <rect x="3" y="7" width="3" height="4" fill="#ef4444" />
          <rect x="2" y="4" width="2" height="3" fill="#f97316" />
          <rect x="7" y="4" width="2" height="6" fill="#fb923c" />
          <rect x="7" y="2" width="2" height="2" fill="#fef08a" />
          <rect x="10" y="6" width="3" height="5" fill="#ef4444" />
          <rect x="12" y="3" width="2" height="3" fill="#fbbf24" />
          <rect x="6" y="8" width="4" height="2" fill="#fff6dc" />
        </g>
      )}

      {skillId === 'pyro_c2' && (
        <g>
          {/* Cracked volcanic molten aegis */}
          <rect x="4" y="2" width="8" height="2" fill="#595241" />
          <rect x="3" y="4" width="10" height="6" fill="#3b261d" />
          <rect x="4" y="10" width="8" height="2" fill="#595241" />
          <rect x="6" y="12" width="4" height="2" fill="#222722" />
          {/* Lava cracks inside rock armor */}
          <rect x="7" y="3" width="2" height="8" fill="#f97316" />
          <rect x="5" y="6" width="6" height="2" fill="#fbbf24" />
          <rect x="7" y="6" width="2" height="2" fill="#fff6dc" />
          <rect x="4" y="4" width="2" height="1" fill="#ef4444" />
          <rect x="10" y="8" width="2" height="1" fill="#ef4444" />
        </g>
      )}

      {skillId === 'pyro_ult' && (
        <g>
          {/* Erupting inferno caldera rings */}
          <rect x="6" y="2" width="4" height="2" fill="#fff6dc" />
          <rect x="5" y="4" width="6" height="3" fill="#fbbf24" />
          <rect x="3" y="7" width="10" height="2" fill="#f97316" />
          <rect x="2" y="9" width="12" height="3" fill="#dc2626" />
          <rect x="4" y="12" width="8" height="2" fill="#7c2d12" />
          <rect x="2" y="4" width="2" height="2" fill="#fb923c" />
          <rect x="12" y="4" width="2" height="2" fill="#fb923c" />
          <rect x="1" y="10" width="2" height="2" fill="#f59e0b" />
          <rect x="13" y="10" width="2" height="2" fill="#f59e0b" />
        </g>
      )}

      {skillId === 'reaper_c1' && (
        <g>
          {/* Crimson blood sigil rune */}
          <rect x="7" y="2" width="2" height="2" fill="#fca5a5" />
          <rect x="5" y="4" width="6" height="2" fill="#dc2626" />
          <rect x="4" y="6" width="8" height="4" fill="#991b1b" />
          <rect x="6" y="7" width="4" height="2" fill="#fef2f2" />
          <rect x="5" y="10" width="6" height="2" fill="#dc2626" />
          <rect x="7" y="12" width="2" height="2" fill="#ef4444" />
          <rect x="3" y="8" width="1" height="3" fill="#ef4444" />
          <rect x="12" y="8" width="1" height="3" fill="#ef4444" />
        </g>
      )}

      {skillId === 'reaper_c2' && (
        <g>
          {/* Hooked spectral scythe + soul wisps */}
          <rect x="4" y="2" width="8" height="2" fill="#e9d5ff" />
          <rect x="3" y="4" width="4" height="2" fill="#c084fc" />
          <rect x="10" y="4" width="2" height="10" fill="#78716c" />
          <rect x="2" y="6" width="2" height="3" fill="#a855f7" />
          {/* Soul wisps being pulled */}
          <rect x="5" y="8" width="2" height="2" fill="#f43f5e" />
          <rect x="7" y="10" width="2" height="2" fill="#e9d5ff" />
          <rect x="3" y="11" width="2" height="2" fill="#c084fc" />
        </g>
      )}

      {skillId === 'reaper_ult' && (
        <g>
          {/* Triple shadow crescent sweeps */}
          <rect x="2" y="3" width="3" height="2" fill="#e9d5ff" />
          <rect x="4" y="5" width="4" height="2" fill="#c084fc" />
          <rect x="7" y="7" width="4" height="2" fill="#dc2626" />
          <rect x="10" y="9" width="4" height="2" fill="#ef4444" />

          <rect x="11" y="2" width="3" height="2" fill="#fecaca" />
          <rect x="8" y="4" width="3" height="2" fill="#ef4444" />
          <rect x="5" y="9" width="3" height="2" fill="#a855f7" />
          <rect x="2" y="11" width="3" height="2" fill="#7e22ce" />
          <rect x="7" y="12" width="2" height="2" fill="#f43f5e" />
        </g>
      )}
    </svg>
  );
}

function PadlockPixelIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      shapeRendering="crispEdges"
      className="block pointer-events-none"
      aria-hidden="true"
    >
      <rect x="5" y="2" width="6" height="2" fill="#94a3b8" />
      <rect x="4" y="4" width="2" height="3" fill="#94a3b8" />
      <rect x="10" y="4" width="2" height="3" fill="#94a3b8" />
      <rect x="3" y="7" width="10" height="7" fill="#595241" />
      <rect x="4" y="8" width="8" height="5" fill="#141713" />
      <rect x="7" y="9" width="2" height="3" fill="#f2cf7e" />
    </svg>
  );
}

function formatCooldownText(seconds: number): string {
  if (seconds <= 0) return '';
  if (seconds < 1) return seconds.toFixed(1);
  return String(Math.ceil(seconds));
}

interface SkillButtonProps {
  item: HeroSkillSnapshotItem;
  sizePx: number;
  isUltimate: boolean;
  isMobile: boolean;
  keyLabel: string;
  titleText: string;
  unlockPrefix: string;
  onTrigger: (slot: HeroSkillSlot) => void;
  style?: React.CSSProperties;
}

function SkillSlotButton({
  item,
  sizePx,
  isUltimate,
  isMobile,
  keyLabel,
  titleText,
  unlockPrefix,
  onTrigger,
  style,
}: SkillButtonProps) {
  const locked = item.rank <= 0;
  const onCd = !locked && item.cooldownLeft > 0;
  const ready = !locked && !onCd;
  const cdTotal = Math.max(0.1, item.cooldownTotal);
  const cdRatio = onCd ? Math.max(0, Math.min(1, item.cooldownLeft / cdTotal)) : 0;

  // Radial countdown progress sweep (starts full at 12 o'clock and unwinds clockwise as ready approaches)
  const r = 18;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - cdRatio);

  const rimColor = locked
    ? 'border-[#333a31]'
    : item.buffered
      ? 'border-[#7dd3fc] shadow-[0_0_0_2px_#080a08,0_0_12px_rgba(125,211,252,0.8)]'
      : isUltimate
        ? ready
          ? 'border-[#f2cf7e] shadow-[0_0_0_2px_#080a08,0_0_10px_rgba(242,207,126,0.45)]'
          : 'border-[#8a5f22]'
        : ready
          ? 'border-[#d99b38] shadow-[0_0_0_2px_#080a08]'
          : 'border-[#595241]';

  const bgColor = locked
    ? 'bg-[#0b0d0b]/90'
    : ready
      ? isUltimate
        ? 'bg-[#221d12]/95'
        : 'bg-[#141713]/95'
      : 'bg-[#101210]/95';

  return (
    <div
      style={style}
      className={isMobile ? 'fixed pointer-events-auto' : 'relative pointer-events-auto'}
    >
      <div
        key={`shake-${item.denyShakeSeq}`}
        className={item.denyShakeSeq > 0 ? 'skill-deny-shake' : ''}
      >
        <button
          type="button"
          tabIndex={-1}
          data-testid={`hero-skill-btn-${item.slot}`}
          data-skill-id={item.skillId}
          data-rank={item.rank}
          data-cooldown={item.cooldownLeft}
          aria-label={titleText}
          title={titleText}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onTrigger(item.slot);
          }}
          style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
          className={`relative flex items-center justify-center border-2 ${rimColor} ${bgColor} ${
            item.readyFlash ? 'skill-ready-flash' : ''
          } touch-none select-none cursor-pointer transition-transform active:scale-95 overflow-hidden`}
        >
          {/* Pixel Icon */}
          <div
            className="pointer-events-none flex items-center justify-center translate-y-[1px]"
            style={{
              width: `${Math.round(sizePx * 0.6)}px`,
              height: `${Math.round(sizePx * 0.6)}px`,
            }}
          >
            <SkillPixelIcon skillId={item.skillId} locked={locked} />
          </div>

          {/* Radial SVG Cooldown Veil */}
          {onCd && (
            <svg
              viewBox="0 0 40 40"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <rect x="0" y="0" width="40" height="40" fill="rgba(8, 10, 8, 0.56)" />
              <circle
                cx="20"
                cy="20"
                r={r}
                fill="none"
                stroke="rgba(242, 207, 126, 0.78)"
                strokeWidth="3"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 20 20)"
              />
            </svg>
          )}

          {/* Centered Countdown Text */}
          {onCd && (
            <span
              data-testid={`hero-skill-cd-${item.slot}`}
              className={`relative z-10 font-mono-num font-extrabold text-[#fff6dc] hud-text-stroke leading-none pointer-events-none ${
                isUltimate ? 'text-[14px]' : 'text-[12px]'
              }`}
            >
              {formatCooldownText(item.cooldownLeft)}
            </span>
          )}

          {/* Locked Overlay */}
          {locked && (
            <div className="absolute inset-0 bg-[#080a08]/65 flex flex-col items-center justify-center pointer-events-none gap-0.5">
              <PadlockPixelIcon />
              <span className="font-mono-num text-[10px] font-bold text-[#cbd5e1] hud-text-stroke leading-none">
                {unlockPrefix}
                {item.unlockLevel}
              </span>
            </div>
          )}

          {/* PC Hotkey Badge */}
          {!isMobile && (
            <span className="absolute top-0.5 left-0.5 px-1 py-[1px] bg-[#080a08]/90 border border-[#595241] font-mono-num text-[9px] font-bold text-[#f2cf7e] leading-none pointer-events-none">
              {keyLabel}
            </span>
          )}

          {/* Rank Roman Numeral */}
          {!locked && (
            <span className="absolute bottom-0.5 right-1 font-pixel text-[9px] font-bold text-[#f2cf7e] hud-text-stroke leading-none pointer-events-none">
              {ROMAN_RANKS[item.rank] || ''}
            </span>
          )}

          {/* Buffered Input Highlight */}
          {item.buffered && (
            <span className="absolute inset-0 border-2 border-[#7dd3fc] pointer-events-none" />
          )}
        </button>
      </div>
    </div>
  );
}

export function HeroSkillBar({
  visible,
  language,
  heroSkills,
  showTouchControls,
  viewport,
  bottomReservePx,
  onTriggerSkill,
}: HeroSkillBarProps) {
  const t = TRANSLATIONS[language];
  const lastSeqRef = useRef<number>(0);
  const [activeBanner, setActiveBanner] = useState<HeroSkillBannerEvent | null>(null);

  useEffect(() => {
    const ev = heroSkills.banner;
    if (!ev || ev.seq === lastSeqRef.current) return;
    lastSeqRef.current = ev.seq;
    setActiveBanner(ev);
    const id = window.setTimeout(() => {
      setActiveBanner((cur) => (cur?.seq === ev.seq ? null : cur));
    }, 1500);
    return () => window.clearTimeout(id);
  }, [heroSkills.banner]);

  if (!heroSkills.enabled || !visible) {
    return null;
  }

  // Exact Dash anchor math synced with TouchControls.layout() so skills orbit cleanly at 180°, 135°, 90°.
  const safeInsets = readSafeAreaInsetsPx();
  const shortSide = Math.min(viewport.vw, viewport.vh);
  const dashB = Math.max(36, Math.min(56, shortSide * 0.12));
  const touchMargin = Math.max(2, Math.min(8, shortSide * 0.015));
  const padRight = Math.max(10, safeInsets.right);
  const padBottom = Math.max(6, safeInsets.bottom);
  const dashBottom = viewport.vh - padBottom - bottomReservePx - touchMargin;
  const dashCenterX = viewport.vw - padRight - touchMargin - dashB * 1.15;
  const dashCenterY = dashBottom - dashB * 1.15;
  // TouchControls hit zone uses radius B * 1.2; clear outside that hit circle by >= 10px
  const dashHitR = dashB * 1.2;

  const mobilePosForSlot = (slot: HeroSkillSlot): { left: number; top: number; size: number } => {
    const gap = shortSide < 380 ? 10 : 12;
    if (slot === 'skill1') {
      const size = 52;
      const dist = dashHitR + size / 2 + gap;
      return {
        size,
        left: Math.round(dashCenterX - dist - size / 2),
        top: Math.round(dashCenterY - size / 2),
      };
    }
    if (slot === 'skill2') {
      const size = 52;
      // Square button corner protrudes size * SQRT1_2 toward Dash center along 135°
      const dist = dashHitR + size * Math.SQRT1_2 + gap;
      const dx = dist * Math.SQRT1_2;
      const dy = dist * Math.SQRT1_2;
      return {
        size,
        left: Math.round(dashCenterX - dx - size / 2),
        top: Math.round(dashCenterY - dy - size / 2),
      };
    }
    const size = 64;
    const dist = dashHitR + size / 2 + gap;
    return {
      size,
      left: Math.round(dashCenterX - size / 2),
      top: Math.round(dashCenterY - dist - size / 2),
    };
  };

  return (
    <div data-testid="hero-skill-bar" className="fixed inset-0 z-25 pointer-events-none">
      {/* 1.5s Non-Blocking Unlock / Rank-up Notification Banner (never overlaps BossHealthBar) */}
      {activeBanner && (
        <div
          key={`banner-${activeBanner.seq}`}
          data-testid="hero-skill-unlock-banner"
          className="fixed left-1/2 z-30 pointer-events-none skill-banner-pop ornate-gold px-3 py-1.5 text-center max-w-[260px] sm:max-w-xs"
          style={{
            bottom: showTouchControls
              ? `calc(${bottomReservePx + 14}px + var(--safe-bottom, 0px))`
              : `calc(${bottomReservePx + 74}px + var(--safe-bottom, 0px))`,
          }}
        >
          <div className="font-pixel text-[10px] tracking-wider text-[#f2cf7e] uppercase leading-tight">
            {activeBanner.isNewUnlock
              ? t.skillsUi.unlockBanner
              : t.skillsUi.rankUpBanner}
          </div>
          <div className="font-pixel text-xs font-bold text-[#fff6dc] leading-snug mt-0.5">
            {t.heroSkills[activeBanner.skillId].name} {ROMAN_RANKS[activeBanner.rank] || ''}
          </div>
        </div>
      )}

      {showTouchControls ? (
        // Mobile: Polar arc around Dash button (180°, 135°, 90°)
        heroSkills.items.map((item) => {
          const pos = mobilePosForSlot(item.slot);
          const skillMeta = t.heroSkills[item.skillId];
          const titleText = `${skillMeta.name} (${
            item.rank > 0
              ? ROMAN_RANKS[item.rank]
              : `${t.skillsUi.unlockAtPrefix}${item.unlockLevel}`
          }) — ${skillMeta.desc}`;
          return (
            <SkillSlotButton
              key={item.slot}
              item={item}
              sizePx={pos.size}
              isUltimate={item.slot === 'ultimate'}
              isMobile={true}
              keyLabel={t.skillsUi.keys[item.slot]}
              titleText={titleText}
              unlockPrefix={t.skillsUi.unlockAtPrefix}
              onTrigger={onTriggerSkill}
              style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
            />
          );
        })
      ) : (
        // PC: Horizontal bottom-center row directly above XP bar
        <div
          className="fixed left-1/2 -translate-x-1/2 flex items-end gap-[10px] pointer-events-none"
          style={{
            bottom: `calc(${bottomReservePx + 10}px + var(--safe-bottom, 0px))`,
          }}
        >
          {heroSkills.items.map((item) => {
            const isUlt = item.slot === 'ultimate';
            const sizePx = isUlt ? 56 : 46;
            const skillMeta = t.heroSkills[item.skillId];
            const keyHint = t.skillsUi.keys[item.slot];
            const titleText = `[${keyHint}] ${skillMeta.name} (${
              item.rank > 0
                ? ROMAN_RANKS[item.rank]
                : `${t.skillsUi.unlockAtPrefix}${item.unlockLevel}`
            }) — ${skillMeta.desc}`;
            return (
              <SkillSlotButton
                key={item.slot}
                item={item}
                sizePx={sizePx}
                isUltimate={isUlt}
                isMobile={false}
                keyLabel={keyHint}
                titleText={titleText}
                unlockPrefix={t.skillsUi.unlockAtPrefix}
                onTrigger={onTriggerSkill}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
