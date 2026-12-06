import { retroAudio, type ImpactMaterial } from './audio';
import './bossMoi';
import './bossCu';
import { BOSS_THEMES, createBossBar, type BossBarInstance } from './bossBar';
import { createBossSprite, type BossSpriteInstance } from './bossMoi';
import {
  BOSS_CONFIG,
  createBossSkill,
  hitsBoss,
  type BossSkillInstance,
  type BossSkillKey,
} from './bossSkills';
import {
  BOSS_SPAWN_SECONDS,
  CAMPAIGN_STAGE_ORDER,
  DASH_STAMINA_COST,
  DEFAULT_META_SAVE,
  DIFFICULTY_CONFIGS,
  HEROES,
  MAP_CONFIGS,
  MAX_STAMINA,
  MINI_BOSS_1_SECONDS,
  MINI_BOSS_2_SECONDS,
  OVERLORD_SPAWN_SECONDS,
  PASSIVE_COLORS,
  RUN_TARGET_SECONDS,
  SPRINT_DRAIN_PER_SEC,
  SPRINT_SPEED_MULT,
  STAMINA_REGEN_PER_SEC,
  WEAPON_COLORS,
  canTriggerDash,
  checkRunOutcome,
  circlesOverlap,
  computeHeroMaxHp,
  computeMoveSpeed,
  computePickupRadius,
  computeWaveDifficulty,
  computeWaveNumber,
  computeWeaponStats,
  createZeroPassives,
  generateUpgradeDraft,
  getCampaignBossForSequence,
  getCampaignBossHpMult,
  getEndlessBossForCycle,
  isBossKind,
  normalizeArenaCoord,
  updateSprintExhausted,
  xpRequiredForLevel,
} from './rules';
import {
  EVOLVED_WEAPON_SPRITES,
  EYE_GLOW_SPECS,
  HERO_SPRITES,
  PROP_LIGHT_SPECS,
  WEAPON_SPRITES,
  getEyeGlowCanvas,
  getGemTierSprite,
  getSprite,
  getWhiteSprite,
  type SpriteName,
} from './sprites';
import type {
  BossVariant,
  DifficultyId,
  EnemyKind,
  GameMode,
  GameState,
  HeroId,
  HudSnapshot,
  LandmarkKind,
  MapId,
  MetaUpgrades,
  MinimapBlip,
  PassiveId,
  PassiveLevels,
  RegularEnemyKind,
  RunSummary,
  StageClearSummary,
  UpgradeOption,
  WeaponId,
  WeaponState,
} from './types';
import { computeCameraZoom, readSafeAreaInsetsPx } from './viewport';

export function toBossKey(kind: BossVariant): BossSkillKey {
  if (kind === 'treantBoss') return 'mocVuong';
  if (kind === 'crimsonBoss') return 'huyetGiap';
  if (kind === 'overlord') return 'nhatThuc';
  if (kind === 'boss') return 'hacVuong';
  return kind;
}

export const ARENA_HALF_W = 4200;
export const ARENA_HALF_H = 4200;
const DASH_DURATION = 0.16;
const DASH_COOLDOWN = 0.35;
const DASH_SPEED = 660;
const MAX_PARTICLES = 360;
const MAX_DAMAGE_TEXTS = 56;
const MAX_LIGHTNING_ARCS = 28;
const MAX_ATTACK_TOKENS = 6;
const MAX_PICKUPS = 140;
const MAX_PROJECTILES = 175;
const MAX_GROUND_CHESTS = 2;

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  isElite: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  speed: number;
  damage: number;
  hitFlashTimer: number;
  frostTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  koTimer: number;
  knockVx: number;
  knockVy: number;
  aiState: 'seek' | 'windup' | 'dash' | 'recover';
  aiTimer: number;
  aimX: number;
  aimY: number;
  stridePhase: number;
  xpValue: number;
  bossSprite?: BossSpriteInstance;
  bossSkill?: BossSkillInstance;
  bossAttack?: 0 | 1;
  skillDamageMult?: number;
}

interface ArenaLandmark {
  kind: LandmarkKind;
  x: number;
  y: number;
  radius: number;
  timer: number;
  phase: number;
  activeFlash: number;
}

interface ProjectileEntity {
  fromPlayer: boolean;
  sourceWeaponId?: WeaponId;
  evolved?: boolean;
  kind: 'pulse' | 'seeker' | 'slash_wave' | 'lance' | 'enemy_orb';
  orbSprite?: 'orbRed' | 'orbDark';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierce: number;
  life: number;
  targetEnemyId: number;
  color: string;
  hitIds: Set<number>;
}

interface PlacedMine {
  x: number;
  y: number;
  radius: number;
  damage: number;
  evolved: boolean;
  life: number;
  armTimer: number;
}

interface FlailSwing {
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  evolved: boolean;
}

interface PickupEntity {
  kind: 'xp_green' | 'xp_cyan' | 'xp_gold' | 'heart' | 'magnet' | 'coin' | 'chest';
  x: number;
  y: number;
  value: number;
  magnetized: boolean;
  bobSeed: number;
}

interface FloorTrap {
  x: number;
  y: number;
  radius: number;
  phase: 'idle' | 'telegraph' | 'erupt';
  timer: number;
  hitThisEruption: boolean;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface DamageTextSlot {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface LightningArcSlot {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  color: string;
  evolved: boolean;
}

interface NovaRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  dualRing: boolean;
}

interface PropColumn {
  kind: SpriteName;
  x: number;
  y: number;
  radius: number;
  scale: number;
  glowPhase: number;
}

interface GroundDecor {
  kind: SpriteName;
  x: number;
  y: number;
  scale: number;
}

interface DashGhost {
  x: number;
  y: number;
  dir: number;
  frame: number;
  alpha: number;
}

interface AmbientLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
}

interface LightSource {
  x: number;
  y: number;
  radius: number;
  color: string;
  flicker: number;
}

export interface LiveFrameTelemetry {
  hp: number;
  maxHp: number;
  energy: number;
  dashCooldownLeft: number;
  xp: number;
  xpNext: number;
  level: number;
  playerX: number;
  playerY: number;
  dirX: number;
  dirY: number;
  enemies: Array<{ x: number; y: number; kind: 'normal' | 'elite' | 'boss' }>;
  hearts: Array<{ x: number; y: number }>;
  torches: Array<{ x: number; y: number }>;
}

export interface EngineCallbacks {
  onStateChange: (state: GameState) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onFrameTelemetry?: (frame: LiveFrameTelemetry) => void;
  onLevelUpDraft: (options: UpgradeOption[]) => void;
  onStageClear?: (summary: StageClearSummary) => void;
  onRunEnd: (summary: RunSummary) => void;
}

