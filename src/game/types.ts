export type Language = 'vi' | 'en';

export type GameState =
  | 'title'
  | 'playing'
  | 'paused'
  | 'levelup'
  | 'weapon_branch'
  | 'sigil_select'
  | 'bonfire_choice'
  | 'stage_clear'
  | 'gameover';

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

export type WeaponBranchChoice = 'A' | 'B';

export type WeaponBranches = Partial<Record<WeaponId, WeaponBranchChoice>>;

export interface WeaponBranchEffect {
  pierceAdd?: number;
  countAdd?: number;
  countMult?: number;
  countOverride?: number;
  minCount?: number;
  damageMult?: number;
  rangeMult?: number;
  replacePierceWithBounce?: {
    bounces: number;
    range: number;
    damageMult: number;
  };
  throwSawEverySec?: number;
  throwSawDistance?: number;
  novaFrostSlowStrengthMult?: number;
  novaFrostDurationMult?: number;
  novaBurnDurationMult?: number;
  seekerExplodeRadius?: number;
  seekerExplodeDamageMult?: number;
}

export interface WeaponBranchOptionDef {
  choice: WeaponBranchChoice;
  accentColor: string;
  effect: WeaponBranchEffect;
}

export interface WeaponBranchConfig {
  weaponId: WeaponId;
  unlockLevel: number;
  branches: Record<WeaponBranchChoice, WeaponBranchOptionDef>;
}

export type BonusUpgradeId = 'bonus_damage' | 'bonus_heal' | 'bonus_gold';

export type SigilId =
  | 'emberTrail'
  | 'ashBurst'
  | 'vigilShield'
  | 'bloodthirst'
  | 'twinEcho';

export type BonfireChoiceId = 'rest' | 'kindle' | 'bloodSacrifice';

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

export type UnlockId = SigilId | 'blazing30s';

export type MetaUnlocks = Record<UnlockId, boolean>;

export interface MetaSaveData {
  gold: number;
  bestScore: number;
  upgrades: MetaUpgrades;
  unlocks: MetaUnlocks;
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
  kind: 'weapon' | 'passive' | 'evolution' | 'bonus';
  targetId: WeaponId | PassiveId | BonusUpgradeId;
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
  bounces?: number;
  bounceRange?: number;
  bounceDamageMult?: number;
  throwSawEverySec?: number;
  throwSawDistance?: number;
  frostSlowFactor?: number;
  frostDurationMult?: number;
  burnDurationMult?: number;
  explodeRadius?: number;
  explodeDamageMult?: number;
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

export type HeroSkillSlot = 'skill1' | 'skill2' | 'ultimate';

export type HeroSkillId =
  | 'volt_c1'
  | 'volt_c2'
  | 'volt_ult'
  | 'paladin_c1'
  | 'paladin_c2'
  | 'paladin_ult'
  | 'ranger_c1'
  | 'ranger_c2'
  | 'ranger_ult'
  | 'pyro_c1'
  | 'pyro_c2'
  | 'pyro_ult'
  | 'reaper_c1'
  | 'reaper_c2'
  | 'reaper_ult';

export interface HeroSkillSnapshotItem {
  slot: HeroSkillSlot;
  skillId: HeroSkillId;
  rank: number;
  maxRank: number;
  unlockLevel: number;
  nextRankLevel: number | null;
  cooldownLeft: number;
  cooldownTotal: number;
  buffered: boolean;
  readyFlash: boolean;
  denyShakeSeq: number;
}

export interface HeroSkillBannerEvent {
  seq: number;
  heroId: HeroId;
  slot: HeroSkillSlot;
  skillId: HeroSkillId;
  rank: number;
  isNewUnlock: boolean;
}

export interface HeroSkillHudSnapshot {
  enabled: boolean;
  heroId: HeroId;
  items: [HeroSkillSnapshotItem, HeroSkillSnapshotItem, HeroSkillSnapshotItem];
  banner: HeroSkillBannerEvent | null;
}

export type SkillAimShape = 'cone' | 'line' | 'point' | 'self' | 'pullFront' | 'lanes';

export type SkillAimZone = 'deadzone' | 'manual' | 'cancel';

export interface SkillAimInput {
  manual: boolean;
  dirX: number;
  dirY: number;
  mag: number;
  worldX?: number;
  worldY?: number;
}

export interface SkillAimPreviewState {
  slot: HeroSkillSlot | null;
  aim: SkillAimInput | null;
  cancelling?: boolean;
}

export type FlameTier = 'ember' | 'burning' | 'blazing';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  playerShield: number;
  xp: number;
  xpToNext: number;
  level: number;
  heroId: HeroId;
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
  flame: number;
  flameTier: FlameTier;
  flameCharging: boolean;
  mode: GameMode;
  difficulty: DifficultyId;
  mapId: MapId;
  campaignStage: number;
  campaignMaxStages: number;
  stageTransitionLabel: string;
  weapons: Array<{ id: WeaponId; level: number; evolved: boolean; color: string }>;
  passives: Array<{ id: PassiveId; level: number; color: string }>;
  weaponBranches: WeaponBranches;
  pendingBranchWeaponId: WeaponId | null;
  sigils: SigilId[];
  pendingSigilOptions: SigilId[];
  bloodSacrificeCount: number;
  bonusDamagePct: number;
  killStreak: number;
  bossActive: boolean;
  bossKind: BossVariant;
  bossHp: number;
  bossMaxHp: number;
  minimap: MinimapSnapshot;
  heroSkills: HeroSkillHudSnapshot;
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
  skillDamageDealt?: number;
  bossHpRemainingRatio: number;
  newlyUnlocked?: UnlockId[];
}
