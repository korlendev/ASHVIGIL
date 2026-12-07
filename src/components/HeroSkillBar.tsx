import { useCallback, useEffect, useRef, useState } from 'react';
import { SKILL_INPUT_BUFFER_SECONDS } from '../game/heroSkills';
import { TRANSLATIONS } from '../game/i18n';
import {
  SKILL_AIM_DEAD_ZONE,
  SKILL_AIM_MOBILE_TAP_MS,
  computeAimFromDrag,
  computeCancelRadius,
  computeDragRadius,
  isPointOnCancelButton,
} from '../game/skillAim';
import type {
  HeroSkillBannerEvent,
  HeroSkillHudSnapshot,
  HeroSkillId,
  HeroSkillSlot,
  HeroSkillSnapshotItem,
  Language,
  SkillAimInput,
} from '../game/types';
import { readSafeAreaInsetsPx, type ViewportProfile } from '../game/viewport';

interface HeroSkillBarProps {
  visible: boolean;
  language: Language;
  heroSkills: HeroSkillHudSnapshot;
  showTouchControls: boolean;
  aimDisabled?: boolean;
  runResetKey?: number;
  viewport: ViewportProfile;
  topHeightPx?: number;
  rightReservePx?: number;
  bottomReservePx: number;
  onTriggerSkill: (
    slot: HeroSkillSlot,
    aim?: (SkillAimInput & { assist?: boolean }) | null,
    options?: { quickLinger?: boolean }
  ) => void;
  onTriggerSkillFromButton?: (slot: HeroSkillSlot) => void;
  onSetSkillAimPreview?: (
    slot: HeroSkillSlot | null,
    aim: (SkillAimInput & { assist?: boolean }) | null,
    cancelling?: boolean
  ) => void;
}

const ROMAN_RANKS = ['', 'I', 'II', 'III'] as const;
const CANCEL_BTN_RADIUS = 24;
const CANCEL_BTN_SLOP = 6;

// Session-only flag (intentionally NOT persisted in localStorage)
let shownMobileAimHintThisSession = false;

function tryVibrate(ms: number): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore environments blocking vibration
  }
}

interface MobileBtnLayout {
  left: number;
  top: number;
  size: number;
  cx: number;
  cy: number;
  hitPad: number;
}

interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function boxesClear(a: RectBox, b: RectBox, minGap: number): boolean {
  return (
    a.right + minGap <= b.left ||
    b.right + minGap <= a.left ||
    a.bottom + minGap <= b.top ||
    b.bottom + minGap <= a.top
  );
}

interface TouchAimSession {
  slot: HeroSkillSlot;
  pointerId: number;
  originX: number;
  originY: number;
  startTimeMs: number;
  dragRadius: number;
  cancelRadius: number;
  frameSize: number;
  wasManualZone: boolean;
  isCancelling: boolean;
  cancelCenterX: number;
  cancelCenterY: number;
  lastManualAim: (SkillAimInput & { assist?: boolean }) | null;
  lastZone: 'deadzone' | 'manual' | 'cancel';
}

