import { useEffect, useRef, useState } from 'react';
import { retroAudio } from '../game/audio';
import { TRANSLATIONS } from '../game/i18n';
import { DASH_STAMINA_COST, SPRINT_UNLOCK_THRESHOLD, isBossKind } from '../game/rules';
import { EVOLVED_WEAPON_SPRITES, PASSIVE_SPRITES, WEAPON_SPRITES, getSprite } from '../game/sprites';
import type {
  HudSnapshot,
  Language,
  MapId,
  MinimapSnapshot,
  TouchControlMode,
} from '../game/types';
import { PixelSprite } from './PixelSprite';

interface GameHudProps {
  language: Language;
  hud: HudSnapshot;
  muted: boolean;
  touchControlMode: TouchControlMode;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onTouchMove: (dx: number, dy: number) => void;
  onTouchDash: () => void;
  onTouchSprint: (held: boolean) => void;
}

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const MINIMAP_THEMES: Record<MapId, { bg: string; border: string; pillar: string }> = {
  courtyard: { bg: '#111510', border: '#242b23', pillar: '#785a3a' },
  cathedral: { bg: '#161016', border: '#3b2234', pillar: '#8b5a44' },
  caverns: { bg: '#0a1216', border: '#1c3542', pillar: '#3a6b7a' },
  foundry: { bg: '#190d0a', border: '#472219', pillar: '#8a4a2a' },
  tundra: { bg: '#0d151d', border: '#243b4f', pillar: '#6c8ca3' },
};

function MinimapWidget({
  minimap,
  mapId,
  label,
  compact,
}: {
  minimap: MinimapSnapshot;
  mapId: MapId;
  label: string;
  compact: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 136;
    const pad = 8;
    const inner = size - pad * 2;
    const toPx = (n: number) => Math.round(pad + ((n + 1) * 0.5) * inner);
    const theme = MINIMAP_THEMES[mapId];

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, inner, inner);
    ctx.beginPath();
    ctx.moveTo(size / 2, pad);
    ctx.lineTo(size / 2, size - pad);
    ctx.moveTo(pad, size / 2);
    ctx.lineTo(size - pad, size / 2);
    ctx.stroke();

    ctx.fillStyle = theme.pillar;
    for (const p of minimap.pillars) {
      ctx.fillRect(toPx(p.nx) - 1, toPx(p.ny) - 1, 2, 2);
    }

    for (const lm of minimap.landmarks) {
      const lx = toPx(lm.nx);
      const ly = toPx(lm.ny);
      ctx.fillStyle = lm.kind === 'bell' ? '#ffcb57' : lm.kind === 'forge' ? '#f97316' : '#38bdf8';
      ctx.fillRect(lx - 2, ly - 2, 4, 4);
    }

    ctx.fillStyle = '#7be05a';
    for (const h of minimap.hearts) {
      ctx.fillRect(toPx(h.nx) - 2, toPx(h.ny) - 2, 4, 4);
    }

    for (const e of minimap.enemies) {
      const ex = toPx(e.nx);
      const ey = toPx(e.ny);
      if (isBossKind(e.kind)) {
        const skull = getSprite('skull', 1);
        ctx.drawImage(skull, Math.round(ex - skull.width / 2), Math.round(ey - skull.height / 2));
      } else if (e.kind === 'golem' || e.kind === 'shieldman') {
        ctx.fillStyle = '#f2b630';
        ctx.fillRect(ex - 2, ey - 2, 4, 4);
      } else {
        ctx.fillStyle = '#d44545';
        ctx.fillRect(ex - 1, ey - 1, 3, 3);
      }
    }

    const px = toPx(minimap.playerNx);
    const py = toPx(minimap.playerNy);
    ctx.fillStyle = '#090b09';
    ctx.fillRect(px - 4, py - 4, 8, 8);
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(px - 2, py - 2, 5, 5);
  }, [minimap, mapId]);

  return (
    <div data-testid="minimap" className={`ornate-frame rivets ${compact ? 'p-1' : 'p-1.5 sm:p-2'}`}>
      <div className="flex items-center justify-between px-0.5 pt-0.5 pb-1 text-[8px] sm:text-[9px] font-pixel text-[#ffcb57] leading-snug">
        <span>{label}</span>
        <span className="inline-block w-1.5 h-1.5 bg-[#fff5cc]" aria-hidden="true" />
      </div>
      <canvas
        ref={canvasRef}
        width={136}
        height={136}
        className={`block border border-[#090a0d] ${
          compact ? 'w-[84px] h-[84px]' : 'w-[104px] h-[104px] sm:w-[132px] sm:h-[132px]'
        }`}
      />
    </div>
  );
}

