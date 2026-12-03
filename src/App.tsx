import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LoadingOverlay } from './components/LoadingOverlay';
import {
  ArmoryModal,
  GameOverModal,
  HandbookModal,
  LevelUpModal,
  PauseModal,
  SettingsModal,
  StageClearModal,
} from './components/Modals';
import { PixelSprite } from './components/PixelSprite';
import { TitleScreen } from './components/TitleScreen';
import { retroAudio } from './game/audio';
import { PixelSwarmEngine } from './game/engine';
import { TRANSLATIONS } from './game/i18n';
import {
  ALL_META_UPGRADE_IDS,
  CAMPAIGN_STAGE_ORDER,
  DEFAULT_META_SAVE,
  MAP_CONFIGS,
  MAX_META_RANK,
  RUN_TARGET_SECONDS,
  createDefaultMetaUpgrades,
  getMetaUpgradeCost,
  xpRequiredForLevel,
} from './game/rules';
import type {
  DifficultyId,
  GameMode,
  GameState,
  HeroId,
  HudSnapshot,
  Language,
  MapId,
  MetaSaveData,
  MetaUpgradeId,
  MetaUpgrades,
  RunSummary,
  StageClearSummary,
  TouchControlMode,
  UpgradeOption,
} from './game/types';

const LANG_STORAGE_KEY = 'pixel_swarm_language';
const META_STORAGE_KEY = 'pixel_swarm_meta_v1';
const TOUCH_STORAGE_KEY = 'ashvigil_touch_controls';

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  xp: 0,
  xpToNext: xpRequiredForLevel(1),
  level: 1,
  elapsedSeconds: 0,
  targetDurationSeconds: RUN_TARGET_SECONDS,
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
  mode: 'standard',
  difficulty: 'medium',
  mapId: 'courtyard',
  campaignStage: 1,
  campaignMaxStages: CAMPAIGN_STAGE_ORDER.length,
  stageTransitionLabel: '',
  weapons: [],
  passives: [],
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
};