export class PixelSwarmEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lightmapCanvas: HTMLCanvasElement;
  private lightmapCtx: CanvasRenderingContext2D | null;
  private lightCutoutCanvas: HTMLCanvasElement;
  private bloomCache = new Map<string, HTMLCanvasElement>();

  private floorPatterns: Record<MapId, CanvasPattern | null> = {
    courtyard: null,
    cathedral: null,
    caverns: null,
    foundry: null,
    tundra: null,
  };
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private lowHpVignetteCanvas: HTMLCanvasElement | null = null;
  private callbacks: EngineCallbacks;

  private width = 1280;
  private height = 720;
  private cameraZoom = 1;
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private safeTopInset = 0;
  private needsStaticRender = true;
  private resizeObserver: ResizeObserver | null = null;
  private onResizeBound: () => void;
  private rafId: number | null = null;
  private lastFrameMs = 0;

  private state: GameState = 'title';
  private heroId: HeroId = 'ranger';
  private mapId: MapId = 'courtyard';
  private mode: GameMode = 'standard';
  private difficulty: DifficultyId = 'medium';
  private metaUpgrades: MetaUpgrades = { ...DEFAULT_META_SAVE.upgrades };
  private screenShakeEnabled = true;

  // Campaign state
  private campaignQueue: MapId[] = [...CAMPAIGN_STAGE_ORDER];
  private campaignStage = 1;
  private stageTransitionTimer = 0;
  private stageTransitionLabel = '';

  // Player state
  private px = 0;
  private py = 0;
  private facingX = 1;
  private facingY = 0;
  private walkPhase = 0;
  private idleClock = 0;
  private playerMoving = false;
  private attackAnimTimer = 0;
  private attackAnimDuration = 0.24;
  private attackWeaponId: WeaponId | null = null;
  private attackAngle = 0;
  private hp = 100;
  private maxHp = 100;
  private invulnTimer = 0;
  private playerFlashTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private dashTimer = 0;
  private dashCooldownTimer = 0;
  private dashDirX = 1;
  private dashDirY = 0;
  private dashBufferTimer = 0;
  private dashGhostTick = 0;
  private dashGhosts: DashGhost[] = [];
  private stamina = MAX_STAMINA;
  private isSprinting = false;
  private sprintExhausted = false;
  private touchSprintHeld = false;
  private sprintStepTimer = 0;
  private lastEvadeChimeAt = 0;
  private lowHpBeatTimer = 0;
  private regenAccum = 0;
  private fangKillCounter = 0;
  private playerSlowTimer = 0;
  private playerSlowFactor = 1;

  // Progression
  private level = 1;
  private xp = 0;
  private xpToNext = xpRequiredForLevel(1);
  private elapsedSeconds = 0;
  private totalElapsedSeconds = 0;
  private kills = 0;
  private score = 0;
  private goldEarned = 0;
  private bestScore = 0;
  private gemCombo = 0;
  private gemComboTimer = 0;
  private killStreak = 0;
  private killStreakTimer = 0;
  private bladeAngle = 0;
  private bladeTickTimer = 0;
  private lampAngle = 0;
  private lampTickTimer = 0;

  // Crossbow rapid burst state
  private pulseBurstRemaining = 0;
  private pulseBurstTimer = 0;

  private weapons: WeaponState[] = [];
  private passives: PassiveLevels = createZeroPassives();

  // World entities
  private nextEnemyId = 1;
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private mines: PlacedMine[] = [];
  private flailSwings: FlailSwing[] = [];
  private pickups: PickupEntity[] = [];
  private novaRings: NovaRing[] = [];
  private pillars: PropColumn[] = [];
  private landmarks: ArenaLandmark[] = [];
  private decors: GroundDecor[] = [];
  private traps: FloorTrap[] = [];
  private leaves: AmbientLeaf[] = [];
  private titleShowcaseEnemies: Array<{ kind: SpriteName; x: number; y: number; scale: number; phase: number }> = [];

  // Spawning & Bosses
  private spawnTimer = 0.6;
  private eliteTimer = 34;
  private relicSpawnTimer = 42;
  private chestCooldownTimer = 0;
  private miniBoss1Spawned = false;
  private miniBoss2Spawned = false;
  private overlordSpawned = false;
  private bossSpawned = false;
  private stageFinalBossSpawned = false;
  private bossDefeated = false;
  private campaignBossIndex = 0;
  private endlessBossCycle = 0;
  private nextEndlessBossAt = 65;
  private defeatBeatTimer = 0;
  private titleClock = 0;

  // Camera & Juice
  private camX = 0;
  private camY = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private hudSyncTimer = 0;

  // Zero-GC Pools & Spatial Hash Grid (72px cells)
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private damageTexts: DamageTextSlot[] = [];
  private damageTextCursor = 0;
  private lightningArcs: LightningArcSlot[] = [];
  private lightningCursor = 0;
  private spatialGrid = new Map<number, EnemyEntity[]>();
  private spatialBuckets: EnemyEntity[][] = [];
  private spatialBucketCursor = 0;
  private renderQueue: Array<{ y: number; kind: 0 | 1 | 2 | 3 | 4 | 5; index: number }> = [];
  private renderQueueLen = 0;
  private frameLights: LightSource[] = [];
  private bossBar: BossBarInstance | null = null;
  private bossBarEntityId: number | null = null;
  private cachedMinimapTorches: Array<{ x: number; y: number }> = [];
  private liveEnemiesBuffer: Array<{ x: number; y: number; kind: 'normal' | 'elite' | 'boss' }> = [];
  private liveHeartsBuffer: Array<{ x: number; y: number }> = [];
  private liveTelemetry: LiveFrameTelemetry = {
    hp: 100,
    maxHp: 100,
    energy: 1,
    dashCooldownLeft: 0,
    xp: 0,
    xpNext: 20,
    level: 1,
    playerX: 0,
    playerY: 0,
    dirX: 1,
    dirY: 0,
    enemies: [],
    hearts: [],
    torches: [],
  };

  // Input hub
  private keysHeld = new Set<string>();
  private pointerActive = false;
  private pointerClientX = 0;
  private pointerClientY = 0;
  private touchMoveX = 0;
  private touchMoveY = 0;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onWindowBlurBound: () => void;
  private onVisibilityChangeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.dataset.testid = 'game-canvas';
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.tabIndex = 0;
    this.container.appendChild(this.canvas);

    const context = this.canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;

    this.lightmapCanvas = document.createElement('canvas');
    this.lightmapCtx = this.lightmapCanvas.getContext('2d');
    this.lightCutoutCanvas = this.createLightCutoutCanvas();

    this.initFloorPatterns();
    this.initPools();
    this.buildArenaLayout();
    this.seedAmbientParticles();
    this.seedTitleShowcase();

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onWindowBlurBound = this.clearInputs.bind(this);
    this.onVisibilityChangeBound = () => {
      if (document.hidden) this.clearInputs();
    };
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = () => {
      this.pointerActive = false;
    };

    this.onResizeBound = () => this.resizeCanvas();

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);
    this.canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('orientationchange', this.onResizeBound);
    window.addEventListener('ashvigil-safe-area', this.onResizeBound);
    window.visualViewport?.addEventListener('resize', this.onResizeBound);

    this.resizeCanvas();
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(this.container);

    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  private createLightCutoutCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (g) {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.55, 'rgba(255,255,255,0.58)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    }
    return c;
  }

  private getBloomCanvas(color: string): HTMLCanvasElement {
    let cached = this.bloomCache.get(color);
    if (cached) return cached;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (g) {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, `${color}88`);
      r.addColorStop(1, `${color}00`);
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    }
    this.bloomCache.set(color, c);
    return c;
  }

  private createMapPattern(map: MapId): CanvasPattern | null {
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 384;
    tileCanvas.height = 384;
    const tctx = tileCanvas.getContext('2d');
    if (!tctx) return null;

    let seed = 9 + map.length * 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    if (map === 'courtyard') {
      tctx.fillStyle = '#141914';
      tctx.fillRect(0, 0, 384, 384);
      for (let gy = 0; gy < 384; gy += 64) {
        for (let gx = 0; gx < 384; gx += 64) {
          tctx.fillStyle = ((gx + gy) / 64) % 2 ? '#1c221c' : '#181d18';
          tctx.fillRect(gx, gy, 64, 64);
          tctx.fillStyle = '#0d100d';
          tctx.fillRect(gx, gy, 64, 2);
          tctx.fillRect(gx, gy, 2, 64);
          if (rand() < 0.42) {
            tctx.fillStyle = '#2b3a26';
            tctx.fillRect(gx + 8 + ((rand() * 32) | 0), gy + 8 + ((rand() * 32) | 0), 14, 4);
          }
          if (rand() < 0.25) {
            tctx.fillStyle = '#111511';
            tctx.fillRect(gx + 18, gy + 16, 2, 16);
          }
        }
      }
    } else if (map === 'cathedral') {
      tctx.fillStyle = '#20202a';
      tctx.fillRect(0, 0, 384, 384);
      for (let gy = 0; gy < 384; gy += 96) {
        for (let gx = 0; gx < 384; gx += 96) {
          tctx.fillStyle = ((gx + gy) / 96) % 2 ? '#2a2a34' : '#22222c';
          tctx.fillRect(gx, gy, 96, 96);
          tctx.fillStyle = '#14141c';
          tctx.fillRect(gx, gy, 96, 2);
          tctx.fillRect(gx, gy, 2, 96);
          tctx.strokeStyle = '#33333f';
          tctx.lineWidth = 1;
          tctx.beginPath();
          tctx.moveTo(gx + rand() * 96, gy);
          tctx.lineTo(gx + rand() * 96, gy + 96);
          tctx.stroke();
        }
      }
    } else if (map === 'caverns') {
      tctx.fillStyle = '#16191a';
      tctx.fillRect(0, 0, 384, 384);
      for (let i = 0; i < 160; i++) {
        tctx.fillStyle = rand() < 0.5 ? '#1d2123' : '#101213';
        tctx.beginPath();
        tctx.arc(rand() * 384, rand() * 384, 10 + rand() * 28, 0, Math.PI * 2);
        tctx.fill();
      }
      for (let i = 0; i < 70; i++) {
        tctx.fillStyle = rand() < 0.5 ? '#3a6a68' : '#8a6a2a';
        tctx.fillRect((rand() * 384) | 0, (rand() * 384) | 0, 2, 2);
      }
      tctx.strokeStyle = '#0a0b0c';
      tctx.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        let cx = rand() * 384;
        let cy = rand() * 384;
        tctx.beginPath();
        tctx.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) {
          cx += rand() * 44 - 22;
          cy += rand() * 44 - 22;
          tctx.lineTo(cx, cy);
        }
        tctx.stroke();
      }
    } else if (map === 'foundry') {
      tctx.fillStyle = '#201c1a';
      tctx.fillRect(0, 0, 384, 384);
      for (let gy = 0; gy < 384; gy += 64) {
        for (let gx = 0; gx < 384; gx += 64) {
          tctx.fillStyle = ((gx + gy) / 64) % 2 ? '#26221f' : '#201c1a';
          tctx.fillRect(gx, gy, 64, 64);
          tctx.fillStyle = '#0e0c0b';
          tctx.fillRect(gx, gy, 64, 2);
          tctx.fillRect(gx, gy, 2, 64);
          tctx.fillStyle = '#3a3430';
          tctx.fillRect(gx + 6, gy + 6, 3, 3);
          tctx.fillRect(gx + 55, gy + 6, 3, 3);
          tctx.fillRect(gx + 6, gy + 55, 3, 3);
          tctx.fillRect(gx + 55, gy + 55, 3, 3);
        }
      }
      tctx.strokeStyle = '#702b12';
      tctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        let fx = rand() * 384;
        let fy = rand() * 384;
        tctx.beginPath();
        tctx.moveTo(fx, fy);
        for (let k = 0; k < 3; k++) {
          fx += rand() * 36 - 18;
          fy += rand() * 36 - 18;
          tctx.lineTo(fx, fy);
        }
        tctx.stroke();
      }
    } else {
      // Tundra frozen ground & snow drifts
      tctx.fillStyle = '#27323c';
      tctx.fillRect(0, 0, 384, 384);
      for (let i = 0; i < 32; i++) {
        tctx.fillStyle = rand() < 0.5 ? '#2f4458' : '#202a33';
        tctx.beginPath();
        tctx.ellipse(rand() * 384, rand() * 384, 26 + rand() * 48, 12 + rand() * 24, 0, 0, Math.PI * 2);
        tctx.fill();
      }
      for (let i = 0; i < 140; i++) {
        tctx.fillStyle = '#8aa0b0';
        tctx.fillRect((rand() * 384) | 0, (rand() * 384) | 0, 2, 2);
      }
    }

    return this.ctx.createPattern(tileCanvas, 'repeat');
  }

  private initFloorPatterns(): void {
    this.floorPatterns.courtyard = this.createMapPattern('courtyard');
    this.floorPatterns.cathedral = this.createMapPattern('cathedral');
    this.floorPatterns.caverns = this.createMapPattern('caverns');
    this.floorPatterns.foundry = this.createMapPattern('foundry');
    this.floorPatterns.tundra = this.createMapPattern('tundra');
  }

  private initPools(): void {
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 0.3,
      color: '#d99b38',
    }));
    this.damageTexts = Array.from({ length: MAX_DAMAGE_TEXTS }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -36,
      text: '',
      color: '#f5efe0',
      life: 0,
      maxLife: 0.55,
    }));
    this.lightningArcs = Array.from({ length: MAX_LIGHTNING_ARCS }, () => ({
      active: false,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      life: 0,
      color: '#cbd5e1',
      evolved: false,
    }));
  }

  private seedAmbientParticles(): void {
    this.leaves = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 419) % (ARENA_HALF_W * 2)) - ARENA_HALF_W,
      y: ((i * 683) % (ARENA_HALF_H * 2)) - ARENA_HALF_H,
      vx: 26 + (i % 5) * 8,
      vy: 16 + (i % 4) * 6,
      rot: i * 0.7,
      vRot: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.5),
    }));
  }

  private buildArenaLayout(): void {
    this.pillars = [];
    this.landmarks = [];
    this.decors = [];
    this.traps = [];

    if (this.mapId === 'courtyard') {
      const torchCoords = [
        [-340, -250], [340, -250], [-340, 270], [340, 270],
        [0, -680], [0, 680], [-780, 0], [780, 0],
        [-1280, -780], [1280, -780], [-1280, 780], [1280, 780],
        [-820, -1620], [820, -1620], [-820, 1620], [820, 1620],
        [-2250, -1850], [2250, -1850], [-2250, 1850], [2250, 1850],
        [-3100, 0], [3100, 0], [0, -3050], [0, 3050],
      ];
      torchCoords.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'torch', x, y, radius: 22, scale: 4, glowPhase: i * 0.85 });
      });

      this.landmarks.push(
        { kind: 'bell', x: -820, y: -540, radius: 26, timer: 4.5, phase: 0, activeFlash: 0 },
        { kind: 'bell', x: 1120, y: 760, radius: 26, timer: 6.5, phase: 1.8, activeFlash: 0 },
        { kind: 'crystal', x: 760, y: -740, radius: 24, timer: 0, phase: 0.7, activeFlash: 0 },
        { kind: 'crystal', x: -1340, y: 920, radius: 24, timer: 0, phase: 2.1, activeFlash: 0 },
        { kind: 'forge', x: 0, y: 1240, radius: 34, timer: 1.5, phase: 0, activeFlash: 0 },
        { kind: 'forge', x: -2150, y: -1250, radius: 34, timer: 2.8, phase: 1.2, activeFlash: 0 }
      );

      for (let x = -3400; x <= 3400; x += 560) {
        this.decors.push({ kind: 'banner', x, y: -ARENA_HALF_H + 56, scale: 4 });
        if (Math.abs(x) >= 500 && Math.abs(x) <= 2400) {
          this.decors.push({ kind: 'banner', x, y: -320, scale: 3 });
          this.decors.push({ kind: 'banner', x, y: 340, scale: 3 });
        }
      }
    } else if (this.mapId === 'cathedral') {
      const candles = [
        [-280, -220], [280, -220], [-280, 240], [280, 240],
        [-640, -640], [640, -640], [-640, 640], [640, 640],
        [-1380, -480], [1380, -480], [-1380, 480], [1380, 480],
        [0, -1480], [0, 1480], [-2400, -1650], [2400, -1650],
        [-2400, 1650], [2400, 1650],
      ];
      candles.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'candelabra', x, y, radius: 18, scale: 4, glowPhase: i * 0.9 });
      });

      const statues = [
        [-480, -380], [480, -380], [-480, 380], [480, 380],
        [-1700, -1100], [1700, -1100], [-1700, 1100], [1700, 1100],
      ];
      statues.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'statue', x, y, radius: 22, scale: 4, glowPhase: i });
      });

      for (let gx = -3200; gx <= 3200; gx += 640) {
        if (Math.abs(gx) < 200) continue;
        this.decors.push({ kind: 'stainedGlass', x: gx, y: -360, scale: 4 });
        this.decors.push({ kind: 'stainedGlass', x: gx, y: 1200, scale: 4 });
      }
      for (let py = -1100; py <= 1100; py += 260) {
        if (Math.abs(py) < 180) continue;
        this.decors.push({ kind: 'pew', x: -240, y: py, scale: 3 });
        this.decors.push({ kind: 'pew', x: 240, y: py, scale: 3 });
      }
      const coffins = [
        [-940, -160], [940, 180], [-960, 740], [960, -740],
        [-2100, 260], [2100, -260],
      ];
      coffins.forEach(([x, y]) => this.decors.push({ kind: 'coffin', x, y, scale: 3 }));

      this.landmarks.push(
        { kind: 'bell', x: 0, y: -980, radius: 26, timer: 5.0, phase: 0.4, activeFlash: 0 },
        { kind: 'bell', x: 1620, y: 920, radius: 26, timer: 6.8, phase: 1.9, activeFlash: 0 },
        { kind: 'crystal', x: -1200, y: -960, radius: 24, timer: 0, phase: 1.0, activeFlash: 0 },
        { kind: 'forge', x: 1250, y: -1120, radius: 34, timer: 1.8, phase: 0.6, activeFlash: 0 }
      );

      const trapCoords = [
        [-190, -170], [190, -170], [-190, 190], [190, 190],
        [-680, 0], [680, 0], [0, -560], [0, 560],
        [-1140, -740], [1140, 740], [-1540, 1280], [1540, -1280],
      ];
      trapCoords.forEach(([x, y], i) => {
        this.traps.push({
          x,
          y,
          radius: 30,
          phase: 'idle',
          timer: 1.4 + (i % 5) * 0.85,
          hitThisEruption: false,
        });
      });
    } else if (this.mapId === 'caverns') {
      const crystalCoords: Array<[SpriteName, number, number]> = [
        ['crystalTeal', -320, -220], ['crystalAmber', 340, -230],
        ['crystalAmber', -340, 260], ['crystalTeal', 330, 270],
        ['crystalTeal', -840, -560], ['crystalAmber', 860, 560],
        ['crystalTeal', 920, -680], ['crystalAmber', -920, 680],
        ['crystalTeal', -1820, -1240], ['crystalAmber', 1820, 1240],
        ['crystalAmber', -2200, 1450], ['crystalTeal', 2200, -1450],
      ];
      crystalCoords.forEach(([kind, x, y], i) => {
        this.pillars.push({ kind, x, y, radius: 22, scale: 4, glowPhase: i * 0.7 });
      });

      const stalagmites = [
        [0, -480], [0, 480], [-560, 0], [560, 0],
        [-1260, -220], [1260, 220], [-1450, 980], [1450, -980],
        [-2550, -450], [2550, 450],
      ];
      stalagmites.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'stalagmite', x, y, radius: 20, scale: 4, glowPhase: i });
      });

      const lanternCoords = [
        [-190, 120], [210, -130], [-720, 240], [720, -240],
        [-1380, -780], [1380, 780], [-2100, -100], [2100, 100],
      ];
      lanternCoords.forEach(([x, y]) => this.decors.push({ kind: 'lantern', x, y, scale: 3 }));

      const cartCoords = [
        [-480, 180], [490, -160], [-1120, -920], [1160, 960],
      ];
      cartCoords.forEach(([x, y]) => this.decors.push({ kind: 'minecart', x, y, scale: 3 }));

      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        this.decors.push({ kind: 'shroom', x: i * 380, y: (i % 2 === 0 ? 1 : -1) * 390, scale: 3 });
      }

      this.landmarks.push(
        { kind: 'crystal', x: -640, y: -420, radius: 24, timer: 0, phase: 0.4, activeFlash: 0 },
        { kind: 'crystal', x: 780, y: 520, radius: 24, timer: 0, phase: 1.7, activeFlash: 0 },
        { kind: 'crystal', x: -1620, y: 1240, radius: 24, timer: 0, phase: 2.6, activeFlash: 0 },
        { kind: 'bell', x: 1020, y: -920, radius: 26, timer: 5.0, phase: 0.9, activeFlash: 0 },
        { kind: 'forge', x: 1520, y: 1460, radius: 34, timer: 2.2, phase: 0.3, activeFlash: 0 }
      );
    } else if (this.mapId === 'foundry') {
      const furnaces = [
        [-360, -250], [360, -250], [-360, 270], [360, 270],
        [-1040, -680], [1040, -680], [-1040, 680], [1040, 680],
        [-2100, -1350], [2100, -1350], [-2100, 1350], [2100, 1350],
      ];
      furnaces.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'furnace', x, y, radius: 24, scale: 4, glowPhase: i * 1.0 });
      });

      const anvils = [
        [-220, 40], [220, -40], [-740, -320], [740, 320], [-1480, 480], [1480, -480],
      ];
      anvils.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'anvil', x, y, radius: 20, scale: 4, glowPhase: i });
      });

      for (let lx = -3200; lx <= 3200; lx += 540) {
        this.decors.push({ kind: 'lavaRock', x: lx, y: 420, scale: 3 });
        this.decors.push({ kind: 'lavaRock', x: lx + 240, y: -420, scale: 3 });
      }

      // Steam vents use traps array so they cycle idle -> telegraph -> erupt!
      const ventCoords = [
        [-180, -190], [180, -190], [-180, 190], [180, 190],
        [-680, 0], [680, 0], [0, -560], [0, 560],
        [-1280, -780], [1280, 780],
      ];
      ventCoords.forEach(([x, y], i) => {
        this.traps.push({
          x,
          y,
          radius: 30,
          phase: 'idle',
          timer: 1.5 + (i % 4) * 0.9,
          hitThisEruption: false,
        });
      });

      this.landmarks.push(
        { kind: 'forge', x: -640, y: -440, radius: 34, timer: 1.2, phase: 0, activeFlash: 0 },
        { kind: 'forge', x: 740, y: 520, radius: 34, timer: 2.9, phase: 1.5, activeFlash: 0 },
        { kind: 'forge', x: -1680, y: 1220, radius: 34, timer: 0.6, phase: 2.4, activeFlash: 0 },
        { kind: 'bell', x: 1120, y: -960, radius: 26, timer: 5.5, phase: 1.1, activeFlash: 0 },
        { kind: 'crystal', x: -1240, y: 880, radius: 24, timer: 0, phase: 0.5, activeFlash: 0 }
      );
    } else {
      // Frozen Tundra
      const pines = [
        [-380, -280], [380, -260], [-380, 290], [370, 280],
        [0, -720], [0, 720], [-820, -60], [820, 60],
        [-1320, -960], [1320, -960], [-1320, 960], [1320, 960],
        [-2280, -1650], [2280, -1650], [-2280, 1650], [2280, 1650],
      ];
      pines.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'snowPine', x, y, radius: 24, scale: 4, glowPhase: i * 0.7 });
      });

      const spikes = [
        [-620, -440], [620, -440], [-620, 440], [620, 440],
        [-1640, -340], [1640, 340], [0, -1580], [0, 1580],
      ];
      spikes.forEach(([x, y], i) => {
        this.pillars.push({ kind: 'iceSpike', x, y, radius: 20, scale: 4, glowPhase: i });
      });

      const campfires = [
        [240, 190], [-250, -190], [-920, 240], [920, -240],
        [-1740, 1080], [1740, -1080],
      ];
      campfires.forEach(([x, y]) => this.decors.push({ kind: 'campfire', x, y, scale: 4 }));

      const mounds = [
        [-190, 280], [280, -280], [-540, -680], [540, 680],
        [-1120, 420], [1120, -420], [-2100, 680], [2100, -680],
      ];
      mounds.forEach(([x, y]) => this.decors.push({ kind: 'snowMound', x, y, scale: 4 }));

      this.landmarks.push(
        { kind: 'crystal', x: -680, y: -480, radius: 24, timer: 0, phase: 0.4, activeFlash: 0 },
        { kind: 'crystal', x: 840, y: 580, radius: 24, timer: 0, phase: 1.7, activeFlash: 0 },
        { kind: 'bell', x: 980, y: -920, radius: 26, timer: 5.0, phase: 0.9, activeFlash: 0 },
        { kind: 'forge', x: -1420, y: 1260, radius: 34, timer: 2.2, phase: 0.3, activeFlash: 0 }
      );
    }

    this.cachedMinimapTorches = [];
    for (const p of this.pillars) {
      if (
        p.kind === 'torch' ||
        p.kind === 'candelabra' ||
        p.kind === 'furnace' ||
        p.kind === 'crystalTeal' ||
        p.kind === 'crystalAmber'
      ) {
        this.cachedMinimapTorches.push({ x: p.x, y: p.y });
      }
    }
    for (const d of this.decors) {
      if (d.kind === 'campfire' || d.kind === 'lantern') {
        this.cachedMinimapTorches.push({ x: d.x, y: d.y });
      }
    }
    for (const lm of this.landmarks) {
      this.cachedMinimapTorches.push({ x: lm.x, y: lm.y });
    }
  }

  private seedTitleShowcase(): void {
    this.px = 0;
    this.py = 0;
    this.camX = 0;
    this.camY = 0;
    this.enemies = [];
    this.projectiles = [];
    this.mines = [];
    this.flailSwings = [];
    this.pickups = [];
    this.novaRings = [];
    this.dashGhosts = [];

    // Populate eerie outer-shadow lurkers for the cinematic Main Menu lighting backdrop
    this.titleShowcaseEnemies = [
      { kind: 'bat', x: -390, y: -190, scale: 3, phase: 0.4 },
      { kind: 'wraith', x: 430, y: -165, scale: 3, phase: 1.7 },
      { kind: 'spider', x: -450, y: 210, scale: 3, phase: 2.6 },
      { kind: 'skeleton', x: 420, y: 215, scale: 3, phase: 3.4 },
      { kind: 'golem', x: 540, y: 30, scale: 4, phase: 4.1 },
      { kind: 'mage', x: -530, y: 20, scale: 3, phase: 5.2 },
    ];
  }

  private resizeCanvas(): void {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect.width || window.innerWidth));
    this.height = Math.max(240, Math.floor(rect.height || window.innerHeight));
    this.safeTopInset = readSafeAreaInsetsPx().top;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cameraZoom = computeCameraZoom(this.width, this.height);
    this.viewW = this.width / this.cameraZoom;
    this.viewH = this.height / this.cameraZoom;
    this.needsStaticRender = true;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    this.lightmapCanvas.width = Math.max(160, Math.ceil(this.width / 2));
    this.lightmapCanvas.height = Math.max(120, Math.ceil(this.height / 2));

    const vigW = this.lightmapCanvas.width;
    const vigH = this.lightmapCanvas.height;

    const vCanvas = document.createElement('canvas');
    vCanvas.width = vigW;
    vCanvas.height = vigH;
    const vctx = vCanvas.getContext('2d');
    if (vctx) {
      const vg = vctx.createRadialGradient(
        vCanvas.width * 0.5,
        vCanvas.height * 0.5,
        vCanvas.width * 0.32,
        vCanvas.width * 0.5,
        vCanvas.height * 0.5,
        vCanvas.width * 0.78
      );
      vg.addColorStop(0, 'rgba(6, 8, 10, 0)');
      vg.addColorStop(1, 'rgba(4, 5, 7, 0.42)');
      vctx.fillStyle = vg;
      vctx.fillRect(0, 0, vCanvas.width, vCanvas.height);
      this.vignetteCanvas = vCanvas;
    }

    const lCanvas = document.createElement('canvas');
    lCanvas.width = vigW;
    lCanvas.height = vigH;
    const lctx = lCanvas.getContext('2d');
    if (lctx) {
      const lg = lctx.createRadialGradient(
        lCanvas.width * 0.5,
        lCanvas.height * 0.5,
        Math.min(lCanvas.width, lCanvas.height) * 0.24,
        lCanvas.width * 0.5,
        lCanvas.height * 0.5,
        Math.max(lCanvas.width, lCanvas.height) * 0.62
      );
      lg.addColorStop(0, 'rgba(160, 18, 18, 0)');
      lg.addColorStop(0.62, 'rgba(175, 22, 22, 0.18)');
      lg.addColorStop(1, 'rgba(175, 20, 20, 0.72)');
      lctx.fillStyle = lg;
      lctx.fillRect(0, 0, lCanvas.width, lCanvas.height);
      this.lowHpVignetteCanvas = lCanvas;
    }
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: this.camX + (sx - this.width / 2) / this.cameraZoom,
      y: this.camY + (sy - this.height / 2) / this.cameraZoom,
    };
  }

  private clearInputs(): void {
    this.keysHeld.clear();
    this.pointerActive = false;
    this.dashBufferTimer = 0;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprintHeld = false;
    this.isSprinting = false;
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.state !== 'playing') return;
    if (e.pointerType === 'touch') return;
    retroAudio.unlock();
    this.pointerActive = true;
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.pointerActive || e.pointerType === 'touch') return;
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (this.state === 'title') {
      // Title Enter/Space launch is handled by App.tsx so LoadingOverlay runs consistently
      return;
    }

    if (this.state === 'playing') {
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        this.pauseGame();
        return;
      }
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        e.preventDefault();
        if (!e.repeat) {
          this.dashBufferTimer = 0.16;
        }
      }
      this.keysHeld.add(code);
      return;
    }

    if (this.state === 'paused') {
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        this.resumeGame();
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  public setTouchMove(dx: number, dy: number): void {
    this.touchMoveX = dx;
    this.touchMoveY = dy;
  }

  public setTouchSprint(held: boolean): void {
    this.touchSprintHeld = held;
  }

  public triggerDash(): boolean {
    if (this.state !== 'playing') return false;
    retroAudio.unlock();
    this.dashBufferTimer = 0.16;
    return canTriggerDash(this.stamina, this.dashCooldownTimer, this.dashTimer);
  }

  public setHero(heroId: HeroId): void {
    this.heroId = heroId;
  }

  public setMap(mapId: MapId): void {
    if (this.mapId === mapId) return;
    this.mapId = mapId;
    this.buildArenaLayout();
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
  }

  public setDifficulty(difficulty: DifficultyId): void {
    this.difficulty = difficulty;
  }

  public setMetaUpgrades(upgrades: MetaUpgrades, bestScore: number): void {
    this.metaUpgrades = { ...upgrades };
    this.bestScore = bestScore;
  }

  public setScreenShakeEnabled(enabled: boolean): void {
    this.screenShakeEnabled = enabled;
  }

  public getArenaTorches(): Array<{ x: number; y: number }> {
    return this.cachedMinimapTorches;
  }

  private getEffectiveMaxStamina(): number {
    return MAX_STAMINA + this.metaUpgrades.feather * 10;
  }

  public startRun(params?: {
    heroId?: HeroId;
    mapId?: MapId;
    mode?: GameMode;
    difficulty?: DifficultyId;
    metaUpgrades?: MetaUpgrades;
    fromAutostart?: boolean;
    previewBoss?: BossVariant;
  }): void {
    if (params?.heroId) this.heroId = params.heroId;
    if (params?.mapId) this.mapId = params.mapId;
    if (params?.mode) this.mode = params.mode;
    if (params?.difficulty) this.difficulty = params.difficulty;
    if (params?.metaUpgrades) this.metaUpgrades = { ...params.metaUpgrades };
    if (!params?.fromAutostart) {
      retroAudio.unlock();
    }
    this.clearInputs();

    this.campaignStage = 1;
    this.campaignQueue = [
      this.mapId,
      ...CAMPAIGN_STAGE_ORDER.filter((m) => m !== this.mapId),
    ];
    this.stageTransitionTimer = 0;
    this.stageTransitionLabel = '';

    const hero = HEROES[this.heroId];
    this.px = 0;
    this.py = 0;
    this.camX = 0;
    this.camY = 0;
    this.facingX = 1;
    this.facingY = 0;
    this.walkPhase = 0;
    this.idleClock = 0;
    this.playerMoving = false;
    this.attackAnimTimer = 0;
    this.attackWeaponId = null;
    this.attackAngle = 0;
    this.maxHp = computeHeroMaxHp(this.heroId, this.metaUpgrades);
    this.hp = this.maxHp;
    this.invulnTimer = 0.5;
    this.playerFlashTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.dashTimer = 0;
    this.dashCooldownTimer = 0;
    this.dashBufferTimer = 0;
    this.dashGhostTick = 0;
    this.dashGhosts = [];
    this.stamina = this.getEffectiveMaxStamina();
    this.isSprinting = false;
    this.sprintExhausted = false;
    this.touchSprintHeld = false;
    this.sprintStepTimer = 0;
    this.lowHpBeatTimer = 0;
    this.regenAccum = 0;
    this.fangKillCounter = 0;
    this.playerSlowTimer = 0;
    this.playerSlowFactor = 1;

    this.level = 1;
    this.xp = 0;
    this.xpToNext = xpRequiredForLevel(1);
    this.elapsedSeconds = 0;
    this.totalElapsedSeconds = 0;
    this.kills = 0;
    this.score = 0;
    this.goldEarned = 0;
    this.gemCombo = 0;
    this.gemComboTimer = 0;
    this.killStreak = 0;
    this.killStreakTimer = 0;
    this.bladeAngle = 0;
    this.bladeTickTimer = 0;
    this.lampAngle = 0;
    this.lampTickTimer = 0;
    this.pulseBurstRemaining = 0;
    this.pulseBurstTimer = 0;

    this.weapons = [
      {
        id: hero.startingWeapon,
        level: 1,
        evolved: false,
        cooldownTimer: 0.15,
        damageDealt: 0,
      },
    ];
    this.passives = createZeroPassives();

    for (const enemy of this.enemies) {
      enemy.bossSkill?.reset();
    }
    this.enemies = [];
    this.projectiles = [];
    this.mines = [];
    this.flailSwings = [];
    this.pickups = [];
    this.novaRings = [];
    this.bossBar = null;
    this.bossBarEntityId = null;
    this.buildArenaLayout();
    this.spawnTimer = 0.45;
    this.eliteTimer = 30;
    this.relicSpawnTimer = 40;
    this.chestCooldownTimer = 18;
    this.miniBoss1Spawned = false;
    this.miniBoss2Spawned = false;
    this.overlordSpawned = false;
    this.bossSpawned = false;
    this.stageFinalBossSpawned = false;
    this.bossDefeated = false;
    this.campaignBossIndex = 0;
    this.endlessBossCycle = 0;
    this.nextEndlessBossAt = 65;
    this.defeatBeatTimer = 0;
    this.trauma = 0;
    this.hitstopTimer = 0;

    for (const p of this.particles) p.active = false;
    for (const dt of this.damageTexts) dt.active = false;
    for (const arc of this.lightningArcs) arc.active = false;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      this.spawnEnemy('slime', Math.cos(a) * 380, Math.sin(a) * 380, false);
    }

    if (params?.previewBoss) {
      this.spawnEnemy(params.previewBoss, 360, -80, false);
      this.bossSpawned = true;
    }

    this.syncBossBar(0);
    this.setState('playing');
    this.emitHudSnapshot();
    this.emitFrameTelemetry();
    this.canvas.focus();
  }

  public continueCampaignStage(
    chosenOption?: UpgradeOption,
    updatedMetaUpgrades?: MetaUpgrades
  ): void {
    if (this.state !== 'stage_clear') return;
    retroAudio.unlock();
    if (updatedMetaUpgrades) {
      const prevMax = computeHeroMaxHp(this.heroId, this.metaUpgrades);
      this.metaUpgrades = { ...updatedMetaUpgrades };
      const nextMax = computeHeroMaxHp(this.heroId, this.metaUpgrades);
      if (nextMax > prevMax) {
        const diff = nextMax - prevMax;
        this.maxHp += diff;
        this.hp += diff;
      }
    }
    if (chosenOption) {
      this.applyUpgradeOption(chosenOption);
    }
    this.advanceCampaignStage();
    this.clearInputs();
    this.setState('playing');
    this.emitHudSnapshot();
    this.canvas.focus();
  }

  private advanceCampaignStage(): void {
    this.campaignStage += 1;
    const nextMap = this.campaignQueue[(this.campaignStage - 1) % this.campaignQueue.length];
    this.mapId = nextMap;
    this.px = 0;
    this.py = 0;
    this.camX = 0;
    this.camY = 0;
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.4));
    this.invulnTimer = 2.0;

    for (const enemy of this.enemies) {
      enemy.bossSkill?.reset();
    }
    this.enemies = [];
    this.projectiles = [];
    this.mines = [];
    this.flailSwings = [];
    this.pickups = [];
    this.novaRings = [];
    this.bossBar = null;
    this.bossBarEntityId = null;

    this.elapsedSeconds = 0;
    this.miniBoss1Spawned = false;
    this.miniBoss2Spawned = false;
    this.overlordSpawned = false;
    this.bossSpawned = false;
    this.stageFinalBossSpawned = false;
    this.bossDefeated = false;
    this.playerSlowTimer = 0;
    this.playerSlowFactor = 1;
    this.spawnTimer = 0.6;
    this.eliteTimer = 24;
    this.chestCooldownTimer = 15;

    this.buildArenaLayout();
    this.stageTransitionTimer = 3.8;
    this.stageTransitionLabel = `${this.campaignStage}/${this.campaignQueue.length}`;

    retroAudio.playBellRing();
    retroAudio.setMusicScene('combat');
    this.trauma = Math.min(1, this.trauma + 0.45);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.spawnEnemy(
        i % 2 === 0 ? 'skeleton' : 'bat',
        Math.cos(a) * 440,
        Math.sin(a) * 440,
        false
      );
    }
    this.emitHudSnapshot();
    this.emitFrameTelemetry();
  }

  public continueEndless(): void {
    if (this.state !== 'gameover') return;
    retroAudio.unlock();
    this.mode = 'endless';
    this.bossDefeated = false;
    this.playerSlowTimer = 0;
    this.playerSlowFactor = 1;
    // Standard mode already concluded with Hắc Vương Cổ Thành (index 3);
    // continue sequentially with bangHau -> viemMa -> docHau -> loiVuong.
    this.endlessBossCycle = 4;
    this.nextEndlessBossAt = this.elapsedSeconds + 52;
    this.hp = Math.max(Math.round(this.maxHp * 0.5), this.hp);
    this.invulnTimer = 1.2;
    this.clearInputs();
    this.setState('playing');
    this.emitHudSnapshot();
    this.emitFrameTelemetry();
    this.canvas.focus();
  }

  public pauseGame(): void {
    if (this.state !== 'playing') return;
    this.clearInputs();
    this.setState('paused');
  }

  public resumeGame(): void {
    if (this.state !== 'paused') return;
    this.clearInputs();
    this.syncBossBar(0);
    this.setState('playing');
    this.emitFrameTelemetry();
    this.canvas.focus();
  }

  public returnToTitle(): void {
    this.clearInputs();
    for (const enemy of this.enemies) {
      enemy.bossSkill?.reset();
    }
    this.bossBar = null;
    this.bossBarEntityId = null;
    this.buildArenaLayout();
    this.seedTitleShowcase();
    this.setState('title');
  }

  public selectUpgrade(option: UpgradeOption): void {
    if (this.state !== 'levelup') return;
    retroAudio.unlock();
    this.applyUpgradeOption(option);
    this.clearInputs();
    this.syncBossBar(0);
    this.setState('playing');
    this.emitHudSnapshot();
    this.emitFrameTelemetry();
    this.canvas.focus();
  }

  private applyUpgradeOption(option: UpgradeOption): void {
    if (option.kind === 'evolution') {
      const id = option.targetId as WeaponId;
      const existing = this.weapons.find((w) => w.id === id);
      if (existing) {
        existing.evolved = true;
        existing.level = 5;
      }
    } else if (option.kind === 'weapon') {
      const id = option.targetId as WeaponId;
      const existing = this.weapons.find((w) => w.id === id);
      if (existing) {
        existing.level = Math.min(5, existing.level + 1);
      } else {
        this.weapons.push({ id, level: 1, evolved: false, cooldownTimer: 0.05, damageDealt: 0 });
      }
    } else {
      const id = option.targetId as PassiveId;
      if (this.passives[id] < 5) {
        this.passives[id] += 1;
        if (id === 'vitality') {
          this.maxHp += 25;
          this.hp = Math.min(this.maxHp, this.hp + 35);
        }
      } else {
        this.hp = Math.min(this.maxHp, this.hp + 35);
        this.score += 500;
      }
    }
  }

  private setState(next: GameState): void {
    this.state = next;
    this.needsStaticRender = true;
    document.body.dataset.state = next === 'levelup' ? 'playing' : next;
    if (next === 'title') {
      retroAudio.setMusicScene('title');
    } else if (next === 'playing') {
      const hasBoss = this.enemies.some((e) => isBossKind(e.kind) && e.koTimer === 0);
      retroAudio.setMusicScene(hasBoss ? 'boss' : 'combat');
    } else {
      retroAudio.setMusicScene('silent');
    }
    this.callbacks.onStateChange(next);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    for (const enemy of this.enemies) {
      enemy.bossSkill?.reset();
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('orientationchange', this.onResizeBound);
    window.removeEventListener('ashvigil-safe-area', this.onResizeBound);
    window.visualViewport?.removeEventListener('resize', this.onResizeBound);
    if (this.canvas.parentElement === this.container) {
      this.container.removeChild(this.canvas);
    }
  }

  private loop = (nowMs: number): void => {
    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (this.state === 'title') {
      if (this.needsStaticRender) {
        this.updateTitleTour(dt);
        this.renderTitleBackdrop();
        this.needsStaticRender = false;
      }
    } else if (this.state === 'playing') {
      this.update(dt);
      this.render();
    } else if (this.needsStaticRender) {
      this.render();
      this.needsStaticRender = false;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 2.1);
    this.updateParticles(dt);
    this.updateDamageTexts(dt);
    this.updateLightningArcs(dt);
    this.updateNovaRings(dt);
    this.updateDashGhosts(dt);
    this.updateAmbientEffects(dt);

    if (this.state === 'title') {
      this.updateTitleTour(dt);
      return;
    }

    if (this.state !== 'playing') {
      return;
    }

    if (this.defeatBeatTimer > 0) {
      this.defeatBeatTimer -= dt;
      if (this.defeatBeatTimer <= 0) {
        this.finishRun('defeat', 'overwhelmed');
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.elapsedSeconds += dt;
    this.totalElapsedSeconds += dt;
    this.stageTransitionTimer = Math.max(0, this.stageTransitionTimer - dt);
    if (this.stageTransitionTimer <= 0) {
      this.stageTransitionLabel = '';
    }
    this.chestCooldownTimer = Math.max(0, this.chestCooldownTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.playerFlashTimer = Math.max(0, this.playerFlashTimer - dt);
    if (this.playerSlowTimer > 0) {
      this.playerSlowTimer = Math.max(0, this.playerSlowTimer - dt);
      if (this.playerSlowTimer <= 0) {
        this.playerSlowFactor = 1;
      }
    }
    this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);
    this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
    this.gemComboTimer = Math.max(0, this.gemComboTimer - dt);
    if (this.gemComboTimer <= 0) this.gemCombo = 0;
    this.killStreakTimer = Math.max(0, this.killStreakTimer - dt);
    if (this.killStreakTimer <= 0) this.killStreak = 0;

    if (this.passives.regen > 0 && this.hp > 0 && this.hp < this.maxHp) {
      this.regenAccum += dt * this.passives.regen * 1.2;
      if (this.regenAccum >= 1) {
        const heal = Math.floor(this.regenAccum);
        this.regenAccum -= heal;
        this.hp = Math.min(this.maxHp, this.hp + heal);
      }
    }

    const damp = 1 - Math.exp(-14 * dt);
    this.squashX += (1 - this.squashX) * damp;
    this.squashY += (1 - this.squashY) * damp;

    this.updatePlayerMovement(dt);
    if (MAP_CONFIGS[this.mapId].hasTraps || MAP_CONFIGS[this.mapId].hasVents) {
      this.updateTrapsAndVents(dt);
    }
    this.updateLandmarks(dt);
    this.updateSpawning(dt);
    this.rebuildSpatialGrid();
    this.updateWeapons(dt);
    this.updateProjectiles(dt);
    this.updateMines(dt);
    this.updateFlailSwings(dt);
    this.updateEnemies(dt);
    this.syncBossBar(dt);
    this.updatePickups(dt);

    const hasBoss = this.enemies.some((e) => isBossKind(e.kind) && e.koTimer === 0);
    const waveNum = computeWaveNumber(this.elapsedSeconds);
    const hpRatio = this.hp / Math.max(1, this.maxHp);
    if (hasBoss) {
      retroAudio.setMusicScene('boss');
    } else if (waveNum >= 4 || this.enemies.length >= 36 || hpRatio <= 0.35) {
      retroAudio.setMusicScene('intense');
    } else {
      retroAudio.setMusicScene('combat');
    }

    if (this.hp > 0 && hpRatio <= 0.32) {
      this.lowHpBeatTimer -= dt;
      if (this.lowHpBeatTimer <= 0) {
        this.lowHpBeatTimer = 0.78;
        retroAudio.playLowHpBeat();
      }
    } else {
      this.lowHpBeatTimer = 0;
    }

    const camDamp = 1 - Math.exp(-9 * dt);
    this.camX += (this.px - this.camX) * camDamp;
    this.camY += (this.py - this.camY) * camDamp;

    const outcome = checkRunOutcome({
      hp: this.hp,
      elapsedSeconds: this.elapsedSeconds,
      bossDefeated: this.bossDefeated,
      mode: this.mode,
      campaignStage: this.campaignStage,
      campaignMaxStages: this.campaignQueue.length,
    });
    if (outcome === 'next_stage') {
      if (this.callbacks.onStageClear) {
        const diffCfg = DIFFICULTY_CONFIGS[this.difficulty] ?? DIFFICULTY_CONFIGS.medium;
        const nextMapId = this.campaignQueue[this.campaignStage % this.campaignQueue.length];
        const stageGoldBonus = Math.round(
          (45 + this.campaignStage * 22) * diffCfg.goldMult * (1 + this.metaUpgrades.greed * 0.15)
        );
        const draftOptions = generateUpgradeDraft(this.weapons, this.passives);
        this.clearInputs();
        retroAudio.playVictory();
        this.setState('stage_clear');
        this.emitHudSnapshot();
        this.callbacks.onStageClear({
          clearedStage: this.campaignStage,
          maxStages: this.campaignQueue.length,
          clearedMapId: this.mapId,
          nextMapId,
          elapsedSeconds: Math.round(this.elapsedSeconds),
          kills: this.kills,
          score: Math.round(this.score),
          stageGoldBonus,
          totalGold: stageGoldBonus,
          difficulty: this.difficulty,
          draftOptions,
        });
      } else {
        this.advanceCampaignStage();
      }
      return;
    }
    if (outcome === 'victory') {
      this.finishRun(
        'victory',
        this.mode === 'campaign'
          ? 'campaign_cleared'
          : this.bossDefeated
            ? 'boss_vanquished'
            : 'survived_swarm'
      );
      return;
    }

    this.emitFrameTelemetry();
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private updateDashGhosts(dt: number): void {
    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].alpha -= dt * 3.1;
      if (this.dashGhosts[i].alpha <= 0) {
        this.dashGhosts.splice(i, 1);
      }
    }
  }

  private updateAmbientEffects(dt: number): void {
    const cfg = MAP_CONFIGS[this.mapId];
    if (this.mapId === 'courtyard') {
      for (const leaf of this.leaves) {
        leaf.x += leaf.vx * dt;
        leaf.y += leaf.vy * dt + Math.sin(leaf.rot) * 8 * dt;
        leaf.rot += leaf.vRot * dt;
        if (leaf.x > ARENA_HALF_W) leaf.x = -ARENA_HALF_W;
        if (leaf.y > ARENA_HALF_H) leaf.y = -ARENA_HALF_H;
      }
    } else if (cfg.hasEmbers && Math.random() < dt * 18) {
      this.spawnParticle(
        this.camX + (Math.random() - 0.5) * this.viewW,
        this.camY + this.viewH * 0.5 + 10,
        (Math.random() - 0.5) * 22,
        -38 - Math.random() * 48,
        2,
        1.4,
        this.mapId === 'caverns' ? '#9ae0d8' : '#ff8a3a'
      );
    } else if (cfg.hasSnow && Math.random() < dt * 28) {
      this.spawnParticle(
        this.camX + (Math.random() - 0.5) * (this.viewW + 120),
        this.camY - this.viewH * 0.52,
        52 + Math.random() * 34,
        84 + Math.random() * 42,
        2,
        1.6,
        '#dbeaf5'
      );
    }
  }

  private updateTitleTour(dt: number): void {
    this.titleClock += dt;
    this.px = 0;
    this.py = 0;
    this.camX = 0;
    this.camY = 0;
  }

  private updateLandmarks(dt: number): void {
    const bellAoE = 1 + this.passives.horn * 0.1 + this.metaUpgrades.bell * 0.1;
    for (const lm of this.landmarks) {
      lm.phase += dt * 3;
      lm.activeFlash = Math.max(0, lm.activeFlash - dt * 2.5);
      if (lm.kind === 'bell') {
        lm.timer -= dt;
        const playerNear = circlesOverlap(this.px, this.py, 22, lm.x, lm.y, lm.radius + 12);
        if (lm.timer <= 0 || (playerNear && lm.timer < 6.0)) {
          lm.timer = 8.5;
          lm.activeFlash = 1;
          const r = 210 * bellAoE;
          this.novaRings.push({
            x: lm.x,
            y: lm.y,
            radius: 18,
            maxRadius: r,
            life: 0.42,
            maxLife: 0.42,
            color: '#ffcb57',
            dualRing: false,
          });
          if (Math.hypot(lm.x - this.px, lm.y - this.py) < 920) {
            retroAudio.playBellRing();
          }
          this.forEachEnemyNear(lm.x, lm.y, r + 15, (enemy) => {
            if (this.enemyHitsCircle(enemy, lm.x, lm.y, r)) {
              this.damageEnemy(enemy, 34, lm.x, lm.y, 240);
            }
          });
        }
      } else if (lm.kind === 'forge') {
        lm.timer = (lm.timer + dt) % 4.2;
        if (lm.timer > 2.8) {
          if (Math.random() < dt * 16) {
            this.spawnParticle(
              lm.x + (Math.random() - 0.5) * 44,
              lm.y + (Math.random() - 0.5) * 44,
              (Math.random() - 0.5) * 30,
              -45 - Math.random() * 40,
              3,
              0.42,
              '#ff8833'
            );
          }
          this.forEachEnemyNear(lm.x, lm.y, 88, (enemy) => {
            if (this.enemyHitsCircle(enemy, lm.x, lm.y, 74)) {
              enemy.burnTimer = Math.max(enemy.burnTimer, 1.5);
              if (Math.random() < dt * 6) {
                this.damageEnemy(enemy, 14, lm.x, lm.y, 40);
              }
            }
          });
        }
      } else if (lm.kind === 'crystal') {
        lm.timer = Math.max(0, lm.timer - dt);
      }
    }
  }

  private updateTrapsAndVents(dt: number): void {
    const isFoundry = MAP_CONFIGS[this.mapId].hasVents;
    for (const trap of this.traps) {
      trap.timer -= dt;
      if (trap.phase === 'idle' && trap.timer <= 0) {
        trap.phase = 'telegraph';
        trap.timer = 0.72;
        trap.hitThisEruption = false;
      } else if (trap.phase === 'telegraph' && trap.timer <= 0) {
        trap.phase = 'erupt';
        trap.timer = 0.8;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          this.spawnParticle(
            trap.x + Math.cos(a) * 12,
            trap.y + Math.sin(a) * 12,
            Math.cos(a) * 65,
            Math.sin(a) * 65,
            3,
            0.3,
            isFoundry ? '#ffb070' : '#e8602a'
          );
        }
      } else if (trap.phase === 'erupt') {
        if (
          this.state === 'playing' &&
          !trap.hitThisEruption &&
          this.invulnTimer <= 0 &&
          circlesOverlap(this.px, this.py, 12, trap.x, trap.y, trap.radius - 4)
        ) {
          trap.hitThisEruption = true;
          this.damagePlayer(isFoundry ? 16 : 14);
        }
        if (this.state === 'playing' && trap.timer > 0.7) {
          this.forEachEnemyNear(trap.x, trap.y, trap.radius + 24, (enemy) => {
            if (!isBossKind(enemy.kind) && circlesOverlap(enemy.x, enemy.y, enemy.radius, trap.x, trap.y, trap.radius)) {
              this.damageEnemy(enemy, 22, trap.x, trap.y, 120);
            }
          });
        }
        if (trap.timer <= 0) {
          trap.phase = 'idle';
          trap.timer = 2.5 + Math.random() * 1.8;
        }
      }
    }
  }

  private updatePlayerMovement(dt: number): void {
    let ix = this.touchMoveX;
    let iy = this.touchMoveY;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) ix -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) ix += 1;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) iy -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) iy += 1;

    if (Math.hypot(ix, iy) < 0.05 && this.pointerActive) {
      const worldPt = this.screenToWorld(this.pointerClientX, this.pointerClientY);
      const dx = worldPt.x - this.px;
      const dy = worldPt.y - this.py;
      const len = Math.hypot(dx, dy);
      if (len > 14) {
        ix = dx / len;
        iy = dy / len;
      }
    }

    const inputLen = Math.hypot(ix, iy);
    if (inputLen > 0.05) {
      ix /= inputLen;
      iy /= inputLen;
      this.facingX = ix;
      this.facingY = iy;
    } else {
      ix = 0;
      iy = 0;
    }

    const maxStamina = this.getEffectiveMaxStamina();
    const regenRate = STAMINA_REGEN_PER_SEC * (1 + this.metaUpgrades.feather * 0.08);
    const sprintHeld =
      this.touchSprintHeld ||
      this.keysHeld.has('Space') ||
      this.keysHeld.has('ShiftLeft') ||
      this.keysHeld.has('ShiftRight');

    if (
      this.dashBufferTimer > 0 &&
      canTriggerDash(this.stamina, this.dashCooldownTimer, this.dashTimer)
    ) {
      this.dashBufferTimer = 0;
      this.dashTimer = DASH_DURATION;
      this.dashCooldownTimer = DASH_COOLDOWN;
      this.stamina = Math.max(0, this.stamina - DASH_STAMINA_COST);
      this.invulnTimer = Math.max(this.invulnTimer, DASH_DURATION + 0.08);
      this.dashDirX = inputLen > 0.05 ? ix : this.facingX;
      this.dashDirY = inputLen > 0.05 ? iy : this.facingY;
      this.squashX = 1.28;
      this.squashY = 0.74;
      this.dashGhostTick = 0;
      retroAudio.playDash();
      for (let i = 0; i < 9; i++) {
        this.spawnParticle(
          this.px,
          this.py + 8,
          -this.dashDirX * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
          -this.dashDirY * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
          4,
          0.26,
          '#ffcb57'
        );
      }
    }

    let moveX = 0;
    let moveY = 0;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.isSprinting = false;
      moveX = this.dashDirX * DASH_SPEED * dt;
      moveY = this.dashDirY * DASH_SPEED * dt;
      this.dashGhostTick -= dt;
      if (this.dashGhostTick <= 0) {
        this.dashGhostTick = 0.025;
        this.dashGhosts.push({
          x: this.px,
          y: this.py,
          dir: this.facingX >= 0 ? 1 : -1,
          frame: Math.floor(this.walkPhase) % 2,
          alpha: 0.62,
        });
      }
    } else if (inputLen > 0.05) {
      const canSprint = sprintHeld && !this.sprintExhausted && this.stamina > 1.5;
      this.isSprinting = canSprint;
      const baseSpeed = computeMoveSpeed(this.heroId, this.passives, this.metaUpgrades.stride);
      const slowMult = this.playerSlowTimer > 0 ? this.playerSlowFactor : 1;
      const speed = (canSprint ? baseSpeed * SPRINT_SPEED_MULT : baseSpeed) * slowMult;
      moveX = ix * speed * dt;
      moveY = iy * speed * dt;
      if (canSprint) {
        this.stamina = Math.max(0, this.stamina - SPRINT_DRAIN_PER_SEC * dt);
        this.sprintStepTimer -= dt;
        if (this.sprintStepTimer <= 0) {
          this.sprintStepTimer = 0.2;
          retroAudio.playSprintStep();
          this.spawnParticle(
            this.px - ix * 8 + (Math.random() - 0.5) * 10,
            this.py + 14,
            -ix * 35,
            -iy * 35 - 12,
            3,
            0.22,
            '#ffcb57'
          );
        }
      } else {
        this.stamina = Math.min(maxStamina, this.stamina + regenRate * dt);
      }
    } else {
      this.isSprinting = false;
      this.stamina = Math.min(maxStamina, this.stamina + regenRate * dt);
    }

    // Lock sprint once stamina hits exhaustion until it recovers >50% of maxStamina
    this.sprintExhausted = updateSprintExhausted(
      (this.stamina / Math.max(1, maxStamina)) * MAX_STAMINA,
      this.sprintExhausted
    );

    const distMoved = Math.hypot(moveX, moveY);
    this.playerMoving = distMoved > 0.05;
    this.idleClock += dt;
    if (this.attackAnimTimer > 0) {
      this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    }
    if (distMoved > 0.01) {
      this.walkPhase += distMoved * (this.isSprinting ? 0.1 : 0.085);
    }

    if (this.dashTimer > 0) {
      const nowPerf = performance.now();
      if (nowPerf - this.lastEvadeChimeAt > 240) {
        let nearEnemy: EnemyEntity | null = null;
        this.forEachEnemyNear(this.px, this.py, 92, (e) => {
          if (!nearEnemy && this.enemyHitsCircle(e, this.px, this.py, 62)) {
            nearEnemy = e;
          }
        });
        if (nearEnemy) {
          this.lastEvadeChimeAt = nowPerf;
          retroAudio.playDashEvade(this.getAudioPan((nearEnemy as EnemyEntity).x));
        }
      }
    }

    this.px = Math.max(-ARENA_HALF_W + 32, Math.min(ARENA_HALF_W - 32, this.px + moveX));
    this.py = Math.max(-ARENA_HALF_H + 56, Math.min(ARENA_HALF_H - 32, this.py + moveY));

    for (const pillar of this.pillars) {
      const dx = this.px - pillar.x;
      const dy = this.py - pillar.y;
      const minD = pillar.radius + 13;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < minD) {
        this.px = pillar.x + (dx / d) * minD;
        this.py = pillar.y + (dy / d) * minD;
      }
    }
  }

  private getAudioPan(worldX: number): number {
    return Math.max(-0.85, Math.min(0.85, (worldX - this.camX) / Math.max(320, this.viewW * 0.55)));
  }

  private triggerWeaponAnim(weaponId: WeaponId, angle: number, duration = 0.24): void {
    this.attackWeaponId = weaponId;
    this.attackAngle = angle;
    this.attackAnimDuration = duration;
    this.attackAnimTimer = duration;
    if (!this.playerMoving && (weaponId === 'pulse' || weaponId === 'cleaver' || weaponId === 'lance' || weaponId === 'flail')) {
      const cos = Math.cos(angle);
      if (Math.abs(cos) > 0.15) {
        this.facingX = cos >= 0 ? 1 : -1;
      }
    }
  }

  private updateSpawning(dt: number): void {
    const diff = computeWaveDifficulty(this.elapsedSeconds, this.mapId, this.campaignStage, this.difficulty);
    const swarmSpeedBoost = 1 + this.metaUpgrades.skull * 0.1;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < diff.maxEnemies) {
      this.spawnTimer = Math.max(0.14, (diff.spawnInterval * 0.72) / swarmSpeedBoost);
      const batch =
        this.elapsedSeconds > 160 ? 4 : this.elapsedSeconds > 60 ? 3 : this.elapsedSeconds > 10 ? 2 : 1;
      for (let i = 0; i < batch; i++) {
        if (this.enemies.length >= diff.maxEnemies) break;
        const kind = this.pickEnemyKind(diff.weights);
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.max(this.viewW, this.viewH) * 0.52 + 80;
        const sx = Math.max(-ARENA_HALF_W + 36, Math.min(ARENA_HALF_W - 36, this.px + Math.cos(angle) * dist));
        const sy = Math.max(-ARENA_HALF_H + 64, Math.min(ARENA_HALF_H - 36, this.py + Math.sin(angle) * dist));
        this.spawnEnemy(kind, sx, sy, Math.random() < 0.08 && this.elapsedSeconds > 24);
      }
    }

    this.eliteTimer -= dt;
    if (this.eliteTimer <= 0) {
      this.eliteTimer = 28;
      const angle = Math.random() * Math.PI * 2;
      const dist = 480;
      const r = Math.random();
      const eliteKind: RegularEnemyKind = r < 0.35 ? 'shieldman' : r < 0.65 ? 'skeleton' : 'golem';
      this.spawnEnemy(
        eliteKind,
        Math.max(-ARENA_HALF_W + 44, Math.min(ARENA_HALF_W - 44, this.px + Math.cos(angle) * dist)),
        Math.max(-ARENA_HALF_H + 68, Math.min(ARENA_HALF_H - 44, this.py + Math.sin(angle) * dist)),
        true
      );
    }

    // Rare field supply drop (magnet or heart only — chests drop exclusively from bosses & rare elites)
    this.relicSpawnTimer -= dt;
    if (this.relicSpawnTimer <= 0) {
      this.relicSpawnTimer = 42;
      const angle = Math.random() * Math.PI * 2;
      const dist = 420 + Math.random() * 240;
      const rx = Math.max(-ARENA_HALF_W + 64, Math.min(ARENA_HALF_W - 64, this.px + Math.cos(angle) * dist));
      const ry = Math.max(-ARENA_HALF_H + 84, Math.min(ARENA_HALF_H - 64, this.py + Math.sin(angle) * dist));
      const isHeart = Math.random() < 0.45;
      this.pickups.push({
        kind: isHeart ? 'heart' : 'magnet',
        x: rx,
        y: ry,
        value: isHeart ? 28 : 1,
        magnetized: false,
        bobSeed: Math.random() * 6,
      });
    }

    const activeBoss = this.enemies.some((e) => isBossKind(e.kind) && e.koTimer === 0);
    if (!activeBoss) {
      let bossToSpawn: BossVariant | null = null;
      if (this.mode === 'standard') {
        if (!this.miniBoss1Spawned && this.elapsedSeconds >= MINI_BOSS_1_SECONDS) {
          this.miniBoss1Spawned = true;
          bossToSpawn = 'treantBoss';
        } else if (!this.miniBoss2Spawned && this.elapsedSeconds >= MINI_BOSS_2_SECONDS) {
          this.miniBoss2Spawned = true;
          bossToSpawn = 'crimsonBoss';
        } else if (!this.overlordSpawned && this.elapsedSeconds >= OVERLORD_SPAWN_SECONDS) {
          this.overlordSpawned = true;
          bossToSpawn = 'overlord';
        } else if (!this.bossSpawned && this.elapsedSeconds >= BOSS_SPAWN_SECONDS) {
          this.bossSpawned = true;
          this.stageFinalBossSpawned = true;
          bossToSpawn = 'boss';
        }
      } else if (this.mode === 'campaign') {
        if (!this.miniBoss1Spawned && this.elapsedSeconds >= MINI_BOSS_1_SECONDS) {
          this.miniBoss1Spawned = true;
          bossToSpawn = getCampaignBossForSequence(this.campaignBossIndex++);
        } else if (!this.miniBoss2Spawned && this.elapsedSeconds >= MINI_BOSS_2_SECONDS) {
          this.miniBoss2Spawned = true;
          bossToSpawn = getCampaignBossForSequence(this.campaignBossIndex++);
        } else if (!this.overlordSpawned && this.elapsedSeconds >= OVERLORD_SPAWN_SECONDS) {
          this.overlordSpawned = true;
          bossToSpawn = getCampaignBossForSequence(this.campaignBossIndex++);
        } else if (!this.bossSpawned && this.elapsedSeconds >= BOSS_SPAWN_SECONDS) {
          this.bossSpawned = true;
          this.stageFinalBossSpawned = true;
          bossToSpawn = getCampaignBossForSequence(this.campaignBossIndex++);
        }
      } else if (this.elapsedSeconds >= this.nextEndlessBossAt) {
        bossToSpawn = getEndlessBossForCycle(this.endlessBossCycle++);
        this.nextEndlessBossAt = this.elapsedSeconds + 68;
      }

      if (bossToSpawn) {
        const angle = Math.random() * Math.PI * 2;
        this.spawnEnemy(
          bossToSpawn,
          Math.max(-ARENA_HALF_W + 70, Math.min(ARENA_HALF_W - 70, this.px + Math.cos(angle) * 440)),
          Math.max(-ARENA_HALF_H + 80, Math.min(ARENA_HALF_H - 70, this.py + Math.sin(angle) * 440)),
          true
        );
        retroAudio.playBossSiren();
        retroAudio.setMusicScene('boss');
        this.trauma = Math.min(1, this.trauma + 0.55);
      }
    }
  }

  private pickEnemyKind(weights: Record<RegularEnemyKind, number>): RegularEnemyKind {
    const entries = Object.entries(weights) as Array<[RegularEnemyKind, number]>;
    let total = 0;
    for (let i = 0; i < entries.length; i++) total += entries[i][1];
    let roll = Math.random() * total;
    for (let i = 0; i < entries.length; i++) {
      if (roll < entries[i][1]) return entries[i][0];
      roll -= entries[i][1];
    }
    return 'slime';
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number, isElite: boolean): void {
    const diff = computeWaveDifficulty(this.elapsedSeconds, this.mapId, this.campaignStage, this.difficulty);
    const diffCfg = DIFFICULTY_CONFIGS[this.difficulty] ?? DIFFICULTY_CONFIGS.medium;
    let baseHp = 30;
    let radius = 14;
    let speed = 88;
    let damage = 10;
    let xpValue = 4;

    if (kind === 'bat') {
      baseHp = 24;
      radius = 12;
      speed = 136;
      damage = 10;
      xpValue = 5;
    } else if (kind === 'spider') {
      baseHp = 32;
      radius = 13;
      speed = 128;
      damage = 12;
      xpValue = 6;
    } else if (kind === 'skeleton') {
      baseHp = 78;
      radius = 16;
      speed = 82;
      damage = 13;
      xpValue = 9;
    } else if (kind === 'wraith') {
      baseHp = 64;
      radius = 15;
      speed = 94;
      damage = 14;
      xpValue = 10;
    } else if (kind === 'wasp') {
      baseHp = 38;
      radius = 14;
      speed = 116;
      damage = 12;
      xpValue = 6;
    } else if (kind === 'bomber') {
      baseHp = 36;
      radius = 14;
      speed = 130;
      damage = 12;
      xpValue = 7;
    } else if (kind === 'shieldman') {
      baseHp = 145;
      radius = 20;
      speed = 58;
      damage = 15;
      xpValue = 12;
    } else if (kind === 'leech') {
      baseHp = 60;
      radius = 15;
      speed = 82;
      damage = 12;
      xpValue = 9;
    } else if (kind === 'mender') {
      baseHp = 78;
      radius = 16;
      speed = 66;
      damage = 10;
      xpValue = 11;
    } else if (kind === 'cultist') {
      baseHp = 50;
      radius = 15;
      speed = 78;
      damage = 12;
      xpValue = 9;
    } else if (kind === 'golem') {
      baseHp = isElite ? 260 : 150;
      radius = isElite ? 24 : 20;
      speed = 58;
      damage = 16;
      xpValue = isElite ? 34 : 16;
    } else if (kind === 'treantBoss') {
      baseHp = 3200;
      radius = 30;
      speed = 72;
      damage = 22;
      xpValue = 90;
    } else if (kind === 'crimsonBoss') {
      baseHp = 4800;
      radius = 32;
      speed = 92;
      damage = 25;
      xpValue = 120;
    } else if (kind === 'overlord') {
      baseHp = 7200;
      radius = 35;
      speed = 78;
      damage = 28;
      xpValue = 160;
    } else if (kind === 'boss') {
      baseHp = 9500;
      radius = 36;
      speed = 84;
      damage = 30;
      xpValue = 200;
    } else if (kind === 'bangHau') {
      baseHp = 9200;
      radius = 34;
      speed = 82;
      damage = 28;
      xpValue = 210;
    } else if (kind === 'viemMa') {
      baseHp = 10500;
      radius = 38;
      speed = 78;
      damage = 32;
      xpValue = 220;
    } else if (kind === 'docHau') {
      baseHp = 9600;
      radius = 36;
      speed = 88;
      damage = 29;
      xpValue = 215;
    } else if (kind === 'loiVuong') {
      baseHp = 10200;
      radius = 36;
      speed = 90;
      damage = 31;
      xpValue = 230;
    }

    const bossUnit = isBossKind(kind);
    if (isElite && !bossUnit && kind !== 'golem') {
      baseHp = Math.round(baseHp * 2.4);
      xpValue *= 3;
    }

    const campaignBossMult =
      bossUnit && this.mode === 'campaign' ? getCampaignBossHpMult(this.campaignStage) : 1;
    const endlessBossHpScale =
      bossUnit && this.mode === 'endless'
        ? 1 +
          Math.max(0, this.totalElapsedSeconds - RUN_TARGET_SECONDS) / 220 +
          Math.max(0, this.endlessBossCycle - 1) * 0.16
        : 1;
    const bossDmgTimeScale =
      bossUnit && this.mode !== 'standard'
        ? 1 +
          Math.max(0, this.totalElapsedSeconds - 150) / 360 +
          Math.max(0, this.campaignStage - 1) * 0.2
        : 1;
    const scaledHp = Math.round(
      baseHp * diff.hpMultiplier * campaignBossMult * endlessBossHpScale
    );
    const scaledDamage = Math.max(
      2,
      Math.round(damage * diffCfg.enemyDamageMult * bossDmgTimeScale)
    );
    const skillDamageMult = bossUnit ? diffCfg.enemyDamageMult * bossDmgTimeScale : 1;
    const bossKey = bossUnit ? toBossKey(kind) : null;
    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      isElite: isElite && !bossUnit,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: scaledHp,
      maxHp: scaledHp,
      shield: 0,
      maxShield: 0,
      speed: speed * diff.speedMultiplier,
      damage: scaledDamage,
      hitFlashTimer: 0,
      frostTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0.45,
      koTimer: 0,
      knockVx: 0,
      knockVy: 0,
      aiState: 'seek',
      aiTimer:
        kind === 'wasp'
          ? 2.0 + Math.random() * 1.4
          : kind === 'cultist' || kind === 'leech' || kind === 'mender'
            ? 1.7 + Math.random()
            : 2.2,
      aimX: 0,
      aimY: 0,
      stridePhase: Math.random() * 6,
      xpValue,
      bossSprite: bossKey ? createBossSprite(bossKey) : undefined,
      bossSkill: bossKey ? createBossSkill(bossKey) : undefined,
      bossAttack: 0,
      skillDamageMult,
    });
  }

  private enemyHitsCircle(enemy: EnemyEntity, x: number, y: number, r: number): boolean {
    if (isBossKind(enemy.kind)) {
      return hitsBoss(toBossKey(enemy.kind), enemy, x, y, r);
    }
    return circlesOverlap(x, y, r, enemy.x, enemy.y, enemy.radius);
  }

  private rebuildSpatialGrid(): void {
    this.spatialGrid.clear();
    this.spatialBucketCursor = 0;
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      const cx = (Math.floor(e.x / 72) + 1024) | 0;
      const cy = (Math.floor(e.y / 72) + 1024) | 0;
      const key = cx * 2048 + cy;
      let bucket = this.spatialGrid.get(key);
      if (!bucket) {
        if (this.spatialBucketCursor < this.spatialBuckets.length) {
          bucket = this.spatialBuckets[this.spatialBucketCursor++];
          bucket.length = 0;
        } else {
          bucket = [];
          this.spatialBuckets.push(bucket);
          this.spatialBucketCursor++;
        }
        this.spatialGrid.set(key, bucket);
      }
      bucket.push(e);
    }
  }

  private forEachEnemyNear(x: number, y: number, radius: number, cb: (enemy: EnemyEntity) => void): void {
    const searchRadius = radius + 48;
    const minCx = (Math.floor((x - searchRadius) / 72) + 1024) | 0;
    const maxCx = (Math.floor((x + searchRadius) / 72) + 1024) | 0;
    const minCy = (Math.floor((y - searchRadius) / 72) + 1024) | 0;
    const maxCy = (Math.floor((y + searchRadius) / 72) + 1024) | 0;
    for (let cx = minCx; cx <= maxCx; cx++) {
      const rowOffset = cx * 2048;
      for (let cy = minCy; cy <= maxCy; cy++) {
        const bucket = this.spatialGrid.get(rowOffset + cy);
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k++) {
          const e = bucket[k];
          if (e.koTimer === 0) cb(e);
        }
      }
    }
  }

  private firePulseVolley(weapon: WeaponState, stats: ReturnType<typeof computeWeaponStats>): boolean {
    const nearest = this.findNearestEnemy(this.px, this.py, stats.range);
    if (!nearest) return false;
    const baseAngle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
    this.triggerWeaponAnim('pulse', baseAngle, 0.2);
    const spread = weapon.evolved ? 0.1 : 0.13;
    const speed = weapon.evolved ? 660 : 560;
    for (let i = 0; i < stats.count; i++) {
      const offset = (i - (stats.count - 1) / 2) * spread + (Math.random() - 0.5) * 0.03;
      const a = baseAngle + offset;
      this.projectiles.push({
        fromPlayer: true,
        sourceWeaponId: 'pulse',
        evolved: weapon.evolved,
        kind: 'pulse',
        x: this.px + Math.cos(a) * 14,
        y: this.py + Math.sin(a) * 14,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: weapon.evolved ? 7 : 5,
        damage: stats.damage,
        pierce: stats.pierce,
        life: 1.08,
        targetEnemyId: -1,
        color: weapon.evolved ? '#f2cf7e' : WEAPON_COLORS.pulse,
        hitIds: new Set(),
      });
    }
    retroAudio.playShot('pulse');
    return true;
  }

  private getWeaponStats(w: WeaponState) {
    return computeWeaponStats(
      w.id,
      w.level,
      this.passives,
      w.evolved,
      this.metaUpgrades.edge,
      HEROES[this.heroId].damageMult,
      this.metaUpgrades.crown,
      this.metaUpgrades.hourglass
    );
  }

  private updateWeapons(dt: number): void {
    const aoeMult = 1 + this.passives.horn * 0.12 + this.metaUpgrades.bell * 0.1;
    const pulseWeapon = this.weapons.find((w) => w.id === 'pulse');
    if (pulseWeapon && this.pulseBurstRemaining > 0) {
      this.pulseBurstTimer -= dt;
      if (this.pulseBurstTimer <= 0) {
        this.firePulseVolley(pulseWeapon, this.getWeaponStats(pulseWeapon));
        this.pulseBurstRemaining -= 1;
        this.pulseBurstTimer = 0.085;
      }
    }

    const blades = this.weapons.find((w) => w.id === 'blades');
    if (blades) {
      const stats = this.getWeaponStats(blades);
      this.bladeAngle += dt * ((blades.evolved ? 5.1 : 3.4) + blades.level * 0.35);
      this.bladeTickTimer -= dt;
      if (this.bladeTickTimer <= 0) {
        this.bladeTickTimer = stats.cooldown;
        for (let i = 0; i < stats.count; i++) {
          const a = this.bladeAngle + (i / stats.count) * Math.PI * 2;
          const bx = this.px + Math.cos(a) * stats.range;
          const by = this.py + Math.sin(a) * stats.range;
          this.forEachEnemyNear(bx, by, (blades.evolved ? 24 : 18) + 34, (enemy) => {
            if (this.enemyHitsCircle(enemy, bx, by, blades.evolved ? 22 : 16)) {
              this.damageEnemy(enemy, stats.damage, bx, by, 160 * aoeMult, 'blades');
            }
          });
        }
      }
    }

    const lamp = this.weapons.find((w) => w.id === 'lamp');
    if (lamp) {
      const stats = this.getWeaponStats(lamp);
      this.lampAngle += dt * (lamp.evolved ? 2.8 : 2.1);
      this.lampTickTimer -= dt;
      if (this.lampTickTimer <= 0) {
        this.lampTickTimer = stats.cooldown;
        for (let i = 0; i < stats.count; i++) {
          const a = this.lampAngle + (i / stats.count) * Math.PI * 2;
          const lx = this.px + Math.cos(a) * 68;
          const ly = this.py + Math.sin(a) * 68;
          const burnRad = stats.range * aoeMult;
          this.forEachEnemyNear(lx, ly, burnRad + 24, (enemy) => {
            if (this.enemyHitsCircle(enemy, lx, ly, burnRad)) {
              enemy.burnTimer = Math.max(enemy.burnTimer, lamp.evolved ? 2.6 : 1.4);
              this.damageEnemy(enemy, stats.damage, lx, ly, 45, 'lamp');
            }
          });
        }
      }
    }

    for (const weapon of this.weapons) {
      if (weapon.id === 'blades' || weapon.id === 'lamp') continue;
      weapon.cooldownTimer -= dt;
      if (weapon.cooldownTimer > 0) continue;

      const stats = this.getWeaponStats(weapon);
      if (weapon.id === 'pulse') {
        if (!this.firePulseVolley(weapon, stats)) continue;
        weapon.cooldownTimer = stats.cooldown;
        const burstCount = stats.burstCount ?? 1;
        if (burstCount > 1) {
          this.pulseBurstRemaining = burstCount - 1;
          this.pulseBurstTimer = 0.085;
        }
      } else if (weapon.id === 'arc') {
        const target = this.findNearestEnemy(this.px, this.py, stats.range);
        if (!target) continue;
        weapon.cooldownTimer = stats.cooldown;
        this.triggerWeaponAnim('arc', Math.atan2(target.y - this.py, target.x - this.px), 0.25);
        let curX = this.px;
        let curY = this.py;
        const hitSet = new Set<number>();
        const hitNodes: EnemyEntity[] = [];
        let currentTarget: EnemyEntity | null = target;
        for (let hop = 0; hop < stats.count && currentTarget; hop++) {
          hitSet.add(currentTarget.id);
          hitNodes.push(currentTarget);
          this.spawnLightningArc(
            curX,
            curY,
            currentTarget.x,
            currentTarget.y,
            weapon.evolved ? '#ffe27a' : WEAPON_COLORS.arc,
            weapon.evolved
          );
          if (weapon.evolved) {
            currentTarget.frostTimer = Math.max(currentTarget.frostTimer, 0.7);
          }
          this.damageEnemy(currentTarget, stats.damage, curX, curY, 90, 'arc');
          curX = currentTarget.x;
          curY = currentTarget.y;
          currentTarget = this.findNearestEnemy(curX, curY, weapon.evolved ? 245 : 200, hitSet);
        }
        if (weapon.evolved && hitNodes.length >= 3) {
          this.spawnLightningArc(
            hitNodes[hitNodes.length - 1].x,
            hitNodes[hitNodes.length - 1].y,
            hitNodes[0].x,
            hitNodes[0].y,
            '#ffe27a',
            true
          );
        }
        retroAudio.playShot('arc');
      } else if (weapon.id === 'nova') {
        weapon.cooldownTimer = stats.cooldown;
        this.triggerWeaponAnim('nova', Math.atan2(this.facingY, this.facingX), 0.28);
        const blastR = stats.range * aoeMult;
        this.novaRings.push({
          x: this.px,
          y: this.py,
          radius: 20,
          maxRadius: blastR,
          life: 0.34,
          maxLife: 0.34,
          color: weapon.evolved ? '#e8802a' : WEAPON_COLORS.nova,
          dualRing: weapon.evolved,
        });
        if (weapon.evolved && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + 2);
        }
        this.forEachEnemyNear(this.px, this.py, blastR + 36, (enemy) => {
          if (this.enemyHitsCircle(enemy, this.px, this.py, blastR)) {
            enemy.frostTimer = Math.max(enemy.frostTimer, weapon.evolved ? 2.6 : 1.6);
            if (weapon.evolved || weapon.level >= 3) {
              enemy.burnTimer = Math.max(enemy.burnTimer, weapon.evolved ? 3.2 : 2.0);
            }
            this.damageEnemy(enemy, stats.damage, this.px, this.py, (weapon.evolved ? 320 : 260) * aoeMult, 'nova');
          }
        });
        retroAudio.playShot('nova');
      } else if (weapon.id === 'seeker') {
        let bestEnemy: EnemyEntity | null = null;
        let secondEnemy: EnemyEntity | null = null;
        for (let ei = 0; ei < this.enemies.length; ei++) {
          const cand = this.enemies[ei];
          if (cand.koTimer > 0) continue;
          if (!bestEnemy || cand.maxHp > bestEnemy.maxHp) {
            secondEnemy = bestEnemy;
            bestEnemy = cand;
          } else if (!secondEnemy || cand.maxHp > secondEnemy.maxHp) {
            secondEnemy = cand;
          }
        }
        if (!bestEnemy) continue;
        weapon.cooldownTimer = stats.cooldown;
        this.triggerWeaponAnim('seeker', Math.atan2(bestEnemy.y - this.py, bestEnemy.x - this.px), 0.26);
        for (let i = 0; i < stats.count; i++) {
          const target = i % 2 === 1 && secondEnemy ? secondEnemy : bestEnemy;
          const a = Math.atan2(target.y - this.py, target.x - this.px) + (i - 0.5) * 0.25;
          this.projectiles.push({
            fromPlayer: true,
            sourceWeaponId: 'seeker',
            evolved: weapon.evolved,
            kind: 'seeker',
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * (weapon.evolved ? 460 : 380),
            vy: Math.sin(a) * (weapon.evolved ? 460 : 380),
            radius: weapon.evolved ? 7 : 6,
            damage: stats.damage,
            pierce: 1,
            life: 2.2,
            targetEnemyId: target.id,
            color: weapon.evolved ? '#f2cf7e' : WEAPON_COLORS.seeker,
            hitIds: new Set(),
          });
        }
        retroAudio.playShot('seeker');
      } else if (weapon.id === 'cleaver') {
        const nearest = this.findNearestEnemy(this.px, this.py, stats.range + 90);
        const baseAngle = nearest
          ? Math.atan2(nearest.y - this.py, nearest.x - this.px)
          : Math.atan2(this.facingY, this.facingX);
        weapon.cooldownTimer = stats.cooldown;
        this.triggerWeaponAnim('cleaver', baseAngle, 0.26);
        for (let i = 0; i < stats.count; i++) {
          const offset = stats.count === 1 ? 0 : (i - (stats.count - 1) / 2) * 0.42;
          const a = baseAngle + offset;
          this.projectiles.push({
            fromPlayer: true,
            sourceWeaponId: 'cleaver',
            evolved: weapon.evolved,
            kind: 'slash_wave',
            x: this.px + Math.cos(a) * 22,
            y: this.py + Math.sin(a) * 22,
            vx: Math.cos(a) * (weapon.evolved ? 480 : 410),
            vy: Math.sin(a) * (weapon.evolved ? 480 : 410),
            radius: (weapon.evolved ? 28 : 22) * aoeMult,
            damage: stats.damage,
            pierce: 99,
            life: weapon.evolved ? 0.58 : 0.44,
            targetEnemyId: -1,
            color: weapon.evolved ? '#ff6a5a' : '#f2cf7e',
            hitIds: new Set(),
          });
        }
        retroAudio.playShot('cleaver');
      } else if (weapon.id === 'mine') {
        weapon.cooldownTimer = stats.cooldown;
        this.triggerWeaponAnim('mine', Math.atan2(this.facingY, this.facingX), 0.22);
        for (let i = 0; i < stats.count; i++) {
          const a = Math.random() * Math.PI * 2;
          const dist = stats.count === 1 ? 18 : 34 + i * 16;
          this.mines.push({
            x: this.px + Math.cos(a) * dist,
            y: this.py + Math.sin(a) * dist,
            radius: stats.range * aoeMult,
            damage: stats.damage,
            evolved: weapon.evolved,
            life: 14,
            armTimer: 0.35,
          });
        }
        if (this.mines.length > 18) {
          this.mines.splice(0, this.mines.length - 18);
        }
        retroAudio.playShot('mine');
      } else if (weapon.id === 'lance') {
        const nearest = this.findNearestEnemy(this.px, this.py, stats.range);
        if (!nearest) continue;
        const baseAngle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
        weapon.cooldownTimer = stats.cooldown;
        this.triggerWeaponAnim('lance', baseAngle, 0.24);
        for (let i = 0; i < stats.count; i++) {
          const offset = stats.count === 1 ? 0 : (i - (stats.count - 1) / 2) * 0.22;
          const a = baseAngle + offset;
          const spd = weapon.evolved ? 720 : 600;
          this.projectiles.push({
            fromPlayer: true,
            sourceWeaponId: 'lance',
            evolved: weapon.evolved,
            kind: 'lance',
            x: this.px + Math.cos(a) * 16,
            y: this.py + Math.sin(a) * 16,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: weapon.evolved ? 9 : 7,
            damage: stats.damage,
            pierce: stats.pierce,
            life: 1.0,
            targetEnemyId: -1,
            color: weapon.evolved ? '#ffe27a' : '#e2e8f0',
            hitIds: new Set(),
          });
        }
        retroAudio.playShot('lance');
      } else if (weapon.id === 'flail') {
        weapon.cooldownTimer = stats.cooldown;
        const nearest = this.findNearestEnemy(this.px, this.py, stats.range + 60);
        const baseAngle = nearest
          ? Math.atan2(nearest.y - this.py, nearest.x - this.px)
          : Math.atan2(this.facingY, this.facingX);
        this.triggerWeaponAnim('flail', baseAngle, 0.3);
        const swingR = stats.range * aoeMult;
        for (let i = 0; i < stats.count; i++) {
          const a = baseAngle + (i === 1 ? Math.PI : 0);
          this.flailSwings.push({
            angle: a,
            radius: swingR,
            life: 0.28,
            maxLife: 0.28,
            evolved: weapon.evolved,
          });
          const hitCenterX = this.px + Math.cos(a) * (swingR * 0.52);
          const hitCenterY = this.py + Math.sin(a) * (swingR * 0.52);
          this.forEachEnemyNear(hitCenterX, hitCenterY, swingR * 0.72 + 24, (enemy) => {
            if (this.enemyHitsCircle(enemy, hitCenterX, hitCenterY, swingR * 0.68)) {
              this.damageEnemy(enemy, stats.damage, this.px, this.py, 260 * aoeMult, 'flail');
            }
          });
        }
        retroAudio.playShot('flail');
      }
    }
  }

  private updateMines(dt: number): void {
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.life -= dt;
      m.armTimer = Math.max(0, m.armTimer - dt);
      if (m.life <= 0) {
        this.mines.splice(i, 1);
        continue;
      }
      if (m.armTimer > 0) continue;

      let triggered = false;
      this.forEachEnemyNear(m.x, m.y, 44, (e) => {
        if (!triggered && this.enemyHitsCircle(e, m.x, m.y, 26)) {
          triggered = true;
        }
      });
      if (triggered) {
        this.mines.splice(i, 1);
        retroAudio.playExplosion();
        this.novaRings.push({
          x: m.x,
          y: m.y,
          radius: 16,
          maxRadius: m.radius,
          life: 0.3,
          maxLife: 0.3,
          color: m.evolved ? '#ffcb57' : '#f97316',
          dualRing: m.evolved,
        });
        for (let p = 0; p < (m.evolved ? 14 : 9); p++) {
          const a = (p / (m.evolved ? 14 : 9)) * Math.PI * 2;
          this.spawnParticle(m.x, m.y, Math.cos(a) * 190, Math.sin(a) * 190, 4, 0.32, '#ff8a3a');
        }
        this.forEachEnemyNear(m.x, m.y, m.radius + 24, (enemy) => {
          if (this.enemyHitsCircle(enemy, m.x, m.y, m.radius)) {
            if (m.evolved) enemy.burnTimer = Math.max(enemy.burnTimer, 2.8);
            this.damageEnemy(enemy, m.damage, m.x, m.y, 240, 'mine');
          }
        });
      }
    }
  }

  private updateFlailSwings(dt: number): void {
    for (let i = this.flailSwings.length - 1; i >= 0; i--) {
      this.flailSwings[i].life -= dt;
      if (this.flailSwings[i].life <= 0) {
        this.flailSwings.splice(i, 1);
      }
    }
  }

  private findNearestEnemy(
    x: number,
    y: number,
    maxRange: number,
    excludeIds?: Set<number>
  ): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD2 = maxRange * maxRange;
    for (const enemy of this.enemies) {
      if (enemy.koTimer > 0) continue;
      if (excludeIds && excludeIds.has(enemy.id)) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = enemy;
      }
    }
    return best;
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.kind === 'seeker' && p.fromPlayer) {
        const target =
          this.enemies.find((e) => e.id === p.targetEnemyId && e.koTimer === 0) ??
          this.findNearestEnemy(p.x, p.y, 480);
        if (target) {
          const desired = Math.atan2(target.y - p.y, target.x - p.x);
          const speed = Math.hypot(p.vx, p.vy);
          const curAngle = Math.atan2(p.vy, p.vx);
          let diff = desired - curAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAngle = curAngle + Math.max(-7 * dt, Math.min(7 * dt, diff));
          p.vx = Math.cos(nextAngle) * speed;
          p.vy = Math.sin(nextAngle) * speed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let blockedKind: 'torch' | 'tree' | null = null;
      if (p.kind !== 'slash_wave' && p.kind !== 'lance') {
        for (const pillar of this.pillars) {
          if (circlesOverlap(p.x, p.y, p.radius, pillar.x, pillar.y, pillar.radius)) {
            blockedKind =
              pillar.kind === 'tree' || pillar.kind === 'snowPine' || pillar.kind === 'pew'
                ? 'tree'
                : 'torch';
            break;
          }
        }
      }
      if (blockedKind) {
        if (p.fromPlayer) {
          retroAudio.playObstacleHit(blockedKind, this.getAudioPan(p.x));
        }
        this.spawnParticle(p.x, p.y, 0, 0, 3, 0.2, p.color);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer) {
        for (const lm of this.landmarks) {
          if (lm.kind === 'crystal' && lm.timer <= 0 && circlesOverlap(p.x, p.y, p.radius, lm.x, lm.y, 26)) {
            lm.timer = 4.5;
            lm.activeFlash = 1;
            retroAudio.playCrystalZap();
            const hitCrystalSet = new Set<number>();
            let cx = lm.x;
            let cy = lm.y;
            for (let hop = 0; hop < 5; hop++) {
              const target = this.findNearestEnemy(cx, cy, 240, hitCrystalSet);
              if (!target) break;
              hitCrystalSet.add(target.id);
              this.spawnLightningArc(cx, cy, target.x, target.y, '#7dd3fc', true);
              this.damageEnemy(target, 48, cx, cy, 110);
              cx = target.x;
              cy = target.y;
            }
          }
        }

        let removed = false;
        this.forEachEnemyNear(p.x, p.y, p.radius + 36, (enemy) => {
          if (removed || p.hitIds.has(enemy.id)) return;
          if (this.enemyHitsCircle(enemy, p.x, p.y, p.radius)) {
            p.hitIds.add(enemy.id);
            this.damageEnemy(
              enemy,
              p.damage,
              p.x - p.vx * 0.02,
              p.y - p.vy * 0.02,
              120,
              p.sourceWeaponId,
              p.kind
            );
            p.pierce -= 1;
            if (p.pierce <= 0) {
              this.projectiles.splice(i, 1);
              removed = true;
            }
          }
        });
        if (removed) continue;
      } else {
        if (this.invulnTimer <= 0 && circlesOverlap(p.x, p.y, p.radius, this.px, this.py, 12)) {
          this.damagePlayer(p.damage);
          this.projectiles.splice(i, 1);
        }
      }
    }

    if (this.projectiles.length > MAX_PROJECTILES) {
      this.projectiles.splice(0, this.projectiles.length - MAX_PROJECTILES);
    }
  }

  private updateEnemies(dt: number): void {
    let activeAttackers = 0;
    for (const enemy of this.enemies) {
      if (enemy.koTimer === 0 && (enemy.aiState === 'windup' || enemy.aiState === 'dash')) {
        activeAttackers++;
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

      if (e.koTimer > 0) {
        e.koTimer -= dt;
        e.x += e.knockVx * dt;
        e.y += e.knockVy * dt;
        e.knockVx *= Math.exp(-9 * dt);
        e.knockVy *= Math.exp(-9 * dt);
        if (e.koTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      e.frostTimer = Math.max(0, e.frostTimer - dt);
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTickTimer -= dt;
        if (e.burnTickTimer <= 0) {
          e.burnTickTimer = 0.5;
          this.damageEnemy(e, 9, e.x, e.y, 0, 'nova');
          if (e.koTimer > 0) continue;
        }
      }

      const slowFactor = e.frostTimer > 0 ? 0.58 : 1;
      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      e.x += e.knockVx * dt;
      e.y += e.knockVy * dt;
      e.knockVx *= Math.exp(-10 * dt);
      e.knockVy *= Math.exp(-10 * dt);

      const enraged = isBossKind(e.kind) && e.hp < e.maxHp * 0.4;
      const rageSpeedMult = enraged ? 1.2 : 1;

      if (e.kind === 'slime' || e.kind === 'golem' || e.kind === 'bomber' || e.kind === 'shieldman' || e.kind === 'skeleton') {
        const dashFactor = e.kind === 'bomber' && dist < 130 ? 1.24 : 1;
        e.vx = nx * e.speed * dashFactor * slowFactor;
        e.vy = ny * e.speed * dashFactor * slowFactor;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.aimX = nx;
        e.aimY = ny;
        e.stridePhase += Math.hypot(e.vx, e.vy) * dt * 0.14;
      } else if (e.kind === 'bat' || e.kind === 'spider' || e.kind === 'wraith') {
        // Evasive nocturnal ambushers
        const weaveFreq = e.kind === 'spider' ? 6.5 : e.kind === 'bat' ? 4.4 : 2.6;
        const weaveAmp = e.kind === 'spider' ? 0.62 : e.kind === 'bat' ? 0.52 : 0.38;
        const side = Math.sin(this.elapsedSeconds * weaveFreq + e.id) * weaveAmp;
        const tx = nx - ny * side;
        const ty = ny + nx * side;
        const surge = e.kind === 'spider' && dist < 170 ? 1.26 : 1;
        e.vx = tx * e.speed * surge * slowFactor;
        e.vy = ty * e.speed * surge * slowFactor;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.aimX = nx;
        e.aimY = ny;
        e.stridePhase += e.speed * dt * 0.16;
      } else if (e.kind === 'wasp') {
        if (e.aiState === 'seek') {
          e.x += nx * e.speed * slowFactor * dt;
          e.y += ny * e.speed * slowFactor * dt;
          e.aimX = nx;
          e.aimY = ny;
          e.stridePhase += e.speed * dt * 0.18;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 310 && activeAttackers < MAX_ATTACK_TOKENS) {
            e.aiState = 'windup';
            e.aiTimer = 0.48;
            e.aimX = nx;
            e.aimY = ny;
            activeAttackers++;
            retroAudio.playTelegraph();
          }
        } else if (e.aiState === 'windup') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'dash';
            e.aiTimer = 0.34;
          }
        } else if (e.aiState === 'dash') {
          e.x += e.aimX * 370 * slowFactor * dt;
          e.y += e.aimY * 370 * slowFactor * dt;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'recover';
            e.aiTimer = 0.45;
          }
        } else {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'seek';
            e.aiTimer = 2.0 + Math.random();
          }
        }
      } else if (e.kind === 'cultist' || e.kind === 'leech') {
        if (e.aiState === 'seek') {
          const desiredDist = e.kind === 'leech' ? 245 : 235;
          const radial = dist > desiredDist + 30 ? 1 : dist < desiredDist - 30 ? -0.9 : 0;
          const mx = (nx * radial - ny * 0.65) * e.speed * slowFactor;
          const my = (ny * radial + nx * 0.65) * e.speed * slowFactor;
          e.x += mx * dt;
          e.y += my * dt;
          e.aimX = nx;
          e.aimY = ny;
          e.stridePhase += Math.hypot(mx, my) * dt * 0.12;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 430 && activeAttackers < MAX_ATTACK_TOKENS) {
            e.aiState = 'windup';
            e.aiTimer = 0.52;
            e.aimX = nx;
            e.aimY = ny;
            activeAttackers++;
            retroAudio.playTelegraph();
          }
        } else if (e.aiState === 'windup') {
          e.aimX = nx;
          e.aimY = ny;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            this.projectiles.push({
              fromPlayer: false,
              kind: 'enemy_orb',
              orbSprite: e.kind === 'leech' ? 'orbDark' : 'orbRed',
              x: e.x + e.aimX * 16,
              y: e.y + e.aimY * 16,
              vx: e.aimX * (e.kind === 'leech' ? 205 : 235),
              vy: e.aimY * (e.kind === 'leech' ? 205 : 235),
              radius: 7,
              damage: e.damage,
              pierce: 1,
              life: 2.7,
              targetEnemyId: -1,
              color: e.kind === 'leech' ? '#9333ea' : '#e04a3a',
              hitIds: new Set(),
            });
            e.aiState = 'recover';
            e.aiTimer = 0.7;
          }
        } else {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'seek';
            e.aiTimer = 2.0 + Math.random();
          }
        }
      } else if (e.kind === 'mender') {
        const desiredDist = 230;
        const radial = dist > desiredDist + 30 ? 1 : dist < desiredDist - 40 ? -0.95 : 0;
        e.x += (nx * radial - ny * 0.5) * e.speed * slowFactor * dt;
        e.y += (ny * radial + nx * 0.5) * e.speed * slowFactor * dt;
        e.aimX = nx;
        e.aimY = ny;
        e.stridePhase += e.speed * dt * 0.11;
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiTimer = 3.6;
          let allyTarget: EnemyEntity | null = null;
          let bestDist2 = 220 * 220;
          this.forEachEnemyNear(e.x, e.y, 220, (ally) => {
            if (ally.id === e.id || ally.shield > 0) return;
            const d2 = (ally.x - e.x) ** 2 + (ally.y - e.y) ** 2;
            if (d2 < bestDist2) {
              bestDist2 = d2;
              allyTarget = ally;
            }
          });
          if (allyTarget) {
            const shieldAmt = Math.round(
              58 * computeWaveDifficulty(this.elapsedSeconds, this.mapId, this.campaignStage).hpMultiplier
            );
            (allyTarget as EnemyEntity).shield = shieldAmt;
            (allyTarget as EnemyEntity).maxShield = shieldAmt;
            this.spawnLightningArc(e.x, e.y, (allyTarget as EnemyEntity).x, (allyTarget as EnemyEntity).y, '#38bdf8', false);
            retroAudio.playMenderCast();
          }
        }
      } else if (isBossKind(e.kind)) {
        if (e.bossSkill) {
          const bossProxy = { x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp };
          const res = e.bossSkill.update(dt, bossProxy, { x: this.px, y: this.py, r: 12 });
          e.x = Math.max(-ARENA_HALF_W + e.radius, Math.min(ARENA_HALF_W - e.radius, bossProxy.x));
          e.y = Math.max(-ARENA_HALF_H + e.radius + 30, Math.min(ARENA_HALF_H - e.radius, bossProxy.y));
          e.bossAttack = res.attack;
          e.aiState = res.attack ? 'windup' : res.busy ? 'dash' : 'seek';
          if (res.damage > 0) {
            this.damagePlayer(Math.round(res.damage * (e.skillDamageMult ?? 1)));
          }
          if (res.slow > 0) {
            this.playerSlowTimer = Math.max(this.playerSlowTimer, res.slow);
            this.playerSlowFactor = Math.min(this.playerSlowFactor, res.slowFactor || 0.52);
          }
          if (res.summon.length > 0 && this.enemies.length < 130) {
            for (const s of res.summon) {
              const summonKind: EnemyKind = s.type === 'spider' ? 'spider' : 'slime';
              this.spawnEnemy(
                summonKind,
                Math.max(-ARENA_HALF_W + 40, Math.min(ARENA_HALF_W - 40, s.x)),
                Math.max(-ARENA_HALF_H + 64, Math.min(ARENA_HALF_H - 40, s.y)),
                false
              );
            }
          }
          if (!res.busy) {
            e.x += nx * e.speed * rageSpeedMult * slowFactor * dt;
            e.y += ny * e.speed * rageSpeedMult * slowFactor * dt;
            e.aimX = nx;
            e.aimY = ny;
            e.stridePhase += e.speed * dt * 0.1;
          }
        }
      }

      if (!(isBossKind(e.kind) && e.aiState === 'dash')) {
        const cx = (Math.floor(e.x / 72) + 1024) | 0;
        const cy = (Math.floor(e.y / 72) + 1024) | 0;
        for (let ox = cx - 1; ox <= cx + 1; ox++) {
          const rowOff = ox * 2048;
          for (let oy = cy - 1; oy <= cy + 1; oy++) {
            const bucket = this.spatialGrid.get(rowOff + oy);
            if (!bucket) continue;
            for (let bi = 0; bi < bucket.length; bi++) {
              const o = bucket[bi];
              if (o.id <= e.id || o.koTimer > 0) continue;
              const sdx = e.x - o.x;
              const sdy = e.y - o.y;
              const minR = e.radius + o.radius;
              const d2 = sdx * sdx + sdy * sdy;
              if (d2 > 0.01 && d2 < minR * minR) {
                const d = Math.sqrt(d2);
                const push = (minR - d) * 0.35;
                const sx = (sdx / d) * push;
                const sy = (sdy / d) * push;
                e.x += sx;
                e.y += sy;
                o.x -= sx;
                o.y -= sy;
              }
            }
          }
        }
      }

      e.x = Math.max(-ARENA_HALF_W + e.radius, Math.min(ARENA_HALF_W - e.radius, e.x));
      e.y = Math.max(-ARENA_HALF_H + e.radius + 30, Math.min(ARENA_HALF_H - e.radius, e.y));

      const touchedPlayer = isBossKind(e.kind)
        ? hitsBoss(toBossKey(e.kind), e, this.px, this.py, 12)
        : circlesOverlap(this.px, this.py, 13, e.x, e.y, e.radius - 2);
      if (this.invulnTimer <= 0 && touchedPlayer) {
        this.damagePlayer(e.damage);
      }
    }
  }

  private getEnemyImpactMaterial(kind: EnemyKind): ImpactMaterial {
    if (isBossKind(kind)) return 'boss';
    if (kind === 'shieldman' || kind === 'skeleton') return 'armor';
    if (kind === 'golem') return 'stone';
    if (kind === 'slime') return 'slime';
    if (kind === 'wasp' || kind === 'spider' || kind === 'bat') return 'wasp';
    if (kind === 'wraith' || kind === 'mender' || kind === 'leech') return 'spirit';
    return 'flesh';
  }

  private damageEnemy(
    enemy: EnemyEntity,
    amount: number,
    sourceX: number,
    sourceY: number,
    knockbackForce: number,
    sourceWeaponId?: WeaponId,
    projectileKind?: ProjectileEntity['kind']
  ): void {
    const critChance =
      HEROES[this.heroId].critChance +
      this.passives.eye * 0.06 +
      this.metaUpgrades.crown * 0.03;
    const isCrit = Boolean(sourceWeaponId) && Math.random() < critChance;
    let finalAmount = isCrit ? Math.round(amount * 1.6) : amount;

    const isSynergy = sourceWeaponId === 'arc' && enemy.burnTimer > 0;
    if (isSynergy) {
      finalAmount = Math.round(finalAmount * 1.35);
    }

    const pan = this.getAudioPan(enemy.x);

    let blockedFrontal = false;
    if (
      enemy.kind === 'shieldman' &&
      (projectileKind === 'pulse' || projectileKind === 'seeker')
    ) {
      const toSrcX = sourceX - enemy.x;
      const toSrcY = sourceY - enemy.y;
      const d = Math.hypot(toSrcX, toSrcY) || 1;
      const dot = (toSrcX / d) * enemy.aimX + (toSrcY / d) * enemy.aimY;
      if (dot > 0.22) {
        blockedFrontal = true;
        finalAmount = Math.max(1, Math.round(finalAmount * 0.3));
      }
    }

    let remaining = finalAmount;
    if (enemy.shield > 0) {
      const absorbed = Math.min(enemy.shield, remaining);
      enemy.shield -= absorbed;
      remaining -= absorbed;
      for (let i = 0; i < 4; i++) {
        this.spawnParticle(
          enemy.x,
          enemy.y,
          (Math.random() - 0.5) * 140,
          (Math.random() - 0.5) * 140,
          3,
          0.22,
          '#38bdf8'
        );
      }
      if (enemy.shield <= 0) {
        enemy.maxShield = 0;
        retroAudio.playShieldBreak(pan);
        this.spawnDamageText(enemy.x, enemy.y - enemy.radius - 14, 'VỠ GIÁP!', '#7dd3fc');
      }
    }

    const actualDamage = Math.min(Math.max(0, enemy.hp), remaining);
    enemy.hp -= remaining;
    enemy.hitFlashTimer = 0.08;

    if (sourceWeaponId) {
      const w = this.weapons.find((item) => item.id === sourceWeaponId);
      if (w) w.damageDealt += Math.round(actualDamage + (finalAmount - remaining));
    }

    if (knockbackForce > 0) {
      const dx = enemy.x - sourceX;
      const dy = enemy.y - sourceY;
      const len = Math.hypot(dx, dy) || 1;
      const kbResistance = isBossKind(enemy.kind)
        ? 0.08
        : enemy.kind === 'golem' || enemy.kind === 'shieldman'
          ? 0.28
          : 1;
      enemy.knockVx += (dx / len) * knockbackForce * kbResistance;
      enemy.knockVy += (dy / len) * knockbackForce * kbResistance;
    }

    if (blockedFrontal) {
      retroAudio.playShieldBlock(pan);
      this.spawnDamageText(enemy.x, enemy.y - enemy.radius - 4, `${Math.round(finalAmount)}`, '#94a3b8');
    } else {
      this.spawnDamageText(
        enemy.x,
        enemy.y - enemy.radius - 4,
        isCrit ? `${Math.round(finalAmount)}!` : `${Math.round(finalAmount)}`,
        isCrit ? '#ff8b4a' : '#f5dfa0'
      );
    }

    for (let i = 0; i < (isCrit ? 5 : 3); i++) {
      this.spawnParticle(
        enemy.x,
        enemy.y,
        (Math.random() - 0.5) * 150,
        (Math.random() - 0.5) * 150,
        isCrit ? 4 : 3,
        0.22,
        blockedFrontal ? '#94a3b8' : isCrit ? '#ffd24a' : '#e2b55b'
      );
    }

    const bossUnit = isBossKind(enemy.kind);
    const isHeavy =
      enemy.kind === 'golem' ||
      enemy.kind === 'shieldman' ||
      bossUnit ||
      enemy.isElite ||
      knockbackForce >= 200;
    const material = this.getEnemyImpactMaterial(enemy.kind);

    if (enemy.hp <= 0) {
      enemy.koTimer = 0.24;
      enemy.bossSkill?.reset();
      this.kills += 1;
      this.killStreak += 1;
      this.killStreakTimer = 3.8;

      if (this.metaUpgrades.fang > 0) {
        this.fangKillCounter += 1;
        if (this.fangKillCounter >= 12) {
          this.fangKillCounter = 0;
          this.hp = Math.min(this.maxHp, this.hp + this.metaUpgrades.fang);
        }
      }

      const diffCfg = DIFFICULTY_CONFIGS[this.difficulty] ?? DIFFICULTY_CONFIGS.medium;
      const scoreMult = (1 + this.metaUpgrades.skull * 0.12) * diffCfg.scoreMult;
      this.score += Math.round((enemy.xpValue * 10 + (this.killStreak >= 10 ? 15 : 0)) * scoreMult);

      if (enemy.kind === 'bomber') {
        retroAudio.playExplosion(pan);
        this.novaRings.push({
          x: enemy.x,
          y: enemy.y,
          radius: 12,
          maxRadius: 78,
          life: 0.26,
          maxLife: 0.26,
          color: '#f97316',
          dualRing: false,
        });
        for (let bi = 0; bi < 12; bi++) {
          const ba = (bi / 12) * Math.PI * 2;
          this.spawnParticle(enemy.x, enemy.y, Math.cos(ba) * 170, Math.sin(ba) * 170, 5, 0.3, '#fb923c');
        }
        if (this.invulnTimer <= 0 && circlesOverlap(this.px, this.py, 13, enemy.x, enemy.y, 76)) {
          this.damagePlayer(16);
        }
        this.forEachEnemyNear(enemy.x, enemy.y, 82, (near) => {
          if (near.id !== enemy.id && near.koTimer === 0 && this.enemyHitsCircle(near, enemy.x, enemy.y, 78)) {
            near.hp -= 28;
            near.hitFlashTimer = 0.08;
          }
        });
      }

      if (
        (this.mode === 'standard' && enemy.kind === 'boss') ||
        (this.mode === 'campaign' && bossUnit && this.stageFinalBossSpawned)
      ) {
        this.bossDefeated = true;
        this.hitstopTimer = 0.07;
        this.trauma = Math.min(1, this.trauma + 0.65);
        retroAudio.setMusicScene('combat');
      } else if (bossUnit) {
        this.hitstopTimer = 0.055;
        this.trauma = Math.min(1, this.trauma + 0.45);
        retroAudio.setMusicScene('combat');
      } else if (isHeavy) {
        this.hitstopTimer = 0.035;
        this.trauma = Math.min(1, this.trauma + 0.25);
      }

      retroAudio.playImpact({
        material,
        weaponId: sourceWeaponId,
        heavy: isHeavy,
        isCrit,
        isKill: true,
        isBoss: bossUnit,
        isSynergy,
        pan,
      });

      const burstCount = isHeavy ? 14 : 6;
      const burstColor =
        enemy.kind === 'wasp' || enemy.kind === 'bomber' || enemy.kind === 'viemMa'
          ? '#d97b38'
          : enemy.kind === 'cultist' || enemy.kind === 'crimsonBoss'
            ? '#b84040'
            : enemy.kind === 'leech' || enemy.kind === 'overlord'
              ? '#a855f7'
              : enemy.kind === 'mender' || enemy.kind === 'wraith' || enemy.kind === 'bangHau'
                ? '#38bdf8'
                : enemy.kind === 'docHau'
                  ? '#22c55e'
                  : enemy.kind === 'loiVuong'
                    ? '#fde047'
                    : enemy.kind === 'golem' || enemy.kind === 'shieldman' || enemy.kind === 'skeleton'
                      ? '#8c7a6b'
                      : enemy.kind === 'boss'
                        ? '#d99b38'
                        : '#7da151';
      for (let i = 0; i < burstCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * (isHeavy ? 180 : 120);
        this.spawnParticle(enemy.x, enemy.y, Math.cos(a) * spd, Math.sin(a) * spd, isHeavy ? 5 : 4, 0.34, burstColor);
      }

      const gemKind =
        enemy.xpValue >= 30 ? 'xp_gold' : enemy.xpValue >= 9 ? 'xp_cyan' : 'xp_green';
      this.pickups.push({
        kind: gemKind,
        x: enemy.x,
        y: enemy.y,
        value: enemy.xpValue,
        magnetized: false,
        bobSeed: Math.random() * 6,
      });

      const activeChestCount = this.pickups.reduce((acc, p) => acc + (p.kind === 'chest' ? 1 : 0), 0);

      if (bossUnit) {
        this.pickups.push({
          kind: 'chest',
          x: enemy.x + 18,
          y: enemy.y,
          value: enemy.kind === 'boss' ? 45 : 30,
          magnetized: false,
          bobSeed: 0,
        });
        this.pickups.push({
          kind: 'coin',
          x: enemy.x - 16,
          y: enemy.y + 8,
          value: 15,
          magnetized: false,
          bobSeed: 1.5,
        });
      } else if (enemy.kind === 'golem' || enemy.kind === 'shieldman' || enemy.isElite) {
        if (
          activeChestCount < MAX_GROUND_CHESTS &&
          this.chestCooldownTimer <= 0 &&
          Math.random() < 0.08
        ) {
          this.chestCooldownTimer = 36;
          this.pickups.push({
            kind: 'chest',
            x: enemy.x + 12,
            y: enemy.y + 8,
            value: 16,
            magnetized: false,
            bobSeed: Math.random() * 6,
          });
        } else if (Math.random() < 0.28) {
          this.pickups.push({
            kind: 'heart',
            x: enemy.x + 14,
            y: enemy.y - 8,
            value: 25,
            magnetized: false,
            bobSeed: Math.random() * 6,
          });
        } else if (Math.random() < 0.35) {
          this.pickups.push({
            kind: 'coin',
            x: enemy.x + 10,
            y: enemy.y + 8,
            value: 6,
            magnetized: false,
            bobSeed: Math.random() * 6,
          });
        }
      } else if (Math.random() < 0.07 + this.passives.clover * 0.015) {
        this.pickups.push({
          kind: 'coin',
          x: enemy.x + 8,
          y: enemy.y + 6,
          value: 3,
          magnetized: false,
          bobSeed: Math.random() * 6,
        });
      } else if (Math.random() < 0.016 + this.passives.clover * 0.005) {
        this.pickups.push({
          kind: 'magnet',
          x: enemy.x - 10,
          y: enemy.y + 8,
          value: 1,
          magnetized: false,
          bobSeed: Math.random() * 6,
        });
      }

      if (this.pickups.length > 98) {
        this.clusterAndCapPickups();
      }
    } else if (!blockedFrontal) {
      retroAudio.playImpact({
        material,
        weaponId: sourceWeaponId,
        heavy: isHeavy,
        isCrit,
        isKill: false,
        isBoss: bossUnit,
        isSynergy,
        pan,
      });
    }
  }

  private clusterAndCapPickups(): void {
    const mergeRadius2 = 125 * 125;
    for (let i = 0; i < this.pickups.length && this.pickups.length > 88; i++) {
      const target = this.pickups[i];
      if (!target || target.magnetized || (!target.kind.startsWith('xp_') && target.kind !== 'coin')) continue;
      for (let j = this.pickups.length - 1; j > i; j--) {
        const src = this.pickups[j];
        if (src.magnetized) continue;
        const bothXp = target.kind.startsWith('xp_') && src.kind.startsWith('xp_');
        const bothCoin = target.kind === 'coin' && src.kind === 'coin';
        if (!bothXp && !bothCoin) continue;
        const dx = target.x - src.x;
        const dy = target.y - src.y;
        if (dx * dx + dy * dy <= mergeRadius2) {
          target.value += src.value;
          if (bothXp) {
            target.kind = target.value >= 30 ? 'xp_gold' : target.value >= 9 ? 'xp_cyan' : 'xp_green';
          }
          this.pickups.splice(j, 1);
          if (this.pickups.length <= 88) break;
        }
      }
    }

    if (this.pickups.length > MAX_PICKUPS) {
      let sink: PickupEntity | null = null;
      for (const p of this.pickups) {
        if (p.kind.startsWith('xp_')) {
          sink = p;
          break;
        }
      }
      for (let i = 0; i < this.pickups.length && this.pickups.length > MAX_PICKUPS; i++) {
        const item = this.pickups[i];
        if (item.kind.startsWith('xp_') && item !== sink) {
          if (sink) sink.value += item.value;
          this.pickups.splice(i, 1);
          i--;
        }
      }
    }
  }

  private damagePlayer(amount: number): void {
    if (this.invulnTimer > 0 || this.defeatBeatTimer > 0) return;
    const flatReduce = this.passives.ward * 3 + this.metaUpgrades.shield;
    const mitigated = Math.max(2, amount - flatReduce);
    this.hp = Math.max(0, this.hp - mitigated);
    this.invulnTimer = 0.72;
    this.playerFlashTimer = 0.14;
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.hitstopTimer = 0.032;
    retroAudio.playPlayerHurt();
    this.spawnDamageText(this.px, this.py - 20, `-${mitigated}`, '#e84a3c');

    if (this.passives.ward > 0) {
      const thornsDmg = 18 * this.passives.ward;
      this.novaRings.push({
        x: this.px,
        y: this.py,
        radius: 14,
        maxRadius: 110,
        life: 0.25,
        maxLife: 0.25,
        color: '#aeb5b0',
        dualRing: false,
      });
      this.forEachEnemyNear(this.px, this.py, 120, (enemy) => {
        if (this.enemyHitsCircle(enemy, this.px, this.py, 110)) {
          this.damageEnemy(enemy, thornsDmg, this.px, this.py, 210);
        }
      });
    }

    this.emitHudSnapshot();

    if (this.hp <= 0) {
      this.defeatBeatTimer = 0.48;
      this.clearInputs();
    }
  }

  private updatePickups(dt: number): void {
    const magnetRadius = computePickupRadius(this.passives, this.metaUpgrades.soulLamp);
    const diffCfg = DIFFICULTY_CONFIGS[this.difficulty] ?? DIFFICULTY_CONFIGS.medium;
    const greedMult =
      (1 + this.metaUpgrades.greed * 0.15 + this.passives.clover * 0.15) *
      MAP_CONFIGS[this.mapId].goldMultiplier *
      diffCfg.goldMult;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.bobSeed += dt * 4.5;
      const dx = this.px - item.x;
      const dy = this.py - item.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= magnetRadius && item.kind !== 'chest') {
        item.magnetized = true;
      }
      if (item.magnetized && dist > 1) {
        const pullSpeed = 490;
        item.x += (dx / dist) * pullSpeed * dt;
        item.y += (dy / dist) * pullSpeed * dt;
      }

      if (dist <= 22) {
        this.pickups.splice(i, 1);
        if (item.kind === 'heart') {
          this.hp = Math.min(this.maxHp, this.hp + item.value);
          this.spawnDamageText(this.px, this.py - 22, `+${item.value}`, '#8dbb74');
          retroAudio.playHeart();
        } else if (item.kind === 'magnet') {
          for (const p of this.pickups) {
            if (p.kind.startsWith('xp_') || p.kind === 'coin') p.magnetized = true;
          }
          this.spawnDamageText(this.px, this.py - 22, 'MAGNET', '#7bb5d4');
          retroAudio.playGem(8);
        } else if (item.kind === 'coin') {
          const gained = Math.max(1, Math.round(item.value * greedMult));
          this.goldEarned += gained;
          this.spawnDamageText(this.px, this.py - 22, `+${gained}G`, '#f2cf7e');
          retroAudio.playCoin();
        } else if (item.kind === 'chest') {
          const gained = Math.round(item.value * greedMult);
          this.goldEarned += gained;
          this.spawnDamageText(this.px, this.py - 26, `+${gained}G`, '#f2cf7e');
          const options = generateUpgradeDraft(this.weapons, this.passives);
          retroAudio.playChestOpen();
          this.clearInputs();
          this.setState('levelup');
          this.emitHudSnapshot();
          this.callbacks.onLevelUpDraft(options);
          return;
        } else {
          const xpGain = Math.round(
            item.value * (1 + this.metaUpgrades.greed * 0.15 + this.passives.clover * 0.12)
          );
          this.xp += xpGain;
          this.score += xpGain * 2;
          this.gemCombo += 1;
          this.gemComboTimer = 0.5;
          retroAudio.playGem(this.gemCombo);

          if (this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.level += 1;
            this.xpToNext = xpRequiredForLevel(this.level);
            const options = generateUpgradeDraft(this.weapons, this.passives);
            retroAudio.playLevelUp();
            this.clearInputs();
            this.setState('levelup');
            this.emitHudSnapshot();
            this.callbacks.onLevelUpDraft(options);
            return;
          }
        }
      }
    }
  }

  private finishRun(
    outcome: 'victory' | 'defeat',
    reasonKey: 'boss_vanquished' | 'survived_swarm' | 'campaign_cleared' | 'overwhelmed'
  ): void {
    this.clearInputs();
    if (this.score > this.bestScore) {
      this.bestScore = Math.round(this.score);
    }

    const diffCfg = DIFFICULTY_CONFIGS[this.difficulty] ?? DIFFICULTY_CONFIGS.medium;
    const greedMult =
      (1 + this.metaUpgrades.greed * 0.15 + this.passives.clover * 0.15) *
      MAP_CONFIGS[this.mapId].goldMultiplier *
      diffCfg.goldMult;
    const bonusGold = Math.round(
      (this.kills * 0.6 + this.totalElapsedSeconds * 0.2 + (outcome === 'victory' ? 40 : 0)) * greedMult
    );
    const totalRunGold = this.goldEarned + bonusGold;

    if (outcome === 'victory') {
      retroAudio.playVictory();
    } else {
      retroAudio.playDefeat();
    }

    const boss = this.enemies.find((e) => e.kind === 'boss');
    const summary: RunSummary = {
      outcome,
      reasonKey,
      elapsedSeconds: Math.round(this.totalElapsedSeconds),
      level: this.level,
      kills: this.kills,
      score: Math.round(this.score),
      bestScore: this.bestScore,
      goldEarned: totalRunGold,
      totalGold: totalRunGold,
      wave: computeWaveNumber(this.elapsedSeconds),
      campaignStage: this.campaignStage,
      heroId: this.heroId,
      mapId: this.mapId,
      mode: this.mode,
      difficulty: this.difficulty,
      weapons: this.weapons.map((w) => ({
        id: w.id,
        level: w.level,
        evolved: w.evolved,
        damageDealt: Math.round(w.damageDealt),
        color: w.evolved ? '#f2cf7e' : WEAPON_COLORS[w.id],
      })),
      bossHpRemainingRatio: boss ? Math.max(0, boss.hp / boss.maxHp) : 0,
    };

    this.setState('gameover');
    this.emitHudSnapshot();
    this.callbacks.onRunEnd(summary);
  }

  private emitHudSnapshot(): void {
    const boss = this.enemies.find((e) => isBossKind(e.kind) && e.koTimer === 0);
    const enemyBlips: MinimapBlip[] = [];
    let regularCount = 0;
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      const priority = isBossKind(e.kind) || e.isElite || e.kind === 'golem' || e.kind === 'shieldman';
      if (!priority) {
        if (regularCount >= 75) continue;
        regularCount++;
      }
      enemyBlips.push({
        nx: normalizeArenaCoord(e.x, ARENA_HALF_W),
        ny: normalizeArenaCoord(e.y, ARENA_HALF_H),
        kind: e.kind,
      });
    }
    const heartBlips: Array<{ nx: number; ny: number }> = [];
    for (const p of this.pickups) {
      if (p.kind === 'heart' || p.kind === 'magnet' || p.kind === 'chest') {
        heartBlips.push({
          nx: normalizeArenaCoord(p.x, ARENA_HALF_W),
          ny: normalizeArenaCoord(p.y, ARENA_HALF_H),
        });
      }
    }

    const activePassives = (Object.keys(this.passives) as PassiveId[])
      .filter((id) => this.passives[id] > 0)
      .map((id) => ({
        id,
        level: this.passives[id],
        color: PASSIVE_COLORS[id],
      }));

    const bossKind: BossVariant =
      boss && isBossKind(boss.kind) ? boss.kind : 'boss';
    const diff = computeWaveDifficulty(this.elapsedSeconds, this.mapId, this.campaignStage, this.difficulty);
    const dashReadyRatio =
      this.dashCooldownTimer > 0
        ? Math.max(0, 1 - this.dashCooldownTimer / DASH_COOLDOWN)
        : this.stamina >= DASH_STAMINA_COST
          ? 1
          : Math.min(0.95, Math.max(0, this.stamina / DASH_STAMINA_COST));
    const maxStam = this.getEffectiveMaxStamina();

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      xp: Math.round(this.xp),
      xpToNext: Math.round(this.xpToNext),
      level: this.level,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      targetDurationSeconds: RUN_TARGET_SECONDS,
      kills: this.kills,
      score: Math.round(this.score),
      goldEarned: this.goldEarned,
      wave: computeWaveNumber(this.elapsedSeconds),
      subWaveCode: diff.subWaveCode,
      dashReadyRatio,
      stamina: Math.round(this.stamina),
      maxStamina: maxStam,
      isSprinting: this.isSprinting,
      sprintExhausted: this.sprintExhausted,
      mode: this.mode,
      difficulty: this.difficulty,
      mapId: this.mapId,
      campaignStage: this.campaignStage,
      campaignMaxStages: this.campaignQueue.length,
      stageTransitionLabel: this.stageTransitionLabel,
      weapons: this.weapons.map((w) => ({
        id: w.id,
        level: w.level,
        evolved: w.evolved,
        color: w.evolved ? '#f2cf7e' : WEAPON_COLORS[w.id],
      })),
      passives: activePassives,
      killStreak: this.killStreak,
      bossActive: Boolean(boss),
      bossKind,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? Math.round(boss.maxHp) : 1,
      minimap: {
        playerNx: normalizeArenaCoord(this.px, ARENA_HALF_W),
        playerNy: normalizeArenaCoord(this.py, ARENA_HALF_H),
        pillars: this.pillars.map((pl) => ({
          nx: normalizeArenaCoord(pl.x, ARENA_HALF_W),
          ny: normalizeArenaCoord(pl.y, ARENA_HALF_H),
        })),
        landmarks: this.landmarks.map((lm) => ({
          nx: normalizeArenaCoord(lm.x, ARENA_HALF_W),
          ny: normalizeArenaCoord(lm.y, ARENA_HALF_H),
          kind: lm.kind,
        })),
        enemies: enemyBlips,
        hearts: heartBlips,
      },
    });
  }

  private syncBossBar(dt: number): void {
    const boss = this.enemies.find((e) => e.koTimer === 0 && isBossKind(e.kind));
    if (!boss) {
      this.bossBar = null;
      this.bossBarEntityId = null;
      return;
    }
    if (!this.bossBar || this.bossBarEntityId !== boss.id) {
      const theme = BOSS_THEMES[toBossKey(boss.kind as BossVariant)];
      this.bossBar = createBossBar(theme);
      this.bossBarEntityId = boss.id;
    }
    this.bossBar.update(dt, Math.max(0, boss.hp), Math.max(1, boss.maxHp));
  }

  private emitFrameTelemetry(): void {
    const cb = this.callbacks.onFrameTelemetry;
    if (!cb) return;

    let eIdx = 0;
    let regularCount = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.koTimer > 0) continue;
      const boss = isBossKind(e.kind);
      const elite = !boss && (e.isElite || e.kind === 'golem' || e.kind === 'shieldman');
      if (!boss && !elite) {
        if (regularCount >= 85) continue;
        regularCount++;
      }
      const kind: 'normal' | 'elite' | 'boss' = boss ? 'boss' : elite ? 'elite' : 'normal';
      if (eIdx < this.liveEnemiesBuffer.length) {
        const slot = this.liveEnemiesBuffer[eIdx];
        slot.x = e.x;
        slot.y = e.y;
        slot.kind = kind;
      } else {
        this.liveEnemiesBuffer.push({ x: e.x, y: e.y, kind });
      }
      eIdx++;
    }
    this.liveEnemiesBuffer.length = eIdx;

    let hIdx = 0;
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (p.kind !== 'heart' && p.kind !== 'magnet' && p.kind !== 'chest') continue;
      if (hIdx < this.liveHeartsBuffer.length) {
        const slot = this.liveHeartsBuffer[hIdx];
        slot.x = p.x;
        slot.y = p.y;
      } else {
        this.liveHeartsBuffer.push({ x: p.x, y: p.y });
      }
      hIdx++;
    }
    this.liveHeartsBuffer.length = hIdx;

    const maxStam = Math.max(1, this.getEffectiveMaxStamina());
    const t = this.liveTelemetry;
    t.hp = Math.max(0, this.hp);
    t.maxHp = Math.max(1, this.maxHp);
    t.energy = Math.max(0, Math.min(1, this.stamina / maxStam));
    t.dashCooldownLeft =
      this.dashCooldownTimer > 0
        ? Math.max(0, Math.min(1, this.dashCooldownTimer / DASH_COOLDOWN))
        : 0;
    t.xp = this.xp;
    t.xpNext = Math.max(1, this.xpToNext);
    t.level = this.level;
    t.playerX = this.px;
    t.playerY = this.py;
    t.dirX = this.facingX;
    t.dirY = this.facingY;
    t.enemies = this.liveEnemiesBuffer;
    t.hearts = this.liveHeartsBuffer;
    t.torches = this.cachedMinimapTorches;

    cb(t);
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string
  ): void {
    const slot = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.size = size;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.color = color;
  }

  private spawnDamageText(x: number, y: number, text: string, color: string): void {
    const slot = this.damageTexts[this.damageTextCursor];
    this.damageTextCursor = (this.damageTextCursor + 1) % MAX_DAMAGE_TEXTS;
    slot.active = true;
    slot.x = x + (Math.random() - 0.5) * 14;
    slot.y = y;
    slot.vy = -42;
    slot.text = text;
    slot.color = color;
    slot.life = 0.55;
    slot.maxLife = 0.55;
  }

  private spawnLightningArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    evolved = false
  ): void {
    const slot = this.lightningArcs[this.lightningCursor];
    this.lightningCursor = (this.lightningCursor + 1) % MAX_LIGHTNING_ARCS;
    slot.active = true;
    slot.x1 = x1;
    slot.y1 = y1;
    slot.x2 = x2;
    slot.y2 = y2;
    slot.life = 0.18;
    slot.color = color;
    slot.evolved = evolved;
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-4 * dt);
      p.vy *= Math.exp(-4 * dt);
    }
  }

  private updateDamageTexts(dt: number): void {
    for (const t of this.damageTexts) {
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
    }
  }

  private updateLightningArcs(dt: number): void {
    for (const arc of this.lightningArcs) {
      if (!arc.active) continue;
      arc.life -= dt;
      if (arc.life <= 0) arc.active = false;
    }
  }

  private updateNovaRings(dt: number): void {
    for (let i = this.novaRings.length - 1; i >= 0; i--) {
      const r = this.novaRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.novaRings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      r.radius = 20 + (r.maxRadius - 20) * p;
    }
  }

  private collectVisibleLights(nowSec: number): LightSource[] {
    const lights = this.frameLights;
    lights.length = 0;

    if (this.state !== 'title') {
      const playerLightRadius =
        195 + this.passives.eye * 18 + this.metaUpgrades.soulLamp * 18;
      lights.push({
        x: this.px,
        y: this.py,
        radius: playerLightRadius,
        color: '#ffcf8a',
        flicker: 0.05,
      });

      const lamp = this.weapons.find((w) => w.id === 'lamp');
      if (lamp) {
        const stats = this.getWeaponStats(lamp);
        for (let i = 0; i < stats.count; i++) {
          const a = this.lampAngle + (i / stats.count) * Math.PI * 2;
          lights.push({
            x: this.px + Math.cos(a) * 68,
            y: this.py + Math.sin(a) * 68,
            radius: lamp.evolved ? 175 : 135,
            color: lamp.evolved ? '#ffd24a' : '#ffcf8a',
            flicker: 0.08,
          });
        }
      }
    } else {
      // Soft atmospheric spotlight at sanctuary center pedestal
      lights.push({
        x: this.camX,
        y: this.camY - 20,
        radius: 235,
        color: '#ffcf8a',
        flicker: 0.05,
      });
    }

    const halfW = this.viewW * 0.5 + 260;
    const halfH = this.viewH * 0.5 + 260;

    for (const p of this.pillars) {
      if (Math.abs(p.x - this.camX) > halfW || Math.abs(p.y - this.camY) > halfH) continue;
      const spec = PROP_LIGHT_SPECS[p.kind];
      if (spec) {
        lights.push({
          x: p.x,
          y: p.y - 8,
          radius: spec[0],
          color: spec[1],
          flicker: spec[2],
        });
      }
    }

    for (const d of this.decors) {
      if (Math.abs(d.x - this.camX) > halfW || Math.abs(d.y - this.camY) > halfH) continue;
      const spec = PROP_LIGHT_SPECS[d.kind];
      if (spec) {
        lights.push({
          x: d.x,
          y: d.y - 4,
          radius: spec[0],
          color: spec[1],
          flicker: spec[2],
        });
      }
    }

    for (const lm of this.landmarks) {
      if (Math.abs(lm.x - this.camX) > halfW || Math.abs(lm.y - this.camY) > halfH) continue;
      if (lm.kind === 'forge') {
        lights.push({ x: lm.x, y: lm.y, radius: 195, color: '#ff6a2a', flicker: 0.12 });
      } else if (lm.kind === 'crystal') {
        lights.push({ x: lm.x, y: lm.y, radius: 155, color: '#5aa8a0', flicker: 0.06 });
      } else {
        lights.push({ x: lm.x, y: lm.y, radius: 130, color: '#f2cf7e', flicker: 0.04 });
      }
    }

    if (this.mapId === 'foundry') {
      const minX = Math.floor((this.camX - halfW) / 220) * 220;
      const maxX = Math.ceil((this.camX + halfW) / 220) * 220;
      if (Math.abs(360 - this.camY) <= halfH) {
        for (let lx = minX; lx <= maxX; lx += 220) {
          lights.push({ x: lx, y: 360, radius: 165, color: '#ff6a2a', flicker: 0.14 });
        }
      }
      for (const trap of this.traps) {
        if (trap.phase === 'erupt' && Math.abs(trap.x - this.camX) <= halfW && Math.abs(trap.y - this.camY) <= halfH) {
          lights.push({
            x: trap.x,
            y: trap.y,
            radius: 120 + Math.sin(nowSec * 9) * 12,
            color: '#ffb070',
            flicker: 0.16,
          });
        }
      }
    }

    const activeBoss = this.enemies.find((e) => e.koTimer === 0 && isBossKind(e.kind));
    if (activeBoss) {
      const bossColor =
        activeBoss.kind === 'treantBoss'
          ? '#9be03c'
          : activeBoss.kind === 'crimsonBoss'
            ? '#ff4a3a'
            : activeBoss.kind === 'overlord'
              ? '#ffc52e'
              : activeBoss.kind === 'bangHau'
                ? '#7dd3fc'
                : activeBoss.kind === 'viemMa'
                  ? '#ff6b2b'
                  : activeBoss.kind === 'docHau'
                    ? '#22c55e'
                    : activeBoss.kind === 'loiVuong'
                      ? '#fde047'
                      : '#b45cff';
      lights.push({
        x: activeBoss.x,
        y: activeBoss.y,
        radius: 210,
        color: bossColor,
        flicker: 0.07,
      });
    }

    return lights;
  }

  private renderLightingAndEyes(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    nowSec: number,
    overrideEyeList?: Array<{ name: SpriteName; x: number; y: number; scale: number; facingRight: boolean }>
  ): void {
    const mapCfg = MAP_CONFIGS[this.mapId];
    const ambAlpha = this.state === 'title' ? Math.min(0.84, mapCfg.ambientAlpha + 0.16) : mapCfg.ambientAlpha;
    const lights = this.collectVisibleLights(nowSec);
    if (lights.length > 10) {
      lights.sort((a, b) => {
        const da = (a.x - camX) * (a.x - camX) + (a.y - camY) * (a.y - camY);
        const db = (b.x - camX) * (b.x - camX) + (b.y - camY) * (b.y - camY);
        return da - db;
      });
      lights.length = 10;
    }
    const lctx = this.lightmapCtx;
    const lmW = this.lightmapCanvas.width;
    const lmH = this.lightmapCanvas.height;

    if (lctx && lmW > 0 && lmH > 0) {
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, lmW, lmH);
      lctx.globalAlpha = ambAlpha;
      lctx.fillStyle = mapCfg.ambientColor;
      lctx.fillRect(0, 0, lmW, lmH);

      lctx.globalCompositeOperation = 'destination-out';
      lctx.globalAlpha = 1;
      const halfScreenW = this.width * 0.5;
      const halfScreenH = this.height * 0.5;
      const zoom = this.cameraZoom;
      for (const l of lights) {
        const sx = (l.x - camX) * zoom + halfScreenW;
        const sy = (l.y - camY) * zoom + halfScreenH;
        const f = 1 + Math.sin(nowSec * 9 + l.x) * l.flicker;
        const r = l.radius * f * zoom;
        lctx.drawImage(this.lightCutoutCanvas, (sx - r) * 0.5, (sy - r) * 0.5, r, r);
      }

      // Draw darkness layer in screen space
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.lightmapCanvas, 0, 0, this.width, this.height);

      // Additive warm blooms around light anchors
      ctx.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        const sx = (l.x - camX) * zoom + halfScreenW;
        const sy = (l.y - camY) * zoom + halfScreenH;
        const r = l.radius * 1.32 * zoom * (1 + Math.sin(nowSec * 9 + l.x) * l.flicker);
        ctx.globalAlpha = 0.28 * Math.min(1, ambAlpha * 1.5);
        ctx.drawImage(this.getBloomCanvas(l.color), sx - r * 0.5, sy - r * 0.5, r, r);
      }
      ctx.restore();
    }

    // Additive glowing eyes drawn AFTER darkness so monsters lurk visibly in shadow!
    const halfViewW = this.viewW * 0.5 + 120;
    const halfViewH = this.viewH * 0.5 + 120;
    const ambEyeScale = Math.min(1, 0.45 + ambAlpha * 1.15);
    const lightCount = lights.length;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (overrideEyeList) {
      for (let i = 0; i < overrideEyeList.length; i++) {
        const e = overrideEyeList[i];
        if (!EYE_GLOW_SPECS[e.name]) continue;
        let lit = 0;
        for (let li = 0; li < lightCount; li++) {
          const l = lights[li];
          const dx = e.x - l.x;
          const dy = e.y - l.y;
          const maxR = l.radius * 0.9;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxR * maxR) {
            const ratio = 1 - Math.sqrt(dSq) / maxR;
            if (ratio > lit) lit = ratio;
          }
        }
        const blink = Math.sin(nowSec * 1.7 + e.x) > 0.97 ? 0.18 : 1;
        const eyeAlpha = (0.35 + 0.65 * (1 - lit)) * blink;
        const eyeRes = getEyeGlowCanvas(e.name, e.scale);
        const bodySprite = getSprite(e.name, e.scale);
        if (eyeRes) {
          ctx.globalAlpha = eyeAlpha > 1 ? 1 : eyeAlpha;
          ctx.drawImage(
            eyeRes.canvas,
            Math.round(e.x - bodySprite.width * 0.5 - eyeRes.pad),
            Math.round(e.y - bodySprite.height * 0.5 - eyeRes.pad)
          );
        }
      }
    } else {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.koTimer > 0 || isBossKind(e.kind)) continue;
        if (Math.abs(e.x - camX) > halfViewW || Math.abs(e.y - camY) > halfViewH) continue;
        const spriteName = this.getEnemySpriteName(e);
        if (!EYE_GLOW_SPECS[spriteName]) continue;
        const scale = e.kind === 'golem' || e.kind === 'shieldman' ? 4 : 3;
        const eyeRes = getEyeGlowCanvas(spriteName, scale);
        if (!eyeRes) continue;

        let lit = 0;
        for (let li = 0; li < lightCount; li++) {
          const l = lights[li];
          const dx = e.x - l.x;
          const dy = e.y - l.y;
          const maxR = l.radius * 0.9;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxR * maxR) {
            const ratio = 1 - Math.sqrt(dSq) / maxR;
            if (ratio > lit) lit = ratio;
          }
        }
        const blink = Math.sin(nowSec * 1.7 + e.x) > 0.97 ? 0.16 : 1;
        const alpha = Math.min(1, (0.32 + 0.68 * (1 - lit)) * blink * ambEyeScale);
        const bodySprite = getSprite(spriteName, scale);
        const hop = Math.abs(Math.sin(e.stridePhase)) * (e.kind === 'slime' ? 4 : 2);
        const drawX = Math.round(e.x);
        const drawY = Math.round(e.y - hop);
        const offsetX = Math.round(-bodySprite.width * 0.5 - eyeRes.pad);
        const offsetY = Math.round(-bodySprite.height * 0.5 - eyeRes.pad);
        const shouldFlip =
          (e.kind === 'wasp' ||
            e.kind === 'cultist' ||
            e.kind === 'shieldman' ||
            e.kind === 'bomber' ||
            e.kind === 'leech' ||
            e.kind === 'mender' ||
            e.kind === 'bat' ||
            e.kind === 'skeleton' ||
            e.kind === 'wraith' ||
            e.kind === 'spider') &&
          e.aimX < 0;

        ctx.globalAlpha = alpha;
        if (shouldFlip) {
          ctx.save();
          ctx.translate(drawX, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(eyeRes.canvas, offsetX, offsetY);
          ctx.restore();
        } else {
          ctx.drawImage(eyeRes.canvas, drawX + offsetX, drawY + offsetY);
        }
      }
    }
    ctx.restore();
  }

  private renderTitleBackdrop(): void {
    const ctx = this.ctx;
    const nowSec = performance.now() * 0.001;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.scale(this.cameraZoom, this.cameraZoom);
    ctx.translate(-this.camX, -this.camY);
    this.renderArenaFloor(ctx);
    this.renderRampartsAndTraps(ctx);
    this.renderDepthSortedWorld(ctx);

    // Draw subtle prowling silhouette monsters in outer shadows for Main Menu drama
    const eyeTargets: Array<{ name: SpriteName; x: number; y: number; scale: number; facingRight: boolean }> = [];
    for (const m of this.titleShowcaseEnemies) {
      const mx = m.x + Math.cos(nowSec * 0.7 + m.phase) * 32;
      const my = m.y + Math.sin(nowSec * 0.9 + m.phase) * 20;
      const spr = getSprite(m.kind, m.scale);
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(spr, Math.round(mx - spr.width / 2), Math.round(my - spr.height / 2));
      ctx.restore();
      eyeTargets.push({ name: m.kind, x: mx, y: my, scale: m.scale, facingRight: mx < this.camX });
    }

    this.renderParticles(ctx);
    this.renderLightingAndEyes(ctx, this.camX, this.camY, nowSec, eyeTargets);
    ctx.restore();

    if (this.vignetteCanvas) {
      ctx.drawImage(this.vignetteCanvas, 0, 0, this.canvas.width, this.canvas.height);
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const nowSec = performance.now() * 0.001;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, this.width, this.height);

    const shakeMag = this.screenShakeEnabled ? this.trauma * this.trauma * 11 : 0;
    const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const effectiveCamX = this.camX - shakeX;
    const effectiveCamY = this.camY - shakeY;

    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.scale(this.cameraZoom, this.cameraZoom);
    ctx.translate(-effectiveCamX, -effectiveCamY);

    this.renderArenaFloor(ctx);
    this.renderRampartsAndTraps(ctx);
    this.renderMines(ctx, nowSec);
    this.renderNovaRings(ctx);
    this.renderTelegraphs(ctx);
    for (const e of this.enemies) {
      if (e.koTimer === 0 && isBossKind(e.kind)) {
        e.bossSkill?.drawGround(ctx, 0, 0);
      }
    }
    this.renderDashGhosts(ctx);
    this.renderDepthSortedWorld(ctx);
    for (const e of this.enemies) {
      if (e.koTimer === 0 && isBossKind(e.kind)) {
        e.bossSkill?.drawTop(ctx, 0, 0);
      }
    }
    this.renderOrbitingWeapons(ctx, nowSec);
    this.renderFlailSwings(ctx);
    this.renderProjectiles(ctx);
    this.renderLightningArcs(ctx);
    this.renderParticles(ctx);
    this.renderAmbientOverlay(ctx);

    // Darkness pass + colored blooms + additive glowing enemy eyes
    this.renderLightingAndEyes(ctx, effectiveCamX, effectiveCamY, nowSec);

    // Damage numbers sit sharply above darkness
    this.renderDamageTexts(ctx);

    ctx.restore();

    if (this.vignetteCanvas) {
      ctx.drawImage(this.vignetteCanvas, 0, 0, this.canvas.width, this.canvas.height);
    }

    if (
      this.state === 'playing' &&
      this.hp > 0 &&
      this.hp / this.maxHp <= 0.32 &&
      this.lowHpVignetteCanvas
    ) {
      const pulseAlpha = 0.52 + Math.sin(performance.now() * 0.0085) * 0.32;
      ctx.save();
      ctx.globalAlpha = Math.max(0.2, Math.min(0.95, pulseAlpha));
      ctx.drawImage(this.lowHpVignetteCanvas, 0, 0, this.canvas.width, this.canvas.height);
      ctx.restore();
    }

    if (this.state === 'playing') {
      this.renderBossDirectionIndicator(ctx);
      if (this.bossBar) {
        const bossScale = Math.min(2, (this.width * 0.45) / 240, (this.height * 0.2) / 60);
        const bossTopY = Math.max(8, this.safeTopInset + 4);
        ctx.save();
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.bossBar.draw(ctx, this.width * 0.5, bossTopY, bossScale);
        ctx.restore();
      }
    }
  }

  private renderBossDirectionIndicator(ctx: CanvasRenderingContext2D): void {
    const boss = this.enemies.find((e) => isBossKind(e.kind) && e.koTimer === 0);
    if (!boss) return;
    const dx = boss.x - this.camX;
    const dy = boss.y - this.camY;
    if (Math.abs(dx) <= this.viewW * 0.48 && Math.abs(dy) <= this.viewH * 0.48) {
      return;
    }
    const angle = Math.atan2(dy, dx);
    const pad = 54;
    const rx = this.width * 0.5 - pad;
    const ry = this.height * 0.5 - pad;
    const scale = Math.min(rx / Math.max(1, Math.abs(Math.cos(angle))), ry / Math.max(1, Math.abs(Math.sin(angle))));
    const ix = (this.width * 0.5 + Math.cos(angle) * scale) * this.dpr;
    const iy = (this.height * 0.5 + Math.sin(angle) * scale) * this.dpr;

    ctx.save();
    ctx.translate(ix, iy);
    ctx.scale(this.dpr, this.dpr);
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = '#0c0d0b';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d95b5b';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const skull = getSprite('skull', 2);
    ctx.drawImage(skull, Math.round(-skull.width / 2), Math.round(-skull.height / 2 - 18));
    ctx.restore();
  }

  private renderArenaFloor(ctx: CanvasRenderingContext2D): void {
    const viewMinX = Math.max(-ARENA_HALF_W, Math.floor(this.camX - this.viewW * 0.5 - 32));
    const viewMinY = Math.max(-ARENA_HALF_H, Math.floor(this.camY - this.viewH * 0.5 - 32));
    const viewMaxX = Math.min(ARENA_HALF_W, Math.ceil(this.camX + this.viewW * 0.5 + 32));
    const viewMaxY = Math.min(ARENA_HALF_H, Math.ceil(this.camY + this.viewH * 0.5 + 32));
    const viewW = Math.max(0, viewMaxX - viewMinX);
    const viewH = Math.max(0, viewMaxY - viewMinY);

    const pat = this.floorPatterns[this.mapId];
    if (viewW > 0 && viewH > 0) {
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(viewMinX, viewMinY, viewW, viewH);
      } else {
        ctx.fillStyle = '#181c18';
        ctx.fillRect(viewMinX, viewMinY, viewW, viewH);
      }
    }

    if (this.mapId === 'courtyard') {
      ctx.strokeStyle = '#2a312a';
      ctx.lineWidth = 8;
      ctx.strokeRect(-140, -105, 280, 210);
      ctx.strokeRect(-82, -62, 164, 124);
      ctx.strokeStyle = '#262d24';
      ctx.lineWidth = 4;
      ctx.strokeRect(-620, -460, 1240, 920);
    } else if (this.mapId === 'cathedral') {
      // Grand crimson & brass central cathedral carpet runner
      const rx = viewMinX;
      const rw = viewW;
      if (rw > 0) {
        if (Math.abs(this.camX) < this.viewW * 0.5 + 120) {
          ctx.fillStyle = '#3a1a1e';
          ctx.fillRect(-90, viewMinY, 180, viewH);
          ctx.fillStyle = '#b88a30';
          ctx.fillRect(-90, viewMinY, 4, viewH);
          ctx.fillRect(86, viewMinY, 4, viewH);
        }
        ctx.fillStyle = '#3a1a1e';
        ctx.fillRect(rx, -70, rw, 140);
        ctx.fillStyle = '#b88a30';
        ctx.fillRect(rx, -70, rw, 4);
        ctx.fillRect(rx, 66, rw, 4);
      }
    } else if (this.mapId === 'foundry') {
      // Molten lava channel cutting horizontally across foundry arena
      if (viewW > 0 && 396 >= viewMinY && 324 <= viewMaxY) {
        ctx.fillStyle = '#5a1a08';
        ctx.fillRect(viewMinX, 328, viewW, 64);
        ctx.fillStyle = '#a8420e';
        ctx.fillRect(viewMinX, 340, viewW, 40);
        ctx.fillStyle = '#ff7a2a';
        ctx.fillRect(viewMinX, 352, viewW, 16);
      }
    } else if (this.mapId === 'caverns') {
      ctx.strokeStyle = '#2a4a48';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 190, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(56, 86, 110, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 210, 140, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle =
      this.mapId === 'foundry'
        ? '#5a2210'
        : this.mapId === 'cathedral'
          ? '#322b3e'
          : this.mapId === 'tundra'
            ? '#334a5e'
            : this.mapId === 'caverns'
              ? '#243a3c'
              : '#3b372c';
    ctx.lineWidth = 20;
    ctx.strokeRect(-ARENA_HALF_W - 10, -ARENA_HALF_H - 10, ARENA_HALF_W * 2 + 20, ARENA_HALF_H * 2 + 20);
    ctx.strokeStyle =
      this.mapId === 'foundry'
        ? '#b84a18'
        : this.mapId === 'cathedral'
          ? '#6a4e2a'
          : this.mapId === 'tundra'
            ? '#648aa8'
            : this.mapId === 'caverns'
              ? '#4a7a78'
              : '#625844';
    ctx.lineWidth = 4;
    ctx.strokeRect(-ARENA_HALF_W, -ARENA_HALF_H, ARENA_HALF_W * 2, ARENA_HALF_H * 2);
  }

  private renderRampartsAndTraps(ctx: CanvasRenderingContext2D): void {
    const viewLeft = this.camX - this.viewW * 0.5 - 90;
    const viewRight = this.camX + this.viewW * 0.5 + 90;
    const viewTop = this.camY - this.viewH * 0.5 - 90;
    const viewBottom = this.camY + this.viewH * 0.5 + 90;

    if (this.mapId === 'courtyard') {
      const wallSprite = getSprite('wall', 4);
      const step = wallSprite.width - 4;
      if (-ARENA_HALF_H >= viewTop - 60 && -ARENA_HALF_H <= viewBottom + 60) {
        for (let wx = -ARENA_HALF_W; wx < ARENA_HALF_W; wx += step) {
          if (wx + step < viewLeft || wx > viewRight) continue;
          ctx.drawImage(wallSprite, wx, -ARENA_HALF_H);
        }
      }
      if (-360 >= viewTop - 60 && -360 <= viewBottom + 60) {
        for (let wx = -560; wx <= 480; wx += step) {
          if (wx > -140 && wx < 80) continue;
          if (wx + step < viewLeft || wx > viewRight) continue;
          ctx.drawImage(wallSprite, wx, -365);
        }
      }
    }

    if (this.traps.length > 0 && (MAP_CONFIGS[this.mapId].hasTraps || MAP_CONFIGS[this.mapId].hasVents)) {
      const time = performance.now() * 0.001;
      const isFoundry = MAP_CONFIGS[this.mapId].hasVents;
      const offSpr = getSprite(isFoundry ? 'ventOff' : 'spikeOff', isFoundry ? 4 : 3);
      const onSpr = getSprite(isFoundry ? 'ventOn' : 'spikeOn', isFoundry ? 4 : 3);
      for (const trap of this.traps) {
        if (trap.x < viewLeft || trap.x > viewRight || trap.y < viewTop || trap.y > viewBottom) {
          continue;
        }
        if (trap.phase === 'erupt') {
          ctx.drawImage(onSpr, Math.round(trap.x - onSpr.width / 2), Math.round(trap.y - onSpr.height / 2));
        } else {
          if (trap.phase === 'telegraph') {
            ctx.fillStyle = `rgba(220, 60, 40, ${0.28 + 0.25 * Math.sin(time * 30)})`;
            ctx.fillRect(Math.round(trap.x - 24), Math.round(trap.y - 14), 48, 28);
          }
          ctx.drawImage(offSpr, Math.round(trap.x - offSpr.width / 2), Math.round(trap.y - offSpr.height / 2));
        }
      }
    }
  }

  private renderMines(ctx: CanvasRenderingContext2D, nowSec: number): void {
    for (const m of this.mines) {
      const spr = getSprite(m.evolved ? 'mineEvo' : 'mine', 3);
      ctx.drawImage(spr, Math.round(m.x - spr.width / 2), Math.round(m.y - spr.height / 2));
      if (m.armTimer <= 0 && Math.floor(nowSec * 6) % 2 === 0) {
        ctx.strokeStyle = m.evolved ? 'rgba(255,203,87,0.45)' : 'rgba(255,74,58,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius * 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private renderFlailSwings(ctx: CanvasRenderingContext2D): void {
    for (const s of this.flailSwings) {
      const ratio = s.life / s.maxLife;
      const sweepOffset = (1 - ratio - 0.5) * 2.2;
      const curA = s.angle + sweepOffset;
      const bx = Math.round(this.px + Math.cos(curA) * (s.radius * 0.85));
      const by = Math.round(this.py + Math.sin(curA) * (s.radius * 0.85));
      ctx.save();
      ctx.globalAlpha = ratio;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.px, this.py);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.strokeStyle = s.evolved ? '#ffcb57' : '#cbd5e1';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(this.px, this.py, s.radius * 0.85, curA - 0.85, curA);
      ctx.stroke();
      const spr = getSprite(s.evolved ? 'flailEvo' : 'flail', 3);
      ctx.drawImage(spr, Math.round(bx - spr.width / 2), Math.round(by - spr.height / 2));
      ctx.restore();
    }
  }

  private renderDashGhosts(ctx: CanvasRenderingContext2D): void {
    if (this.dashGhosts.length === 0) return;
    const spriteName = HERO_SPRITES[this.heroId];
    for (const ghost of this.dashGhosts) {
      const sprite = getWhiteSprite(spriteName, 3, ghost.frame);
      ctx.save();
      ctx.globalAlpha = Math.max(0, ghost.alpha);
      ctx.translate(Math.round(ghost.x), Math.round(ghost.y));
      ctx.scale(ghost.dir, 1);
      ctx.drawImage(sprite, Math.round(-sprite.width / 2), Math.round(-sprite.height / 2));
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  private pushRenderEntry(y: number, kind: 0 | 1 | 2 | 3 | 4 | 5, index: number): void {
    if (this.renderQueueLen < this.renderQueue.length) {
      const slot = this.renderQueue[this.renderQueueLen++];
      slot.y = y;
      slot.kind = kind;
      slot.index = index;
    } else {
      this.renderQueue.push({ y, kind, index });
      this.renderQueueLen++;
    }
  }

  private renderDepthSortedWorld(ctx: CanvasRenderingContext2D): void {
    const halfW = this.viewW * 0.5 + 160;
    const halfH = this.viewH * 0.5 + 160;
    const nowSec = performance.now() * 0.001;
    const time = nowSec * 5;
    this.renderQueueLen = 0;

    for (let i = 0; i < this.decors.length; i++) {
      const d = this.decors[i];
      if (Math.abs(d.x - this.camX) <= halfW && Math.abs(d.y - this.camY) <= halfH) {
        this.pushRenderEntry(d.y, 0, i);
      }
    }

    for (let i = 0; i < this.pillars.length; i++) {
      const p = this.pillars[i];
      if (Math.abs(p.x - this.camX) <= halfW && Math.abs(p.y - this.camY) <= halfH) {
        this.pushRenderEntry(p.y + (p.kind === 'snowPine' || p.kind === 'tree' ? 28 : 14), 1, i);
      }
    }

    for (let i = 0; i < this.landmarks.length; i++) {
      const lm = this.landmarks[i];
      if (Math.abs(lm.x - this.camX) <= halfW && Math.abs(lm.y - this.camY) <= halfH) {
        this.pushRenderEntry(lm.y + 12, 5, i);
      }
    }

    for (let i = 0; i < this.pickups.length; i++) {
      const item = this.pickups[i];
      if (Math.abs(item.x - this.camX) <= halfW && Math.abs(item.y - this.camY) <= halfH) {
        this.pushRenderEntry(item.y, 2, i);
      }
    }

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (Math.abs(e.x - this.camX) <= halfW && Math.abs(e.y - this.camY) <= halfH) {
        this.pushRenderEntry(e.y, 3, i);
      }
    }

    if (this.state !== 'title') {
      this.pushRenderEntry(this.py, 4, 0);
    }

    for (let i = 1; i < this.renderQueueLen; i++) {
      const cur = this.renderQueue[i];
      let j = i - 1;
      while (j >= 0 && this.renderQueue[j].y > cur.y) {
        this.renderQueue[j + 1] = this.renderQueue[j];
        j--;
      }
      this.renderQueue[j + 1] = cur;
    }

    const bellSprite = getSprite('bellTower', 4);
    const forgeSprite = getSprite('lavaForge', 4);
    const crystalSprite = getSprite('crystalNode', 4);

    for (let i = 0; i < this.renderQueueLen; i++) {
      const entry = this.renderQueue[i];
      if (entry.kind === 0) {
        const d = this.decors[entry.index];
        const sprite = getSprite(d.kind, d.scale);
        ctx.drawImage(sprite, Math.round(d.x - sprite.width / 2), Math.round(d.y - sprite.height / 2));
      } else if (entry.kind === 1) {
        const p = this.pillars[entry.index];
        const spr = getSprite(p.kind, p.scale);
        ctx.fillStyle = 'rgba(0,0,0,0.46)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 22, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(spr, Math.round(p.x - spr.width / 2), Math.round(p.y - spr.height / 2 - 4));
        if (p.kind === 'torch' || p.kind === 'candelabra') {
          const f = Math.round(Math.sin(time * 2.4 + p.glowPhase) * 2);
          ctx.fillStyle = '#fae596';
          ctx.fillRect(Math.round(p.x - 2), Math.round(p.y - 24 + f), 4, 4);
        }
      } else if (entry.kind === 5) {
        const lm = this.landmarks[entry.index];
        if (lm.kind === 'bell') {
          ctx.strokeStyle = `rgba(255, 203, 87, ${0.22 + lm.activeFlash * 0.6})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(lm.x, lm.y + 10, 28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.drawImage(bellSprite, Math.round(lm.x - bellSprite.width / 2), Math.round(lm.y - bellSprite.height / 2));
        } else if (lm.kind === 'forge') {
          if (lm.timer > 2.8) {
            ctx.fillStyle = 'rgba(255, 110, 30, 0.25)';
            ctx.beginPath();
            ctx.arc(lm.x, lm.y, 70, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.drawImage(forgeSprite, Math.round(lm.x - forgeSprite.width / 2), Math.round(lm.y - forgeSprite.height / 2));
        } else {
          if (lm.timer <= 0) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(lm.x, lm.y, 26 + Math.sin(nowSec * 5 + lm.phase) * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.drawImage(crystalSprite, Math.round(lm.x - crystalSprite.width / 2), Math.round(lm.y - crystalSprite.height / 2));
        }
      } else if (entry.kind === 2) {
        this.drawPickupItem(ctx, this.pickups[entry.index], nowSec);
      } else if (entry.kind === 3) {
        this.drawEnemy(ctx, this.enemies[entry.index], nowSec);
      } else {
        this.renderPlayer(ctx);
      }
    }
  }

  private drawPickupItem(ctx: CanvasRenderingContext2D, item: PickupEntity, nowSec: number): void {
    const bob = Math.sin(item.bobSeed) * 2.5;
    const x = Math.round(item.x);
    const y = Math.round(item.y + bob);

    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(x, Math.round(item.y + 9), item.kind === 'chest' ? 16 : 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'heart') {
      const pulse = 1 + 0.08 * Math.sin(nowSec * 8 + item.bobSeed);
      const sprite = getSprite('heart', 3);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pulse, pulse);
      ctx.drawImage(sprite, Math.round(-sprite.width / 2), Math.round(-sprite.height / 2));
      ctx.restore();
    } else if (item.kind === 'magnet') {
      const sprite = getSprite('magnet', 3);
      ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
    } else if (item.kind === 'coin') {
      const spin = Math.max(0.18, Math.abs(Math.cos(nowSec * 3.4 + item.bobSeed)));
      const sprite = getSprite('coin', 2);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(spin, 1);
      ctx.drawImage(sprite, Math.round(-sprite.width / 2), Math.round(-sprite.height / 2));
      ctx.restore();
    } else if (item.kind === 'chest') {
      const sprite = getSprite('chest', 4);
      ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
      const twinkle = Math.max(0, Math.sin(nowSec * 3.5 + item.bobSeed));
      if (twinkle > 0.15) {
        ctx.fillStyle = '#fff6cc';
        const arm = Math.round(5 * twinkle);
        ctx.fillRect(x + 12 - arm, y - 14, arm * 2, 2);
        ctx.fillRect(x + 11, y - 15 - arm, 2, arm * 2);
      }
    } else {
      const tier = item.kind === 'xp_gold' ? 'gold' : item.kind === 'xp_cyan' ? 'cyan' : 'green';
      const sprite = getGemTierSprite(tier, 2);
      ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
    }
  }

  private renderNovaRings(ctx: CanvasRenderingContext2D): void {
    const halfW = this.width * 0.5 + 240;
    const halfH = this.height * 0.5 + 240;
    for (const r of this.novaRings) {
      if (Math.abs(r.x - this.camX) > halfW || Math.abs(r.y - this.camY) > halfH) continue;
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = r.dualRing ? 8 : 5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (r.dualRing && r.radius > 14) {
        ctx.strokeStyle = '#7fd04a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(1, r.radius - 13), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  private renderTelegraphs(ctx: CanvasRenderingContext2D): void {
    const nowSec = performance.now() * 0.001;
    for (const e of this.enemies) {
      if (e.koTimer > 0 || e.aiState !== 'windup') continue;
      if (e.kind === 'wasp') {
        ctx.save();
        ctx.strokeStyle = '#d95b5b';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + e.aimX * 260, e.y + e.aimY * 260);
        ctx.stroke();
        ctx.restore();
      } else if (e.kind === 'cultist') {
        ctx.strokeStyle = '#c94a4a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 8 + Math.sin(nowSec * 30) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private getEnemySpriteName(e: EnemyEntity): SpriteName {
    if (e.kind === 'cultist') return 'mage';
    if (e.kind === 'slime') {
      return this.mapId === 'foundry' || this.mapId === 'cathedral'
        ? 'slimeAsh'
        : this.mapId === 'tundra' || this.mapId === 'caverns'
          ? 'slimeFog'
          : 'slime';
    }
    return e.kind as SpriteName;
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, nowSec: number): void {
    if (isBossKind(e.kind)) {
      const bossKey = toBossKey(e.kind);
      const bossScale = BOSS_CONFIG[bossKey].scale;
      ctx.save();
      if (e.koTimer > 0) {
        const ratio = Math.max(0, e.koTimer / 0.24);
        ctx.globalAlpha = ratio;
      }
      e.bossSprite?.draw(ctx, Math.round(e.x), Math.round(e.y), bossScale, {
        t: nowSec,
        attack: e.koTimer === 0 ? (e.bossAttack ?? 0) : 0,
        hit: e.hitFlashTimer > 0,
      });
      ctx.restore();
      if (e.koTimer === 0 && (e.frostTimer > 0 || e.burnTimer > 0)) {
        const statusSprite = getSprite(e.burnTimer > 0 ? 'burn' : 'frost', 2);
        ctx.drawImage(
          statusSprite,
          Math.round(e.x - statusSprite.width * 0.5),
          Math.round(e.y - 16 * bossScale - 14)
        );
      }
      return;
    }

    const isWindup = e.aiState === 'windup';
    const isDash = e.aiState === 'dash';
    const hop =
      e.koTimer > 0
        ? 0
        : Math.abs(Math.sin(e.stridePhase)) * (e.kind === 'slime' ? 4.5 : e.kind === 'bat' ? 3 : 2.2);
    const cx = Math.round(e.x);
    const cy = Math.round(e.y - hop);

    const r = e.radius;
    const shadowY = cy + r + hop - 2;
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(cx, shadowY, r * 0.92, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    if (e.isElite && e.koTimer === 0) {
      ctx.strokeStyle = 'rgba(242, 207, 126, 0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, shadowY, r * 1.38, r * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (e.koTimer === 0 && e.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, shadowY, r * 1.44, r * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const dxP = this.px - e.x;
    const dyP = this.py - e.y;
    const flash =
      e.hitFlashTimer > 0 ||
      (e.kind === 'bomber' && dxP * dxP + dyP * dyP < 9025 && Math.floor(nowSec * 14) % 2 === 0);
    const facingRight = e.aimX >= 0;

    const spriteName = this.getEnemySpriteName(e);
    const scale = e.kind === 'golem' || e.kind === 'shieldman' ? 4 : 3;
    const sprite = flash ? getWhiteSprite(spriteName, scale) : getSprite(spriteName, scale);
    const halfSprW = Math.round(sprite.width * 0.5);
    const halfSprH = Math.round(sprite.height * 0.5);

    const stride = Math.sin(e.stridePhase * 1.35);
    const strideLift = Math.max(0, Math.cos(e.stridePhase * 1.35));
    const flipX =
      (e.kind === 'wasp' ||
        e.kind === 'cultist' ||
        e.kind === 'shieldman' ||
        e.kind === 'bomber' ||
        e.kind === 'leech' ||
        e.kind === 'mender' ||
        e.kind === 'bat' ||
        e.kind === 'skeleton' ||
        e.kind === 'wraith' ||
        e.kind === 'spider') &&
      !facingRight;

    ctx.save();
    ctx.translate(cx, cy);

    if (e.koTimer > 0) {
      const ratio = Math.max(0, e.koTimer / 0.24);
      ctx.globalAlpha = ratio;
      ctx.scale(1.22 - ratio * 0.22, ratio * 0.85);
    } else {
      if (e.kind === 'wraith' && !flash) {
        ctx.globalAlpha = 0.78;
      }
      if (isDash) {
        ctx.rotate((facingRight ? 1 : -1) * 0.22);
        ctx.scale(1.12, 0.92);
      } else if (isWindup) {
        ctx.rotate(Math.sin(nowSec * 36) * 0.08);
        ctx.scale(0.95, 1.07);
      } else if (e.kind === 'skeleton' || e.kind === 'shieldman' || e.kind === 'golem' || e.kind === 'bomber') {
        ctx.rotate(stride * (e.kind === 'golem' ? 0.06 : 0.09));
      } else if (e.kind === 'spider' || e.kind === 'wasp' || e.kind === 'bat') {
        ctx.rotate(Math.sin(nowSec * 12 + e.id) * 0.08);
      }
    }

    if (flipX) {
      ctx.scale(-1, 1);
    } else if (e.kind === 'slime') {
      const sq = Math.sin(e.stridePhase * 1.4) * 0.1;
      ctx.scale(1 + sq, 1 - sq * 0.75);
    }

    // Articulated back-wings / spider legs / marching feet
    if (e.koTimer === 0) {
      if (e.kind === 'bat' || e.kind === 'wasp') {
        const wingBeat = Math.sin(nowSec * 24 + e.id) * 0.55;
        ctx.save();
        ctx.translate(-5, -3);
        ctx.rotate(-0.4 + wingBeat);
        ctx.fillStyle = '#0c0d0b';
        ctx.fillRect(-10, -3, 10, 5);
        ctx.fillStyle = e.kind === 'wasp' ? '#d9a441' : '#5f4b78';
        ctx.fillRect(-9, -2, 8, 3);
        ctx.restore();
      } else if (e.kind === 'spider') {
        ctx.strokeStyle = '#18141e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let leg = -1; leg <= 1; leg++) {
          const swing = Math.sin(e.stridePhase * 2 + leg * 1.6) * 4;
          ctx.moveTo(leg * 4, 2);
          ctx.lineTo(leg * 9 - 4, 10 + swing);
        }
        ctx.stroke();
      } else if (e.kind === 'skeleton' || e.kind === 'shieldman' || e.kind === 'golem' || e.kind === 'bomber') {
        const footSpread = e.kind === 'golem' ? 7 : 5;
        const stepAmp = 4;
        const footY = halfSprH - 4;
        const lx = Math.round(-footSpread + stride * stepAmp - 3);
        const ly = Math.round(footY - strideLift * 3);
        const rx = Math.round(footSpread - stride * stepAmp - 3);
        const ry = Math.round(footY - (1 - strideLift) * 3);
        ctx.fillStyle = '#0c0d0b';
        ctx.fillRect(lx, ly, 6, 5);
        ctx.fillRect(rx, ry, 6, 5);
        ctx.fillStyle =
          e.kind === 'skeleton'
            ? '#cbd5e1'
            : e.kind === 'golem'
              ? '#78716c'
              : '#3f3f46';
        ctx.fillRect(lx + 1, ly + 1, 4, 3);
        ctx.fillRect(rx + 1, ry + 1, 4, 3);
      }
    }

    ctx.drawImage(sprite, -halfSprW, -halfSprH);

    // Articulated front weapon / casting staff
    if (e.koTimer === 0) {
      if (e.kind === 'skeleton') {
        ctx.translate(9, 0);
        ctx.rotate(isWindup ? -0.9 : stride * 0.55);
        ctx.fillStyle = '#0c0d0b';
        ctx.fillRect(0, -10, 4, 12);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(1, -9, 2, 10);
      } else if (e.kind === 'cultist' || e.kind === 'mender') {
        const raise = isWindup ? -5 : Math.sin(nowSec * 5 + e.id) * 2;
        ctx.fillStyle = '#5c4028';
        ctx.fillRect(10, Math.round(-8 + raise), 3, 18);
        ctx.fillStyle = e.kind === 'mender' ? '#38bdf8' : '#ef4444';
        ctx.fillRect(9, Math.round(-11 + raise), 5, 5);
      }
    }

    ctx.restore();

    if (e.koTimer === 0 && e.isElite) {
      const star = getSprite('star', 2);
      ctx.drawImage(
        star,
        Math.round(cx - star.width * 0.5),
        Math.round(cy - halfSprH - 18 + Math.sin(nowSec * 4) * 2)
      );
    }

    if (e.koTimer === 0 && (e.frostTimer > 0 || e.burnTimer > 0)) {
      const statusSprite = getSprite(e.burnTimer > 0 ? 'burn' : 'frost', 2);
      ctx.drawImage(
        statusSprite,
        Math.round(cx - statusSprite.width * 0.5),
        Math.round(cy - halfSprH - (e.isElite ? 30 : 18))
      );
    }

    if (e.koTimer === 0 && e.kind === 'wasp' && isWindup) {
      ctx.font = '700 16px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0c0d0b';
      ctx.strokeText('!', cx, cy - r - 12);
      ctx.fillStyle = '#ff5a4a';
      ctx.fillText('!', cx, cy - r - 12);
    }

    if (e.koTimer === 0 && (e.hp < e.maxHp || e.shield > 0) && !isBossKind(e.kind)) {
      const bw = Math.max(26, r * 2);
      const bx = Math.round(cx - bw * 0.5);
      const by = cy - halfSprH - 7;
      ctx.fillStyle = '#0c0d0b';
      ctx.fillRect(bx - 1, by - 1, bw + 2, e.shield > 0 ? 7 : 5);
      ctx.fillStyle = '#3a1010';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = '#c43d3d';
      ctx.fillRect(bx, by, Math.max(2, Math.round(bw * (e.hp / e.maxHp))), 3);
      if (e.shield > 0 && e.maxShield > 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx, by + 3, Math.max(2, Math.round(bw * (e.shield / e.maxShield))), 2);
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const isDashing = this.dashTimer > 0;
    const isWalking = this.playerMoving && !isDashing;
    const dir = this.facingX >= 0 ? 1 : -1;
    const heroDef = HEROES[this.heroId];
    const bob = isDashing
      ? 0
      : isWalking
        ? Math.abs(Math.sin(this.walkPhase)) * (this.isSprinting ? 3.8 : 2.6)
        : Math.sin(this.idleClock * 3.0) * 1.1;
    const breathScaleY = isWalking || isDashing ? 1 : 1 + Math.sin(this.idleClock * 3.0) * 0.032;
    const breathScaleX = isWalking || isDashing ? 1 : 1 - Math.sin(this.idleClock * 3.0) * 0.018;
    const walkFrame = isWalking ? Math.floor(this.walkPhase) % 2 : 0;
    const spriteName = HERO_SPRITES[this.heroId];
    const flash = this.playerFlashTimer > 0;
    const sprite = flash ? getWhiteSprite(spriteName, 3, walkFrame) : getSprite(spriteName, 3, walkFrame);

    ctx.save();
    ctx.translate(Math.round(this.px), Math.round(this.py - bob));
    ctx.scale(this.squashX * breathScaleX, this.squashY * breathScaleY);

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 18 + bob * 0.4, 15, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const blink = this.invulnTimer > 0 && Math.floor(performance.now() / 60) % 2 === 0;
    if (blink && !flash) {
      ctx.globalAlpha = 0.55;
    }

    ctx.strokeStyle = isDashing
      ? '#fde047'
      : this.playerSlowTimer > 0
        ? '#7dd3fc'
        : this.isSprinting
          ? '#ffcb57'
          : this.sprintExhausted
            ? 'rgba(239, 68, 68, 0.72)'
            : 'rgba(242, 207, 126, 0.85)';
    ctx.lineWidth = this.isSprinting || isDashing || this.playerSlowTimer > 0 ? 2.5 : 2;
    ctx.beginPath();
    ctx.ellipse(0, 17, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Articulated lean on sprint / dash
    const bodyLean = isDashing
      ? dir * 0.24
      : this.isSprinting && isWalking
        ? dir * 0.14
        : isWalking
          ? Math.sin(this.walkPhase * 1.4) * 0.04
          : 0;

    ctx.save();
    ctx.rotate(bodyLean);

    // Articulated boots / legs synchronized to Idle, Walk, Sprint, Dash
    const stride = isWalking ? Math.sin(this.walkPhase * 1.45) : 0;
    const amp = this.isSprinting ? 8.5 : 5.5;
    const leftFootX = isDashing ? -8 * dir : -4 + stride * amp;
    const rightFootX = isDashing ? 6 * dir : 4 - stride * amp;
    const leftLift = isDashing ? 3 : isWalking ? Math.max(0, Math.cos(this.walkPhase * 1.45)) * (this.isSprinting ? 4 : 2.5) : 0;
    const rightLift = isDashing ? 1 : isWalking ? Math.max(0, -Math.cos(this.walkPhase * 1.45)) * (this.isSprinting ? 4 : 2.5) : 0;

    ctx.fillStyle = '#0c0d0b';
    ctx.fillRect(Math.round(leftFootX - 3), Math.round(13 - leftLift), 6, 5);
    ctx.fillRect(Math.round(rightFootX - 3), Math.round(13 - rightLift), 6, 5);
    ctx.fillStyle = heroDef.cloakColor;
    ctx.fillRect(Math.round(leftFootX - 2), Math.round(14 - leftLift), 4, 3);
    ctx.fillRect(Math.round(rightFootX - 2), Math.round(14 - rightLift), 4, 3);

    // Core hero pixel sprite
    ctx.save();
    ctx.scale(dir, 1);
    ctx.drawImage(sprite, Math.round(-sprite.width / 2), Math.round(-sprite.height / 2));
    ctx.restore();

    // Synchronized held / attacking weapon + articulated forearm
    const activeWepId =
      this.attackAnimTimer > 0 && this.attackWeaponId
        ? this.attackWeaponId
        : this.weapons[0]?.id ?? heroDef.startingWeapon;
    const activeWepState = this.weapons.find((w) => w.id === activeWepId) ?? this.weapons[0];
    const isAttacking = this.attackAnimTimer > 0;
    const atkProgress = isAttacking
      ? 1 - this.attackAnimTimer / Math.max(0.05, this.attackAnimDuration)
      : 0;
    const aimAngle = isAttacking ? this.attackAngle : dir >= 0 ? 0 : Math.PI;
    const weaponSpriteName = activeWepState?.evolved
      ? EVOLVED_WEAPON_SPRITES[activeWepId]
      : WEAPON_SPRITES[activeWepId];
    const wepSprite = getSprite(weaponSpriteName, 2);

    ctx.save();
    let handAngle = isAttacking ? aimAngle : dir >= 0 ? -0.15 + Math.sin(this.idleClock * 3) * 0.05 : Math.PI + 0.15 - Math.sin(this.idleClock * 3) * 0.05;
    let reach = 12;

    if (isAttacking) {
      if (activeWepId === 'pulse') {
        reach = 14 - Math.sin(atkProgress * Math.PI) * 6;
      } else if (activeWepId === 'lance') {
        reach = 11 + Math.sin(atkProgress * Math.PI) * 14;
      } else if (activeWepId === 'cleaver' || activeWepId === 'flail') {
        handAngle = aimAngle + (-1.1 + atkProgress * 2.2) * dir;
        reach = 16;
      } else if (activeWepId === 'arc' || activeWepId === 'seeker' || activeWepId === 'nova' || activeWepId === 'lamp') {
        reach = 15;
        handAngle = aimAngle - 0.35 * dir * Math.sin(atkProgress * Math.PI);
      }
    } else if (isWalking) {
      reach = 11 + Math.sin(this.walkPhase * 1.45) * (this.isSprinting ? 2.5 : 1.2);
    }

    const hx = Math.cos(handAngle) * reach;
    const hy = Math.sin(handAngle) * reach - 1;

    // Articulated sleeve + hand connecting torso to held weapon
    ctx.strokeStyle = '#0c0d0b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(dir * 4, 2);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = heroDef.cloakColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dir * 4, 2);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.translate(Math.round(hx), Math.round(hy));
    if (Math.cos(handAngle) < 0) {
      ctx.rotate(handAngle + Math.PI);
      ctx.scale(-1, 1);
    } else {
      ctx.rotate(handAngle);
    }
    ctx.drawImage(wepSprite, Math.round(-wepSprite.width / 2), Math.round(-wepSprite.height / 2));

    // Muzzle flash / cast sparkle when actively firing
    if (isAttacking && atkProgress < 0.45 && (activeWepId === 'pulse' || activeWepId === 'arc' || activeWepId === 'seeker')) {
      ctx.fillStyle = activeWepId === 'arc' ? '#7dd3fc' : '#fde047';
      ctx.fillRect(Math.round(wepSprite.width / 2), -2, 5, 4);
    }

    // Gauntlet pixel fist on grip
    ctx.fillStyle = '#0c0d0b';
    ctx.fillRect(-2, -2, 5, 5);
    ctx.fillStyle = '#e5b887';
    ctx.fillRect(-1, -1, 3, 3);
    ctx.restore();

    ctx.restore();
    ctx.restore();

    const maxStam = this.getEffectiveMaxStamina();
    if (this.state === 'playing' && this.stamina < maxStam) {
      const ratio = Math.max(0, Math.min(1, this.stamina / maxStam));
      ctx.fillStyle = '#0c0d0b';
      ctx.fillRect(Math.round(this.px - 15), Math.round(this.py + 23), 30, 4);
      ctx.fillStyle = this.sprintExhausted
        ? '#ef4444'
        : this.isSprinting
          ? '#fde047'
          : this.stamina >= DASH_STAMINA_COST
            ? '#f59e0b'
            : '#94a3b8';
      ctx.fillRect(Math.round(this.px - 15), Math.round(this.py + 23), Math.round(30 * ratio), 4);
    }
  }

  private renderOrbitingWeapons(ctx: CanvasRenderingContext2D, _nowSec: number): void {
    if (this.state === 'title') return;
    const blades = this.weapons.find((w) => w.id === 'blades');
    if (blades) {
      const stats = this.getWeaponStats(blades);
      const sprite = getSprite(blades.evolved ? 'bloodsaw' : 'saw', 2);
      for (let i = 0; i < stats.count; i++) {
        const a = this.bladeAngle + (i / stats.count) * Math.PI * 2;
        if (blades.evolved) {
          ctx.strokeStyle = 'rgba(224, 74, 58, 0.35)';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(this.px, this.py, stats.range, a - 0.85, a);
          ctx.stroke();
        }
        const bx = Math.round(this.px + Math.cos(a) * stats.range);
        const by = Math.round(this.py + Math.sin(a) * stats.range);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(this.bladeAngle * 4);
        ctx.drawImage(sprite, Math.round(-sprite.width / 2), Math.round(-sprite.height / 2));
        ctx.restore();
      }
    }

    const lamp = this.weapons.find((w) => w.id === 'lamp');
    if (lamp) {
      const stats = this.getWeaponStats(lamp);
      const spr = getSprite(lamp.evolved ? 'lampEvo' : 'lamp', 3);
      for (let i = 0; i < stats.count; i++) {
        const a = this.lampAngle + (i / stats.count) * Math.PI * 2;
        const lx = Math.round(this.px + Math.cos(a) * 68);
        const ly = Math.round(this.py + Math.sin(a) * 68);
        ctx.strokeStyle = lamp.evolved ? 'rgba(255, 210, 74, 0.28)' : 'rgba(232, 128, 42, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx, ly, stats.range * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.drawImage(spr, Math.round(lx - spr.width / 2), Math.round(ly - spr.height / 2));
      }
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    const arrowSprite = getSprite('arrow', 3);
    const orbRedSprite = getSprite('orbRed', 3);
    const orbDarkSprite = getSprite('orbDark', 3);
    const halfW = this.viewW * 0.5 + 80;
    const halfH = this.viewH * 0.5 + 80;

    for (const p of this.projectiles) {
      if (Math.abs(p.x - this.camX) > halfW || Math.abs(p.y - this.camY) > halfH) continue;
      if (p.kind === 'pulse') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(angle);
        ctx.strokeStyle = p.evolved ? 'rgba(242, 207, 126, 0.55)' : 'rgba(141, 187, 116, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-28, 0);
        ctx.lineTo(-10, 0);
        ctx.stroke();
        ctx.drawImage(arrowSprite, Math.round(-arrowSprite.width / 2), Math.round(-arrowSprite.height / 2));
        ctx.restore();
      } else if (p.kind === 'lance') {
        const angle = Math.atan2(p.vy, p.vx) + Math.PI * 0.5;
        const spr = getSprite(p.evolved ? 'lanceEvo' : 'lance', 3);
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(angle);
        ctx.drawImage(spr, Math.round(-spr.width / 2), Math.round(-spr.height / 2));
        ctx.restore();
      } else if (p.kind === 'slash_wave') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(angle);
        ctx.strokeStyle = p.evolved ? 'rgba(255, 106, 90, 0.88)' : 'rgba(242, 207, 126, 0.85)';
        ctx.lineWidth = p.evolved ? 8 : 6;
        ctx.beginPath();
        ctx.arc(-8, 0, p.radius, -1.0, 1.0);
        ctx.stroke();
        ctx.strokeStyle = '#fff6e0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-6, 0, p.radius - 2, -0.85, 0.85);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'enemy_orb') {
        const spr = p.orbSprite === 'orbDark' ? orbDarkSprite : orbRedSprite;
        ctx.drawImage(spr, Math.round(p.x - spr.width / 2), Math.round(p.y - spr.height / 2));
      } else {
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        ctx.fillStyle = '#0c0d0b';
        ctx.fillRect(x - p.radius - 1, y - p.radius - 1, (p.radius + 1) * 2, (p.radius + 1) * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(x - p.radius, y - p.radius, p.radius * 2, p.radius * 2);
        ctx.fillStyle = '#f5efe0';
        ctx.fillRect(x - 2, y - 2, 3, 3);
      }
    }
  }

  private drawJaggedZap(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let s = 1; s < 7; s++) {
      const t = s / 7;
      ctx.lineTo(
        x1 + (x2 - x1) * t + (Math.random() - 0.5) * 16,
        y1 + (y2 - y1) * t + (Math.random() - 0.5) * 16
      );
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  private renderLightningArcs(ctx: CanvasRenderingContext2D): void {
    const halfW = this.viewW * 0.5 + 160;
    const halfH = this.viewH * 0.5 + 160;
    ctx.lineJoin = 'round';
    for (const arc of this.lightningArcs) {
      if (!arc.active) continue;
      if (
        Math.abs(arc.x1 - this.camX) > halfW &&
        Math.abs(arc.x2 - this.camX) > halfW
      ) {
        continue;
      }
      if (
        Math.abs(arc.y1 - this.camY) > halfH &&
        Math.abs(arc.y2 - this.camY) > halfH
      ) {
        continue;
      }
      ctx.strokeStyle = arc.evolved ? 'rgba(255, 226, 122, 0.4)' : 'rgba(123, 181, 212, 0.4)';
      ctx.lineWidth = arc.evolved ? 7 : 5;
      this.drawJaggedZap(ctx, arc.x1, arc.y1, arc.x2, arc.y2);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      this.drawJaggedZap(ctx, arc.x1, arc.y1, arc.x2, arc.y2);
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    const halfW = this.viewW * 0.5 + 50;
    const halfH = this.viewH * 0.5 + 50;
    for (const p of this.particles) {
      if (!p.active) continue;
      if (Math.abs(p.x - this.camX) > halfW || Math.abs(p.y - this.camY) > halfH) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private renderAmbientOverlay(ctx: CanvasRenderingContext2D): void {
    if (this.state === 'title') return;
    if (this.mapId === 'courtyard') {
      const leafSprite = getSprite('leaf', 2);
      const halfW = this.viewW * 0.5 + 40;
      const halfH = this.viewH * 0.5 + 40;
      for (const leaf of this.leaves) {
        if (Math.abs(leaf.x - this.camX) > halfW || Math.abs(leaf.y - this.camY) > halfH) continue;
        ctx.save();
        ctx.translate(Math.round(leaf.x), Math.round(leaf.y));
        ctx.rotate(leaf.rot);
        ctx.drawImage(leafSprite, Math.round(-leafSprite.width / 2), Math.round(-leafSprite.height / 2));
        ctx.restore();
      }
    }
  }

  private renderDamageTexts(ctx: CanvasRenderingContext2D): void {
    const halfW = this.viewW * 0.5 + 60;
    const halfH = this.viewH * 0.5 + 60;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const t of this.damageTexts) {
      if (!t.active) continue;
      if (Math.abs(t.x - this.camX) > halfW || Math.abs(t.y - this.camY) > halfH) continue;
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.fillStyle = '#0c0d0b';
      ctx.fillText(t.text, Math.round(t.x) + 1, Math.round(t.y) + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
    }
    ctx.globalAlpha = 1;
  }
}