export function GameHud({
  language,
  hud,
  muted,
  touchControlMode,
  onToggleMute,
  onPause,
  onRestart,
  onTouchMove,
  onTouchDash,
  onTouchSprint,
}: GameHudProps) {
  const t = TRANSLATIONS[language];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const staminaPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const canDash = hud.stamina >= DASH_STAMINA_COST;
  const bossHpPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const isBossEnraged = hud.bossActive && bossHpPct <= 40;
  const timeProgressPct =
    hud.mode === 'standard' || hud.mode === 'campaign'
      ? Math.max(0, Math.min(100, (hud.elapsedSeconds / Math.max(1, hud.targetDurationSeconds)) * 100))
      : 100;
  const isLowHp = hpPct <= 32;
  const isFinalStretch =
    (hud.mode === 'standard' || hud.mode === 'campaign') &&
    hud.targetDurationSeconds - hud.elapsedSeconds <= 30;

  const [ghostHpPct, setGhostHpPct] = useState(hpPct);
  const ghostTimerRef = useRef<number | null>(null);
  const [ghostBossPct, setGhostBossPct] = useState(bossHpPct);
  const bossGhostTimerRef = useRef<number | null>(null);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [compactHud, setCompactHud] = useState(false);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stickPointerId = useRef<number | null>(null);
  const stickCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const evaluateViewport = () => {
      const params = new URLSearchParams(window.location.search);
      const forcedTouch = params.get('touch') === '1';
      const vw = Math.min(
        window.innerWidth || Number.POSITIVE_INFINITY,
        document.documentElement.clientWidth || Number.POSITIVE_INFINITY
      );
      const vh = Math.min(
        window.innerHeight || Number.POSITIVE_INFINITY,
        document.documentElement.clientHeight || Number.POSITIVE_INFINITY
      );
      const hasHardwareTouch =
        window.matchMedia('(pointer: coarse)').matches ||
        window.matchMedia('(hover: none)').matches ||
        navigator.maxTouchPoints > 0 ||
        'ontouchstart' in window;
      const isMobileViewport = vw <= 1024 || vh <= 600;
      const showTouch =
        touchControlMode === 'on' ||
        (touchControlMode === 'auto' && (forcedTouch || hasHardwareTouch || isMobileViewport));
      setIsTouchDevice(showTouch);
      setCompactHud(vh <= 560 || vw <= 900);
    };
    evaluateViewport();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(evaluateViewport) : null;
    ro?.observe(document.documentElement);
    window.addEventListener('resize', evaluateViewport);
    window.addEventListener('orientationchange', evaluateViewport);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', evaluateViewport);
      window.removeEventListener('orientationchange', evaluateViewport);
    };
  }, [touchControlMode]);

  useEffect(() => {
    if (hpPct >= ghostHpPct) {
      setGhostHpPct(hpPct);
      return;
    }
    if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
    ghostTimerRef.current = window.setTimeout(() => {
      setGhostHpPct(hpPct);
    }, 260);
    return () => {
      if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
    };
  }, [hpPct, ghostHpPct]);

  useEffect(() => {
    if (!hud.bossActive || bossHpPct >= ghostBossPct) {
      setGhostBossPct(bossHpPct);
      return;
    }
    if (bossGhostTimerRef.current) window.clearTimeout(bossGhostTimerRef.current);
    bossGhostTimerRef.current = window.setTimeout(() => {
      setGhostBossPct(bossHpPct);
    }, 220);
    return () => {
      if (bossGhostTimerRef.current) window.clearTimeout(bossGhostTimerRef.current);
    };
  }, [hud.bossActive, bossHpPct, ghostBossPct]);

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    stickPointerId.current = e.pointerId;
    stickCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    stickPointerId.current = null;
    setStickOffset({ x: 0, y: 0 });
    onTouchMove(0, 0);
  };

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const maxR = compactHud ? 26 : 34;
    const dx = clientX - stickCenter.current.x;
    const dy = clientY - stickCenter.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      setStickOffset({ x: 0, y: 0 });
      onTouchMove(0, 0);
      return;
    }
    const clamped = Math.min(maxR, dist);
    const nx = (dx / dist) * (clamped / maxR);
    const ny = (dy / dist) * (clamped / maxR);
    setStickOffset({ x: (dx / dist) * clamped, y: (dy / dist) * clamped });
    onTouchMove(nx, ny);
  };

  const ringRadius = 28;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset = ringCircumference * (1 - staminaPct / 100);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top Perimeter Cluster */}
      <div
        className={`w-full flex items-start justify-between gap-2 ${
          compactHud ? 'px-2.5 pt-1.5' : 'px-3 sm:px-5 pt-2.5 sm:pt-3'
        }`}
      >
        {/* Top-Left: Level, Emblematic Vitality Bar, Stamina (>50% Lock) Bar & Loadout Slots */}
        <div
          className={`flex flex-col gap-1.5 ${
            compactHud ? 'min-w-[172px] max-w-[222px]' : 'min-w-[210px] sm:min-w-[274px]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 hud-text-stroke">
            <span className="font-pixel text-[11px] sm:text-xs text-[#ffcb57] inline-flex items-center gap-1.5">
              <span>
                {t.lvShortPrefix}
                {hud.level}
              </span>
              {hud.mode === 'campaign' && (
                <span className="px-1.5 py-0.2 bg-[#2b2316] border border-[#d99b26] text-[9px] text-[#fef08a]">
                  {t.stageLabel} {hud.campaignStage}/{hud.campaignMaxStages}
                </span>
              )}
              <span
                className={`px-1 py-0.2 border text-[8px] font-mono-num uppercase ${
                  hud.difficulty === 'hard'
                    ? 'bg-[#2a0c0e] border-[#ef4444]/70 text-[#fca5a5]'
                    : hud.difficulty === 'easy'
                      ? 'bg-[#122616] border-[#6ac060]/70 text-[#bbf7d0]'
                      : 'bg-[#1a1d24] border-[#d99b26]/60 text-[#fde047]'
                }`}
              >
                {t.difficulties[hud.difficulty].name}
              </span>
            </span>
            <span
              className={`font-mono-num text-[11px] sm:text-sm font-bold ${
                isLowHp ? 'text-[#ff705c] animate-pulse' : 'text-[#f8fafc]'
              }`}
            >
              {hud.hp}/{hud.maxHp} {t.hpLabel}
            </span>
          </div>

          {/* Animated Vitality Bar with Pixel Heart Emblem */}
          <div className="flex items-center gap-1.5">
            <div
              className={`shrink-0 flex items-center justify-center bg-[#140a0c] border border-[#7a2a2a] shadow-[0_0_0_1px_#090a0d] ${
                compactHud ? 'w-5 h-5' : 'w-6 h-6'
              } ${isLowHp ? 'border-[#ff4a3d] animate-pulse' : ''}`}
              aria-hidden="true"
            >
              <PixelSprite name="heart" scale={compactHud ? 1 : 2} />
            </div>

            <div
              data-testid="hud-hp-bar"
              className={`relative flex-1 bg-[#220a0d] border-2 ${
                compactHud ? 'h-3.5' : 'h-4 sm:h-[18px]'
              } ${
                isLowHp ? 'border-[#ff4a3d] bar-danger-pulse' : 'border-[#7a2a2a] shadow-[0_0_0_2px_#090a0d]'
              } overflow-hidden`}
            >
              <div
                className="absolute inset-y-0 left-0 bg-[#f59e0b]/85 transition-all duration-300"
                style={{ width: `${ghostHpPct}%` }}
              />
              <div
                className={`hp-bar-shimmer absolute inset-y-0 left-0 overflow-hidden transition-[width] duration-100 ${
                  isLowHp
                    ? 'bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#ff705c]'
                    : 'bg-gradient-to-r from-[#991b1b] via-[#d93838] to-[#f43f5e]'
                }`}
                style={{ width: `${hpPct}%` }}
              />
              <div
                className="absolute top-0 left-0 h-1 bg-white/30"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Animated Stamina Bar with Lightning Emblem, 50% Unlock Marker & Exhaustion Lockout */}
          <div className="flex items-center gap-1.5">
            <div
              className={`shrink-0 flex items-center justify-center border shadow-[0_0_0_1px_#090a0d] ${
                compactHud ? 'w-5 h-5' : 'w-6 h-6'
              } ${
                hud.sprintExhausted
                  ? 'bg-[#2a0c0e] border-[#ef4444] text-[#fca5a5]'
                  : hud.isSprinting
                    ? 'bg-[#362607] border-[#fde047] text-[#fef08a]'
                    : 'bg-[#0b0e14] border-[#d99b26] text-[#ffcb57]'
              }`}
              title={t.staminaLabel}
              aria-hidden="true"
            >
              <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
                <path d="M9.5 1L3.5 9H8l-1.5 6 6-8H8l1.5-6z" />
              </svg>
            </div>

            <div
              data-testid="hud-stamina-bar"
              data-exhausted={hud.sprintExhausted ? 'true' : 'false'}
              className={`relative flex-1 bg-[#0b0e14] border ${
                hud.sprintExhausted
                  ? 'border-[#ef4444]'
                  : hud.isSprinting
                    ? 'border-[#fde047] shadow-[0_0_10px_rgba(253,224,71,0.45)]'
                    : canDash
                      ? 'border-[#d99b26]'
                      : 'border-[#343b48]'
              } ${compactHud ? 'h-2.5' : 'h-3'} overflow-hidden shadow-[0_0_0_1px_#090a0d]`}
            >
              <div
                className={`h-full transition-[width] duration-75 ${
                  hud.sprintExhausted
                    ? 'stamina-locked-bar'
                    : hud.isSprinting
                      ? 'sprint-flow-bar'
                      : canDash
                        ? 'bg-gradient-to-r from-[#b45309] via-[#eab308] to-[#fde047]'
                        : 'bg-[#64748b]'
                }`}
                style={{ width: `${staminaPct}%` }}
              />
              {/* 50% Sprint Recovery Threshold Marker */}
              <div
                className="absolute inset-y-0 w-[2px] bg-[#fffbeb]/85 shadow-[0_0_4px_#000] pointer-events-none"
                style={{ left: `${SPRINT_UNLOCK_THRESHOLD}%` }}
                aria-hidden="true"
              />
            </div>

            <span
              data-testid="hud-stamina-label"
              className={`font-mono-num text-[9px] sm:text-[10px] font-bold hud-text-stroke shrink-0 ${
                hud.sprintExhausted
                  ? 'text-[#fca5a5] animate-pulse'
                  : hud.isSprinting
                    ? 'text-[#fde047]'
                    : canDash
                      ? 'text-[#ffcb57]'
                      : 'text-[#94a3b8]'
              }`}
            >
              {hud.sprintExhausted
                ? t.sprintRecoverTag
                : hud.isSprinting
                  ? t.sprintActive
                  : `${Math.round(staminaPct)}%`}
            </span>
          </div>

          {/* Weapons & Passives Slot Row */}
          <div className="flex items-center gap-1 flex-wrap pt-0.5 pointer-events-auto">
            {hud.weapons.map((w) => {
              const weaponText = t.weapons[w.id];
              const displayName = w.evolved ? weaponText.evolvedName : weaponText.name;
              const spriteName = w.evolved
                ? EVOLVED_WEAPON_SPRITES[w.id]
                : WEAPON_SPRITES[w.id];
              return (
                <div
                  key={w.id}
                  className={`relative flex items-center justify-center border-2 shadow-[0_0_0_1px_#090a0d] ${
                    compactHud ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'
                  } ${
                    w.evolved
                      ? 'bg-[#2b2316]/95 border-[#ffcb57]'
                      : 'bg-[#14171d]/95 border-[#343b48]'
                  }`}
                  title={`${displayName} (${w.evolved ? t.evolveTag : `${t.lvShortPrefix}${w.level}`})`}
                >
                  <PixelSprite
                    name={spriteName}
                    scale={2}
                    className={compactHud ? 'scale-75' : ''}
                  />
                  <span className="absolute bottom-0 right-0.5 font-mono-num text-[8px] sm:text-[9px] font-bold text-[#ffcb57] hud-text-stroke leading-none">
                    {w.evolved ? '★' : `${t.lvShortPrefix}${w.level}`}
                  </span>
                </div>
              );
            })}

            {hud.passives.map((p) => {
              const passiveText = t.passives[p.id];
              return (
                <div
                  key={p.id}
                  className={`relative flex items-center justify-center bg-[#121814]/95 border-2 border-[#4d755a] shadow-[0_0_0_1px_#090a0d] ${
                    compactHud ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'
                  }`}
                  title={`${passiveText.name} (${t.lvShortPrefix}${p.level}) · ${passiveText.role}`}
                >
                  <PixelSprite
                    name={PASSIVE_SPRITES[p.id]}
                    scale={2}
                    className={compactHud ? 'scale-75' : ''}
                  />
                  <span className="absolute bottom-0 right-0.5 font-mono-num text-[8px] sm:text-[9px] font-bold text-[#b8f09c] hud-text-stroke leading-none">
                    {t.lvShortPrefix}
                    {p.level}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top-Center: Clock, Run Progress, Sub-Wave/Gold, Stage Transition Banner & Minecraft-Style Boss Bar */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`font-pixel hud-text-stroke font-mono-num leading-none ${
              compactHud ? 'text-lg sm:text-2xl' : 'text-xl sm:text-3xl'
            } ${isFinalStretch ? 'text-[#ff705c]' : 'text-[#ffcb57]'}`}
          >
            {formatTime(hud.elapsedSeconds)}
          </div>
          {(hud.mode === 'standard' || hud.mode === 'campaign') && (
            <div className="mt-1 w-24 sm:w-44 h-1.5 bg-[#090a0d] border border-[#343b48]">
              <div
                className={`h-full ${isFinalStretch ? 'bg-[#d93838]' : 'bg-[#d99b26]'}`}
                style={{ width: `${timeProgressPct}%` }}
              />
            </div>
          )}
          <div className="text-[9px] sm:text-[11px] font-mono-num text-[#e2e8f0] hud-text-stroke mt-1 flex items-center gap-1.5 sm:gap-2">
            <span>
              {t.waveLabel} {hud.subWaveCode} · {hud.kills} {t.killsLabel}
            </span>
            {hud.killStreak >= 5 && (
              <span className="text-[#ff9c4a] font-bold hidden sm:inline">
                · {hud.killStreak} {t.killStreakLabel}
              </span>
            )}
            <span className="text-[#ffcb57] font-bold inline-flex items-center gap-1">
              <PixelSprite name="coin" scale={1} />+{hud.goldEarned}
            </span>
          </div>

          {hud.stageTransitionLabel && (
            <div className="mt-2 ornate-gold rivets stage-banner-enter px-4 py-1.5">
              <div className="font-pixel text-xs sm:text-sm text-[#fef08a] tracking-wide">
                ✦ {hud.stageTransitionLabel} ✦
              </div>
            </div>
          )}

          {/* Minecraft-Mod-Style Segmented Boss Bar */}
          {hud.bossActive && (
            <div
              data-testid="boss-bar"
              className={`mt-1.5 ornate-gold px-2.5 py-1.5 ${
                compactHud ? 'w-52' : 'w-64 sm:w-[376px]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[11px] font-pixel text-[#ffcb57] mb-1">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <PixelSprite
                    name={hud.bossKind}
                    scale={2}
                    className={compactHud ? 'scale-75' : ''}
                  />
                  <span className="truncate">{t.bossNames[hud.bossKind] || t.bossName}</span>
                  {hud.mode === 'campaign' && (
                    <span className="font-mono-num text-[9px] px-1 py-0.2 bg-[#1e1b18] border border-[#d99b26] text-[#fef08a] shrink-0">
                      S{hud.campaignStage}
                    </span>
                  )}
                  {isBossEnraged && (
                    <span className="font-mono-num text-[9px] px-1 py-0.2 bg-[#7f1d1d] border border-[#ef4444] text-[#fecaca] animate-pulse shrink-0">
                      {t.bossRageTag}
                    </span>
                  )}
                </span>
                <span className="font-mono-num text-[#fef08a] shrink-0 font-bold">
                  {Math.ceil(bossHpPct)}%
                </span>
              </div>

              <div className="relative h-3.5 sm:h-4 w-full bg-[#1a090d] border-2 border-[#090a0d] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] overflow-hidden">
                {/* Delayed trailing gold damage bar */}
                <div
                  className="absolute inset-y-0 left-0 bg-[#f59e0b]/85 transition-all duration-200"
                  style={{ width: `${ghostBossPct}%` }}
                />
                {/* Main crimson/violet Boss HP fill */}
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                    isBossEnraged
                      ? 'bg-gradient-to-r from-[#991b1b] via-[#ef4444] to-[#fb7185]'
                      : 'bg-gradient-to-r from-[#7f1d1d] via-[#b91c1c] to-[#d93838]'
                  }`}
                  style={{ width: `${bossHpPct}%` }}
                >
                  <div className="h-1 w-full bg-white/30" />
                </div>
                {/* 10-segment Minecraft BossBar notch overlay */}
                <div
                  className="mc-bossbar-segments absolute inset-0 pointer-events-none"
                  aria-hidden="true"
                />
                <div className="absolute inset-0 flex items-center justify-center font-mono-num text-[9px] sm:text-[10px] font-bold text-white hud-text-stroke pointer-events-none">
                  {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Utility Controls + Ornate Minimap */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1 sm:gap-2">
            {!compactHud && (
              <div className="hidden md:flex flex-col items-end mr-1 hud-text-stroke whitespace-nowrap">
                <span className="text-[10px] font-pixel text-[#94a3b8]">{t.scoreLabel}</span>
                <span className="font-mono-num text-base font-bold text-white leading-tight">
                  {hud.score.toLocaleString()}
                </span>
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? `${t.audioLabel}: ${t.audioOff}` : `${t.audioLabel}: ${t.audioOn}`}
              title={`${t.audioLabel} [M]`}
              onClick={(e) => {
                e.currentTarget.blur();
                retroAudio.playUiClick();
                onToggleMute();
              }}
              className={`relative btn-iron-nav glass-hover flex items-center justify-center cursor-pointer ${
                compactHud ? 'w-7 h-7' : 'w-9 h-9 sm:w-10 sm:h-10'
              }`}
            >
              <PixelSprite
                name="iSound"
                scale={2}
                className={`${muted ? 'opacity-45 ' : ''}${compactHud ? 'scale-75' : ''}`}
              />
              {muted && (
                <span
                  className="absolute w-5 h-0.5 bg-[#e84a3c] rotate-45"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={`${t.restartRun} (R)`}
              title={`${t.restartRun} [R]`}
              onClick={(e) => {
                e.currentTarget.blur();
                retroAudio.playUiClick();
                onRestart();
              }}
              className={`btn-iron-nav glass-hover flex items-center justify-center cursor-pointer ${
                compactHud ? 'w-7 h-7' : 'w-9 h-9 sm:w-10 sm:h-10'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className={compactHud ? 'w-3.5 h-3.5' : 'w-4 h-4 sm:w-5 sm:h-5'}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
              >
                <path d="M3 12a9 9 0 103-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={`${t.pausedTitle} (P)`}
              title={`${t.pausedTitle} [P]`}
              onClick={(e) => {
                e.currentTarget.blur();
                retroAudio.playUiClick();
                onPause();
              }}
              className={`btn-iron-nav glass-hover flex items-center justify-center cursor-pointer ${
                compactHud ? 'w-7 h-7' : 'w-9 h-9 sm:w-10 sm:h-10'
              }`}
            >
              <PixelSprite
                name="iPause"
                scale={2}
                className={compactHud ? 'scale-75' : ''}
              />
            </button>
          </div>

          <MinimapWidget
            minimap={hud.minimap}
            mapId={hud.mapId}
            label={t.minimapTitle}
            compact={compactHud}
          />
        </div>
      </div>

      {/* Bottom Perimeter: Responsive Touch Joystick + Sprint/Dash Button + Full-Width XP Bar */}
      <div
        className={`w-full flex flex-col gap-1.5 ${
          compactHud ? 'px-2.5 pb-1.5' : 'px-3 sm:px-5 pb-2.5 sm:pb-3'
        }`}
      >
        {isTouchDevice && (
          <div className="flex items-end justify-between px-1 sm:px-3 pb-0.5 pointer-events-auto">
            {/* Illustrated Forged-Brass Compass Virtual Joystick */}
            <div
              data-testid="mobile-joystick"
              onPointerDown={handleStickDown}
              onPointerMove={handleStickMove}
              onPointerUp={handleStickUp}
              onPointerCancel={handleStickUp}
              className={`relative rounded-full flex items-center justify-center touch-none shadow-[0_8px_22px_rgba(0,0,0,0.85)] ${
                compactHud ? 'w-22 h-22' : 'w-[104px] h-[104px]'
              }`}
              aria-label="Joystick"
            >
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="joyPlate" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#1e222b" stopOpacity="0.92" />
                    <stop offset="78%" stopColor="#101319" stopOpacity="0.94" />
                    <stop offset="100%" stopColor="#07080b" stopOpacity="0.98" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="50" r="47" fill="url(#joyPlate)" stroke="#090a0d" strokeWidth="3" />
                <circle cx="50" cy="50" r="43.5" fill="none" stroke="#64748b" strokeWidth="1.5" opacity="0.7" />
                <circle
                  cx="50"
                  cy="50"
                  r="33"
                  fill="none"
                  stroke="#d99b26"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                  opacity="0.55"
                />
                {/* 4 Cardinal Directional Chevron Runes */}
                <polygon points="50,9 46,16 54,16" fill="#ffcb57" opacity="0.85" />
                <polygon points="50,91 46,84 54,84" fill="#ffcb57" opacity="0.85" />
                <polygon points="9,50 16,46 16,54" fill="#ffcb57" opacity="0.85" />
                <polygon points="91,50 84,46 84,54" fill="#ffcb57" opacity="0.85" />
                {/* Diagonal ticks */}
                <line x1="21" y1="21" x2="26" y2="26" stroke="#475569" strokeWidth="1.5" />
                <line x1="79" y1="21" x2="74" y2="26" stroke="#475569" strokeWidth="1.5" />
                <line x1="21" y1="79" x2="26" y2="74" stroke="#475569" strokeWidth="1.5" />
                <line x1="79" y1="79" x2="74" y2="74" stroke="#475569" strokeWidth="1.5" />
              </svg>

              {/* Sculpted Gold-Crest Thumb Knob */}
              <div
                className={`relative z-10 rounded-full flex items-center justify-center shadow-[0_4px_10px_rgba(0,0,0,0.85)] ${
                  compactHud ? 'w-10 h-10' : 'w-11 h-11'
                }`}
                style={{
                  transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
                }}
              >
                <svg viewBox="0 0 44 44" className="w-full h-full pointer-events-none">
                  <defs>
                    <linearGradient id="joyKnob" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="42%" stopColor="#e59e28" />
                      <stop offset="100%" stopColor="#92400e" />
                    </linearGradient>
                  </defs>
                  <circle cx="22" cy="22" r="20" fill="url(#joyKnob)" stroke="#090a0d" strokeWidth="2.5" />
                  <circle cx="22" cy="22" r="14" fill="none" stroke="#fff7d6" strokeWidth="1.4" opacity="0.65" />
                  <polygon points="22,12 28,22 22,32 16,22" fill="#451a03" opacity="0.7" />
                  <circle cx="22" cy="22" r="3.5" fill="#fef9c3" />
                </svg>
              </div>
            </div>

            {/* Illustrated Winged-Boot & Lightning Medallion Sprint/Dash Button */}
            <button
              type="button"
              data-testid="mobile-dash-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchDash();
                onTouchSprint(true);
              }}
              onPointerUp={() => onTouchSprint(false)}
              onPointerCancel={() => onTouchSprint(false)}
              className={`relative rounded-full font-pixel flex flex-col items-center justify-center cursor-pointer touch-none shadow-[0_8px_22px_rgba(0,0,0,0.85)] ${
                compactHud ? 'w-20 h-20 text-[9px]' : 'w-24 h-24 text-[10px]'
              } ${
                hud.sprintExhausted
                  ? 'bg-[#2a0c0e]/95 text-[#fca5a5]'
                  : hud.isSprinting
                    ? 'bg-[#78350f]/95 text-[#fef08a] shadow-[0_0_22px_rgba(253,224,71,0.55)]'
                    : canDash
                      ? 'bg-[#151820]/95 text-[#ffcb57]'
                      : 'bg-[#11141a]/92 text-[#94a3b8]'
              }`}
              aria-label={`${t.dashBtnLabel} / ${t.sprintHoldHint}`}
            >
              <svg
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                viewBox="0 0 68 68"
              >
                <circle
                  cx="34"
                  cy="34"
                  r={ringRadius}
                  fill="none"
                  stroke="#222731"
                  strokeWidth="5"
                />
                <circle
                  cx="34"
                  cy="34"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    hud.sprintExhausted
                      ? '#ef4444'
                      : hud.isSprinting
                        ? '#fde047'
                        : canDash
                          ? '#ffcb57'
                          : '#64748b'
                  }
                  strokeWidth="5"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringStrokeOffset}
                  strokeLinecap="round"
                />
              </svg>

              {/* Bespoke Winged-Boot & Dash Strike Artwork */}
              <svg
                viewBox="0 0 36 36"
                className={`relative z-10 pointer-events-none ${
                  compactHud ? 'w-7 h-7' : 'w-8 h-8'
                }`}
                fill="none"
                aria-hidden="true"
              >
                {/* Wing feathers behind boot */}
                <path
                  d="M6 12 L17 15 L14 19 L5 17 Z"
                  fill="currentColor"
                  opacity="0.72"
                />
                <path
                  d="M8 18 L18 19 L16 23 L7 22 Z"
                  fill="currentColor"
                  opacity="0.52"
                />
                {/* Armored Dash Boot */}
                <path
                  d="M16 11 H23 V22 L29 24 V28 H14 V20 L16 11 Z"
                  fill="currentColor"
                  stroke="#090a0d"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Bolt accent */}
                <path
                  d="M27 7 L22 15 H26 L23 22 L30 13 H26 L29 7 Z"
                  fill={hud.sprintExhausted ? '#fca5a5' : '#fef08a'}
                />
              </svg>

              <span className="relative z-10 leading-none font-bold mt-0.5">{t.dashBtnLabel}</span>
              <span className="relative z-10 font-mono-num text-[7.5px] mt-0.5 opacity-90">
                {hud.sprintExhausted
                  ? t.sprintRecoverTag
                  : hud.isSprinting
                    ? t.sprintActive
                    : t.sprintHoldHint}
              </span>
            </button>
          </div>
        )}

        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between text-[9px] sm:text-[11px] font-mono-num text-[#cbd5e1] hud-text-stroke px-0.5">
            <span className="text-[#bfe38a] font-semibold">
              XP {hud.xp}/{hud.xpToNext}
            </span>
            <span>
              {hud.mode === 'endless'
                ? `${t.maps[hud.mapId].name} · ${t.endlessTag}`
                : hud.mode === 'campaign'
                  ? `${t.stageLabel} ${hud.campaignStage}/${hud.campaignMaxStages} · ${t.maps[hud.mapId].name} · ${t.goalLabel} ${formatTime(hud.targetDurationSeconds)}`
                  : `${t.maps[hud.mapId].name} · ${t.goalLabel} ${formatTime(hud.targetDurationSeconds)}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2 py-0.5 bg-[#1a1d23] border-2 border-[#d99b26] shadow-[0_0_0_2px_#090a0d] font-pixel text-[10px] sm:text-[11px] text-[#ffcb57] leading-tight shrink-0">
              {t.lvShortPrefix}
              {hud.level}
            </div>

            <div className={`xp-trough flex-1 overflow-hidden ${compactHud ? 'h-3' : 'h-3.5 sm:h-4'}`}>
              <div
                className="xp-fill relative h-full transition-[width] duration-150"
                style={{ width: `${xpPct}%` }}
              >
                {xpPct > 1 && (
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