function loadMetaSave(): MetaSaveData {
  try {
    const legacyBest = Math.max(
      0,
      parseInt(localStorage.getItem('pixel_swarm_best_score') || '0', 10) || 0
    );
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_META_SAVE,
        bestScore: legacyBest,
        upgrades: createDefaultMetaUpgrades(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<MetaSaveData>;
    const upgrades: MetaUpgrades = createDefaultMetaUpgrades();
    const rawUpgrades = (parsed.upgrades || {}) as Partial<Record<MetaUpgradeId, number>>;
    for (const id of ALL_META_UPGRADE_IDS) {
      upgrades[id] = Math.min(MAX_META_RANK, Math.max(0, Number(rawUpgrades[id]) || 0));
    }
    return {
      gold: Math.max(0, Number(parsed.gold) || 0),
      bestScore: Math.max(legacyBest, Number(parsed.bestScore) || 0),
      upgrades,
    };
  } catch {
    return {
      ...DEFAULT_META_SAVE,
      upgrades: createDefaultMetaUpgrades(),
    };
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

  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });
  const [touchControlMode, setTouchControlMode] = useState<TouchControlMode>(() => {
    try {
      const saved = localStorage.getItem(TOUCH_STORAGE_KEY);
      return saved === 'on' || saved === 'off' ? saved : 'auto';
    } catch {
      return 'auto';
    }
  });
  const [metaSave, setMetaSave] = useState<MetaSaveData>(() => loadMetaSave());
  const metaSaveRef = useRef<MetaSaveData>(metaSave);
  metaSaveRef.current = metaSave;

  const [gameState, setGameState] = useState<GameState>('title');
  const [selectedHero, setSelectedHero] = useState<HeroId>('ranger');
  const [selectedMap, setSelectedMap] = useState<MapId>('courtyard');
  const [selectedMode, setSelectedMode] = useState<GameMode>('standard');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>('medium');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [draftOptions, setDraftOptions] = useState<UpgradeOption[]>([]);
  const [stageClearSummary, setStageClearSummary] = useState<StageClearSummary | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [muted, setMuted] = useState(false);
  const [screenShake, setScreenShake] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [loadingTarget, setLoadingTarget] = useState<{
    heroId: HeroId;
    mapId: MapId;
    mode: GameMode;
    difficulty: DifficultyId;
  } | null>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [portraitDismissed, setPortraitDismissed] = useState(false);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
      if (!portrait) {
        setPortraitDismissed(false);
      }
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.state = 'title';
    retroAudio.initAutoAudio();
    retroAudio.setMusicScene('title');

    const mountEl = mountRef.current;
    if (!mountEl) return;

    const initialMeta = loadMetaSave();
    metaSaveRef.current = initialMeta;
    const engine = new PixelSwarmEngine(mountEl, {
      onStateChange: (next) => setGameState(next),
      onHudUpdate: (snapshot) => setHud(snapshot),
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
        const deltaGold = Math.max(0, summary.goldEarned - bankedRunGoldRef.current);
        bankedRunGoldRef.current = summary.goldEarned;
        const cur = metaSaveRef.current;
        const nextTotalGold = cur.gold + deltaGold;
        const updated: MetaSaveData = {
          gold: nextTotalGold,
          bestScore: Math.max(cur.bestScore, summary.bestScore),
          upgrades: cur.upgrades,
        };
        metaSaveRef.current = updated;
        saveMetaSave(updated);
        setMetaSave(updated);
        setStageClearSummary(null);
        setRunSummary({ ...summary, totalGold: nextTotalGold });
      },
    });
    engine.setMetaUpgrades(initialMeta.upgrades, initialMeta.bestScore);
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const paramMap = params.get('map') as MapId | null;
      const paramMode = params.get('mode') as GameMode | null;
      const paramDiff = params.get('difficulty') as DifficultyId | null;
      const startMap: MapId = paramMap && paramMap in MAP_CONFIGS ? paramMap : 'courtyard';
      const startMode: GameMode =
        paramMode === 'campaign' || paramMode === 'endless' ? paramMode : 'standard';
      const startDiff: DifficultyId =
        paramDiff === 'easy' || paramDiff === 'hard' ? paramDiff : 'medium';
      setSelectedMap(startMap);
      setSelectedMode(startMode);
      setSelectedDifficulty(startDiff);
      bankedRunGoldRef.current = 0;
      engine.startRun({
        heroId: 'ranger',
        mapId: startMap,
        mode: startMode,
        difficulty: startDiff,
        metaUpgrades: initialMeta.upgrades,
        fromAutostart: true,
      });
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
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

  const handleChangeTouchControlMode = useCallback((mode: TouchControlMode) => {
    setTouchControlMode(mode);
    try {
      localStorage.setItem(TOUCH_STORAGE_KEY, mode);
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

  const handleToggleScreenShake = useCallback(() => {
    setScreenShake((prev) => {
      const next = !prev;
      engineRef.current?.setScreenShakeEnabled(next);
      return next;
    });
  }, []);

  const launchImmediateRun = useCallback(
    (heroId: HeroId, mapId: MapId, mode: GameMode, difficulty: DifficultyId) => {
      setSettingsOpen(false);
      setArmoryOpen(false);
      setHandbookOpen(false);
      setStageClearSummary(null);
      bankedRunGoldRef.current = 0;
      engineRef.current?.startRun({
        heroId,
        mapId,
        mode,
        difficulty,
        metaUpgrades: metaSaveRef.current.upgrades,
      });
    },
    []
  );

  const startWithLoadingFromTitle = useCallback(() => {
    setSettingsOpen(false);
    setArmoryOpen(false);
    setHandbookOpen(false);
    setLoadingTarget({
      heroId: selectedHero,
      mapId: selectedMap,
      mode: selectedMode,
      difficulty: selectedDifficulty,
    });
  }, [selectedHero, selectedMap, selectedMode, selectedDifficulty]);

  const handleLoadingStartScene = useCallback(() => {
    if (!loadingTarget) return;
    launchImmediateRun(
      loadingTarget.heroId,
      loadingTarget.mapId,
      loadingTarget.mode,
      loadingTarget.difficulty
    );
  }, [launchImmediateRun, loadingTarget]);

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

      if (e.code === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (armoryOpen) {
          setArmoryOpen(false);
          return;
        }
        if (handbookOpen) {
          setHandbookOpen(false);
          return;
        }
      }

      if (gameState === 'title' && !settingsOpen && !armoryOpen && !handbookOpen) {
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

      if (e.code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
      } else if (
        e.code === 'KeyR' &&
        !settingsOpen &&
        !armoryOpen &&
        !handbookOpen &&
        (gameState === 'playing' || gameState === 'paused' || gameState === 'gameover')
      ) {
        e.preventDefault();
        startConfiguredRunDirect();
      } else if (gameState === 'levelup') {
        if (e.code === 'Digit1' && draftOptions[0]) {
          e.preventDefault();
          engineRef.current?.selectUpgrade(draftOptions[0]);
        } else if (e.code === 'Digit2' && draftOptions[1]) {
          e.preventDefault();
          engineRef.current?.selectUpgrade(draftOptions[1]);
        } else if (e.code === 'Digit3' && draftOptions[2]) {
          e.preventDefault();
          engineRef.current?.selectUpgrade(draftOptions[2]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    armoryOpen,
    draftOptions,
    gameState,
    handleSelectHero,
    handleToggleMute,
    handbookOpen,
    loadingTarget,
    selectedHero,
    settingsOpen,
    startConfiguredRunDirect,
    startWithLoadingFromTitle,
  ]);

  const t = TRANSLATIONS[language];

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#090a0d]">
      <div ref={mountRef} className="fixed inset-0" />

      {gameState === 'title' && !loadingTarget && (
        <TitleScreen
          language={language}
          selectedHero={selectedHero}
          selectedMap={selectedMap}
          selectedMode={selectedMode}
          selectedDifficulty={selectedDifficulty}
          metaUpgrades={metaSave.upgrades}
          bestScore={metaSave.bestScore}
          gold={metaSave.gold}
          onSelectHero={handleSelectHero}
          onSelectMap={handleSelectMap}
          onSelectMode={handleSelectMode}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={startWithLoadingFromTitle}
          onOpenArmory={() => setArmoryOpen(true)}
          onOpenHandbook={() => setHandbookOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {loadingTarget && (
        <LoadingOverlay
          language={language}
          heroId={loadingTarget.heroId}
          mapId={loadingTarget.mapId}
          onStartScene={handleLoadingStartScene}
          onComplete={handleLoadingComplete}
        />
      )}

      {(gameState === 'playing' ||
        gameState === 'levelup' ||
        gameState === 'paused' ||
        gameState === 'stage_clear') && (
        <GameHud
          language={language}
          hud={hud}
          muted={muted}
          touchControlMode={touchControlMode}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.pauseGame()}
          onRestart={startConfiguredRunDirect}
          onTouchMove={(dx, dy) => engineRef.current?.setTouchMove(dx, dy)}
          onTouchDash={() => engineRef.current?.triggerDash()}
          onTouchSprint={(held) => engineRef.current?.setTouchSprint(held)}
        />
      )}

      {gameState === 'levelup' && (
        <LevelUpModal
          language={language}
          level={hud.level}
          options={draftOptions}
          onPick={(option) => engineRef.current?.selectUpgrade(option)}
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

      {gameState === 'paused' && !settingsOpen && (
        <PauseModal
          language={language}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={startConfiguredRunDirect}
          onOpenSettings={() => setSettingsOpen(true)}
          onTitle={() => engineRef.current?.returnToTitle()}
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

      {handbookOpen && (
        <HandbookModal
          language={language}
          onClose={() => setHandbookOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          language={language}
          muted={muted}
          screenShake={screenShake}
          touchControlMode={touchControlMode}
          onChangeLanguage={handleChangeLanguage}
          onToggleMute={handleToggleMute}
          onToggleScreenShake={handleToggleScreenShake}
          onChangeTouchControlMode={handleChangeTouchControlMode}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {gameState === 'gameover' && runSummary && (
        <GameOverModal
          language={language}
          summary={runSummary}
          onContinueEndless={() => engineRef.current?.continueEndless()}
          onPlayAgain={startConfiguredRunDirect}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {isPortraitMobile && !portraitDismissed && (
        <div className="fixed inset-0 z-50 bg-[#090a0d]/95 flex items-center justify-center p-6 text-center modal-backdrop-enter">
          <div className="ornate-gold rivets modal-panel-enter max-w-xs w-full p-6 flex flex-col items-center gap-3">
            <PixelSprite name="torch" scale={5} className="animate-pixel-bob" />
            <h2 className="font-pixel text-lg text-[#ffcb57]">ASHVIGIL</h2>
            <p className="text-xs text-[#cbd5e1] leading-relaxed">{t.landscapeHint}</p>
            <button
              type="button"
              onClick={() => {
                retroAudio.playUiClick();
                setPortraitDismissed(true);
              }}
              className="btn-iron-nav glass-hover px-4 py-2 font-pixel text-xs cursor-pointer mt-1"
            >
              {t.landscapeAction}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