export function SkillPixelIcon({
  skillId,
  locked = false,
}: {
  skillId: HeroSkillId;
  locked?: boolean;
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

function CancelPixelXIcon({ active }: { active: boolean }) {
  const fill = active ? '#fecaca' : '#d99b38';
  return (
    <svg
      viewBox="0 0 8 8"
      width="12"
      height="12"
      shapeRendering="crispEdges"
      className="block pointer-events-none"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="2" height="2" fill={fill} />
      <rect x="5" y="1" width="2" height="2" fill={fill} />
      <rect x="3" y="3" width="2" height="2" fill={fill} />
      <rect x="1" y="5" width="2" height="2" fill={fill} />
      <rect x="5" y="5" width="2" height="2" fill={fill} />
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
  hitPadPx: number;
  isUltimate: boolean;
  isMobile: boolean;
  isAiming: boolean;
  keyLabel: string;
  titleText: string;
  unlockPrefix: string;
  frameRef?: (el: HTMLDivElement | null) => void;
  coreRef?: (el: HTMLDivElement | null) => void;
  rimArrowRef?: (el: HTMLDivElement | null) => void;
  onButtonPointerDown: (e: React.PointerEvent<HTMLButtonElement>, item: HeroSkillSnapshotItem) => void;
  onButtonLostCapture: (e: React.PointerEvent<HTMLButtonElement>) => void;
  style?: React.CSSProperties;
}

function SkillSlotButton({
  item,
  sizePx,
  hitPadPx,
  isUltimate,
  isMobile,
  isAiming,
  keyLabel,
  titleText,
  unlockPrefix,
  frameRef,
  coreRef,
  rimArrowRef,
  onButtonPointerDown,
  onButtonLostCapture,
  style,
}: SkillButtonProps) {
  const locked = item.rank <= 0;
  const onCd = !locked && item.cooldownLeft > 0;
  const ready = !locked && !onCd;
  const cdTotal = Math.max(0.1, item.cooldownTotal);
  const cdRatio = onCd ? Math.max(0, Math.min(1, item.cooldownLeft / cdTotal)) : 0;

  const r = 18;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - cdRatio);

  const rimColor = locked
    ? 'border-[#333a31]'
    : isAiming
      ? 'border-[#f2cf7e] shadow-[0_0_0_2px_#080a08]'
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

  const outerSize = sizePx + hitPadPx * 2;
  const iconSize = Math.round(sizePx * 0.6);

  return (
    <div
      style={
        isMobile
          ? {
              left: `${(style?.left ? parseFloat(String(style.left)) : 0) - hitPadPx}px`,
              top: `${(style?.top ? parseFloat(String(style.top)) : 0) - hitPadPx}px`,
              width: `${outerSize}px`,
              height: `${outerSize}px`,
            }
          : style
      }
      className={isMobile ? 'fixed pointer-events-auto flex items-center justify-center' : 'relative pointer-events-auto'}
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
          data-aiming={isAiming ? '1' : '0'}
          aria-label={titleText}
          title={titleText}
          onPointerDown={(e) => onButtonPointerDown(e, item)}
          onLostPointerCapture={onButtonLostCapture}
          style={{
            width: `${outerSize}px`,
            height: `${outerSize}px`,
            padding: `${hitPadPx}px`,
          }}
          className="relative flex items-center justify-center bg-transparent border-0 touch-none select-none cursor-pointer"
        >
          {/* Stationary Skill Frame (rest appearance preserved; 1.12x gold-rim ring when aiming) */}
          <div
            ref={frameRef}
            style={{
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              transform: isAiming ? 'scale(1.12)' : 'scale(1)',
              borderRadius: isAiming ? '9999px' : undefined,
            }}
            className={`relative flex items-center justify-center border-2 ${rimColor} ${bgColor} ${
              item.readyFlash && !isAiming ? 'skill-ready-flash' : ''
            } transition-transform duration-75 ${isAiming ? 'overflow-visible' : 'overflow-hidden'}`}
          >
            {/* Subtle circular aiming track when mobile mini-joystick is held */}
            {isAiming && (
              <svg
                viewBox="0 0 40 40"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="20"
                  cy="20"
                  r="17"
                  fill="none"
                  stroke="rgba(242, 207, 126, 0.36)"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
              </svg>
            )}

            {/* Pixel arrow indicator around frame rim pointing along drag direction */}
            <div
              ref={rimArrowRef}
              className="absolute inset-0 pointer-events-none opacity-0"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 12 12"
                width="10"
                height="10"
                shapeRendering="crispEdges"
                className="absolute top-1/2 -right-[7px] -translate-y-1/2 block"
              >
                <rect x="1" y="2" width="2" height="8" fill="#080a08" />
                <rect x="2" y="3" width="2" height="6" fill="#f2cf7e" />
                <rect x="4" y="4" width="3" height="4" fill="#f2cf7e" />
                <rect x="7" y="5" width="3" height="2" fill="#fff6dc" />
              </svg>
            </div>

            {/* Draggable Core disc during aiming (or static centered icon at rest) */}
            <div
              ref={coreRef}
              style={{
                width: `${isAiming ? Math.round(sizePx * 0.56) : iconSize}px`,
                height: `${isAiming ? Math.round(sizePx * 0.56) : iconSize}px`,
              }}
              className={
                isAiming
                  ? 'pointer-events-none flex items-center justify-center rounded-full bg-[#1a1d17] border border-[#f2cf7e] p-1 shadow-[0_0_0_1px_#080a08]'
                  : 'pointer-events-none flex items-center justify-center translate-y-[1px]'
              }
            >
              <SkillPixelIcon skillId={item.skillId} locked={locked} />
            </div>

            {/* Radial SVG Cooldown Veil (hidden while dragging core to keep mini-joystick clean) */}
            {!isAiming && onCd && (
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
            {!isAiming && onCd && (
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
            {!isAiming && !locked && (
              <span className="absolute bottom-0.5 right-1 font-pixel text-[9px] font-bold text-[#f2cf7e] hud-text-stroke leading-none pointer-events-none">
                {ROMAN_RANKS[item.rank] || ''}
              </span>
            )}

            {/* Buffered Input Highlight */}
            {!isAiming && item.buffered && (
              <span className="absolute inset-0 border-2 border-[#7dd3fc] pointer-events-none" />
            )}
          </div>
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
  aimDisabled = false,
  runResetKey = 0,
  viewport,
  rightReservePx = 112,
  bottomReservePx,
  onTriggerSkill,
  onTriggerSkillFromButton,
  onSetSkillAimPreview,
}: HeroSkillBarProps) {
  const t = TRANSLATIONS[language];
  const lastSeqRef = useRef<number>(0);
  const [activeBanner, setActiveBanner] = useState<HeroSkillBannerEvent | null>(null);
  const [showBannerDragHint, setShowBannerDragHint] = useState(false);

  const [activeAimSlot, setActiveAimSlot] = useState<HeroSkillSlot | null>(null);
  const [cancelBtnPos, setCancelBtnPos] = useState<{ x: number; y: number } | null>(null);

  const aimSessionRef = useRef<TouchAimSession | null>(null);
  const frameElsRef = useRef<Record<HeroSkillSlot, HTMLDivElement | null>>({
    skill1: null,
    skill2: null,
    ultimate: null,
  });
  const coreElsRef = useRef<Record<HeroSkillSlot, HTMLDivElement | null>>({
    skill1: null,
    skill2: null,
    ultimate: null,
  });
  const rimArrowElsRef = useRef<Record<HeroSkillSlot, HTMLDivElement | null>>({
    skill1: null,
    skill2: null,
    ultimate: null,
  });
  const cancelBtnElRef = useRef<HTMLDivElement | null>(null);

  const onTriggerSkillRef = useRef(onTriggerSkill);
  const onTriggerSkillFromButtonRef = useRef(onTriggerSkillFromButton);
  const onSetSkillAimPreviewRef = useRef(onSetSkillAimPreview);
  const aimDisabledRef = useRef(aimDisabled);
  onTriggerSkillRef.current = onTriggerSkill;
  onTriggerSkillFromButtonRef.current = onTriggerSkillFromButton;
  onSetSkillAimPreviewRef.current = onSetSkillAimPreview;
  aimDisabledRef.current = aimDisabled;

  const resetDomAimTransforms = useCallback((slot: HeroSkillSlot | null) => {
    if (slot) {
      const coreEl = coreElsRef.current[slot];
      const arrowEl = rimArrowElsRef.current[slot];
      const frameEl = frameElsRef.current[slot];
      if (coreEl) coreEl.style.transform = '';
      if (arrowEl) {
        arrowEl.style.opacity = '0';
        arrowEl.style.transform = '';
      }
      if (frameEl) {
        frameEl.style.borderColor = '';
      }
    }
    if (cancelBtnElRef.current) {
      cancelBtnElRef.current.style.transform = 'scale(1)';
      cancelBtnElRef.current.style.borderColor = '#8a3a2a';
      cancelBtnElRef.current.style.backgroundColor = 'rgba(20, 23, 19, 0.94)';
    }
  }, []);

  const abortTouchAimSession = useCallback(() => {
    const sess = aimSessionRef.current;
    if (!sess) return;
    aimSessionRef.current = null;
    resetDomAimTransforms(sess.slot);
    setActiveAimSlot(null);
    setCancelBtnPos(null);
    onSetSkillAimPreviewRef.current?.(null, null, false);
  }, [resetDomAimTransforms]);

  useEffect(() => {
    const ev = heroSkills.banner;
    if (!ev || ev.seq === lastSeqRef.current) return;
    lastSeqRef.current = ev.seq;
    const shouldShowDragHint =
      showTouchControls &&
      ev.isNewUnlock &&
      ev.slot === 'skill1' &&
      !shownMobileAimHintThisSession;
    if (shouldShowDragHint) {
      shownMobileAimHintThisSession = true;
    }
    setShowBannerDragHint(shouldShowDragHint);
    setActiveBanner(ev);
    const id = window.setTimeout(() => {
      setActiveBanner((cur) => (cur?.seq === ev.seq ? null : cur));
    }, 1500);
    return () => window.clearTimeout(id);
  }, [heroSkills.banner, showTouchControls]);

  useEffect(() => {
    if (!visible || !heroSkills.enabled || !showTouchControls || aimDisabled) {
      abortTouchAimSession();
    }
  }, [visible, heroSkills.enabled, showTouchControls, aimDisabled, abortTouchAimSession]);

  useEffect(() => {
    abortTouchAimSession();
  }, [runResetKey, abortTouchAimSession]);

  // Global pointer tracking for active mini-joystick drag (zero React setState on pointermove)
  useEffect(() => {
    const updateCancelBtnVisual = (active: boolean) => {
      const btn = cancelBtnElRef.current;
      if (!btn) return;
      if (active) {
        btn.style.transform = 'scale(1.12)';
        btn.style.borderColor = '#ef4444';
        btn.style.backgroundColor = 'rgba(92, 24, 18, 0.96)';
      } else {
        btn.style.transform = 'scale(1)';
        btn.style.borderColor = '#8a3a2a';
        btn.style.backgroundColor = 'rgba(20, 23, 19, 0.94)';
      }
      btn.dataset.cancelling = active ? '1' : '0';
    };

    const handleMove = (e: PointerEvent) => {
      const sess = aimSessionRef.current;
      if (!sess || e.pointerId !== sess.pointerId) return;
      e.preventDefault();

      const dx = e.clientX - sess.originX;
      const dy = e.clientY - sess.originY;
      const dragRes = computeAimFromDrag(
        dx,
        dy,
        sess.dragRadius,
        SKILL_AIM_DEAD_ZONE,
        sess.cancelRadius,
        false
      );

      const onCancelBtn = isPointOnCancelButton(
        e.clientX,
        e.clientY,
        sess.cancelCenterX,
        sess.cancelCenterY,
        CANCEL_BTN_RADIUS,
        CANCEL_BTN_SLOP
      );
      const isCancelling = onCancelBtn || dragRes.zone === 'cancel';
      sess.isCancelling = isCancelling;
      sess.lastZone = dragRes.zone;

      if (dragRes.zone === 'manual' && !sess.wasManualZone) {
        sess.wasManualZone = true;
        tryVibrate(6);
      }

      // Direct DOM transform for core disc (clamped inside stationary frame travel)
      const coreEl = coreElsRef.current[sess.slot];
      const arrowEl = rimArrowElsRef.current[sess.slot];
      const frameEl = frameElsRef.current[sess.slot];
      const frameR = sess.frameSize * 0.5;
      const coreR = sess.frameSize * 0.28;
      const maxTravel = Math.max(4, frameR - coreR - 3);
      const travelDist = Math.min(maxTravel, (dragRes.dist / Math.max(1, sess.dragRadius)) * maxTravel);
      const cx = dragRes.dirX * travelDist;
      const cy = dragRes.dirY * travelDist;

      if (coreEl) {
        coreEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }
      if (arrowEl) {
        if (dragRes.zone === 'manual' && (dragRes.dirX !== 0 || dragRes.dirY !== 0)) {
          const deg = (Math.atan2(dragRes.dirY, dragRes.dirX) * 180) / Math.PI;
          arrowEl.style.opacity = isCancelling ? '0.35' : '1';
          arrowEl.style.transform = `rotate(${deg.toFixed(1)}deg)`;
        } else {
          arrowEl.style.opacity = '0';
        }
      }
      if (frameEl) {
        frameEl.style.borderColor = isCancelling ? '#b93838' : '#f2cf7e';
      }
      updateCancelBtnVisual(isCancelling);

      if (dragRes.zone === 'manual') {
        const aimObj: SkillAimInput & { assist?: boolean } = {
          manual: true,
          dirX: dragRes.dirX,
          dirY: dragRes.dirY,
          mag: dragRes.mag,
          assist: true,
        };
        sess.lastManualAim = aimObj;
        onSetSkillAimPreviewRef.current?.(sess.slot, aimObj, isCancelling);
      } else if (isCancelling && sess.lastManualAim) {
        onSetSkillAimPreviewRef.current?.(sess.slot, sess.lastManualAim, true);
      } else {
        onSetSkillAimPreviewRef.current?.(
          sess.slot,
          { manual: false, dirX: 0, dirY: 0, mag: 0, assist: true },
          isCancelling
        );
      }
    };

    const handleUp = (e: PointerEvent) => {
      const sess = aimSessionRef.current;
      if (!sess || e.pointerId !== sess.pointerId) return;
      e.preventDefault();

      const dx = e.clientX - sess.originX;
      const dy = e.clientY - sess.originY;
      const dragRes = computeAimFromDrag(
        dx,
        dy,
        sess.dragRadius,
        SKILL_AIM_DEAD_ZONE,
        sess.cancelRadius,
        false
      );
      const onCancelBtn = isPointOnCancelButton(
        e.clientX,
        e.clientY,
        sess.cancelCenterX,
        sess.cancelCenterY,
        CANCEL_BTN_RADIUS,
        CANCEL_BTN_SLOP
      );
      const isCancel = onCancelBtn || dragRes.zone === 'cancel' || sess.isCancelling;
      const elapsedMs = performance.now() - sess.startTimeMs;
      const slot = sess.slot;

      aimSessionRef.current = null;
      resetDomAimTransforms(slot);
      setActiveAimSlot(null);
      setCancelBtnPos(null);
      onSetSkillAimPreviewRef.current?.(null, null, false);

      if (isCancel || aimDisabledRef.current) {
        return;
      }

      if (dragRes.zone === 'deadzone' || (elapsedMs < SKILL_AIM_MOBILE_TAP_MS && dragRes.zone !== 'manual')) {
        // Quick tap or release inside deadzone -> auto-aim cast + brief 0.25s linger
        onTriggerSkillRef.current(slot, null, { quickLinger: true });
        tryVibrate(10);
        return;
      }

      // Manual directional / range release
      onTriggerSkillRef.current(
        slot,
        {
          manual: true,
          dirX: dragRes.dirX,
          dirY: dragRes.dirY,
          mag: dragRes.mag,
          assist: true,
        },
        { quickLinger: false }
      );
      tryVibrate(12);
    };

    const handleCancel = (e: PointerEvent) => {
      const sess = aimSessionRef.current;
      if (!sess || e.pointerId !== sess.pointerId) return;
      abortTouchAimSession();
    };

    const handleBlurOrHide = () => {
      if (aimSessionRef.current) {
        abortTouchAimSession();
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp, { passive: false });
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('blur', handleBlurOrHide);
    const onVisibility = () => {
      if (document.hidden || document.visibilityState === 'hidden') handleBlurOrHide();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('blur', handleBlurOrHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [abortTouchAimSession, resetDomAimTransforms]);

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
  const dashHitR = dashB * 1.2;

  const rawPos = (slot: HeroSkillSlot): { left: number; top: number; size: number; cx: number; cy: number } => {
    const gap = shortSide < 380 ? 10 : 12;
    if (slot === 'skill1') {
      const size = 52;
      const dist = dashHitR + size / 2 + gap;
      const cx = dashCenterX - dist;
      const cy = dashCenterY;
      return { size, cx, cy, left: Math.round(cx - size / 2), top: Math.round(cy - size / 2) };
    }
    if (slot === 'skill2') {
      const size = 52;
      const dist = dashHitR + size * Math.SQRT1_2 + gap;
      const dx = dist * Math.SQRT1_2;
      const dy = dist * Math.SQRT1_2;
      const cx = dashCenterX - dx;
      const cy = dashCenterY - dy;
      return { size, cx, cy, left: Math.round(cx - size / 2), top: Math.round(cy - size / 2) };
    }
    const size = 64;
    const dist = dashHitR + size / 2 + gap;
    const cx = dashCenterX;
    const cy = dashCenterY - dist;
    return { size, cx, cy, left: Math.round(cx - size / 2), top: Math.round(cy - size / 2) };
  };

  const s1Pos = rawPos('skill1');
  const s2Pos = rawPos('skill2');
  const ultPos = rawPos('ultimate');
  const rawMap: Record<HeroSkillSlot, ReturnType<typeof rawPos>> = {
    skill1: s1Pos,
    skill2: s2Pos,
    ultimate: ultPos,
  };

  // Compute safe touch padding (+0..6px per side) without ever overlapping siblings, Dash, or center vw/2
  const computeHitPad = (slot: HeroSkillSlot): number => {
    const me = rawMap[slot];
    const halfMe = me.size / 2;
    let minClearance = 999;

    // Distance to Dash hit circle edge
    const distDash = Math.hypot(me.cx - dashCenterX, me.cy - dashCenterY) - dashHitR - halfMe;
    minClearance = Math.min(minClearance, distDash);

    // Distance to Left Joystick center line (vw / 2)
    minClearance = Math.min(minClearance, me.cx - halfMe - viewport.vw / 2);

    // Distance to siblings
    for (const otherSlot of ['skill1', 'skill2', 'ultimate'] as const) {
      if (otherSlot === slot) continue;
      const other = rawMap[otherSlot];
      const gapX = Math.abs(me.cx - other.cx) - (me.size + other.size) / 2;
      const gapY = Math.abs(me.cy - other.cy) - (me.size + other.size) / 2;
      const edgeGap = Math.max(gapX, gapY);
      minClearance = Math.min(minClearance, edgeGap);
    }

    return Math.floor(Math.max(0, Math.min(6, minClearance * 0.45)));
  };

  const mobileLayouts: Record<HeroSkillSlot, MobileBtnLayout> = {
    skill1: { ...s1Pos, hitPad: computeHitPad('skill1') },
    skill2: { ...s2Pos, hitPad: computeHitPad('skill2') },
    ultimate: { ...ultPos, hitPad: computeHitPad('ultimate') },
  };

  // Pick safe conflict-free Cancel button center clear of left-aim drags and all HUD obstacles:
  // 1) Diagonal top-left outside Skill 2 (always clear of left-aim from Skill 1),
  // 2) 16px above Ultimate (if clear of Minimap & compactStats),
  // 3) Far left of Skill 1 (>= dragRadius + 16px from Skill 1 center), 4) Clear above Skill 1/left of Skill 2
  const computeSafeCancelCenter = (): { x: number; y: number } => {
    const R = CANCEL_BTN_RADIUS;
    const minGap = 8;
    const midX = viewport.vw * 0.5;
    const minTop = Math.max(8, safeInsets.top + 8);
    const maxBot = dashBottom;
    const maxRight = viewport.vw - Math.max(8, safeInsets.right + 4);

    // Forbidden obstacle boxes (Minimap, top-right timer/pause, compact stats, skill buttons, dash)
    const obstacles: RectBox[] = [
      {
        left: Math.round(ultPos.left),
        top: Math.round(ultPos.top),
        right: Math.round(ultPos.left + ultPos.size),
        bottom: Math.round(ultPos.top + ultPos.size),
      },
      {
        left: Math.round(s2Pos.left),
        top: Math.round(s2Pos.top),
        right: Math.round(s2Pos.left + s2Pos.size),
        bottom: Math.round(s2Pos.top + s2Pos.size),
      },
      {
        left: Math.round(s1Pos.left),
        top: Math.round(s1Pos.top),
        right: Math.round(s1Pos.left + s1Pos.size),
        bottom: Math.round(s1Pos.top + s1Pos.size),
      },
      {
        left: Math.round(dashCenterX - dashHitR),
        top: Math.round(dashCenterY - dashHitR),
        right: Math.round(dashCenterX + dashHitR),
        bottom: Math.round(dashCenterY + dashHitR),
      },
      // Exact Minimap top-right corner reserve
      {
        left: Math.round(viewport.vw - rightReservePx - 8),
        top: 0,
        right: viewport.vw,
        bottom: Math.round(viewport.layout.minimapSize + safeInsets.top + 14),
      },
    ];

    // Add live DOM boxes if mounted (hud-compact-stats, hud-top-right-row)
    for (const sel of ['[data-testid="hud-compact-stats"]', '[data-testid="hud-top-right-row"]']) {
      const el = document.querySelector(sel);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          obstacles.push({
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
          });
        }
      }
    }

    const candidates: Array<{ x: number; y: number }> = [
      // Candidate 1: Diagonal top-left outside Skill 2 (keeps natural left-aim from Skill 1 wide open)
      { x: Math.round(s2Pos.left - 18 - R), y: Math.round(s2Pos.top - 12 - R) },
      // Candidate 2: 16px above Ultimate (if clear of Minimap & compactStats)
      { x: Math.round(ultPos.cx), y: Math.round(ultPos.top - 16 - R) },
      // Candidate 3: Safely left of Skill 1 with wide breathing room (34px gap)
      { x: Math.round(s1Pos.left - 34 - R), y: Math.round(s1Pos.cy) },
      // Candidate 4: Safely left of Skill 2 & above Skill 1
      { x: Math.round(s1Pos.left - 18 - R), y: Math.round(s2Pos.cy) },
    ];

    for (const cand of candidates) {
      const box: RectBox = {
        left: cand.x - R,
        top: cand.y - R,
        right: cand.x + R,
        bottom: cand.y + R,
      };
      if (box.left < midX + minGap) continue;
      if (box.top < minTop) continue;
      if (box.bottom > maxBot - minGap) continue;
      if (box.right > maxRight) continue;
      const hitsObstacle = obstacles.some((ob) => !boxesClear(box, ob, minGap));
      if (!hitsObstacle) {
        return cand;
      }
    }

    // Safe fallback anchored in right half above bottom bar
    return {
      x: Math.max(Math.round(midX + R + minGap), Math.round(s2Pos.left - 18 - R)),
      y: Math.min(Math.round(maxBot - R - minGap), Math.round(s2Pos.top - 12 - R)),
    };
  };

  const handleButtonPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: HeroSkillSnapshotItem
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (aimDisabledRef.current) {
      abortTouchAimSession();
      return;
    }

    // PC mode (showTouchControls === false) casts immediately toward pre-button battlefield cursor
    if (!showTouchControls) {
      if (onTriggerSkillFromButtonRef.current) {
        onTriggerSkillFromButtonRef.current(item.slot);
      } else {
        onTriggerSkillRef.current(item.slot);
      }
      return;
    }

    // Mobile mini-joystick path (touch, mouse, pen when showTouchControls === true)
    if (item.rank <= 0 || item.cooldownLeft > SKILL_INPUT_BUFFER_SECONDS) {
      onTriggerSkillRef.current(item.slot);
      return;
    }

    // If another touch aim session is already active, ignore extra skill finger cleanly
    if (aimSessionRef.current !== null) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }

    const dragRadius = computeDragRadius(viewport.vw, viewport.vh);
    const cancelRadius = computeCancelRadius(dragRadius);
    const cancelCenter = computeSafeCancelCenter();
    const layoutInfo = mobileLayouts[item.slot];

    const session: TouchAimSession = {
      slot: item.slot,
      pointerId: e.pointerId,
      originX: e.clientX,
      originY: e.clientY,
      startTimeMs: performance.now(),
      dragRadius,
      cancelRadius,
      frameSize: layoutInfo.size,
      wasManualZone: false,
      isCancelling: false,
      cancelCenterX: cancelCenter.x,
      cancelCenterY: cancelCenter.y,
      lastManualAim: null,
      lastZone: 'deadzone',
    };

    aimSessionRef.current = session;
    setActiveAimSlot(item.slot);
    setCancelBtnPos(cancelCenter);
    onSetSkillAimPreviewRef.current?.(
      item.slot,
      { manual: false, dirX: 0, dirY: 0, mag: 0, assist: true },
      false
    );
    tryVibrate(8);
  };

  const handleButtonLostCapture = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (aimSessionRef.current?.pointerId === e.pointerId) {
      abortTouchAimSession();
    }
  };

  return (
    <div data-testid="hero-skill-bar" className="fixed inset-0 z-25 pointer-events-none">
      {/* 1.5s Non-Blocking Unlock / Rank-up Notification Banner (never overlaps BossHealthBar) */}
      {activeBanner && (
        <div
          key={`banner-${activeBanner.seq}`}
          data-testid="hero-skill-unlock-banner"
          className="fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none"
          style={{
            bottom: showTouchControls
              ? `calc(${bottomReservePx + 14}px + var(--safe-bottom, 0px))`
              : `calc(${bottomReservePx + 74}px + var(--safe-bottom, 0px))`,
          }}
        >
          <div className="skill-banner-pop ornate-gold px-3 py-1.5 text-center w-max max-w-[240px] sm:max-w-xs">
            <div className="font-pixel text-[10px] tracking-wider text-[#f2cf7e] uppercase leading-tight">
              {activeBanner.isNewUnlock
                ? t.skillsUi.unlockBanner
                : t.skillsUi.rankUpBanner}
            </div>
            <div className="font-pixel text-xs font-bold text-[#fff6dc] leading-snug mt-0.5 truncate">
              {t.heroSkills[activeBanner.skillId].name} {ROMAN_RANKS[activeBanner.rank] || ''}
            </div>
            {showBannerDragHint && (
              <div
                data-testid="hero-skill-drag-hint"
                className="text-[11px] font-mono-num text-[#f2cf7e] mt-0.5 leading-tight"
              >
                {t.skillsUi.dragToAimHint}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Floating Cancel Button (48px circle, pointer-events: none, shown only while aiming) */}
      {showTouchControls && activeAimSlot && cancelBtnPos && (
        <div
          ref={cancelBtnElRef}
          data-testid="hero-skill-cancel-btn"
          data-cancelling="0"
          style={{
            left: `${cancelBtnPos.x - CANCEL_BTN_RADIUS}px`,
            top: `${cancelBtnPos.y - CANCEL_BTN_RADIUS}px`,
            width: `${CANCEL_BTN_RADIUS * 2}px`,
            height: `${CANCEL_BTN_RADIUS * 2}px`,
            borderColor: '#8a3a2a',
            backgroundColor: 'rgba(20, 23, 19, 0.94)',
          }}
          className="fixed z-30 pointer-events-none rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-[0_0_0_2px_#080a08] transition-transform duration-75 select-none"
        >
          <CancelPixelXIcon active={false} />
          <span className="font-pixel text-[8px] font-bold text-[#f2cf7e] leading-none tracking-tight">
            {t.skillsUi.cancelBtn}
          </span>
        </div>
      )}

      {showTouchControls ? (
        // Mobile: Polar arc around Dash button (180°, 135°, 90°) with Mini-Joystick drag-to-aim
        heroSkills.items.map((item) => {
          const pos = mobileLayouts[item.slot];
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
              hitPadPx={pos.hitPad}
              isUltimate={item.slot === 'ultimate'}
              isMobile={true}
              isAiming={activeAimSlot === item.slot}
              keyLabel={t.skillsUi.keys[item.slot]}
              titleText={titleText}
              unlockPrefix={t.skillsUi.unlockAtPrefix}
              frameRef={(el) => {
                frameElsRef.current[item.slot] = el;
              }}
              coreRef={(el) => {
                coreElsRef.current[item.slot] = el;
              }}
              rimArrowRef={(el) => {
                rimArrowElsRef.current[item.slot] = el;
              }}
              onButtonPointerDown={handleButtonPointerDown}
              onButtonLostCapture={handleButtonLostCapture}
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
                hitPadPx={0}
                isUltimate={isUlt}
                isMobile={false}
                isAiming={false}
                keyLabel={keyHint}
                titleText={titleText}
                unlockPrefix={t.skillsUi.unlockAtPrefix}
                onButtonPointerDown={handleButtonPointerDown}
                onButtonLostCapture={handleButtonLostCapture}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
