import { useCallback, useEffect, useRef, useState } from 'react';
import type { PluginListenerHandle } from '@capacitor/core';
import { GameHud } from './components/GameHud';
import { LoadingOverlay } from './components/LoadingOverlay';
import {
  ArmoryModal,
  BonfireModal,
  GameOverModal,
  HandbookModal,
  LevelUpModal,
  PauseModal,
  SettingsModal,
  SigilSelectModal,
  StageClearModal,
  TutorialModal,
  UnlocksModal,
  WeaponBranchModal,
} from './components/Modals';
import { PixelSprite } from './components/PixelSprite';
import { SaveIndicator } from './components/SaveIndicator';
import { TitleScreen, type TitleMenuStep } from './components/TitleScreen';
import { retroAudio } from './game/audio';
import { PixelSwarmEngine, type LiveFrameTelemetry } from './game/engine';
import { createInitialHeroSkillState, toHeroSkillHudSnapshot } from './game/heroSkills';
import { TRANSLATIONS } from './game/i18n';
import {
  clearRunSave,
  isRunSaveEnabledState,
  isRunSnapshotValidForSave,
  readRunSave,
  readRunSaveSummary,
  writeRunSave,
  type RunSaveSummary,
  type RunSnapshot,
} from './game/runSave';
import {
  createInitialSaveIndicatorState,
  enqueueSaveIndicator,
  getNextSaveIndicatorDelayMs,
  stepSaveIndicator,
  type SaveIndicatorState,
  type SaveRequestKind,
} from './game/saveIndicatorState';
import { prewarmSceneArt } from './game/sceneArt';
import {
  ALL_META_UPGRADE_IDS,
  CAMPAIGN_STAGE_ORDER,
  DEFAULT_META_SAVE,
  FLAME_FORGE_COST,
  FLAME_START,
  MAP_CONFIGS,
  MAX_META_RANK,
  MAX_SIGILS,
  STANDARD_RUN_TARGET_SECONDS,
  canForgeUpgradeOption,
  createDefaultMetaUpgrades,
  getFlameTier,
  getMetaUpgradeCost,
  parseMetaSaveData,
  xpRequiredForLevel,
} from './game/rules';
import {
  TUTORIAL_PAGE_COUNT,
  hasAutostartQueryParam,
  markTutorialSeen,
  readTutorialSeen,
  shouldAutoOpenTutorial,
  stepTutorialPageIndex,
} from './game/tutorial';
import type {
  DifficultyId,
  GameMode,
  GameState,
  HeroId,
  HeroSkillSlot,
  HudSnapshot,
  Language,
  MapId,
  MetaSaveData,
  MetaUnlocks,
  MetaUpgradeId,
  MetaUpgrades,
  RunSummary,
  SkillAimInput,
  StageClearSummary,
  TouchControlMode,
  UnlockId,
  UpgradeOption,
} from './game/types';
import {
  isNativeAppPlatform,
  requestImmersiveLandscape,
  useViewportProfile,
} from './game/viewport';

const LANG_STORAGE_KEY = 'pixel_swarm_language';
const META_STORAGE_KEY = 'pixel_swarm_meta_v1';
const MUSIC_STORAGE_KEY = 'ashvigil_music_enabled';
const SFX_STORAGE_KEY = 'ashvigil_sfx_enabled';
const MUSIC_VOL_STORAGE_KEY = 'ashvigil_music_volume';
const SFX_VOL_STORAGE_KEY = 'ashvigil_sfx_volume';
const TOUCH_MODE_STORAGE_KEY = 'ashvigil_touch_mode';
const RESTORE_PENDING_KEY = 'ashvigil_restore_pending';
const SHOW_SAVE_INDICATOR_KEY = 'ashvigil_show_save_indicator';

function setRestorePendingFlag(ts: number): void {
  try {
    localStorage.setItem(RESTORE_PENDING_KEY, String(ts));
  } catch {
    // Ignore storage errors
  }
}

function hasRestorePendingFlag(): boolean {
  try {
    return Boolean(localStorage.getItem(RESTORE_PENDING_KEY));
  } catch {
    return false;
  }
}

function clearRestorePendingFlag(): void {
  try {
    localStorage.removeItem(RESTORE_PENDING_KEY);
  } catch {
    // Ignore storage errors
  }
}

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  playerShield: 0,
  xp: 0,
  xpToNext: xpRequiredForLevel(1, 'standard'),
  level: 1,
  heroId: 'ranger',
  elapsedSeconds: 0,
  targetDurationSeconds: STANDARD_RUN_TARGET_SECONDS,
  kills: 0,
  score: 0,
  goldEarned: 0,
  wave: 1,
  subWaveCode: '1A',
  dashReadyRatio: 1,
  stamina: 100,
  maxStamina: 100,
  isSprinting: false,
  sprintExhausted: false,
  flame: FLAME_START,
  flameTier: getFlameTier(FLAME_START),
  flameCharging: false,
  mode: 'standard',
  difficulty: 'medium',
  mapId: 'courtyard',
  campaignStage: 1,
  campaignMaxStages: CAMPAIGN_STAGE_ORDER.length,
  stageTransitionLabel: '',
  weapons: [],
  passives: [],
  weaponBranches: {},
  pendingBranchWeaponId: null,
  sigils: [],
  pendingSigilOptions: [],
  bloodSacrificeCount: 0,
  bonusDamagePct: 0,
  killStreak: 0,
  bossActive: false,
  bossKind: 'boss',
  bossHp: 0,
  bossMaxHp: 1,
  minimap: {
    playerNx: 0,
    playerNy: 0,
    pillars: [],
    landmarks: [],
    enemies: [],
    hearts: [],
  },
  heroSkills: toHeroSkillHudSnapshot(createInitialHeroSkillState('ranger', 1)),
};

function loadMetaSave(): MetaSaveData {
  try {
    const legacyBest = Math.max(
      0,
      parseInt(localStorage.getItem('pixel_swarm_best_score') || '0', 10) || 0
    );
    return parseMetaSaveData(localStorage.getItem(META_STORAGE_KEY), legacyBest);
  } catch {
    return parseMetaSaveData(null, 0);
  }
}

