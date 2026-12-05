export type Language = 'vi' | 'en';

export type GameState = 'title' | 'playing' | 'paused' | 'levelup' | 'stage_clear' | 'gameover';

export type HeroId = 'ranger' | 'pyro' | 'volt' | 'reaper' | 'paladin';

export type DifficultyId = 'easy' | 'medium' | 'hard';

export interface DifficultyConfig {
  id: DifficultyId;
  enemyHpMult: number;
  enemySpeedMult: number;
  enemyDamageMult: number;
  spawnIntervalMult: number;
  maxEnemiesMult: number;
  goldMult: number;
  scoreMult: number;
  accentColor: string;
}

export type WeaponId =
  | 'pulse'
  | 'blades'
  | 'arc'
  | 'nova'
  | 'seeker'
  | 'cleaver'
  | 'mine'
  | 'lance'
  | 'flail'
  | 'lamp';

export type PassiveId =
  | 'haste'
  | 'magnet'
  | 'might'
  | 'vitality'
  | 'ward'
  | 'eye'
  | 'horn'
  | 'regen'
  | 'clover';

export type MapId = 'courtyard' | 'cathedral' | 'caverns' | 'foundry' | 'tundra';

export type GameMode = 'standard' | 'campaign' | 'endless';

export type TouchControlMode = 'auto' | 'on' | 'off';

export type MetaUpgradeId =
  | 'armor'
  | 'edge'
  | 'stride'
  | 'greed'
  | 'fang'
  | 'hourglass'
  | 'crown'
  | 'bell'
  | 'soulLamp'
  | 'skull'
  | 'feather'
  | 'shield';

export type MetaUpgrades = Record<MetaUpgradeId, number>;

export interface MetaSaveData {
  gold: number;
  bestScore: number;
  upgrades: MetaUpgrades;
}

export type BossVariant =
  | 'treantBoss'
  | 'crimsonBoss'
  | 'boss'
  | 'overlord'
  | 'bangHau'
  | 'viemMa'
  | 'docHau'
  | 'loiVuong';

export type RegularEnemyKind =
  | 'slime'
  | 'wasp'
  | 'cultist'
  | 'golem'
  | 'bomber'
  | 'shieldman'
  | 'leech'
  | 'mender'
  | 'bat'
  | 'wraith'
  | 'skeleton'
  | 'spider';

export type EnemyKind = RegularEnemyKind | BossVariant;

export type LandmarkKind = 'bell' | 'forge' | 'crystal';

export interface HeroDefinition {
  id: HeroId;
  startingWeapon: WeaponId;
  maxHp: number;
  moveSpeed: number;
  damageMult: number;
  critChance: number;
  accentColor: string;
  cloakColor: string;
}

export interface WeaponState {
  id: WeaponId;
  level: number;
  evolved: boolean;
  cooldownTimer: number;
  damageDealt: number;
}

export type PassiveLevels = Record<PassiveId, number>;

export interface UpgradeOption {
  id: string;
  kind: 'weapon' | 'passive' | 'evolution';
  targetId: WeaponId | PassiveId;
  nextLevel: number;
  isNew: boolean;
  accentColor: string;
  pairedPassive?: PassiveId;
}

export interface WeaponComputedStats {
  damage: number;
  cooldown: number;
  count: number;
  range: number;
  pierce: number;
  burstCount?: number;
}

export interface WaveDifficulty {
  spawnInterval: number;
  maxEnemies: number;
  hpMultiplier: number;
  speedMultiplier: number;
  subWaveCode: string;
  weights: Record<RegularEnemyKind, number>;
}

export interface MinimapBlip {
  nx: number;
  ny: number;
  kind: EnemyKind;
}

export interface MinimapSnapshot {
  playerNx: number;
  playerNy: number;
  pillars: Array<{ nx: number; ny: number }>;
  landmarks: Array<{ nx: number; ny: number; kind: LandmarkKind }>;
  enemies: MinimapBlip[];
  hearts: Array<{ nx: number; ny: number }>;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  elapsedSeconds: number;
  targetDurationSeconds: number;
  kills: number;
  score: number;
  goldEarned: number;
  wave: number;
  subWaveCode: string;
  dashReadyRatio: number;
  stamina: number;
  maxStamina: number;
  isSprinting: boolean;
  sprintExhausted: boolean;
  mode: GameMode;
  difficulty: DifficultyId;
  mapId: MapId;
  campaignStage: number;
  campaignMaxStages: number;
  stageTransitionLabel: string;
  weapons: Array<{ id: WeaponId; level: number; evolved: boolean; color: string }>;
  passives: Array<{ id: PassiveId; level: number; color: string }>;
  killStreak: number;
  bossActive: boolean;
  bossKind: BossVariant;
  bossHp: number;
  bossMaxHp: number;
  minimap: MinimapSnapshot;
}

export interface StageClearSummary {
  clearedStage: number;
  maxStages: number;
  clearedMapId: MapId;
  nextMapId: MapId;
  elapsedSeconds: number;
  kills: number;
  score: number;
  stageGoldBonus: number;
  totalGold: number;
  difficulty: DifficultyId;
  draftOptions: UpgradeOption[];
}

export interface RunSummary {
  outcome: 'victory' | 'defeat';
  reasonKey: 'boss_vanquished' | 'survived_swarm' | 'campaign_cleared' | 'overwhelmed';
  elapsedSeconds: number;
  level: number;
  kills: number;
  score: number;
  bestScore: number;
  goldEarned: number;
  totalGold: number;
  wave: number;
  campaignStage: number;
  heroId: HeroId;
  mapId: MapId;
  mode: GameMode;
  difficulty: DifficultyId;
  weapons: Array<{
    id: WeaponId;
    level: number;
    evolved: boolean;
    damageDealt: number;
    color: string;
  }>;
  bossHpRemainingRatio: number;
}
