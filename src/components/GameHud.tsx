import { useCallback, useEffect, useRef, useState } from 'react';
import { retroAudio } from '../game/audio';
import { ARENA_HALF_H, ARENA_HALF_W, type LiveFrameTelemetry } from '../game/engine';
import { HudBars } from '../game/hudBars';
import { TRANSLATIONS } from '../game/i18n';
import { Minimap, type MapPoint } from '../game/minimap';
import { DASH_STAMINA_COST } from '../game/rules';
import { EVOLVED_WEAPON_SPRITES, PASSIVE_SPRITES, WEAPON_SPRITES } from '../game/sprites';
import { TouchControls } from '../game/touchControls';
import type { HeroSkillSlot, HudSnapshot, Language, SkillAimInput } from '../game/types';
import {
  computeSafeCornerCss,
  computeSafeEdgeCss,
  readSafeAreaInsetsPx,
  useViewportProfile,
} from '../game/viewport';
import { HeroSkillBar } from './HeroSkillBar';
import { PixelSprite } from './PixelSprite';

interface GameHudProps {
  visible: boolean;
  language: Language;
  hud: HudSnapshot;
  showTouchControls: boolean;
  runResetKey?: number;
  torches: MapPoint[];
  registerFrameListener: (listener: ((frame: LiveFrameTelemetry) => void) | null) => void;
  onPause: () => void;
  onTouchMove: (dx: number, dy: number) => void;
  onTouchDash: () => boolean;
  onTouchSprint: (held: boolean) => void;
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

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GameHud({
  visible,
  language,
  hud,
  showTouchControls,
  runResetKey = 0,
  torches,
  registerFrameListener,
  onPause,
  onTouchMove,
  onTouchDash,
  onTouchSprint,
  onTriggerSkill,
  onTriggerSkillFromButton,
  onSetSkillAimPreview,
}: GameHudProps) {
  const t = TRANSLATIONS[language];
  const viewport = useViewportProfile();
  const compactHud = viewport.isCompact;

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const hudBarsRef = useRef<HudBars | null>(null);
  const minimapRef = useRef<Minimap | null>(null);
  const touchControlsRef = useRef<TouchControls | null>(null);
  const lastTorchesRef = useRef<MapPoint[]>(torches);

  const onTouchMoveRef = useRef(onTouchMove);
  const onTouchDashRef = useRef(onTouchDash);
  const onTouchSprintRef = useRef(onTouchSprint);
  onTouchMoveRef.current = onTouchMove;
  onTouchDashRef.current = onTouchDash;
  onTouchSprintRef.current = onTouchSprint;

  const [topHeightPx, setTopHeightPx] = useState(96);
  const [rightReservePx, setRightReservePx] = useState(112);
  const [botReservePx, setBotReservePx] = useState(34);

  const difficultyBadge =
    hud.mode === 'campaign'
      ? `${t.stageLabel.toUpperCase()} ${hud.campaignStage}/${hud.campaignMaxStages} · ${t.difficulties[hud.difficulty].name.toUpperCase()}`
      : t.difficulties[hud.difficulty].name.toUpperCase();

  const dashCostRatio = DASH_STAMINA_COST / Math.max(1, hud.maxStamina);

  const syncAnchorOffsets = useCallback(() => {
    const hBars = hudBarsRef.current;
    const mMap = minimapRef.current;
    if (hBars) {
      const th = Math.round(hBars.topHeight());
      if (th > 0) setTopHeightPx((prev) => (prev === th ? prev : th));
      const br = Math.round(hBars.bottomReserve());
      if (br > 0) setBotReservePx((prev) => (prev === br ? prev : br));
    }
    if (mMap) {
      const rw = Math.round(mMap.reservedWidth());
      if (rw > 0) setRightReservePx((prev) => (prev === rw ? prev : rw));
    }
  }, []);

  // Mount Canvas2D HudBars & Minimap once when entering combat; destroy on unmount
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const hBars = new HudBars(host, {
      dashCost: dashCostRatio,
      difficulty: difficultyBadge,
      labels: { hp: t.hpLabel, xp: 'XP', flameTiers: t.flameTiers },
    });
    const mMap = new Minimap(host, {
      world: {
        x: -ARENA_HALF_W,
        y: -ARENA_HALF_H,
        width: ARENA_HALF_W * 2,
        height: ARENA_HALF_H * 2,
      },
      torches: lastTorchesRef.current,
    });

    hBars.setState({
      hp: hud.hp,
      maxHp: Math.max(1, hud.maxHp),
      shield: hud.playerShield,
      energy: hud.stamina / Math.max(1, hud.maxStamina),
      flame: hud.flame,
      flameTier: hud.flameTier,
      flameCharging: hud.flameCharging,
      xp: hud.xp,
      xpNext: Math.max(1, hud.xpToNext),
      level: hud.level,
    });

    hudBarsRef.current = hBars;
    minimapRef.current = mMap;

    const rafId = window.requestAnimationFrame(() => {
      hBars.layout();
      mMap.layout();
      syncAnchorOffsets();
    });

    const ro = new ResizeObserver(() => {
      hBars.layout();
      mMap.layout();
      syncAnchorOffsets();
    });
    ro.observe(host);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      hBars.destroy();
      mMap.destroy();
      if (hudBarsRef.current === hBars) hudBarsRef.current = null;
      if (minimapRef.current === mMap) minimapRef.current = null;
    };
    // Intentionally mounted once per combat session; incremental option updates happen below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mount or unmount Canvas2D TouchControls dynamically when touch preference toggles
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!showTouchControls || !host) {
      touchControlsRef.current?.destroy();
      touchControlsRef.current = null;
      return;
    }

    const ctrl = new TouchControls(host, {
      dashCost: dashCostRatio,
      bottomReserve: () => hudBarsRef.current?.bottomReserve() ?? 36,
      onMove: (dx, dy) => onTouchMoveRef.current(dx, dy),
      onDash: () => onTouchDashRef.current(),
      onSprint: (held) => onTouchSprintRef.current(held),
      labels: {
        dash: t.dashBtnLabel,
        sprint: t.sprintActive,
        hint: t.sprintHoldHint,
      },
    });
    ctrl.setState(hud.stamina / Math.max(1, hud.maxStamina), 1 - hud.dashReadyRatio);
    touchControlsRef.current = ctrl;

    const rafId = window.requestAnimationFrame(() => {
      ctrl.layout();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      ctrl.destroy();
      if (touchControlsRef.current === ctrl) touchControlsRef.current = null;
    };
    // Incremental label/dashCost updates happen in the dedicated effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTouchControls]);

  // Keep labels, difficulty badge, torches, and dash cost synchronized without remounting
  useEffect(() => {
    const hBars = hudBarsRef.current;
    if (hBars) {
      hBars.setDashCost(dashCostRatio);
      hBars.setLabels({ hp: t.hpLabel, xp: 'XP', flameTiers: t.flameTiers });
      hBars.setDifficulty(difficultyBadge);
      syncAnchorOffsets();
    }
    const ctrl = touchControlsRef.current;
    if (ctrl) {
      ctrl.setDashCost(dashCostRatio);
      ctrl.setLabels({
        dash: t.dashBtnLabel,
        sprint: t.sprintActive,
        hint: t.sprintHoldHint,
      });
    }
  }, [
    dashCostRatio,
    difficultyBadge,
    syncAnchorOffsets,
    t.dashBtnLabel,
    t.flameTiers,
    t.hpLabel,
    t.sprintActive,
    t.sprintHoldHint,
  ]);

  useEffect(() => {
    lastTorchesRef.current = torches;
    minimapRef.current?.setTorches(torches);
  }, [torches]);

  // Handle visibility transitions: release stuck pointers when hidden; re-layout Canvas2D when shown
  useEffect(() => {
    if (!visible) {
      touchControlsRef.current?.release();
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      hudBarsRef.current?.layout();
      minimapRef.current?.layout();
      touchControlsRef.current?.layout();
      syncAnchorOffsets();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [visible, syncAnchorOffsets, viewport.vw, viewport.vh]);

  // Subscribe to 60fps imperative telemetry (zero React setState on frame ticks)
  useEffect(() => {
    registerFrameListener((frame) => {
      hudBarsRef.current?.setState({
        hp: frame.hp,
        maxHp: frame.maxHp,
        shield: frame.shield,
        energy: frame.energy,
        flame: frame.flame,
        flameTier: frame.flameTier,
        flameCharging: frame.flameCharging,
        xp: frame.xp,
        xpNext: frame.xpNext,
        level: frame.level,
      });
      minimapRef.current?.setState({
        player: {
          x: frame.playerX,
          y: frame.playerY,
          dirX: frame.dirX,
          dirY: frame.dirY,
        },
        enemies: frame.enemies,
        hearts: frame.hearts,
        bonfire: frame.bonfire,
      });
      if (frame.torches !== lastTorchesRef.current) {
        lastTorchesRef.current = frame.torches;
        minimapRef.current?.setTorches(frame.torches);
      }
      touchControlsRef.current?.setState(frame.energy, frame.dashCooldownLeft);
    });
    return () => registerFrameListener(null);
  }, [registerFrameListener]);

  const timeProgressPct =
    hud.mode === 'standard' || hud.mode === 'campaign'
      ? Math.max(0, Math.min(100, (hud.elapsedSeconds / Math.max(1, hud.targetDurationSeconds)) * 100))
      : 100;
  const isFinalStretch =
    (hud.mode === 'standard' || hud.mode === 'campaign') &&
    hud.targetDurationSeconds - hud.elapsedSeconds <= 30;
  const safeInsets = readSafeAreaInsetsPx();
  const bossTopPx = Math.max(8, safeInsets.top + 4);
  const bossScale = Math.min(2, (viewport.vw * 0.45) / 240, (viewport.vh * 0.2) / 60);
  const bannerTopPx = Math.round(bossTopPx + 60 * bossScale + 8);
  const compactStatsTopPx = Math.max(54, Math.round(viewport.layout.minimapSize + 6));

  return (
    <div
      ref={wrapperRef}
      data-testid="combat-hud-wrapper"
      className={
        visible
          ? 'fixed inset-0 z-10 pointer-events-none select-none overflow-hidden'
          : 'hidden pointer-events-none select-none'
      }
      aria-hidden={!visible}
    >
      {/* Canvas2D Layer: HudBars (top-left + bottom XP), Minimap (top-right), TouchControls */}
      <div
        ref={canvasHostRef}
        data-testid="hud-canvas-host"
        className="absolute inset-0 pointer-events-none"
      />

      {/* Weapons & Passives Icon Row strictly below hud.topHeight() (pointer-events: none) */}
      <div
        data-testid="hud-loadout-strip"
        className="fixed z-25 pointer-events-none flex items-center gap-1 flex-wrap"
        style={{
          top: `${topHeightPx + 5}px`,
          left: computeSafeCornerCss('tl', compactHud ? 10 : 14),
          maxWidth: compactHud ? '27vw' : '330px',
        }}
      >
        {hud.weapons.map((w) => {
          const weaponText = t.weapons[w.id];
          const displayName = w.evolved ? weaponText.evolvedName : weaponText.name;
          const spriteName = w.evolved ? EVOLVED_WEAPON_SPRITES[w.id] : WEAPON_SPRITES[w.id];
          return (
            <div
              key={w.id}
              className={`relative flex items-center justify-center border-2 shadow-[0_0_0_1px_#080a08] ${
                compactHud ? 'w-7 h-7' : 'w-8 h-8'
              } ${
                w.evolved
                  ? 'bg-[#2b2316]/95 border-[#f2cf7e]'
                  : 'bg-[#151915]/95 border-[#595241]'
              }`}
              title={`${displayName} (${w.evolved ? t.evolveTag : `${t.lvShortPrefix}${w.level}`})`}
            >
              <PixelSprite
                name={spriteName}
                scale={2}
                className={compactHud ? 'scale-[0.72]' : 'scale-[0.86]'}
              />
              <span
                className={`absolute bottom-0 right-0.5 font-mono-num font-bold text-[#f2cf7e] hud-text-stroke leading-none ${
                  compactHud ? 'text-[11px]' : 'text-[9px]'
                }`}
              >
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
              className={`relative flex items-center justify-center bg-[#141a15]/95 border-2 border-[#4d755a] shadow-[0_0_0_1px_#080a08] ${
                compactHud ? 'w-7 h-7' : 'w-8 h-8'
              }`}
              title={`${passiveText.name} (${t.lvShortPrefix}${p.level}) · ${passiveText.role}`}
            >
              <PixelSprite
                name={PASSIVE_SPRITES[p.id]}
                scale={2}
                className={compactHud ? 'scale-[0.72]' : 'scale-[0.86]'}
              />
              <span
                className={`absolute bottom-0 right-0.5 font-mono-num font-bold text-[#bfe38a] hud-text-stroke leading-none ${
                  compactHud ? 'text-[11px]' : 'text-[9px]'
                }`}
              >
                {t.lvShortPrefix}
                {p.level}
              </span>
            </div>
          );
        })}
      </div>

      {/* Campaign Stage Banner (centered strictly below Canvas2D bossBar slot when active) */}
      {hud.stageTransitionLabel && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-25 pointer-events-none ornate-gold rivets stage-banner-enter px-3 py-1"
          style={{ top: `${bannerTopPx}px` }}
        >
          <div className="font-pixel text-[11px] sm:text-xs text-[#fef08a] tracking-wide whitespace-nowrap">
            ✦ {hud.stageTransitionLabel} ✦
          </div>
        </div>
      )}

      {/* Top-Right Stats, Timer & Clickable Pause Button strictly LEFT of map.reservedWidth() */}
      <div
        data-testid="hud-top-right-row"
        className={`fixed z-30 flex items-start pointer-events-none ${
          compactHud ? 'gap-1' : 'gap-2'
        }`}
        style={{
          top: computeSafeEdgeCss('top', compactHud ? 8 : 12),
          right: `${rightReservePx}px`,
        }}
      >
        <div className="flex flex-col items-end text-right justify-start pt-0.5 pointer-events-none">
          <div
            data-testid="hud-timer"
            className={`font-pixel hud-text-stroke font-mono-num leading-none ${
              compactHud ? 'text-[13px]' : 'text-lg sm:text-xl'
            } ${isFinalStretch ? 'text-[#ff705c]' : 'text-[#ffcb57]'}`}
          >
            {formatTime(hud.elapsedSeconds)}
          </div>
          {(hud.mode === 'standard' || hud.mode === 'campaign') && (
            <div
              className={`mt-0.5 bg-[#090a0d] border border-[#595241] ${
                compactHud ? 'w-11 h-1' : 'w-20 sm:w-24 h-1'
              }`}
            >
              <div
                className={`h-full ${isFinalStretch ? 'bg-[#d93838]' : 'bg-[#d99b38]'}`}
                style={{ width: `${timeProgressPct}%` }}
              />
            </div>
          )}
          {!compactHud && (
            <>
              <div className="font-mono-num text-[#e2e8f0] hud-text-stroke mt-0.5 flex items-center gap-1 whitespace-nowrap text-[10px] sm:text-[11px]">
                <span>
                  {t.waveLabel} {hud.subWaveCode} · {hud.kills}
                </span>
                <span className="text-[#ffcb57] font-bold inline-flex items-center gap-0.5">
                  <PixelSprite name="coin" scale={1} />+{hud.goldEarned}
                </span>
              </div>
              <div className="hidden md:flex items-center gap-1.5 font-mono-num text-[10px] text-[#cbd5e1] hud-text-stroke mt-0.5 whitespace-nowrap">
                {hud.killStreak >= 5 && (
                  <span className="text-[#ff9c4a] font-bold">
                    {hud.killStreak} {t.killStreakLabel} ·
                  </span>
                )}
                <span>
                  {t.scoreLabel}:{' '}
                  <strong className="text-white">{hud.score.toLocaleString()}</strong>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Pause Button: >= 44x44 hit target on touch/compact devices, placed cleanly left of Minimap */}
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-pause-btn"
          aria-label={`${t.pausedTitle} (P)`}
          title={`${t.pausedTitle} [P]`}
          onClick={(e) => {
            e.currentTarget.blur();
            retroAudio.playUiClick();
            onPause();
          }}
          className={`pointer-events-auto relative z-30 flex items-center justify-center cursor-pointer shrink-0 ${
            showTouchControls || compactHud ? 'min-w-[44px] min-h-[44px]' : ''
          }`}
        >
          <span
            className="btn-iron-nav glass-hover flex items-center justify-center"
            style={{
              width: `${viewport.layout.pauseBtnSize}px`,
              height: `${viewport.layout.pauseBtnSize}px`,
            }}
          >
            <PixelSprite
              name="iPause"
              scale={2}
              className={compactHud ? 'scale-75' : ''}
            />
          </span>
        </button>
      </div>

      {/* Compact Mobile Stats Strip cleanly below Minimap/Pause (keeps >=11px Score, Gold, Wave clear of BossBar) */}
      {compactHud && (
        <div
          data-testid="hud-compact-stats"
          className="fixed z-25 pointer-events-none flex flex-col items-end text-right font-mono-num text-[11px] leading-tight hud-text-stroke"
          style={{
            top: `calc(${compactStatsTopPx}px + ${computeSafeEdgeCss('top', 8)})`,
            right: computeSafeCornerCss('tr', 10),
          }}
        >
          <div className="flex items-center gap-1.5 whitespace-nowrap text-[#e2e8f0]">
            <span>
              {t.waveLabel} {hud.subWaveCode} · {hud.kills}
            </span>
            <span className="text-[#ffcb57] font-bold inline-flex items-center gap-0.5">
              <PixelSprite name="coin" scale={1} />+{hud.goldEarned}
            </span>
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap text-[#cbd5e1]">
            <PixelSprite name="trophy" scale={1} />
            <strong className="text-white">{hud.score.toLocaleString()}</strong>
          </div>
        </div>
      )}

      {/* Active Hero Skill Bar (hidden when hero is not enabled in Đợt 1) */}
      <HeroSkillBar
        visible={visible}
        language={language}
        heroSkills={hud.heroSkills}
        showTouchControls={showTouchControls}
        aimDisabled={hud.hp <= 0}
        runResetKey={runResetKey}
        viewport={viewport}
        topHeightPx={topHeightPx}
        rightReservePx={rightReservePx}
        bottomReservePx={botReservePx}
        onTriggerSkill={onTriggerSkill}
        onTriggerSkillFromButton={onTriggerSkillFromButton}
        onSetSkillAimPreview={onSetSkillAimPreview}
      />
    </div>
  );
}