function saveMetaSave(data: MetaSaveData): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem('pixel_swarm_best_score', String(data.bestScore));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PixelSwarmEngine | null>(null);
  const bankedRunGoldRef = useRef(0);
  const frameListenerRef = useRef<((frame: LiveFrameTelemetry) => void) | null>(null);

  const registerFrameListener = useCallback(
    (listener: ((frame: LiveFrameTelemetry) => void) | null) => {
      frameListenerRef.current = listener;
    },
    []
  );

  const viewport = useViewportProfile();

  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });
  const [metaSave, setMetaSave] = useState<MetaSaveData>(() => loadMetaSave());
  const metaSaveRef = useRef<MetaSaveData>(metaSave);
  metaSaveRef.current = metaSave;

  const [gameState, setGameState] = useState<GameState>('title');
  const [menuStep, setMenuStep] = useState<TitleMenuStep>('home');
  const [selectedHero, setSelectedHero] = useState<HeroId>('ranger');
  const [selectedMap, setSelectedMap] = useState<MapId>('courtyard');
  const [selectedMode, setSelectedMode] = useState<GameMode>('standard');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>('medium');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [draftOptions, setDraftOptions] = useState<UpgradeOption[]>([]);
  const [forgeMode, setForgeMode] = useState(false);
  const [stageClearSummary, setStageClearSummary] = useState<StageClearSummary | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MUSIC_STORAGE_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SFX_STORAGE_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [musicVolume, setMusicVolume] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem(MUSIC_VOL_STORAGE_KEY) || '');
      return Number.isFinite(saved) ? Math.max(0, Math.min(1, saved)) : 0.85;
    } catch {
      return 0.85;
    }
  });
  const [sfxVolume, setSfxVolume] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem(SFX_VOL_STORAGE_KEY) || '');
      return Number.isFinite(saved) ? Math.max(0, Math.min(1, saved)) : 0.85;
    } catch {
      return 0.85;
    }
  });
  const [screenShake, setScreenShake] = useState(true);
  const [touchMode, setTouchMode] = useState<TouchControlMode>(() => {
    try {
      const saved = localStorage.getItem(TOUCH_MODE_STORAGE_KEY);
      return saved === 'on' || saved === 'off' ? saved : 'auto';
    } catch {
      return 'auto';
    }
  });
  const [showSaveIndicator, setShowSaveIndicator] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SHOW_SAVE_INDICATOR_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [saveIndicatorState, setSaveIndicatorState] = useState<SaveIndicatorState>(() =>
    createInitialSaveIndicatorState()
  );
  const [exitingToTitle, setExitingToTitle] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [unlocksOpen, setUnlocksOpen] = useState(false);
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialPage, setTutorialPage] = useState(0);
  const [tutorialSlideDir, setTutorialSlideDir] = useState<'next' | 'prev'>('next');
  const [newRunConfirmOpen, setNewRunConfirmOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(() => {
    if (hasRestorePendingFlag()) {
      try {
        clearRunSave();
        clearRestorePendingFlag();
      } catch {
        // Ignore storage errors
      }
      try {
        const savedLang = localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'vi';
        return TRANSLATIONS[savedLang].saveMissing;
      } catch {
        return TRANSLATIONS.vi.saveMissing;
      }
    }
    return null;
  });
  const [runSaveSummary, setRunSaveSummary] = useState<RunSaveSummary | null>(() => {
    try {
      return readRunSaveSummary();
    } catch {
      return null;
    }
  });
  const [runResetKey, setRunResetKey] = useState(0);
  const [loadingTarget, setLoadingTarget] = useState<{
    heroId: HeroId;
    mapId: MapId;
    mode: GameMode;
    difficulty: DifficultyId;
    isResume?: boolean;
  } | null>(null);
  const pendingResumeSnapshotRef = useRef<RunSnapshot | null>(null);
  const wasPlayingSinceRestoreRef = useRef(false);
  const exitToTitleTimerRef = useRef<number | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;
  const menuStepRef = useRef<TitleMenuStep>(menuStep);
  menuStepRef.current = menuStep;
  const showSaveIndicatorRef = useRef(showSaveIndicator);
  showSaveIndicatorRef.current = showSaveIndicator;
  const settingsOpenRef = useRef(settingsOpen);
  settingsOpenRef.current = settingsOpen;
  const armoryOpenRef = useRef(armoryOpen);
  armoryOpenRef.current = armoryOpen;
  const unlocksOpenRef = useRef(unlocksOpen);
  unlocksOpenRef.current = unlocksOpen;
  const handbookOpenRef = useRef(handbookOpen);
  handbookOpenRef.current = handbookOpen;
  const tutorialOpenRef = useRef(tutorialOpen);
  tutorialOpenRef.current = tutorialOpen;
  const tutorialAutoCheckedRef = useRef(false);
  const newRunConfirmOpenRef = useRef(newRunConfirmOpen);
  newRunConfirmOpenRef.current = newRunConfirmOpen;
  const saveNoticeRef = useRef(saveNotice);
  saveNoticeRef.current = saveNotice;
  const loadingTargetRef = useRef(loadingTarget);
  loadingTargetRef.current = loadingTarget;
  const exitingToTitleRef = useRef(exitingToTitle);
  exitingToTitleRef.current = exitingToTitle;

  const showTouchControls =
    touchMode === 'on' ? true : touchMode === 'off' ? false : viewport.isMobile;
  const t = TRANSLATIONS[language];
  const wasPortraitRef = useRef(viewport.isPortrait);

  useEffect(() => {
    document.documentElement.lang = language;
    engineRef.current?.setLanguage(language);
  }, [language]);

  useEffect(() => {
    if (gameState !== 'levelup') {
      setForgeMode(false);
    }
  }, [gameState]);

  useEffect(() => {
    document.body.dataset.device = viewport.deviceKind;
    document.body.dataset.standalone = viewport.isStandaloneApp ? '1' : '0';
  }, [viewport.deviceKind, viewport.isStandaloneApp]);

  useEffect(() => {
    if (!viewport.isNativeApp && viewport.isMobile && viewport.isPortrait && gameState === 'playing') {
      engineRef.current?.cancelAllSkillAims();
      engineRef.current?.pauseGame();
    }
    if (wasPortraitRef.current && !viewport.isPortrait) {
      window.dispatchEvent(new Event('resize'));
      if (!viewport.isNativeApp && viewport.isMobile) {
        void requestImmersiveLandscape(true);
      }
    }
    wasPortraitRef.current = viewport.isPortrait;
  }, [viewport.isNativeApp, viewport.isMobile, viewport.isPortrait, gameState]);

  useEffect(() => {
    if (
      gameState !== 'playing' ||
      settingsOpen ||
      armoryOpen ||
      unlocksOpen ||
      handbookOpen ||
      tutorialOpen
    ) {
      engineRef.current?.cancelAllSkillAims();
    }
  }, [gameState, settingsOpen, armoryOpen, unlocksOpen, handbookOpen, tutorialOpen]);

  const openTutorial = useCallback(() => {
    setTutorialPage(0);
    setTutorialSlideDir('next');
    setTutorialOpen(true);
  }, []);

  const closeTutorial = useCallback(() => {
    markTutorialSeen();
    setTutorialOpen(false);
  }, []);

  const openHandbookFromTutorial = useCallback(() => {
    markTutorialSeen();
    setTutorialOpen(false);
    setHandbookOpen(true);
  }, []);

  const handleTutorialChangePage = useCallback((nextIndex: number) => {
    setTutorialPage((prev) => {
      const clamped = Math.max(0, Math.min(TUTORIAL_PAGE_COUNT - 1, nextIndex));
      setTutorialSlideDir(clamped >= prev ? 'next' : 'prev');
      return clamped;
    });
  }, []);

  useEffect(() => {
    if (tutorialAutoCheckedRef.current) return;
    tutorialAutoCheckedRef.current = true;
    const hasAutostartParam =
      typeof window !== 'undefined' && hasAutostartQueryParam(window.location.search);
    const hasOtherModalOpen =
      settingsOpen ||
      armoryOpen ||
      unlocksOpen ||
      handbookOpen ||
      newRunConfirmOpen ||
      Boolean(saveNotice);
    const isRestoringRun = Boolean(
      runSaveSummary || pendingResumeSnapshotRef.current || hasRestorePendingFlag()
    );
    if (
      shouldAutoOpenTutorial({
        seen: readTutorialSeen(),
        gameState,
        menuStep,
        hasOtherModalOpen,
        isRestoringRun,
        hasAutostartParam,
        loadingActive: Boolean(loadingTarget),
        exitingToTitle,
      })
    ) {
      setTutorialPage(0);
      setTutorialSlideDir('next');
      setTutorialOpen(true);
    }
  }, [
    armoryOpen,
    exitingToTitle,
    gameState,
    handbookOpen,
    loadingTarget,
    menuStep,
    newRunConfirmOpen,
    runSaveSummary,
    saveNotice,
    settingsOpen,
    unlocksOpen,
  ]);

  useEffect(() => {
    if (!viewport.isNativeApp) return;
    const syncLayoutAfterBarsHide = () => {
      window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 150);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncLayoutAfterBarsHide();
    };
    syncLayoutAfterBarsHide();
    window.addEventListener('focus', syncLayoutAfterBarsHide);
    window.addEventListener('ashvigil-safe-area', syncLayoutAfterBarsHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', syncLayoutAfterBarsHide);
      window.removeEventListener('ashvigil-safe-area', syncLayoutAfterBarsHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [viewport.isNativeApp]);

  useEffect(() => {
    if (viewport.isNativeApp || !viewport.isMobile) return;
    // Standalone PWA contexts allow immediate orientation/fullscreen lock; web mobile unlocks on tap
    if (viewport.isStandaloneApp) {
      void requestImmersiveLandscape(true);
    }
    const onMobileGesture = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const isFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (!isFullscreen || window.innerWidth < window.innerHeight) {
        void requestImmersiveLandscape(true);
      }
    };
    window.addEventListener('touchend', onMobileGesture, { passive: true });
    window.addEventListener('click', onMobileGesture, { passive: true });
    return () => {
      window.removeEventListener('touchend', onMobileGesture);
      window.removeEventListener('click', onMobileGesture);
    };
  }, [viewport.isNativeApp, viewport.isMobile, viewport.isStandaloneApp]);

  useEffect(() => {
    document.body.dataset.state = 'title';
    prewarmSceneArt();
    retroAudio.initAutoAudio();
    retroAudio.setMusicEnabled(musicEnabled);
    retroAudio.setSfxEnabled(sfxEnabled);
    retroAudio.setMusicVolume(musicVolume);
    retroAudio.setSfxVolume(sfxVolume);
    retroAudio.setMusicScene('title');

    const mountEl = mountRef.current;
    if (!mountEl) return;

    const initialMeta = loadMetaSave();
    metaSaveRef.current = initialMeta;
    const engine = new PixelSwarmEngine(mountEl, {
      onStateChange: (next) => {
        setGameState(next);
        if (next === 'playing' && hasRestorePendingFlag()) {
          wasPlayingSinceRestoreRef.current = true;
        }
        if (next === 'title') {
          prewarmSceneArt();
          setMenuStep('home');
          try {
            setRunSaveSummary(readRunSaveSummary());
          } catch {
            setRunSaveSummary(null);
          }
        }
      },
      onHudUpdate: (snapshot) => setHud(snapshot),
      onFrameTelemetry: (frame) => frameListenerRef.current?.(frame),
      onLevelUpDraft: (options) => setDraftOptions(options),
      onStageClear: (summary) => {
        const cur = metaSaveRef.current;
        const nextTotalGold = cur.gold + summary.stageGoldBonus;
        const updated: MetaSaveData = {
          ...cur,
          gold: nextTotalGold,
        };
        metaSaveRef.current = updated;
        saveMetaSave(updated);
        setMetaSave(updated);
        setStageClearSummary({ ...summary, totalGold: nextTotalGold });
      },
      onRunEnd: (summary) => {
        try {
          clearRunSave();
          clearRestorePendingFlag();
        } catch {
          // Ignore storage errors
        }
        wasPlayingSinceRestoreRef.current = false;
        setRunSaveSummary(null);
        const deltaGold = Math.max(0, summary.goldEarned - bankedRunGoldRef.current);
        bankedRunGoldRef.current = summary.goldEarned;
        const cur = metaSaveRef.current;
        const nextTotalGold = cur.gold + deltaGold;
        const nextUnlocks: MetaUnlocks = { ...cur.unlocks };
        if (summary.newlyUnlocked) {
          for (const id of summary.newlyUnlocked) {
            nextUnlocks[id] = true;
          }
        }
        const updated: MetaSaveData = {
          gold: nextTotalGold,
          bestScore: Math.max(cur.bestScore, summary.bestScore),
          upgrades: cur.upgrades,
          unlocks: nextUnlocks,
        };
        metaSaveRef.current = updated;
        saveMetaSave(updated);
        setMetaSave(updated);
        engine.setMetaUpgrades(updated.upgrades, updated.bestScore, updated.unlocks);
        setStageClearSummary(null);
        setRunSummary({ ...summary, totalGold: nextTotalGold });
      },
      onUnlockAchieved: (unlockId: UnlockId, goldBonus: number) => {
        const cur = metaSaveRef.current;
        const alreadyUnlocked = Boolean(cur.unlocks[unlockId]);
        if (alreadyUnlocked) return;
        const updated: MetaSaveData = {
          ...cur,
          gold: cur.gold + Math.max(0, goldBonus),
          unlocks: {
            ...cur.unlocks,
            [unlockId]: true,
          },
        };
        metaSaveRef.current = updated;
        saveMetaSave(updated);
        setMetaSave(updated);
        engine.setMetaUpgrades(updated.upgrades, updated.bestScore, updated.unlocks);
      },
      onAutosaveRequest: () => {
        saveCurrentRunRef.current('auto', false);
      },
    });
    engine.setMetaUpgrades(initialMeta.upgrades, initialMeta.bestScore, initialMeta.unlocks);
    engine.setLanguage(language);
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const paramHero = params.get('hero') as HeroId | null;
      const paramMap = params.get('map') as MapId | null;
      const paramMode = params.get('mode') as GameMode | null;
      const paramDiff = params.get('difficulty') as DifficultyId | null;
      const startHero: HeroId =
        paramHero === 'ranger' ||
        paramHero === 'pyro' ||
        paramHero === 'volt' ||
        paramHero === 'reaper' ||
        paramHero === 'paladin'
          ? paramHero
          : 'ranger';
      const startMap: MapId = paramMap && paramMap in MAP_CONFIGS ? paramMap : 'courtyard';
      const startMode: GameMode =
        paramMode === 'campaign' || paramMode === 'endless' ? paramMode : 'standard';
      const startDiff: DifficultyId =
        paramDiff === 'easy' || paramDiff === 'hard' ? paramDiff : 'medium';
      const paramBoss = params.get('boss');
      const previewBoss =
        paramBoss === 'treantBoss' ||
        paramBoss === 'crimsonBoss' ||
        paramBoss === 'overlord' ||
        paramBoss === 'boss' ||
        paramBoss === 'bangHau' ||
        paramBoss === 'viemMa' ||
        paramBoss === 'docHau' ||
        paramBoss === 'loiVuong'
          ? paramBoss
          : undefined;
      setSelectedHero(startHero);
      setSelectedMap(startMap);
      setSelectedMode(startMode);
      setSelectedDifficulty(startDiff);
      bankedRunGoldRef.current = 0;
      engine.startRun({
        heroId: startHero,
        mapId: startMap,
        mode: startMode,
        difficulty: startDiff,
        metaUpgrades: initialMeta.upgrades,
        metaUnlocks: initialMeta.unlocks,
        fromAutostart: true,
        previewBoss,
        skillCheat: import.meta.env.DEV && params.get('skillcheat') === '1',
      });

      const paramGameover = params.get('gameover');
      if (paramGameover === 'victory' || paramGameover === 'defeat') {
        const isVictory = paramGameover === 'victory';
        engine.pauseGame();
        setGameState('gameover');
        setRunSummary({
          outcome: isVictory ? 'victory' : 'defeat',
          reasonKey: isVictory ? 'boss_vanquished' : 'overwhelmed',
          elapsedSeconds: isVictory ? 182 : 114,
          level: isVictory ? 18 : 11,
          kills: isVictory ? 642 : 284,
          score: isVictory ? 14850 : 5120,
          bestScore: isVictory ? 14850 : Math.max(initialMeta.bestScore, 5120),
          goldEarned: isVictory ? 420 : 135,
          totalGold: initialMeta.gold,
          wave: isVictory ? 6 : 4,
          campaignStage: 1,
          heroId: startHero,
          mapId: startMap,
          mode: startMode,
          difficulty: startDiff,
          weapons: [
            { id: 'pulse', level: 5, evolved: true, damageDealt: 18400, color: '#8dbb74' },
            { id: 'blades', level: 4, evolved: false, damageDealt: 9250, color: '#d99b38' },
            { id: 'arc', level: 3, evolved: false, damageDealt: 6180, color: '#7bb5d4' },
          ],
          skillDamageDealt: isVictory ? 7420 : 2190,
          bossHpRemainingRatio: isVictory ? 0 : 0.38,
        });
      }
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const saveCurrentRun = useCallback((kind: SaveRequestKind, silent = false): boolean => {
    try {
      const engine = engineRef.current;
      if (!engine) return false;
      const snap = engine.exportSnapshot(bankedRunGoldRef.current);
      if (!snap || !isRunSnapshotValidForSave(snap)) return false;
      const ok = writeRunSave(snap);
      if (ok) {
        const summary = readRunSaveSummary();
        if (summary) setRunSaveSummary(summary);
      }
      if (!silent) {
        setSaveIndicatorState((prev) =>
          enqueueSaveIndicator(prev, {
            kind,
            success: ok,
            nowMs: Date.now(),
            showAutoIndicator: showSaveIndicatorRef.current,
          })
        );
      }
      return ok;
    } catch {
      if (!silent) {
        setSaveIndicatorState((prev) =>
          enqueueSaveIndicator(prev, {
            kind,
            success: false,
            nowMs: Date.now(),
            showAutoIndicator: showSaveIndicatorRef.current,
          })
        );
      }
      return false;
    }
  }, []);

  const saveCurrentRunRef = useRef(saveCurrentRun);
  saveCurrentRunRef.current = saveCurrentRun;

  useEffect(() => {
    const delay = getNextSaveIndicatorDelayMs(saveIndicatorState, Date.now());
    if (delay === null) return;
    const timerId = window.setTimeout(() => {
      setSaveIndicatorState((prev) => stepSaveIndicator(prev, Date.now()));
    }, delay);
    return () => window.clearTimeout(timerId);
  }, [saveIndicatorState]);

  useEffect(() => {
    return () => {
      if (exitToTitleTimerRef.current !== null) {
        window.clearTimeout(exitToTitleTimerRef.current);
        exitToTitleTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (gameState === 'paused') {
      saveCurrentRun('pause', false);
      if (wasPlayingSinceRestoreRef.current) {
        clearRestorePendingFlag();
        wasPlayingSinceRestoreRef.current = false;
      }
    }
  }, [gameState, saveCurrentRun]);

  useEffect(() => {
    if (gameState !== 'playing' || !hasRestorePendingFlag()) return;
    const timerId = window.setTimeout(() => {
      clearRestorePendingFlag();
      wasPlayingSinceRestoreRef.current = false;
    }, 5000);
    return () => window.clearTimeout(timerId);
  }, [gameState]);

  useEffect(() => {
    const handleLifecycleSave = () => {
      try {
        const st = gameStateRef.current;
        if (st === 'playing') {
          engineRef.current?.cancelAllSkillAims();
          engineRef.current?.pauseGame();
          saveCurrentRunRef.current('pause', true);
        } else if (
          st === 'paused' ||
          st === 'levelup' ||
          st === 'weapon_branch' ||
          st === 'sigil_select' ||
          st === 'bonfire_choice' ||
          st === 'stage_clear'
        ) {
          saveCurrentRunRef.current('pause', true);
        }
      } catch {
        // Ignore lifecycle save errors
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleLifecycleSave();
      }
    };
    const onPageHide = () => {
      handleLifecycleSave();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  useEffect(() => {
    if (!isNativeAppPlatform()) return;
    let disposed = false;
    const handles: PluginListenerHandle[] = [];

    const setupNativeAppListeners = async () => {
      try {
        const { App: CapacitorApp } = await import('@capacitor/app');
        if (disposed) return;

        const pauseAndSaveSilently = () => {
          try {
            const st = gameStateRef.current;
            if (st === 'playing') {
              engineRef.current?.cancelAllSkillAims();
              engineRef.current?.pauseGame();
            }
            if (isRunSaveEnabledState(st)) {
              saveCurrentRunRef.current('pause', true);
            }
          } catch {
            // Ignore native lifecycle save errors
          }
        };

        const stateHandle = await CapacitorApp.addListener('appStateChange', ({ isActive }) => {
          if (!isActive) {
            pauseAndSaveSilently();
          }
        });
        if (disposed) {
          await stateHandle.remove();
          return;
        }
        handles.push(stateHandle);

        const pauseHandle = await CapacitorApp.addListener('pause', () => {
          pauseAndSaveSilently();
        });
        if (disposed) {
          await pauseHandle.remove();
          return;
        }
        handles.push(pauseHandle);

        const backHandle = await CapacitorApp.addListener('backButton', () => {
          if (loadingTargetRef.current || exitingToTitleRef.current) return;

          if (saveNoticeRef.current) {
            setSaveNotice(null);
            return;
          }
          if (newRunConfirmOpenRef.current) {
            setNewRunConfirmOpen(false);
            return;
          }
          if (settingsOpenRef.current) {
            setSettingsOpen(false);
            return;
          }
          if (armoryOpenRef.current) {
            setArmoryOpen(false);
            return;
          }
          if (unlocksOpenRef.current) {
            setUnlocksOpen(false);
            return;
          }
          if (tutorialOpenRef.current) {
            closeTutorial();
            return;
          }
          if (handbookOpenRef.current) {
            setHandbookOpen(false);
            return;
          }

          const st = gameStateRef.current;
          if (st === 'playing') {
            engineRef.current?.cancelAllSkillAims();
            engineRef.current?.pauseGame();
            saveCurrentRunRef.current('pause', true);
            return;
          }
          if (st === 'paused') {
            return;
          }
          if (st === 'title') {
            if (menuStepRef.current !== 'home') {
              setMenuStep('home');
            } else {
              void CapacitorApp.exitApp();
            }
          }
        });
        if (disposed) {
          await backHandle.remove();
          return;
        }
        handles.push(backHandle);
      } catch {
        // Ignore unavailable native App plugin outside Capacitor Android/iOS builds
      }
    };

    void setupNativeAppListeners();
    return () => {
      disposed = true;
      for (const h of handles) {
        void h.remove();
      }
    };
  }, []);

  useEffect(() => {
    const emergencySilentSave = () => {
      try {
        const st = gameStateRef.current;
        if (!isRunSaveEnabledState(st)) return;
        const engine = engineRef.current;
        if (!engine) return;
        const snap = engine.exportSnapshot(bankedRunGoldRef.current);
        if (!snap || !isRunSnapshotValidForSave(snap)) return;
        writeRunSave(snap);
      } catch {
        // Silent emergency save must never throw
      }
    };

    window.addEventListener('error', emergencySilentSave);
    window.addEventListener('unhandledrejection', emergencySilentSave);
    return () => {
      window.removeEventListener('error', emergencySilentSave);
      window.removeEventListener('unhandledrejection', emergencySilentSave);
    };
  }, []);

  const handleChangeLanguage = useCallback((lang: Language) => {
    setLanguage(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    retroAudio.unlock();
    const next = !retroAudio.isMuted();
    retroAudio.setMuted(next);
    setMuted(next);
  }, []);

  const handleToggleMusic = useCallback(() => {
    retroAudio.unlock();
    setMusicEnabled((prev) => {
      const next = !prev;
      retroAudio.setMusicEnabled(next);
      try {
        localStorage.setItem(MUSIC_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleSfx = useCallback(() => {
    retroAudio.unlock();
    setSfxEnabled((prev) => {
      const next = !prev;
      retroAudio.setSfxEnabled(next);
      try {
        localStorage.setItem(SFX_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleChangeMusicVolume = useCallback((volume: number) => {
    retroAudio.unlock();
    const clamped = Math.max(0, Math.min(1, volume));
    setMusicVolume(clamped);
    retroAudio.setMusicVolume(clamped);
    try {
      localStorage.setItem(MUSIC_VOL_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleChangeSfxVolume = useCallback((volume: number) => {
    retroAudio.unlock();
    const clamped = Math.max(0, Math.min(1, volume));
    setSfxVolume(clamped);
    retroAudio.setSfxVolume(clamped);
    try {
      localStorage.setItem(SFX_VOL_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleScreenShake = useCallback(() => {
    setScreenShake((prev) => {
      const next = !prev;
      engineRef.current?.setScreenShakeEnabled(next);
      return next;
    });
  }, []);

  const handleChangeTouchMode = useCallback((mode: TouchControlMode) => {
    setTouchMode(mode);
    try {
      localStorage.setItem(TOUCH_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleShowSaveIndicator = useCallback(() => {
    setShowSaveIndicator((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SHOW_SAVE_INDICATOR_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const launchImmediateRun = useCallback(
    (heroId: HeroId, mapId: MapId, mode: GameMode, difficulty: DifficultyId) => {
      setSettingsOpen(false);
      setArmoryOpen(false);
      setUnlocksOpen(false);
      setHandbookOpen(false);
      setTutorialOpen(false);
      setNewRunConfirmOpen(false);
      setStageClearSummary(null);
      pendingResumeSnapshotRef.current = null;
      wasPlayingSinceRestoreRef.current = false;
      try {
        clearRunSave();
        clearRestorePendingFlag();
      } catch {
        // Ignore storage errors
      }
      setRunSaveSummary(null);
      bankedRunGoldRef.current = 0;
      setRunResetKey((k) => k + 1);
      engineRef.current?.startRun({
        heroId,
        mapId,
        mode,
        difficulty,
        metaUpgrades: metaSaveRef.current.upgrades,
        metaUnlocks: metaSaveRef.current.unlocks,
      });
    },
    []
  );

  const proceedStartWithLoadingFromTitle = useCallback(() => {
    setSettingsOpen(false);
    setArmoryOpen(false);
    setUnlocksOpen(false);
    setHandbookOpen(false);
    setTutorialOpen(false);
    setNewRunConfirmOpen(false);
    setSaveNotice(null);
    if (!viewport.isNativeApp && viewport.isMobile) {
      void requestImmersiveLandscape(true);
    }
    setLoadingTarget({
      heroId: selectedHero,
      mapId: selectedMap,
      mode: selectedMode,
      difficulty: selectedDifficulty,
      isResume: false,
    });
  }, [selectedHero, selectedMap, selectedMode, selectedDifficulty, viewport.isMobile, viewport.isNativeApp]);

  const startWithLoadingFromTitle = useCallback(() => {
    try {
      if (readRunSaveSummary() !== null) {
        setNewRunConfirmOpen(true);
        return;
      }
    } catch {
      // Ignore storage errors
    }
    proceedStartWithLoadingFromTitle();
  }, [proceedStartWithLoadingFromTitle]);

  const confirmNewRunFromTitle = useCallback(() => {
    setNewRunConfirmOpen(false);
    try {
      clearRunSave();
      clearRestorePendingFlag();
    } catch {
      // Ignore storage errors
    }
    setRunSaveSummary(null);
    proceedStartWithLoadingFromTitle();
  }, [proceedStartWithLoadingFromTitle]);

  const handleContinue = useCallback(() => {
    try {
      const snap = readRunSave();
      if (!snap) {
        clearRunSave();
        clearRestorePendingFlag();
        setRunSaveSummary(null);
        setSaveNotice(TRANSLATIONS[language].saveMissing);
        return;
      }
      pendingResumeSnapshotRef.current = snap;
      setSettingsOpen(false);
      setArmoryOpen(false);
      setUnlocksOpen(false);
      setHandbookOpen(false);
      setTutorialOpen(false);
      setNewRunConfirmOpen(false);
      setSaveNotice(null);
      if (!viewport.isNativeApp && viewport.isMobile) {
        void requestImmersiveLandscape(true);
      }
      setLoadingTarget({
        heroId: snap.heroId,
        mapId: snap.mapId,
        mode: snap.mode,
        difficulty: snap.difficulty,
        isResume: true,
      });
    } catch {
      try {
        clearRunSave();
        clearRestorePendingFlag();
      } catch {
        // Ignore storage errors
      }
      setRunSaveSummary(null);
      setSaveNotice(TRANSLATIONS[language].saveMissing);
    }
  }, [language, viewport.isMobile, viewport.isNativeApp]);

  const handleLoadingStartScene = useCallback(() => {
    if (!loadingTarget) return;
    if (loadingTarget.isResume) {
      const snap = pendingResumeSnapshotRef.current;
      pendingResumeSnapshotRef.current = null;
      if (!snap) {
        try {
          clearRunSave();
          clearRestorePendingFlag();
        } catch {
          // Ignore storage errors
        }
        setRunSaveSummary(null);
        setLoadingTarget(null);
        setSaveNotice(TRANSLATIONS[language].saveMissing);
        return;
      }
      setSettingsOpen(false);
      setArmoryOpen(false);
      setUnlocksOpen(false);
      setHandbookOpen(false);
      setRunResetKey((k) => k + 1);
      setRestorePendingFlag(snap.savedAt || Date.now());
      wasPlayingSinceRestoreRef.current = false;
      bankedRunGoldRef.current = snap.bankedRunGold;
      setSelectedHero(snap.heroId);
      setSelectedMap(snap.mapId);
      setSelectedMode(snap.mode);
      setSelectedDifficulty(snap.difficulty);
      setStageClearSummary(
        snap.state === 'stage_clear' ? snap.stageClearSummary ?? null : null
      );
      const ok = engineRef.current?.restoreSnapshot(snap) ?? false;
      if (!ok) {
        clearRestorePendingFlag();
        try {
          clearRunSave();
        } catch {
          // Ignore storage errors
        }
        setRunSaveSummary(null);
        setLoadingTarget(null);
        setSaveNotice(TRANSLATIONS[language].saveMissing);
      }
      return;
    }

    launchImmediateRun(
      loadingTarget.heroId,
      loadingTarget.mapId,
      loadingTarget.mode,
      loadingTarget.difficulty
    );
  }, [language, launchImmediateRun, loadingTarget]);

  const handleLoadingComplete = useCallback(() => {
    setLoadingTarget(null);
  }, []);

  const startConfiguredRunDirect = useCallback(() => {
    launchImmediateRun(selectedHero, selectedMap, selectedMode, selectedDifficulty);
  }, [launchImmediateRun, selectedHero, selectedMap, selectedMode, selectedDifficulty]);

  const handleSelectHero = useCallback((heroId: HeroId) => {
    setSelectedHero(heroId);
    engineRef.current?.setHero(heroId);
  }, []);

  const handleSelectMap = useCallback((mapId: MapId) => {
    setSelectedMap(mapId);
    engineRef.current?.setMap(mapId);
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    setSelectedMode(mode);
    engineRef.current?.setMode(mode);
  }, []);

  const handleSelectDifficulty = useCallback((difficulty: DifficultyId) => {
    setSelectedDifficulty(difficulty);
    engineRef.current?.setDifficulty(difficulty);
  }, []);

  const handlePurchaseMetaUpgrade = useCallback((id: MetaUpgradeId) => {
    retroAudio.unlock();
    const prev = metaSaveRef.current;
    const rank = prev.upgrades[id] || 0;
    if (rank >= MAX_META_RANK) return;
    const cost = getMetaUpgradeCost(id, rank);
    if (prev.gold < cost) return;
    const updated: MetaSaveData = {
      ...prev,
      gold: prev.gold - cost,
      upgrades: {
        ...prev.upgrades,
        [id]: rank + 1,
      },
    };
    metaSaveRef.current = updated;
    saveMetaSave(updated);
    setMetaSave(updated);
    engineRef.current?.setMetaUpgrades(updated.upgrades, updated.bestScore);
    retroAudio.playLevelUp();
  }, []);

  useEffect(() => {
    const heroOrder: HeroId[] = ['ranger', 'pyro', 'volt', 'reaper', 'paladin'];
    const onKeyDown = (e: KeyboardEvent) => {
      if (loadingTarget) return;

      if (tutorialOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          retroAudio.playUiClick();
          closeTutorial();
          return;
        }
        if (e.code === 'ArrowLeft') {
          e.preventDefault();
          const prevIdx = stepTutorialPageIndex(tutorialPage, -1);
          if (prevIdx !== tutorialPage) {
            retroAudio.playUiClick();
            handleTutorialChangePage(prevIdx);
          }
          return;
        }
        if (e.code === 'ArrowRight') {
          e.preventDefault();
          const nextIdx = stepTutorialPageIndex(tutorialPage, 1);
          if (nextIdx !== tutorialPage) {
            retroAudio.playUiClick();
            handleTutorialChangePage(nextIdx);
          }
          return;
        }
        if (e.code === 'Enter') {
          e.preventDefault();
          retroAudio.playUiClick();
          if (tutorialPage >= TUTORIAL_PAGE_COUNT - 1) {
            closeTutorial();
          } else {
            handleTutorialChangePage(tutorialPage + 1);
          }
          return;
        }
        if (e.code === 'Space') {
          e.preventDefault();
        }
        return;
      }

      if (e.code === 'Escape') {
        if (saveNotice) {
          setSaveNotice(null);
          return;
        }
        if (newRunConfirmOpen) {
          setNewRunConfirmOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (armoryOpen) {
          setArmoryOpen(false);
          return;
        }
        if (unlocksOpen) {
          setUnlocksOpen(false);
          return;
        }
        if (handbookOpen) {
          setHandbookOpen(false);
          return;
        }
        if (gameState === 'levelup' && forgeMode) {
          e.preventDefault();
          setForgeMode(false);
          return;
        }
        if (gameState === 'title' && menuStep === 'deploy') {
          setMenuStep('home');
          return;
        }
      }

      if (
        gameState === 'title' &&
        !settingsOpen &&
        !armoryOpen &&
        !unlocksOpen &&
        !handbookOpen &&
        !tutorialOpen &&
        !newRunConfirmOpen &&
        !saveNotice
      ) {
        if (menuStep === 'home') {
          if (e.code === 'Enter' && runSaveSummary) {
            e.preventDefault();
            retroAudio.playUiClick();
            handleContinue();
            return;
          }
          if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            retroAudio.playUiClick();
            setMenuStep('deploy');
            return;
          }
        } else {
          if (e.code === 'ArrowRight') {
            e.preventDefault();
            const next = heroOrder[(heroOrder.indexOf(selectedHero) + 1) % heroOrder.length];
            handleSelectHero(next);
            return;
          } else if (e.code === 'ArrowLeft') {
            e.preventDefault();
            const prev = heroOrder[(heroOrder.indexOf(selectedHero) + heroOrder.length - 1) % heroOrder.length];
            handleSelectHero(prev);
            return;
          } else if (
            e.code === 'Digit1' ||
            e.code === 'Digit2' ||
            e.code === 'Digit3' ||
            e.code === 'Digit4' ||
            e.code === 'Digit5'
          ) {
            e.preventDefault();
            handleSelectHero(heroOrder[Number(e.code.slice(-1)) - 1]);
            return;
          } else if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            startWithLoadingFromTitle();
            return;
          }
        }
      }

      if (
        gameState === 'playing' &&
        !e.repeat &&
        !settingsOpen &&
        !armoryOpen &&
        !unlocksOpen &&
        !handbookOpen
      ) {
        if (e.code === 'KeyQ') {
          e.preventDefault();
          engineRef.current?.beginSkillKeyHold('skill1');
          return;
        }
        if (e.code === 'KeyE') {
          e.preventDefault();
          engineRef.current?.beginSkillKeyHold('skill2');
          return;
        }
        if (e.code === 'KeyF') {
          e.preventDefault();
          engineRef.current?.beginSkillKeyHold('ultimate');
          return;
        }
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
      } else if (
        e.code === 'KeyR' &&
        !settingsOpen &&
        !armoryOpen &&
        !unlocksOpen &&
        !handbookOpen &&
        (gameState === 'playing' || gameState === 'paused' || gameState === 'gameover')
      ) {
        e.preventDefault();
        startConfiguredRunDirect();
      } else if (gameState === 'levelup' && !e.repeat) {
        if (e.code === 'KeyZ') {
          e.preventDefault();
          if (engineRef.current?.rerollUpgradeDraft()) {
            retroAudio.playUiClick();
            setForgeMode(false);
          }
          return;
        }
        if (e.code === 'KeyX') {
          e.preventDefault();
          if (forgeMode) {
            retroAudio.playUiClick();
            setForgeMode(false);
          } else if (hud.flame >= FLAME_FORGE_COST && draftOptions.some(canForgeUpgradeOption)) {
            retroAudio.playUiClick();
            setForgeMode(true);
          }
          return;
        }
        const pickIdx =
          e.code === 'Digit1' ? 0 : e.code === 'Digit2' ? 1 : e.code === 'Digit3' ? 2 : -1;
        if (pickIdx >= 0 && draftOptions[pickIdx]) {
          e.preventDefault();
          const opt = draftOptions[pickIdx];
          if (forgeMode) {
            if (canForgeUpgradeOption(opt) && engineRef.current?.selectUpgrade(opt, { forge: true })) {
              retroAudio.playUiClick();
              setForgeMode(false);
            }
          } else if (engineRef.current?.selectUpgrade(opt)) {
            retroAudio.playUiClick();
          }
        }
      } else if (gameState === 'weapon_branch' && !e.repeat && hud.pendingBranchWeaponId) {
        const choice = e.code === 'Digit1' ? 'A' : e.code === 'Digit2' ? 'B' : null;
        if (choice) {
          e.preventDefault();
          if (engineRef.current?.selectWeaponBranch(hud.pendingBranchWeaponId, choice)) {
            retroAudio.playUiClick();
          }
        }
      } else if (gameState === 'sigil_select' && !e.repeat) {
        const pickIdx =
          e.code === 'Digit1' ? 0 : e.code === 'Digit2' ? 1 : e.code === 'Digit3' ? 2 : -1;
        const pickedSigil = pickIdx >= 0 ? hud.pendingSigilOptions[pickIdx] : undefined;
        if (pickedSigil) {
          e.preventDefault();
          if (engineRef.current?.selectSigil(pickedSigil)) {
            retroAudio.playUiClick();
          }
        }
      } else if (gameState === 'bonfire_choice' && !e.repeat) {
        const choice =
          e.code === 'Digit1'
            ? 'rest'
            : e.code === 'Digit2'
              ? 'kindle'
              : e.code === 'Digit3' && hud.sigils.length < MAX_SIGILS
                ? 'bloodSacrifice'
                : null;
        if (choice) {
          e.preventDefault();
          if (engineRef.current?.selectBonfireChoice(choice)) {
            retroAudio.playUiClick();
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (loadingTarget) return;
      if (e.code === 'KeyQ') {
        engineRef.current?.releaseSkillKeyHold('skill1');
      } else if (e.code === 'KeyE') {
        engineRef.current?.releaseSkillKeyHold('skill2');
      } else if (e.code === 'KeyF') {
        engineRef.current?.releaseSkillKeyHold('ultimate');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    armoryOpen,
    closeTutorial,
    draftOptions,
    forgeMode,
    gameState,
    handleContinue,
    handleSelectHero,
    handleToggleMute,
    handleTutorialChangePage,
    handbookOpen,
    hud.flame,
    hud.pendingBranchWeaponId,
    hud.pendingSigilOptions,
    hud.sigils.length,
    loadingTarget,
    menuStep,
    newRunConfirmOpen,
    runSaveSummary,
    saveNotice,
    selectedHero,
    settingsOpen,
    startConfiguredRunDirect,
    startWithLoadingFromTitle,
    tutorialOpen,
    tutorialPage,
    unlocksOpen,
  ]);

  return (
    <main className="relative edge-fullscreen-root overflow-hidden bg-[#090a0d]">
      <div ref={mountRef} className="fixed inset-0" />

      {gameState === 'title' && !loadingTarget && (
        <TitleScreen
          language={language}
          menuStep={menuStep}
          selectedHero={selectedHero}
          selectedMap={selectedMap}
          selectedMode={selectedMode}
          selectedDifficulty={selectedDifficulty}
          metaUpgrades={metaSave.upgrades}
          unlocks={metaSave.unlocks}
          bestScore={metaSave.bestScore}
          gold={metaSave.gold}
          continueSummary={runSaveSummary}
          onContinue={handleContinue}
          onEnterDeploy={() => {
            if (!viewport.isNativeApp && viewport.isMobile) {
              void requestImmersiveLandscape(true);
            }
            setMenuStep('deploy');
          }}
          onBackHome={() => setMenuStep('home')}
          onSelectHero={handleSelectHero}
          onSelectMap={handleSelectMap}
          onSelectMode={handleSelectMode}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={startWithLoadingFromTitle}
          onOpenArmory={() => setArmoryOpen(true)}
          onOpenUnlocks={() => setUnlocksOpen(true)}
          onOpenHandbook={() => setHandbookOpen(true)}
          onOpenTutorial={openTutorial}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {loadingTarget && (
        <LoadingOverlay
          language={language}
          heroId={loadingTarget.heroId}
          mapId={loadingTarget.mapId}
          isResuming={Boolean(loadingTarget.isResume)}
          onStartScene={handleLoadingStartScene}
          onComplete={handleLoadingComplete}
        />
      )}

      {(gameState === 'playing' ||
        gameState === 'levelup' ||
        gameState === 'weapon_branch' ||
        gameState === 'sigil_select' ||
        gameState === 'bonfire_choice' ||
        gameState === 'paused' ||
        gameState === 'stage_clear') && (
        <GameHud
          visible={gameState === 'playing'}
          language={language}
          hud={hud}
          showTouchControls={showTouchControls}
          runResetKey={runResetKey}
          torches={engineRef.current?.getArenaTorches() ?? []}
          registerFrameListener={registerFrameListener}
          onPause={() => engineRef.current?.pauseGame()}
          onTouchMove={(dx, dy) => engineRef.current?.setTouchMove(dx, dy)}
          onTouchDash={() => engineRef.current?.triggerDash() ?? false}
          onTouchSprint={(held) => engineRef.current?.setTouchSprint(held)}
          onTriggerSkill={(slot: HeroSkillSlot, aim?: (SkillAimInput & { assist?: boolean }) | null, options?: { quickLinger?: boolean }) =>
            engineRef.current?.triggerHeroSkill(slot, aim, options)
          }
          onTriggerSkillFromButton={(slot: HeroSkillSlot) =>
            engineRef.current?.triggerHeroSkillFromButton(slot)
          }
          onSetSkillAimPreview={(
            slot: HeroSkillSlot | null,
            aim: (SkillAimInput & { assist?: boolean }) | null,
            cancelling?: boolean
          ) => engineRef.current?.setSkillAimPreview(slot, aim, cancelling)}
        />
      )}

      {gameState === 'levelup' && (
        <LevelUpModal
          language={language}
          level={hud.level}
          options={draftOptions}
          flame={hud.flame}
          flameTier={hud.flameTier}
          canReroll={engineRef.current?.canRerollUpgradeDraft() ?? false}
          forgeMode={forgeMode}
          onToggleForgeMode={() => setForgeMode((prev) => !prev)}
          onReroll={() => {
            if (engineRef.current?.rerollUpgradeDraft()) {
              setForgeMode(false);
            }
          }}
          onPick={(option, forge) => {
            setForgeMode(false);
            engineRef.current?.selectUpgrade(option, { forge });
          }}
        />
      )}

      {gameState === 'weapon_branch' && hud.pendingBranchWeaponId && (
        <WeaponBranchModal
          language={language}
          weaponId={hud.pendingBranchWeaponId}
          onPick={(choice) => {
            if (hud.pendingBranchWeaponId) {
              engineRef.current?.selectWeaponBranch(hud.pendingBranchWeaponId, choice);
            }
          }}
        />
      )}

      {gameState === 'sigil_select' && hud.pendingSigilOptions.length > 0 && (
        <SigilSelectModal
          language={language}
          sigilOptions={hud.pendingSigilOptions}
          onPick={(sigilId) => {
            engineRef.current?.selectSigil(sigilId);
          }}
        />
      )}

      {gameState === 'bonfire_choice' && (
        <BonfireModal
          language={language}
          canSacrifice={hud.sigils.length < MAX_SIGILS}
          onPick={(choice) => {
            engineRef.current?.selectBonfireChoice(choice);
          }}
        />
      )}

      {gameState === 'stage_clear' && stageClearSummary && (
        <StageClearModal
          language={language}
          summary={stageClearSummary}
          gold={metaSave.gold}
          upgrades={metaSave.upgrades}
          onUpgradeMeta={handlePurchaseMetaUpgrade}
          onAdvanceStage={(chosenOption) => {
            setStageClearSummary(null);
            engineRef.current?.continueCampaignStage(chosenOption, metaSaveRef.current.upgrades);
          }}
        />
      )}

      {gameState === 'paused' &&
        !settingsOpen &&
        !tutorialOpen &&
        !handbookOpen &&
        !exitingToTitle && (
        <PauseModal
          language={language}
          weaponBranches={hud.weaponBranches}
          sigils={hud.sigils}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={startConfiguredRunDirect}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenTutorial={openTutorial}
          onTitle={() => {
            if (exitingToTitleRef.current) return;
            saveCurrentRun('exit', true);
            clearRestorePendingFlag();
            wasPlayingSinceRestoreRef.current = false;
            setExitingToTitle(true);
            exitToTitleTimerRef.current = window.setTimeout(() => {
              exitToTitleTimerRef.current = null;
              setExitingToTitle(false);
              engineRef.current?.returnToTitle();
            }, 700);
          }}
        />
      )}

      {armoryOpen && (
        <ArmoryModal
          language={language}
          gold={metaSave.gold}
          upgrades={metaSave.upgrades}
          onUpgrade={handlePurchaseMetaUpgrade}
          onClose={() => setArmoryOpen(false)}
        />
      )}

      {unlocksOpen && (
        <UnlocksModal
          language={language}
          gold={metaSave.gold}
          unlocks={metaSave.unlocks}
          onClose={() => setUnlocksOpen(false)}
        />
      )}

      {handbookOpen && (
        <HandbookModal
          language={language}
          onClose={() => setHandbookOpen(false)}
        />
      )}

      {tutorialOpen && (
        <TutorialModal
          language={language}
          pageIndex={tutorialPage}
          slideDir={tutorialSlideDir}
          onChangePage={handleTutorialChangePage}
          onClose={closeTutorial}
          onOpenHandbook={openHandbookFromTutorial}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          language={language}
          muted={muted}
          musicEnabled={musicEnabled}
          sfxEnabled={sfxEnabled}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          screenShake={screenShake}
          touchMode={touchMode}
          showSaveIndicator={showSaveIndicator}
          onChangeLanguage={handleChangeLanguage}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onToggleScreenShake={handleToggleScreenShake}
          onChangeTouchMode={handleChangeTouchMode}
          onToggleShowSaveIndicator={handleToggleShowSaveIndicator}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {gameState === 'gameover' && runSummary && (
        <GameOverModal
          language={language}
          summary={runSummary}
          onContinueEndless={() => engineRef.current?.continueEndless()}
          onPlayAgain={startConfiguredRunDirect}
          onTitle={() => {
            try {
              clearRunSave();
              clearRestorePendingFlag();
            } catch {
              // Ignore storage errors
            }
            wasPlayingSinceRestoreRef.current = false;
            setRunSaveSummary(null);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {gameState === 'title' && !loadingTarget && newRunConfirmOpen && (
        <div
          data-testid="new-run-confirm-modal"
          className="fixed inset-0 z-50 bg-[#070a10]/85 flex items-center justify-center p-4 modal-backdrop-enter"
          role="dialog"
          aria-modal="true"
          aria-label={t.newRunConfirmTitle}
        >
          <div className="forge-panel-gold rivets max-w-sm w-full p-5 flex flex-col gap-4 modal-panel-enter">
            <h2 className="font-pixel text-sm sm:text-base text-[#ffcb57] tracking-wide">
              {t.newRunConfirmTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#e2e8f0] leading-relaxed">
              {t.newRunConfirmBody}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                data-testid="new-run-cancel-btn"
                onClick={() => {
                  retroAudio.playUiClick();
                  setNewRunConfirmOpen(false);
                }}
                className="btn-iron-nav glass-hover min-h-[44px] px-4 py-2 font-pixel text-xs cursor-pointer"
              >
                {t.newRunConfirmCancel}
              </button>
              <button
                type="button"
                data-testid="new-run-confirm-btn"
                onClick={() => {
                  retroAudio.playUiClick();
                  confirmNewRunFromTitle();
                }}
                className="btn-forge-start glass-hover min-h-[44px] px-4 py-2 font-pixel text-xs cursor-pointer"
              >
                {t.newRunConfirmConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {gameState === 'title' && !loadingTarget && saveNotice && !newRunConfirmOpen && (
        <div
          data-testid="save-missing-modal"
          className="fixed inset-0 z-50 bg-[#070a10]/85 flex items-center justify-center p-4 modal-backdrop-enter"
          role="dialog"
          aria-modal="true"
          aria-label={saveNotice}
        >
          <div className="forge-panel-gold rivets max-w-sm w-full p-5 flex flex-col gap-4 modal-panel-enter">
            <p className="text-xs sm:text-sm text-[#e2e8f0] leading-relaxed">
              {saveNotice}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="save-missing-close-btn"
                onClick={() => {
                  retroAudio.playUiClick();
                  setSaveNotice(null);
                }}
                className="btn-forge-start glass-hover min-h-[44px] px-4 py-2 font-pixel text-xs cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      <SaveIndicator
        language={language}
        state={saveIndicatorState}
        showTouchControls={showTouchControls}
      />

      {exitingToTitle && (
        <div
          data-testid="exit-saving-overlay"
          className="fixed inset-0 z-[55] bg-[#070a10]/65 flex items-center justify-center p-4 modal-backdrop-enter"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 font-pixel text-xs sm:text-sm text-[#f2cf7e] hud-text-stroke">
            <PixelSprite name="gear" scale={1} className="save-gear-spin" />
            <span>{t.savingProgress}</span>
          </div>
        </div>
      )}

      {!viewport.isNativeApp && viewport.isMobile && viewport.isPortrait && (
        <div
          data-testid="portrait-rotate-overlay"
          onClick={() => {
            retroAudio.playUiClick();
            void requestImmersiveLandscape(true);
          }}
          className="fixed inset-0 z-[60] bg-[#070a10]/96 flex flex-col items-center justify-center p-6 text-center modal-backdrop-enter cursor-pointer"
          role="dialog"
          aria-modal="true"
          aria-label={t.landscapeHint}
        >
          <div className="forge-panel-gold rivets max-w-sm w-full p-5 flex flex-col items-center gap-4">
            <div
              className="w-16 h-11 border-2 border-[#ffcb57] bg-[#141822] flex items-center justify-center relative"
              aria-hidden="true"
            >
              <span className="font-pixel text-[#ffcb57] text-xs">16:9</span>
            </div>
            <p className="font-pixel text-sm text-[#f8fafc] leading-relaxed">
              {t.landscapeHint}
            </p>
            <button
              type="button"
              data-testid="portrait-rotate-action"
              onClick={() => {
                retroAudio.playUiClick();
                void requestImmersiveLandscape(true);
              }}
              className="btn-forge-start glass-hover w-full min-h-[44px] py-2.5 px-4 font-pixel text-xs cursor-pointer"
            >
              {t.landscapeAction}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
