import {
  BOSS_MELEE_CONE_DEG,
  BOSS_MELEE_RADIUS,
  BOSS_MELEE_WINDUP_SEC,
  BOSS_SPRINT_SPEED_MULT,
  BOSS_SPRINT_TRIGGER_DIST,
} from './bossCombat';
import {
  ALL_META_UPGRADE_IDS,
  BONFIRE_RADIUS,
  BONFIRE_STAND_SEC,
  BONUS_DAMAGE_PCT_PER_PICK,
  BONUS_GOLD_AMOUNT,
  BONUS_HEAL_AMOUNT,
  CAMPAIGN_STAGE_ORDER,
  DASH_STAMINA_COST,
  FLAME_BURNING_MAX,
  FLAME_DECAY_PER_SEC,
  FLAME_FORGE_COST,
  FLAME_MAX,
  FLAME_REROLL_COST,
  FLAME_START,
  MAP_CONFIGS,
  MAX_SIGILS,
  MAX_WEAPON_LEVEL,
  RUN_TARGET_SECONDS,
  SPRINT_UNLOCK_THRESHOLD,
  STANDARD_BOSS_SPAWN_SECONDS,
  STANDARD_MINI_BOSS_1_SECONDS,
  STANDARD_RUN_TARGET_SECONDS,
  VIGIL_SHIELD_AMOUNT,
  VIGIL_SHIELD_COOLDOWN_SEC,
  VIGIL_SHIELD_STAND_SEC,
  WEAPON_BRANCH_TABLE,
} from './rules';
import type {
  BonfireChoiceId,
  BonusUpgradeId,
  DifficultyId,
  FlameTier,
  GameMode,
  HeroId,
  HeroSkillId,
  HeroSkillSlot,
  Language,
  MapId,
  MetaUpgradeId,
  PassiveId,
  SigilId,
  UnlockId,
  WeaponId,
} from './types';
import type { TutorialPageId } from './tutorial';

const fmtClock = (totalSec: number): string => {
  const s = Math.max(0, Math.round(totalSec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const fmtMins = (totalSec: number): number => Math.max(1, Math.round(totalSec / 60));
const PULSE_BRANCH = WEAPON_BRANCH_TABLE.pulse!.branches;
const PULSE_PIERCE_ADD = PULSE_BRANCH.A.effect.pierceAdd ?? 3;
const PULSE_BOUNCES = PULSE_BRANCH.B.effect.replacePierceWithBounce?.bounces ?? 2;
const PULSE_BOUNCE_RANGE = PULSE_BRANCH.B.effect.replacePierceWithBounce?.range ?? 160;
const PULSE_UNLOCK_LV = WEAPON_BRANCH_TABLE.pulse!.unlockLevel;
const TUNDRA_GOLD_BONUS_PCT = Math.round((MAP_CONFIGS.tundra.goldMultiplier - 1) * 100);
const BLAZING_MIN = FLAME_BURNING_MAX + 1;

export interface TranslationDict {
  gameTitle: string;
  titleSubtitle: string;
  bestScore: string;
  goldLabel: string;
  startRun: string;
  prepareTitle: string;
  backLabel: string;
  enterBattleBtn: string;
  sectionHero: string;
  sectionArena: string;
  sectionRules: string;
  itemsCountSuffix: string;
  armoryBtn: string;
  handbookBtn: string;
  settings: string;
  controlHint: string;
  chooseHeroLabel: string;
  chooseMapLabel: string;
  selectedBadge: string;
  modeLabel: string;
  modeStandard: string;
  modeCampaign: string;
  modeEndless: string;
  modeDescriptions: Record<GameMode, string>;
  difficultyLabel: string;
  difficulties: Record<DifficultyId, { name: string; desc: string }>;
  hpLabel: string;
  spdLabel: string;
  dmgLabel: string;
  critLabel: string;
  versionTag: string;
  lvPrefix: string;
  lvShortPrefix: string;
  waveLabel: string;
  stageLabel: string;
  killsLabel: string;
  killStreakLabel: string;
  scoreLabel: string;
  dashReady: string;
  dashCharge: string;
  sprintActive: string;
  sprintRecoverTag: string;
  staminaLabel: string;
  goalLabel: string;
  endlessTag: string;
  minimapTitle: string;
  bossName: string;
  bossRageTag: string;
  bossNames: Record<
    | 'treantBoss'
    | 'crimsonBoss'
    | 'overlord'
    | 'boss'
    | 'bangHau'
    | 'viemMa'
    | 'docHau'
    | 'loiVuong',
    string
  >;
  burstLogoLabel: string;
  loadingForging: string;
  loadingNight: string;
  loadingSkip: string;
  loadingTips: string[];
  levelReached: string;
  chooseUpgrade: string;
  newTag: string;
  evolveTag: string;
  evolveHintPrefix: string;
  selectAction: string;
  pausedTitle: string;
  pausedHint: string;
  resume: string;
  restartRun: string;
  backToTitle: string;
  settingsTitle: string;
  languageLabel: string;
  audioLabel: string;
  bgMusicLabel: string;
  musicVolumeLabel: string;
  sfxSoundLabel: string;
  sfxVolumeLabel: string;
  audioOn: string;
  audioOff: string;
  screenShakeLabel: string;
  touchControlsLabel: string;
  touchAuto: string;
  touchOn: string;
  touchOff: string;
  onLabel: string;
  offLabel: string;
  close: string;
  armoryTitle: string;
  armorySubtitle: string;
  armoryCategories: {
    all: string;
    combat: string;
    survival: string;
    utility: string;
  };
  armoryCurrentLabel: string;
  armoryNextLabel: string;
  stageClear: {
    badge: string;
    title: string;
    subtitle: string;
    rewardTab: string;
    armoryTab: string;
    nextArenaLabel: string;
    bonusGoldLabel: string;
    continueBtn: string;
    healNote: string;
  };
  upgradeAction: string;
  maxedLabel: string;
  handbookTitle: string;
  handbookTip: string;
  handbookSections: {
    heroes: string;
    enemies: string;
    pickups: string;
    weapons: string;
    passivesAndArmory: string;
  };
  handbookEnemies: Record<
    | 'slime'
    | 'bat'
    | 'wasp'
    | 'spider'
    | 'bomber'
    | 'skeleton'
    | 'shieldman'
    | 'wraith'
    | 'leech'
    | 'mender'
    | 'mage'
    | 'golem'
    | 'treantBoss'
    | 'crimsonBoss'
    | 'overlord'
    | 'boss'
    | 'bangHau'
    | 'viemMa'
    | 'docHau'
    | 'loiVuong',
    { name: string; desc: string }
  >;
  handbookPickups: Record<
    'gem' | 'coin' | 'heart' | 'chest' | 'magnet' | 'torch',
    { name: string; desc: string }
  >;
  victoryTitle: string;
  defeatTitle: string;
  dawnTitle: string;
  flameOutTitle: string;
  landscapeHint: string;
  landscapeAction: string;
  dashBtnLabel: string;
  sprintHoldHint: string;
  timeStat: string;
  killsStat: string;
  scoreStat: string;
  goldStat: string;
  damageBreakdownTitle: string;
  continueEndless: string;
  playAgain: string;
  titleBtn: string;
  bossHpRemaining: string;
  reasons: {
    boss_vanquished: string;
    survived_swarm: string;
    campaign_cleared: string;
    overwhelmed: string;
  };
  heroes: Record<HeroId, { name: string; role: string; weaponLine: string }>;
  maps: Record<MapId, { name: string; desc: string }>;
  weapons: Record<
    WeaponId,
    { name: string; evolvedName: string; role: string; evolvedRole: string }
  >;
  passives: Record<PassiveId, { name: string; role: string }>;
  metaUpgrades: Record<MetaUpgradeId, { name: string; desc: string }>;
  tonicTitle: string;
  tonicSubtitle: string;
  upgradeBoostLabel: string;
  newWeaponPrefix: string;
  skillsUi: {
    shieldLabel: string;
    unlockBanner: string;
    rankUpBanner: string;
    comboTag: string;
    unlockAtPrefix: string;
    keys: Record<HeroSkillSlot, string>;
    slotLabels: Record<HeroSkillSlot, string>;
    heroSkillsSection: string;
    skillDamageLabel: string;
    pauseSkillHint: string;
    unlockScheduleLabel: string;
    comboLabel: string;
    allTabLabel: string;
    enemiesTabLabel: string;
    weaponsTabLabel: string;
    cancelBtn: string;
    dragToAimHint: string;
    aimControlHintPc: string;
    aimControlHintMobile: string;
  };
  heroSkills: Record<HeroSkillId, { name: string; desc: string }>;
  heroCombos: Record<HeroId, string>;
  continueBtn: string;
  continueMeta: string;
  newRunConfirmTitle: string;
  newRunConfirmBody: string;
  newRunConfirmConfirm: string;
  newRunConfirmCancel: string;
  saveMissing: string;
  loadingSave: string;
  saving: string;
  savingProgress: string;
  saved: string;
  saveFailed: string;
  settingSaveIndicator: string;
  crashRecoverTitle: string;
  crashRecoverBody: string;
  crashRecoverButton: string;
  crashRecoverMenu: string;
  flameLabel: string;
  flameTiers: Record<FlameTier, string>;
  flameStats: Record<FlameTier, string>;
  rerollBtn: string;
  forgeBtn: string;
  forgeCancelBtn: string;
  forgeModeHint: string;
  forgeTargetBadge: string;
  flameNoAlternatives: string;
  flameNotEnough: string;
  weaponBranchTitle: string;
  weaponBranchSubtitle: string;
  weaponBranchBadge: string;
  pauseBranchLabel: string;
  weaponBranches: Record<
    'pulse' | 'blades' | 'arc' | 'nova' | 'seeker',
    {
      A: { name: string; desc: string };
      B: { name: string; desc: string };
    }
  >;
  bonusCards: Record<BonusUpgradeId, { title: string; subtitle: string; tag: string }>;
  sigilSelectTitle: string;
  sigilSelectSubtitle: string;
  sigilSelectBadge: string;
  pauseSigilsLabel: string;
  sigils: Record<SigilId, { name: string; desc: string }>;
  bonfireTitle: string;
  bonfireSubtitle: string;
  bonfireBadge: string;
  bonfireFullSigilsNote: string;
  bonfireChoices: Record<BonfireChoiceId, { name: string; desc: string; tag: string }>;
  unlocksBtn: string;
  unlocksModal: {
    title: string;
    subtitle: string;
    unlockedBadge: string;
    lockedBadge: string;
    conditionLabel: string;
    newUnlocksTitle: string;
    rewardTag: string;
    items: Record<
      UnlockId,
      {
        name: string;
        tag: string;
        desc: string;
        condition: string;
      }
    >;
  };
  tutorialBtn: string;
  tutorialModal: {
    title: string;
    badge: string;
    skipBtn: string;
    prevBtn: string;
    nextBtn: string;
    finishBtn: string;
    openHandbookBtn: string;
    pageLabel: string;
    swipeHint: string;
    keysHint: string;
    pages: Record<
      TutorialPageId,
      {
        title: string;
        tag: string;
        lines: readonly string[];
      }
    >;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  vi: {
    gameTitle: 'ASHVIGIL',
    titleSubtitle: 'SURVIVE THE NIGHT · BREAK THE CROWN',
    bestScore: 'KỶ LỤC',
    goldLabel: 'VÀNG',
    startRun: 'BẮT ĐẦU',
    prepareTitle: 'CHUẨN BỊ XUẤT TRẬN',
    backLabel: 'Quay lại',
    enterBattleBtn: 'VÀO TRẬN',
    sectionHero: '1 · CHỌN NHÂN VẬT',
    sectionArena: '2 · CHỌN ĐẤU TRƯỜNG',
    sectionRules: '3 · LUẬT CHƠI',
    itemsCountSuffix: 'mục',
    armoryBtn: 'KHO VŨ KHÍ',
    handbookBtn: 'SỔ TAY',
    settings: 'CÀI ĐẶT',
    controlHint:
      'WASD / Mũi tên: Di chuyển · Giữ chuột: Đi theo · Nhấn/Giữ Space: Lướt & Chạy nhanh · P: Tạm dừng',
    chooseHeroLabel: 'Chọn lớp nhân vật',
    chooseMapLabel: 'Đấu trường',
    selectedBadge: 'ĐÃ CHỌN',
    modeLabel: 'Chế độ',
    modeStandard: 'Chuẩn',
    modeCampaign: 'Viễn Chinh',
    modeEndless: 'Vô Tận',
    modeDescriptions: {
      standard: 'Sinh tồn 7 phút trong 1 đấu trường và hạ Hắc Vương để chiến thắng.',
      campaign: 'Chinh phục 5 đấu trường liên tiếp · nghỉ nâng cấp giữa các ải.',
      endless: 'Không giới hạn thời gian · Boss xoay vòng và bầy quái mạnh dần mãi.',
    },
    difficultyLabel: 'Độ khó',
    difficulties: {
      easy: {
        name: 'Dễ',
        desc: 'Quái yếu hơn (-22% Máu, -25% Sát thương), nhịp thưa hơn · -15% Vàng',
      },
      medium: {
        name: 'Trung Bình',
        desc: 'Cân bằng tiêu chuẩn ASHVIGIL, nhịp quái & Boss chuẩn mực · 100% Vàng',
      },
      hard: {
        name: 'Khó',
        desc: 'Quái hung hãn (+45% Máu, +35% Sát thương), Boss cực dai · +35% Vàng',
      },
    },
    hpLabel: 'Máu',
    spdLabel: 'Tốc',
    dmgLabel: 'Sát thương',
    critLabel: 'Chí mạng',
    versionTag: 'v1.0 beta by KorlenDev',
    lvPrefix: 'Cấp',
    lvShortPrefix: 'Lv',
    waveLabel: 'Đợt',
    stageLabel: 'Ải',
    killsLabel: 'Hạ',
    killStreakLabel: 'Liên hạ',
    scoreLabel: 'Điểm',
    dashReady: 'LƯỚT · SẴN SÀNG',
    dashCharge: 'THỂ LỰC',
    sprintActive: 'CHẠY NHANH',
    sprintRecoverTag: 'HỒI >50%',
    staminaLabel: 'Thể lực',
    goalLabel: 'Mục tiêu',
    endlessTag: 'VÔ TẬN',
    minimapTitle: 'BẢN ĐỒ',
    bossName: 'Hắc Vương Cổ Thành',
    bossRageTag: 'CUỒNG NỘ',
    bossNames: {
      treantBoss: 'Mộc Vương Bào Tử',
      crimsonBoss: 'Huyết Giáp Đao Vương',
      overlord: 'Ác Thần Nhật Thực',
      boss: 'Hắc Vương Cổ Thành',
      bangHau: 'Băng Hậu Tuyết Nguyên',
      viemMa: 'Viêm Ma Nham Thạch',
      docHau: 'Độc Hậu Tri Chu',
      loiVuong: 'Lôi Vương Thiết Giáp',
    },
    burstLogoLabel: 'Bùng Lửa',
    loadingForging: 'ĐANG RÈN ĐẤU TRƯỜNG...',
    loadingNight: 'ĐÊM',
    loadingSkip: 'Bỏ qua ▸',
    loadingTips: [
      `MẸO: Nhấn Space để Lướt tốn ${DASH_STAMINA_COST} thể lực, giữ lâu hơn để bứt tốc chạy nhanh.`,
      `MẸO: Cạn thể lực thì chạy nhanh bị khóa đến khi hồi vượt ${SPRINT_UNLOCK_THRESHOLD}% mới mở lại.`,
      'MẸO: Vũ khí chính tự bắn, hãy giữ Q, E hoặc F để tự ngắm chiêu chủ động.',
      'MẸO: Bấm P hoặc Esc bất cứ lúc nào để tạm dừng và xem lại Ấn, nhánh vũ khí.',
      'MẸO: Vạch hoặc vòng đỏ luôn báo đòn nguy hiểm — Lướt ngay trước khi khép.',
      'MẸO: Đứng gần đuốc, giá nến, lò rèn và tinh thể để đẩy lùi bóng tối đặc.',
      'MẸO: Đôi mắt phát sáng trong màn đêm tố cáo quái đang áp sát ngoài tầm đèn.',
      'MẸO: Đừng chôn chân giữa vòng vây — vừa di chuyển vừa gom ngọc XP và né đòn.',
      `MẸO: Vũ khí Lv.${MAX_WEAPON_LEVEL} ghép cùng bùa cặp từ Lv.1 sẽ mở khóa bản Thức Tỉnh tối thượng.`,
      `MẸO: Nỏ Xung Nhịp Lv.${PULSE_UNLOCK_LV} chọn A Xuyên (+${PULSE_PIERCE_ADD} xuyên) hoặc B Nảy (${PULSE_BOUNCES} lần, ${PULSE_BOUNCE_RANGE}px).`,
      'MẸO: Đừng dồn mọi thẻ vào Máu — thiếu sát thương sẽ bị bầy quái ép góc cuối trận.',
      `MẸO: Hết thẻ mới vẫn lên cấp được với 3 thẻ thưởng (+${BONUS_DAMAGE_PCT_PER_PICK}% ST, +${BONUS_HEAL_AMOUNT} Máu, +${BONUS_GOLD_AMOUNT} Vàng).`,
      `MẸO: 5 vũ khí đầu bảng đều rẽ 2 nhánh riêng ở Lv.${PULSE_UNLOCK_LV} mà không tốn chút Lửa nào.`,
      `MẸO: Lửa bắt đầu ở ${FLAME_START} và tắt dần -${FLAME_DECAY_PER_SEC}/giây, buộc bạn phải đi săn liên tục.`,
      `MẸO: Giữ Lửa ${BLAZING_MIN}–${FLAME_MAX} (Bùng) cho sáng 130% và +20% sát thương toàn diện.`,
      `MẸO: Tốn ${FLAME_REROLL_COST} Lửa để Đổi [Z] bộ thẻ, hoặc ${FLAME_FORGE_COST} Lửa để Nung [X] tăng +2 cấp.`,
      'MẸO: Dồn Lửa lên mức Cháy hoặc Bùng trước khi Boss ra để ép sát thương và mở tầm.',
      'MẸO: Kẻ địch đội vương miện vàng chính là Boss — ưu tiên né đòn trước khi áp sát.',
      `MẸO: Boss vung quạt đỏ ${BOSS_MELEE_CONE_DEG}° rộng ${BOSS_MELEE_RADIUS}px báo trước ${BOSS_MELEE_WINDUP_SEC}s — hãy Lướt ngang né.`,
      `MẸO: Đứng xa Boss hơn ${BOSS_SPRINT_TRIGGER_DIST}px sẽ kích hoạt cú lao nhanh x${BOSS_SPRINT_SPEED_MULT} tốc độ thường.`,
      `MẸO: Hạ Boss luôn rơi Rương Boss để chọn 1 trong ${MAX_SIGILS} Ấn sức mạnh đến hết trận.`,
      `MẸO: Chuẩn dài ${fmtMins(STANDARD_RUN_TARGET_SECONDS)} phút; Boss đầu ra lúc ${fmtClock(STANDARD_MINI_BOSS_1_SECONDS)} và Hắc Vương lúc ${fmtClock(STANDARD_BOSS_SPAWN_SECONDS)}.`,
      `MẸO: Ấn Vệt Tro đốt lửa sau Lướt; Khiên Canh đứng ${VIGIL_SHIELD_STAND_SEC}s tạo khiên ${VIGIL_SHIELD_AMOUNT} mỗi ${VIGIL_SHIELD_COOLDOWN_SEC}s.`,
      `MẸO: Theo mũi tên lửa cam tới Đống Lửa và đứng vòng ${BONFIRE_RADIUS}px đủ ${BONFIRE_STAND_SEC}s để nghỉ hay lấy Ấn.`,
      'MẸO: Thử ghép Ấn Khát Máu với Sét Dây Chuyền để đánh càng thấp máu càng cháy.',
      'MẸO: Thử Ấn Song Ảnh cùng Kiếm Sĩ Lôi Ảnh để nhân đôi nhịp chém Q và E liên hoàn.',
      `MẸO: Viễn Chinh nối tiếp ${CAMPAIGN_STAGE_ORDER.length} đấu trường (${fmtMins(RUN_TARGET_SECONDS)} phút/ải), Boss ải sau càng trâu hơn.`,
      `MẸO: Vàng nhặt trong trận dùng rèn ${ALL_META_UPGRADE_IDS.length} di vật vĩnh viễn tại Kho Vũ Khí.`,
      'MẸO: 5 nhân vật mang chỉ số và bộ 3 chiêu Q-E-F khác hẳn, đừng ngại đổi vai trò.',
      `MẸO: Đấu trường khó như Đồng Băng Tuyết Phủ thưởng tới +${TUNDRA_GOLD_BONUS_PCT}% Vàng cả trận.`,
    ],
    levelReached: 'ĐẠT CẤP',
    chooseUpgrade: 'CHỌN NÂNG CẤP',
    newTag: 'MỚI',
    evolveTag: 'THỨC TỈNH',
    evolveHintPrefix: 'Kết hợp',
    selectAction: 'CHỌN ▸',
    pausedTitle: 'TẠM DỪNG',
    pausedHint: 'Nhấn P hoặc Esc để tiếp tục chiến đấu',
    resume: 'TIẾP TỤC',
    restartRun: 'CHƠI LẠI',
    backToTitle: 'VỀ MÀN HÌNH CHÍNH',
    settingsTitle: 'CÀI ĐẶT',
    languageLabel: 'Ngôn ngữ',
    audioLabel: 'Âm thanh tổng',
    bgMusicLabel: 'Nhạc nền',
    musicVolumeLabel: 'Âm lượng nhạc nền',
    sfxSoundLabel: 'Hiệu ứng va chạm / VFX',
    sfxVolumeLabel: 'Âm lượng hiệu ứng',
    audioOn: 'Bật',
    audioOff: 'Tắt',
    screenShakeLabel: 'Rung màn hình',
    touchControlsLabel: 'Nút cảm ứng / Joystick',
    touchAuto: 'Tự động',
    touchOn: 'Bật',
    touchOff: 'Tắt',
    onLabel: 'Bật',
    offLabel: 'Tắt',
    close: 'Đóng',
    armoryTitle: 'KHO VŨ KHÍ',
    armorySubtitle: 'Nâng cấp 12 di vật vĩnh viễn bằng Vàng thu được sau mỗi trận',
    armoryCategories: {
      all: 'Tất Cả',
      combat: 'Chiến Đấu',
      survival: 'Sinh Tồn',
      utility: 'Khám Phá',
    },
    armoryCurrentLabel: 'Hiện tại',
    armoryNextLabel: 'Kế tiếp',
    stageClear: {
      badge: 'HOÀN THÀNH ẢI',
      title: 'ĐẤU TRƯỜNG ĐÃ CHINH PHỤC',
      subtitle: 'Chọn 1 phước lành ải hoặc rèn Kho Vũ Khí trước khi bước vào đấu trường mới',
      rewardTab: 'Thưởng Qua Ải',
      armoryTab: 'Kho Vũ Khí',
      nextArenaLabel: 'Đấu trường tiếp',
      bonusGoldLabel: 'Thưởng qua ải',
      continueBtn: 'TIẾN VÀO ẢI TIẾP THEO',
      healNote: 'Hồi +40% Máu khi sang ải mới',
    },
    upgradeAction: 'NÂNG',
    maxedLabel: 'TỐI ĐA',
    handbookTitle: 'SỔ TAY CHIẾN TRƯỜNG',
    handbookTip:
      'Trong màn đêm sâu thẳm: (1) Đứng gần đuốc, giá nến, lò rèn và tinh thể để mở rộng tầm nhìn; (2) Đôi mắt phát sáng trong bóng tối báo hiệu quái đang áp sát; (3) Vạch hoặc vòng đỏ luôn báo đòn nguy hiểm.',
    handbookSections: {
      heroes: 'NHÂN VẬT · khác giáp trụ, vũ khí khởi đầu & vòng ánh sáng chân',
      enemies: 'QUÁI VẬT & CÁC TRÙM · mắt phát sáng trong đêm & kỹ năng riêng',
      pickups: 'VẬT PHẨM & KIẾN TRÚC ĐẤU TRƯỜNG',
      weapons: '10 VŨ KHÍ CHIẾN ĐẤU & BẢN THỨC TỈNH',
      passivesAndArmory: '9 BÙA HỖ TRỢ & 12 DI VẬT KHO VŨ KHÍ',
    },
    handbookEnemies: {
      slime: { name: 'Slime Bào Tử', desc: 'Tròn, nảy, áp đảo theo bầy đông' },
      bat: { name: 'Dơi Hầm Mộ', desc: 'Bay nhanh theo đường lượn, đột kích từ bóng tối' },
      wasp: { name: 'Ong Gai', desc: 'Sọc vàng đen · Vạch đỏ báo trước khi lao' },
      spider: { name: 'Nhện Hang', desc: 'Bò rình zíc-zắc rất nhanh ở tầm gần' },
      bomber: { name: 'Cảm Tử Quân', desc: 'Lao nhanh, phát nổ mạnh khi bị hạ' },
      skeleton: { name: 'Hài Cốt Giáp', desc: 'Xương bọc giáp bền, áp sát kiên trì' },
      shieldman: { name: 'Kỵ Sĩ Khiên Đen', desc: 'Chặn 70% đạn trực diện phía trước' },
      wraith: { name: 'Oán Hồn', desc: 'Lướt xuyên nhẹ với đôi mắt xanh băng lạnh' },
      leech: { name: 'Kẻ Hút Hồn', desc: 'Bay tầm trung, bắn cầu làm chậm' },
      mender: { name: 'Pháp Sư Hắc Ám', desc: 'Bơm giáp năng lượng xanh cho đồng minh' },
      mage: { name: 'Pháp Sư Huyết Giáo', desc: 'Áo đỏ, gậy · Vòng đỏ thu nhỏ trước khi bắn' },
      golem: { name: 'Người Đá Cổ', desc: 'Khối xám lớn, mắt hổ phách · Tinh anh' },
      treantBoss: { name: 'Mộc Vương Bào Tử', desc: 'Rễ cổ thụ, gọi Slime · Trùm 00:48' },
      crimsonBoss: { name: 'Huyết Giáp Đao Vương', desc: 'Giáp đỏ, lao chém chữ thập · Trùm 01:28' },
      overlord: { name: 'Ác Thần Nhật Thực', desc: 'Bắn cầu nhật thực 10 hướng · Trùm 02:02' },
      boss: { name: 'Hắc Vương Cổ Thành', desc: 'Vương miện vàng, mưa cầu tối · Trùm cuối' },
      bangHau: { name: 'Băng Hậu Tuyết Nguyên', desc: 'Bắn vòng 12 gai băng, trúng làm chậm 2s' },
      viemMa: { name: 'Viêm Ma Nham Thạch', desc: 'Đập đất sóng tròn, để lại vệt lửa 3s' },
      docHau: { name: 'Độc Hậu Tri Chu', desc: 'Phun 3 vũng độc, giăng tơ & gọi 4 nhện con' },
      loiVuong: { name: 'Lôi Vương Thiết Giáp', desc: 'Đánh sét 3 điểm rồi lao thẳng về người chơi' },
    },
    handbookPickups: {
      gem: { name: 'Ngọc XP', desc: 'Tích kinh nghiệm lên cấp' },
      coin: { name: 'Vàng', desc: 'Xu vàng xoay, dùng nâng Kho Vũ Khí' },
      heart: { name: 'Tim hồi máu', desc: 'Hồi phục sinh lực ngay lập tức' },
      chest: { name: 'Rương cổ vật', desc: 'Quà hiếm từ Trùm: nâng hoặc Thức Tỉnh' },
      magnet: { name: 'Nam châm', desc: 'Hút toàn bộ ngọc XP trên bản đồ' },
      torch: { name: 'Trụ đuốc', desc: 'Tỏa ánh sáng ấm phá tan bóng tối' },
    },
    victoryTitle: 'CHIẾN THẮNG',
    defeatTitle: 'THẤT BẠI',
    dawnTitle: 'BÌNH MINH',
    flameOutTitle: 'LỬA ĐÃ TẮT',
    landscapeHint: 'Xoay ngang điện thoại',
    landscapeAction: 'Thử khóa ngang',
    dashBtnLabel: 'LƯỚT',
    sprintHoldHint: 'GIỮ CHẠY',
    timeStat: 'THỜI GIAN',
    killsStat: 'TIÊU DIỆT',
    scoreStat: 'ĐIỂM SỐ',
    goldStat: 'VÀNG NHẬN',
    damageBreakdownTitle: 'Sát thương theo vũ khí',
    continueEndless: 'CHƠI VÔ TẬN',
    playAgain: 'CHƠI LẠI',
    titleBtn: 'TRANG CHỦ',
    bossHpRemaining: 'Máu Boss còn',
    reasons: {
      boss_vanquished: 'Đã hạ vương miện Hắc Vương Cổ Thành',
      survived_swarm: 'Bạn đã giữ lửa đến cuối đêm dài',
      campaign_cleared: 'Chinh phục toàn bộ 5 đấu trường Viễn Chinh!',
      overwhelmed: 'Đêm dài hơn sức bạn. Thắp lại ngọn đuốc nào',
    },
    heroes: {
      ranger: { name: 'Xạ Thủ Rừng Rậm', role: 'Cân bằng', weaponLine: 'Nỏ Xung Nhịp' },
      pyro: { name: 'Vệ Binh Tro Tàn', role: 'Trâu bò', weaponLine: 'Vòng Băng Hỏa' },
      volt: { name: 'Kiếm Sĩ Lôi Ảnh', role: 'Cơ động', weaponLine: 'Sét Dây Chuyền' },
      reaper: { name: 'Huyết Tu Sĩ', role: 'Truy sát', weaponLine: 'Mảnh Truy Hồn' },
      paladin: { name: 'Kỵ Sĩ Thiết Giáp', role: 'Cận chiến', weaponLine: 'Lưỡi Cưa Hộ Thể' },
    },
    maps: {
      courtyard: { name: 'Sân Đá Cổ Thành', desc: 'Tường thành rêu phong & đuốc cổ' },
      cathedral: { name: 'Thánh Đường Đổ Nát', desc: 'Thảm đỏ, kính màu, giá nến · +20% Vàng' },
      caverns: { name: 'Hang Tinh Thể', desc: 'Tối sâu 76%, tinh thể & mỏ cũ · +30% Vàng' },
      foundry: { name: 'Xưởng Rèn Nham Thạch', desc: 'Sông dung nham & cửa hơi · +40% Vàng' },
      tundra: { name: 'Đồng Băng Tuyết Phủ', desc: 'Bão tuyết lạnh giá & lửa trại · +50% Vàng' },
    },
    weapons: {
      pulse: {
        name: 'Nỏ Xung Nhịp',
        evolvedName: 'Đại Nỏ Liên Hoàn',
        role: 'Bắn liên hoàn nhiều tên cùng lúc',
        evolvedRole: 'Loạt 5 mũi tên xuyên phá bắn dồn dập',
      },
      blades: {
        name: 'Lưỡi Cưa Hộ Thể',
        evolvedName: 'Xích Đao Huyết Nguyệt',
        role: 'Xoay quanh chém cận chiến',
        evolvedRole: '6 đại đao xoay tốc độ cao càn quét',
      },
      arc: {
        name: 'Sét Dây Chuyền',
        evolvedName: 'Lôi Võng Từ Trường',
        role: 'Giật lan theo cụm quái',
        evolvedRole: 'Mạng lưới thiên lôi 9 mục tiêu kèm choáng',
      },
      nova: {
        name: 'Vòng Băng Hỏa',
        evolvedName: 'Vòng Sinh Hỏa',
        role: 'Sóng xung kích đẩy lùi & băng cháy',
        evolvedRole: 'Vòng nổ kép thiêu đốt & hồi +2 Máu',
      },
      seeker: {
        name: 'Mảnh Truy Hồn',
        evolvedName: 'Mưa Tên Truy Hồn',
        role: 'Tên lửa đuổi mục tiêu mạnh',
        evolvedRole: 'Loạt 5 mảnh nổ săn lùng Tinh anh & Boss',
      },
      cleaver: {
        name: 'Đại Kiếm Khí',
        evolvedName: 'Huyết Kiếm Tro Tàn',
        role: 'Chém sóng kiếm khí quét ngang bầy quái',
        evolvedRole: '3 luồng kiếm khí huyết sắc xuyên thấu',
      },
      mine: {
        name: 'Mìn Tro Tàn',
        evolvedName: 'Bãi Mìn Địa Ngục',
        role: 'Đặt mìn nổ diện rộng khi quái dẫm phải',
        evolvedRole: '3 quả mìn địa ngục nổ lan & thiêu đốt',
      },
      lance: {
        name: 'Giáo Xuyên Thấu',
        evolvedName: 'Giáo Thiên Lôi',
        role: 'Phóng giáo xuyên hàng dài quái vật',
        evolvedRole: '4 ngọn giáo thiên lôi xuyên thấu cực mạnh',
      },
      flail: {
        name: 'Xích Cầu Sao Băng',
        evolvedName: 'Sao Băng Hủy Diệt',
        role: 'Vung chùy xích đập nát vòng vây xung quanh',
        evolvedRole: '2 quả cầu sao băng quét tan đàn quái',
      },
      lamp: {
        name: 'Đèn Hiệu Hộ Thân',
        evolvedName: 'Hải Đăng Bất Tử',
        role: 'Tỏa sáng xua bóng tối & thiêu đốt quái gần',
        evolvedRole: '3 ngọn đèn hải đăng mở sáng rộng & đốt liên tục',
      },
    },
    passives: {
      haste: { name: 'Ủng Phong Hành', role: '+8% tốc đánh & +7% tốc chạy' },
      magnet: { name: 'Nhẫn Từ Trường', role: '+35% tầm hút ngọc XP' },
      might: { name: 'Huy Hiệu Huyết Chiến', role: '+14% sát thương mọi vũ khí' },
      vitality: { name: 'Lõi Cổ Thụ', role: '+25 máu tối đa & hồi máu ngay' },
      ward: { name: 'Giáp Cổ Thụ', role: 'Giảm 3 sát thương nhận & phản gai' },
      eye: { name: 'Mắt Ưng', role: '+6% tỉ lệ chí mạng & mở rộng tầm đèn' },
      horn: { name: 'Tù Và Cổ', role: '+12% phạm vi nổ & đẩy lùi' },
      regen: { name: 'Mạch Sống', role: 'Hồi +1.2 Máu mỗi giây tự động' },
      clover: { name: 'Cỏ Bốn Lá', role: '+15% Vàng, XP & may mắn rớt đồ' },
    },
    metaUpgrades: {
      armor: { name: 'Rèn Giáp Cổ', desc: '+15 Máu tối đa mỗi cấp' },
      edge: { name: 'Mài Lưỡi Sắc', desc: '+6% Sát thương cơ bản mỗi cấp' },
      stride: { name: 'Bước Chân Gió', desc: '+6% Tốc độ di chuyển mỗi cấp' },
      greed: { name: 'Túi Tham Lam', desc: '+15% Vàng & XP nhận được' },
      fang: { name: 'Nanh Huyết', desc: 'Hút +1 HP khi hạ 12 quái mỗi cấp' },
      hourglass: { name: 'Đồng Hồ Cát Vỡ', desc: '-4% hồi chiêu mọi vũ khí mỗi cấp' },
      crown: { name: 'Mảnh Vương Miện', desc: '+5% sát thương & +3% chí mạng mỗi cấp' },
      bell: { name: 'Chuông Tang', desc: '+10% bán kính nổ & sóng đẩy mỗi cấp' },
      soulLamp: { name: 'Đèn Linh Hồn', desc: '+18px tầm sáng & +12% tầm hút XP' },
      skull: { name: 'Sọ Nguyền', desc: '+10% tốc xuất hiện quái & +12% điểm' },
      feather: { name: 'Lông Phượng', desc: '+10 thể lực tối đa & +8% hồi thể lực' },
      shield: { name: 'Khiên Tro', desc: 'Giảm 1 sát thương trực diện mỗi cấp' },
    },
    tonicTitle: 'Thuốc Cổ Thụ',
    tonicSubtitle: 'Hồi ngay +35 Máu & +500 Điểm',
    upgradeBoostLabel: 'Tăng sát thương, tốc độ & số tia',
    newWeaponPrefix: 'Vũ khí mới',
    skillsUi: {
      shieldLabel: 'Khiên',
      unlockBanner: 'MỞ KHÓA KỸ NĂNG',
      rankUpBanner: 'THĂNG BẬC KỸ NĂNG',
      comboTag: 'COMBO!',
      unlockAtPrefix: 'Lv.',
      keys: { skill1: 'Q', skill2: 'E', ultimate: 'F' },
      slotLabels: { skill1: 'Chiêu 1', skill2: 'Chiêu 2', ultimate: 'Ultimate' },
      heroSkillsSection: 'Kỹ năng Anh hùng',
      skillDamageLabel: 'Kỹ năng Anh hùng',
      pauseSkillHint: 'Kỹ năng: Q Chiêu 1 · E Chiêu 2 · F Ultimate',
      unlockScheduleLabel: 'Mở khóa: Q (Lv.1/3/5) · E (Lv.5/6) · F (Lv.7/9)',
      comboLabel: 'COMBO',
      allTabLabel: 'Tất cả',
      enemiesTabLabel: 'Quái & 8 Boss',
      weaponsTabLabel: 'Vũ khí & Bùa',
      cancelBtn: 'HỦY',
      dragToAimHint: 'Kéo nút để ngắm',
      aimControlHintPc: 'Ngắm tay: Giữ Q / E / F + chuột để ngắm, nhả để tung · Chuột phải hủy',
      aimControlHintMobile: 'Cảm ứng: Chạm giữ & kéo nút chiêu để ngắm · Kéo lên HỦY để hủy',
    },
    heroSkills: {
      volt_c1: { name: 'Trảm Lôi', desc: 'Chém cung sét trước mặt, gắn dấu Tích Điện 4.5s.' },
      volt_c2: { name: 'Lôi Bộ', desc: 'Lướt điện xuyên qua kẻ thù, bất tử 0.22s & để lại tàn ảnh sét.' },
      volt_ult: { name: 'Thiên Lôi Giáng', desc: 'Gọi 8/10 tia sét đánh xuống cụm quái đông nhất & Boss.' },
      paladin_c1: { name: 'Thiết Phán', desc: 'Đập khiên nón 120°, ngắt đòn quái thường & gắn Phán Xét.' },
      paladin_c2: { name: 'Thánh Địa', desc: 'Vùng thánh ấn giảm sát thương nhận, gây ST & hồi Máu theo nhịp.' },
      paladin_ult: { name: 'Thành Lũy Cuối Cùng', desc: 'Tạo Khiên bạc + phóng 2 sóng thánh quang đẩy lùi & làm chậm Boss.' },
      ranger_c1: { name: 'Mưa Tên Gai', desc: 'Bắn quạt 3/5/7 tên gai xuyên phá ưu tiên mục tiêu nguy hiểm.' },
      ranger_c2: { name: 'Bẫy Rễ Gai', desc: 'Đặt vùng rễ làm chậm, gây ST & gắn dấu Quấn Rễ.' },
      ranger_ult: { name: 'Cuộc Săn Hoang Dã', desc: 'Gọi 5 đợt mưa tên lên các mục tiêu nguy hiểm nhất.' },
      pyro_c1: { name: 'Quạt Hỏa', desc: 'Phun lửa hình quạt thiêu đốt kẻ thù trong 3.5s.' },
      pyro_c2: { name: 'Giáp Nham Hỏa', desc: 'Nhận Khiên & thiêu đốt quái áp sát.' },
      pyro_ult: { name: 'Hỏa Ngục Phun Trào', desc: '3 đợt dung nham mở rộng thiêu đốt & giảm ST nhận.' },
      reaper_c1: { name: 'Huyết Ấn', desc: 'Đánh dấu kẻ thù chịu thêm ST & hồi Máu khi hạ gục.' },
      reaper_c2: { name: 'Đoạt Hồn', desc: 'Kéo quái thường về trước mặt rồi chém tạo Khiên.' },
      reaper_ult: { name: 'Khúc Ai Hồn', desc: '3 lượt bóng tử thần quét ngang vùng nhìn & hút sinh lực.' },
    },
    heroCombos: {
      volt: 'Lôi Bộ trúng quái Tích Điện nổ sét lan +60% ST & hoàn 3s hồi Trảm Lôi.',
      paladin: 'Quái mang Phán Xét trong Thánh Địa chịu +40% ST và bị làm chậm.',
      ranger: 'Mưa Tên Gai trúng mục tiêu Quấn Rễ gây +50% ST & văng 2 gai phụ.',
      pyro: 'Bật Giáp Nham Hỏa kích nổ toàn bộ quái đang Cháy xung quanh.',
      reaper: 'Đoạt Hồn / Khúc Ai Hồn trúng mục tiêu Huyết Ấn gây 1.5x ST & lây ấn.',
    },
    continueBtn: 'TIẾP TỤC',
    continueMeta: '{map} • Lv {level} • {time}',
    newRunConfirmTitle: 'BẮT ĐẦU VÁN MỚI?',
    newRunConfirmBody: 'Bắt đầu ván mới sẽ xóa tiến độ đã lưu. Tiếp tục?',
    newRunConfirmConfirm: 'VÁN MỚI',
    newRunConfirmCancel: 'HỦY',
    saveMissing: 'Không tìm thấy hoặc không thể khôi phục tiến độ ván đã lưu.',
    loadingSave: 'Đang tải ván đã lưu…',
    saving: 'Đang lưu…',
    savingProgress: 'Đang lưu tiến độ…',
    saved: 'Đã lưu',
    saveFailed: 'Không thể lưu',
    settingSaveIndicator: 'Hiện thông báo đang lưu',
    crashRecoverTitle: 'TRÒ CHƠI GẶP SỰ CỐ',
    crashRecoverBody:
      'Đã xảy ra lỗi ngoài ý muốn. Bạn có thể tiếp tục từ bản lưu gần nhất hoặc quay về menu chính.',
    crashRecoverButton: 'TIẾP TỤC TỪ LẦN LƯU CUỐI',
    crashRecoverMenu: 'VỀ MENU',
    flameLabel: 'Lửa',
    flameTiers: {
      ember: 'Tàn',
      burning: 'Cháy',
      blazing: 'Bùng',
    },
    flameStats: {
      ember: 'Sáng 70% · ST x1.0',
      burning: 'Sáng 100% · ST +10%',
      blazing: 'Sáng 130% · ST +20%',
    },
    rerollBtn: 'ĐỔI',
    forgeBtn: 'NUNG',
    forgeCancelBtn: 'HỦY NUNG',
    forgeModeHint: 'Chọn 1 thẻ bên trên để +2 cấp (Esc để hủy)',
    forgeTargetBadge: '+2 Cấp',
    flameNoAlternatives: 'Hết thẻ khác',
    flameNotEnough: 'Thiếu lửa',
    weaponBranchTitle: 'CHỌN NHÁNH VŨ KHÍ',
    weaponBranchSubtitle: 'Chọn 1 hướng tiến hóa cố định cho cả trận (không tốn Lửa)',
    weaponBranchBadge: 'RẼ NHÁNH',
    pauseBranchLabel: 'Nhánh vũ khí',
    weaponBranches: {
      pulse: {
        A: {
          name: 'Nhánh A · Xuyên',
          desc: '+3 xuyên mục tiêu, giảm 2 tên mỗi loạt (tối thiểu 1).',
        },
        B: {
          name: 'Nhánh B · Nảy',
          desc: 'Bỏ xuyên; tên nảy sang quái chưa trúng gần nhất trong 160px (tối đa 2 lần, 70% ST mỗi lần).',
        },
      },
      blades: {
        A: {
          name: 'Nhánh A · Rộng',
          desc: 'Tăng +35% tầm xoay của các lưỡi cưa quanh thân.',
        },
        B: {
          name: 'Nhánh B · Phóng cưa',
          desc: 'Mỗi 3s phóng 1 lưỡi cưa bay 220px rồi quay về, chém xuyên kẻ địch trên đường đi.',
        },
      },
      arc: {
        A: {
          name: 'Nhánh A · Lan',
          desc: 'Thêm +3 mục tiêu mỗi lần giật, mỗi tia gây 70% sát thương.',
        },
        B: {
          name: 'Nhánh B · Tập trung',
          desc: 'Chỉ đánh 1 mục tiêu duy nhất với sát thương x2.2.',
        },
      },
      nova: {
        A: {
          name: 'Nhánh A · Băng',
          desc: 'Làm chậm mạnh hơn 50% (giảm 63% tốc chạy) và kéo dài gấp rưỡi.',
        },
        B: {
          name: 'Nhánh B · Lửa',
          desc: 'Nhân đôi (x2) thời gian thiêu đốt lên kẻ địch trúng đòn.',
        },
      },
      seeker: {
        A: {
          name: 'Nhánh A · Bầy',
          desc: 'Số mảnh x2, mỗi mảnh gây 60% sát thương.',
        },
        B: {
          name: 'Nhánh B · Nổ',
          desc: 'Số mảnh còn một nửa (tối thiểu 1); khi trúng nổ bán kính 60px gây 80% sát thương.',
        },
      },
    },
    bonusCards: {
      bonus_damage: {
        title: 'Tôi Lửa Chiến Ý',
        subtitle: '+3% sát thương toàn bộ đòn đánh (cộng dồn)',
        tag: '+3% ST',
      },
      bonus_heal: {
        title: 'Suối Nguồn Tro Ấm',
        subtitle: 'Hồi ngay +35 Máu',
        tag: '+35 HP',
      },
      bonus_gold: {
        title: 'Túi Vàng Chiến Lợi',
        subtitle: 'Nhận ngay +25 Vàng',
        tag: '+25 G',
      },
    },
    sigilSelectTitle: 'CHỌN ẤN BOSS',
    sigilSelectSubtitle: 'Chọn 1 Ấn mang theo suốt trận (tối đa 3 Ấn)',
    sigilSelectBadge: 'ẤN KÝ',
    pauseSigilsLabel: 'Ấn đang mang',
    sigils: {
      emberTrail: {
        name: 'Vệt Tro',
        desc: 'Lướt để lại vệt lửa 2s, gây 12 sát thương mỗi 0.5s lên quái chạm phải.',
      },
      ashBurst: {
        name: 'Nổ Tro',
        desc: 'Quái chết có 15% tỉ lệ phát nổ bán kính 70px gây 25 sát thương, không nổ dây chuyền.',
      },
      vigilShield: {
        name: 'Khiên Canh',
        desc: 'Đứng yên 1s nhận khiên 20, hồi lại tối đa mỗi 6s và không cộng dồn.',
      },
      bloodthirst: {
        name: 'Khát Máu',
        desc: 'Tăng +0.5% sát thương cho mỗi 1% máu đã mất, tối đa +40%.',
      },
      twinEcho: {
        name: 'Song Ảnh',
        desc: 'Chiêu Q và E lặp lại phần sát thương sau 0.4s với 40% uy lực, không tốn hồi chiêu.',
      },
    },
    bonfireTitle: 'ĐỐNG LỬA HOANG',
    bonfireSubtitle: 'Chọn 1 nghi thức bên ánh lửa rồi lên đường tiếp',
    bonfireBadge: 'ĐỐNG LỬA',
    bonfireFullSigilsNote: 'Đã đủ 3/3 Ấn',
    bonfireChoices: {
      rest: {
        name: 'Nghỉ',
        desc: 'Hồi ngay 30% Máu tối đa.',
        tag: '+30% HP',
      },
      kindle: {
        name: 'Tiếp lửa',
        desc: 'Nạp thanh Lửa lên mức tối đa 100.',
        tag: '100 Lửa',
      },
      bloodSacrifice: {
        name: 'Hiến máu',
        desc: 'Giảm 20% Máu tối đa cả trận để chọn ngay 1 Ấn.',
        tag: '-20% MaxHP',
      },
    },
    unlocksBtn: 'MỞ KHÓA',
    unlocksModal: {
      title: 'KHO MỞ KHÓA',
      subtitle: 'Hoàn thành thử thách để mở khóa Ấn Boss mới và nhận thưởng vàng',
      unlockedBadge: 'ĐÃ MỞ',
      lockedBadge: 'CHƯA MỞ',
      conditionLabel: 'Điều kiện',
      newUnlocksTitle: 'MỞ KHÓA MỚI',
      rewardTag: '+200 VÀNG',
      items: {
        emberTrail: {
          name: 'Ấn Vệt Tro',
          tag: 'ẤN KÝ',
          desc: 'Lướt để lại vệt lửa 2s, gây 12 sát thương mỗi 0.5s.',
          condition: 'Mở sẵn từ đầu.',
        },
        ashBurst: {
          name: 'Ấn Nổ Tro',
          tag: 'ẤN KÝ',
          desc: 'Quái chết có 15% nổ bán kính 70px gây 25 sát thương.',
          condition: 'Mở sẵn từ đầu.',
        },
        vigilShield: {
          name: 'Ấn Khiên Canh',
          tag: 'ẤN KÝ',
          desc: 'Đứng yên 1s nhận khiên 20, tối đa 6s một lần.',
          condition: 'Mở sẵn từ đầu.',
        },
        twinEcho: {
          name: 'Ấn Song Ảnh',
          tag: 'ẤN KÝ',
          desc: 'Chiêu Q và E lặp lại phần sát thương sau 0.4s với 40% uy lực.',
          condition: 'Thắng 1 trận bất kỳ.',
        },
        bloodthirst: {
          name: 'Ấn Khát Máu',
          tag: 'ẤN KÝ',
          desc: 'Tăng +0.5% sát thương mỗi 1% máu đã mất, tối đa +40%.',
          condition: 'Hạ boss cuối trong trận chưa từng bấm Đổi hay Nung.',
        },
        blazing30s: {
          name: 'Ngọn Lửa Bất Diệt',
          tag: 'THÀNH TỰU',
          desc: 'Thưởng ngay +200 vàng (nhận 1 lần duy nhất).',
          condition: 'Giữ lửa mức Bùng (67–100) liên tục 30 giây.',
        },
      },
    },
    tutorialBtn: 'HƯỚNG DẪN',
    tutorialModal: {
      title: 'HƯỚNG DẪN TÂN THỦ',
      badge: 'NHẬP MÔN',
      skipBtn: 'Bỏ qua',
      prevBtn: 'Trước',
      nextBtn: 'Sau',
      finishBtn: 'Bắt đầu chơi',
      openHandbookBtn: 'Mở Sổ Tay',
      pageLabel: 'Trang',
      swipeHint: 'Vuốt ngang để lật trang',
      keysHint: '←/→ Lật trang · Enter Tiếp · Esc Đóng',
      pages: {
        goal: {
          title: 'MỤC TIÊU & 3 CHẾ ĐỘ',
          tag: '01 · SINH TỒN',
          lines: [
            'Chuẩn: sinh tồn 7 phút (420s) và hạ Hắc Vương ở cuối trận.',
            'Viễn Chinh: chinh phục liên tiếp 5 đấu trường (180s/ải), nghỉ rèn giữa ải.',
            'Vô Tận: không giới hạn thời gian · 8 Boss xoay vòng và quái mạnh dần.',
          ],
        },
        controls: {
          title: 'ĐIỀU KHIỂN PC & CẢM ỨNG',
          tag: '02 · THAO TÁC',
          lines: [
            'Vũ khí chính tự động tấn công — hãy tập trung né đòn và gom XP.',
            'PC: WASD/Mũi tên đi · nhấn Space/Shift Lướt, giữ Chạy Nhanh · giữ Q/E/F ngắm chiêu.',
            'Điện thoại: kéo nửa trái để đi · chạm phải Lướt, giữ 0.22s Chạy · kéo Q/E/F ngắm (kéo vào HỦY để bỏ).',
          ],
        },
        pickups: {
          title: 'VẬT PHẨM & RƯƠNG RƠI',
          tag: '03 · NHẶT ĐỒ',
          lines: [
            'Đá XP lên cấp, Đồng Vàng nâng Kho Vũ Khí, Tim hồi máu, Nam Châm hút sạch XP.',
            'Quái Tinh Anh rơi Rương thưởng Vàng và thẻ nâng cấp ngay lập tức.',
            'Hạ Boss sẽ rơi Rương Boss đặc biệt để chọn Ấn sức mạnh.',
          ],
        },
        levelup: {
          title: 'LÊN CẤP & THỨC TỈNH',
          tag: '04 · TĂNG SỨC',
          lines: [
            'Mỗi lần lên cấp chọn 1/3 thẻ (tối đa 5 vũ khí + 5 bùa, mỗi món tối đa Lv.5).',
            'Thức Tỉnh: vũ khí Lv.5 + bùa ghép đôi (Lv.1+) mở ra dạng tối thượng.',
            'Hết thẻ nâng cấp sẽ thay bằng 3 thẻ thưởng (+3% sát thương, +35 Máu, +25 Vàng).',
          ],
        },
        flame: {
          title: 'THANH LỬA 0–100',
          tag: '05 · NGỌN ĐUỐC',
          lines: [
            'Bắt đầu 40 Lửa, tắt dần -1/giây. Hạ quái +1 (tối đa 2/s), Elite +10, Boss +25.',
            'Tàn (0–33): sáng x0.7 · Cháy (34–66): ST x1.1 · Bùng (67–100): sáng x1.3, ST x1.2.',
            'Giữ mức Bùng liên tục 30 giây đạt thưởng +200 Vàng (1 lần duy nhất).',
          ],
        },
        flameActions: {
          title: 'ĐỔI [Z] & NUNG [X]',
          tag: '06 · RÈN THẺ',
          lines: [
            'Ở màn nâng cấp, bấm Đổi [Z] (tốn 20 Lửa) để rút lại 3 thẻ mới.',
            'Bấm Nung [X] (tốn 40 Lửa) rồi chọn thẻ chưa tối đa để tăng thẳng +2 cấp.',
            'Lượng Lửa luôn được lưu cùng trận dở khi bạn tạm dừng hoặc thoát ra.',
          ],
        },
        branches: {
          title: 'RẼ NHÁNH VŨ KHÍ CẤP 3',
          tag: '07 · CHUYÊN HÓA',
          lines: [
            '5 vũ khí (Nỏ, Cưa, Sét, Băng Hỏa, Mảnh Truy) đạt Lv.3 được chọn nhánh A hoặc B.',
            'Ví dụ Nỏ Xung: Nhánh A Xuyên (+3 xuyên, -2 tia) hoặc Nhánh B Nảy (2 lần, 160px, 70% ST).',
            'Nhấn [1]/[2] hoặc chạm để khóa lối đánh cho cả trận — không tốn Lửa.',
          ],
        },
        boss: {
          title: 'ĐỐI ĐẦU BOSS & NÉ CHÉM',
          tag: '08 · TRÙM CUỐI',
          lines: [
            'Boss đội vương miện vàng trên đầu kèm thanh máu riêng ở cạnh trên màn hình.',
            'Khi hiện quạt đỏ 110° (110px), lập tức Lướt thoát khỏi vùng báo trước 0.45s.',
            'Đứng xa hơn 260px Boss sẽ lao vọt tới x2.4 tốc độ — đừng chạy thẳng một mạch.',
          ],
        },
        sigils: {
          title: 'ẤN BOSS TỪ RƯƠNG BOSS',
          tag: '09 · ẤN KÝ',
          lines: [
            'Mở Rương Boss chọn 1/3 Ấn chưa có (tối đa 3 Ấn/trận, giữ qua ải Viễn Chinh).',
            'Vệt Tro (dash để lửa), Nổ Tro (15% nổ xác), Khiên Canh (đứng yên 1s tạo khiên 20).',
            'Khát Máu (mất máu tăng ST tới +40%) & Song Ảnh (Q/E lặp 40% ST sau 0.4s).',
          ],
        },
        bonfire: {
          title: 'ĐỐNG LỬA TRÊN BẢN ĐỒ',
          tag: '10 · TRẠM NGHỈ',
          lines: [
            'Theo mũi tên lửa cam ở rìa màn hình để tìm Đống Lửa (Chuẩn: mọc ở 135s & 300s).',
            'Đứng trong vòng 60px suốt 3 giây (trong hạn 25s) để thắp sáng trạm nghỉ.',
            'Chọn [1] Nghỉ (+30% Máu tối đa), [2] Tiếp lửa (100 Lửa) hoặc [3] Hiến máu lấy 1 Ấn.',
          ],
        },
        tips: {
          title: 'MẸO ĐÊM TỐI & KHO VŨ KHÍ',
          tag: '11 · BÍ KÍP',
          lines: [
            'Đứng gần đuốc, giá nến, lò rèn hay tinh thể để đẩy lùi bóng tối trong nhà.',
            'Đôi mắt phát sáng ngoài vùng sáng báo hiệu quái đang rình rập lao tới.',
            'Dùng Vàng nâng 12 di vật vĩnh viễn ở Kho Vũ Khí, hoặc tra cứu 8 Boss trong Sổ Tay.',
          ],
        },
      },
    },
  },
  en: {
    gameTitle: 'ASHVIGIL',
    titleSubtitle: 'SURVIVE THE NIGHT · BREAK THE CROWN',
    bestScore: 'BEST',
    goldLabel: 'GOLD',
    startRun: 'START',
    prepareTitle: 'PREPARE FOR BATTLE',
    backLabel: 'Back',
    enterBattleBtn: 'ENTER BATTLE',
    sectionHero: '1 · CHOOSE HERO',
    sectionArena: '2 · CHOOSE ARENA',
    sectionRules: '3 · GAME RULES',
    itemsCountSuffix: 'items',
    armoryBtn: 'ARMORY',
    handbookBtn: 'HANDBOOK',
    settings: 'SETTINGS',
    controlHint:
      'WASD / Arrows Move · Hold Mouse Move · Tap/Hold Space Dash & Sprint · P Pause',
    chooseHeroLabel: 'Choose hero class',
    chooseMapLabel: 'Arena',
    selectedBadge: 'SELECTED',
    modeLabel: 'Mode',
    modeStandard: 'Standard',
    modeCampaign: 'Campaign',
    modeEndless: 'Endless',
    modeDescriptions: {
      standard: 'Survive 7 minutes in a single arena and shatter the Dread Warden.',
      campaign: 'Conquer all 5 arenas in sequence · upgrade & rest between stages.',
      endless: 'No time cap · rotating Bosses and infinitely scaling night hordes.',
    },
    difficultyLabel: 'Difficulty',
    difficulties: {
      easy: {
        name: 'Easy',
        desc: 'Merciful swarm (-22% HP, -25% DMG), calmer wave pacing · -15% Gold',
      },
      medium: {
        name: 'Medium',
        desc: 'Balanced ASHVIGIL standard pacing & Boss durability · 100% Gold',
      },
      hard: {
        name: 'Hard',
        desc: 'Relentless swarm (+45% HP, +35% DMG), tankier Bosses · +35% Gold',
      },
    },
    hpLabel: 'HP',
    spdLabel: 'SPD',
    dmgLabel: 'DMG',
    critLabel: 'Crit',
    versionTag: 'v1.0 beta by KorlenDev',
    lvPrefix: 'LV',
    lvShortPrefix: 'Lv',
    waveLabel: 'Wave',
    stageLabel: 'Stage',
    killsLabel: 'Kills',
    killStreakLabel: 'Streak',
    scoreLabel: 'Score',
    dashReady: 'DASH READY',
    dashCharge: 'STAMINA',
    sprintActive: 'SPRINTING',
    sprintRecoverTag: '>50% LOCK',
    staminaLabel: 'Stamina',
    goalLabel: 'Goal',
    endlessTag: 'ENDLESS',
    minimapTitle: 'MAP',
    bossName: 'Dread Warden',
    bossRageTag: 'ENRAGED',
    bossNames: {
      treantBoss: 'Blight Treant',
      crimsonBoss: 'Crimson Executioner',
      overlord: 'Eclipse Overlord',
      boss: 'Dread Warden',
      bangHau: 'Frost Empress',
      viemMa: 'Magma Fiend',
      docHau: 'Venom Arachne',
      loiVuong: 'Thunder Overlord',
    },
    burstLogoLabel: 'Ember FX',
    loadingForging: 'FORGING ARENA...',
    loadingNight: 'NIGHT',
    loadingSkip: 'Skip ▸',
    loadingTips: [
      `TIP: Tap Space to Dash for ${DASH_STAMINA_COST} stamina, or hold to sprint across the horde.`,
      `TIP: Draining stamina locks sprint until your gauge recovers past ${SPRINT_UNLOCK_THRESHOLD}%.`,
      'TIP: Main weapons auto-fire; hold Q, E, or F to aim active hero skills.',
      'TIP: Press P or Esc anytime to pause, save state, and check active Sigils.',
      'TIP: Red lines and rings always telegraph heavy hits — Dash before they land.',
      'TIP: Anchor near torches, braziers, forges, and crystals to pierce deep dark.',
      'TIP: Glowing eyes in the outer dark betray monsters stalking past your light.',
      'TIP: Never stand idle inside a swarm — kite in circles while scooping XP.',
      `TIP: A Lv.${MAX_WEAPON_LEVEL} weapon paired with its Lv.1+ relic unlocks an Evolved form.`,
      `TIP: At Lv.${PULSE_UNLOCK_LV}, Pulse Repeater picks Pierce (+${PULSE_PIERCE_ADD}) or Ricochet (${PULSE_BOUNCES} hops, ${PULSE_BOUNCE_RANGE}px).`,
      'TIP: Do not pour every pick into HP — low damage gets you cornered late-night.',
      `TIP: Exhausting card pools spawns bonus picks (+${BONUS_DAMAGE_PCT_PER_PICK}% DMG, +${BONUS_HEAL_AMOUNT} HP, +${BONUS_GOLD_AMOUNT} G).`,
      `TIP: Five core weapons split into 2 distinct branches at Lv.${PULSE_UNLOCK_LV} for zero Flame.`,
      `TIP: Flame starts at ${FLAME_START} and drains -${FLAME_DECAY_PER_SEC}/s, forcing relentless aggression.`,
      `TIP: Hold Blazing Flame (${BLAZING_MIN}–${FLAME_MAX}) for 130% vision and +20% all-out damage.`,
      `TIP: Spend ${FLAME_REROLL_COST} Flame to Reroll [Z], or ${FLAME_FORGE_COST} Flame to Forge [X] a card by +2 Lv.`,
      'TIP: Bank high Flame before a Boss arrives so you fight with full light and DMG.',
      'TIP: Any foe wearing a golden crown is a Boss — respect its range first.',
      `TIP: Bosses telegraph a ${BOSS_MELEE_CONE_DEG}° slash (${BOSS_MELEE_RADIUS}px) for ${BOSS_MELEE_WINDUP_SEC}s — Dash sideways out.`,
      `TIP: Staying over ${BOSS_SPRINT_TRIGGER_DIST}px away baits Bosses into a ${BOSS_SPRINT_SPEED_MULT}x sprint charge.`,
      `TIP: Slaying a Boss drops a Boss Chest granting 1 of ${MAX_SIGILS} permanent Sigils.`,
      `TIP: Standard runs last ${fmtMins(STANDARD_RUN_TARGET_SECONDS)}m; first Boss spawns at ${fmtClock(STANDARD_MINI_BOSS_1_SECONDS)} and Warden at ${fmtClock(STANDARD_BOSS_SPAWN_SECONDS)}.`,
      `TIP: Ember Trail scorches behind Dashes; Vigil Shield grants ${VIGIL_SHIELD_AMOUNT} shield on ${VIGIL_SHIELD_STAND_SEC}s halt.`,
      `TIP: Follow orange edge arrows to Bonfires and stand ${BONFIRE_STAND_SEC}s in the ${BONFIRE_RADIUS}px ring.`,
      'TIP: Try pairing Bloodthirst Sigil with Arc Lightning for high-risk burst chains.',
      'TIP: Try Twin Echo Sigil on Volt Ronin to double down on crisp Q and E bursts.',
      `TIP: Campaign chains ${CAMPAIGN_STAGE_ORDER.length} arenas (${fmtMins(RUN_TARGET_SECONDS)}m each) with tougher Bosses every stage.`,
      `TIP: Spend earned Gold on ${ALL_META_UPGRADE_IDS.length} permanent relics inside the Armory between runs.`,
      'TIP: All 5 heroes bring unique stats and Q-E-F kits — experiment across runs.',
      `TIP: Harder arenas like Frozen Tundra pay up to +${TUNDRA_GOLD_BONUS_PCT}% bonus Gold on clear.`,
    ],
    levelReached: 'LEVEL',
    chooseUpgrade: 'CHOOSE UPGRADE',
    newTag: 'NEW',
    evolveTag: 'EVOLVE',
    evolveHintPrefix: 'Synergy',
    selectAction: 'SELECT ▸',
    pausedTitle: 'PAUSED',
    pausedHint: 'Press P or Escape to resume',
    resume: 'RESUME',
    restartRun: 'RESTART RUN',
    backToTitle: 'TITLE SCREEN',
    settingsTitle: 'SETTINGS',
    languageLabel: 'Language',
    audioLabel: 'Master Audio',
    bgMusicLabel: 'Background Music',
    musicVolumeLabel: 'Music Volume',
    sfxSoundLabel: 'Impact & VFX Sound',
    sfxVolumeLabel: 'SFX Volume',
    audioOn: 'On',
    audioOff: 'Off',
    screenShakeLabel: 'Screen Shake',
    touchControlsLabel: 'Touch Joystick & Dash',
    touchAuto: 'Auto',
    touchOn: 'On',
    touchOff: 'Off',
    onLabel: 'On',
    offLabel: 'Off',
    close: 'Close',
    armoryTitle: 'ARMORY',
    armorySubtitle: '12 permanent relics forged with Gold earned from every run',
    armoryCategories: {
      all: 'All',
      combat: 'Combat',
      survival: 'Survival',
      utility: 'Utility',
    },
    armoryCurrentLabel: 'Current',
    armoryNextLabel: 'Next Rank',
    stageClear: {
      badge: 'STAGE CLEARED',
      title: 'ARENA CONQUERED',
      subtitle: 'Select a stage blessing or forge permanent Armory relics before advancing',
      rewardTab: 'Stage Blessing',
      armoryTab: 'Armory Forge',
      nextArenaLabel: 'Next Arena',
      bonusGoldLabel: 'Clear Bonus',
      continueBtn: 'ADVANCE TO NEXT STAGE',
      healNote: 'Restores +40% HP on stage entry',
    },
    upgradeAction: 'UPGRADE',
    maxedLabel: 'MAXED',
    handbookTitle: 'FIELD HANDBOOK',
    handbookTip:
      'In deep indoor darkness: (1) Stay near braziers, candelabras, furnaces, and crystals to expand vision; (2) Glowing monster eyes reveal threats outside light; (3) Red lines and rings always telegraph heavy hits.',
    handbookSections: {
      heroes: 'HEROES · distinct crest, armor, and golden foot ring',
      enemies: 'SWARM & BOSSES · glowing eyes & tactical patterns',
      pickups: 'PICKUPS & ARENA ARCHITECTURE',
      weapons: '10 ARSENAL WEAPONS & EVOLUTIONS',
      passivesAndArmory: '9 RELIC PASSIVES & 12 ARMORY RELICS',
    },
    handbookEnemies: {
      slime: { name: 'Spore Slime', desc: 'Round, bouncy, swarms in packs' },
      bat: { name: 'Crypt Bat', desc: 'Swooping flanker emerging from darkness' },
      wasp: { name: 'Thorn Wasp', desc: 'Yellow/black stripes · Red line telegraph' },
      spider: { name: 'Cavern Spider', desc: 'Fast zig-zag stalker at close range' },
      bomber: { name: 'Volatile Bomber', desc: 'Fast rusher · Detonates violently on KO' },
      skeleton: { name: 'Armored Skeleton', desc: 'Durable undead brawler pushing forward' },
      shieldman: { name: 'Aegis Brute', desc: 'Heavy shield · Blocks 70% frontal shots' },
      wraith: { name: 'Frost Wraith', desc: 'Drifting phantom with icy glowing eyes' },
      leech: { name: 'Void Leech', desc: 'Hovering caster · Fires slowing void bolts' },
      mender: { name: 'Necro Mender', desc: 'Grants cyan energy shields to allies' },
      mage: { name: 'Blood Cultist', desc: 'Crimson robe · Closing ring before bolt' },
      golem: { name: 'Stone Golem', desc: 'Heavy stone elite · Amber eyes' },
      treantBoss: { name: 'Blight Treant', desc: 'Spore burst & summons slimes · 00:48 Boss' },
      crimsonBoss: { name: 'Crimson Executioner', desc: 'Cross crimson bolts & heavy dash · 01:28 Boss' },
      overlord: { name: 'Eclipse Overlord', desc: '10-way eclipse orbs & escorts · 02:02 Boss' },
      boss: { name: 'Dread Warden', desc: 'Golden crown, dark spiral · Final Boss' },
      bangHau: { name: 'Frost Empress', desc: '12 ice spike ring · slows player for 2s' },
      viemMa: { name: 'Magma Fiend', desc: 'Shockwave slam leaving burning fire trails (3s)' },
      docHau: { name: 'Venom Arachne', desc: '3 poison puddles, slowing webs & 4 spiderlings' },
      loiVuong: { name: 'Thunder Overlord', desc: '3 marked lightning strikes then direct dash' },
    },
    handbookPickups: {
      gem: { name: 'XP Gem', desc: 'Fills level bar' },
      coin: { name: 'Gold Coin', desc: 'Spends on Armory upgrades' },
      heart: { name: 'Vital Heart', desc: 'Restores health immediately' },
      chest: { name: 'Relic Chest', desc: 'Rare Boss drop: upgrades or Evolves weapons' },
      magnet: { name: 'Lodestone', desc: 'Pulls all XP gems across the arena' },
      torch: { name: 'Stone Brazier', desc: 'Warm torchlight anchor in darkness' },
    },
    victoryTitle: 'VICTORY',
    defeatTitle: 'DEFEATED',
    dawnTitle: 'DAWN BREAKS',
    flameOutTitle: 'FLAME EXTINGUISHED',
    landscapeHint: 'Rotate your phone to landscape',
    landscapeAction: 'Lock landscape',
    dashBtnLabel: 'DASH',
    sprintHoldHint: 'HOLD SPRINT',
    timeStat: 'TIME',
    killsStat: 'KILLS',
    scoreStat: 'SCORE',
    goldStat: 'GOLD EARNED',
    damageBreakdownTitle: 'Weapon Damage Breakdown',
    continueEndless: 'CONTINUE ENDLESS',
    playAgain: 'PLAY AGAIN',
    titleBtn: 'TITLE',
    bossHpRemaining: 'Boss HP left',
    reasons: {
      boss_vanquished: 'Shattered the Dread Warden Crown',
      survived_swarm: 'Held the flame until the break of dawn',
      campaign_cleared: 'Conquered all 5 Campaign arenas!',
      overwhelmed: 'The night outlasted your torch. Light it anew',
    },
    heroes: {
      ranger: { name: 'Moss Ranger', role: 'Balanced', weaponLine: 'Pulse Repeater' },
      pyro: { name: 'Ember Warden', role: 'Tanky', weaponLine: 'Frost Ember Ring' },
      volt: { name: 'Volt Ronin', role: 'Agile', weaponLine: 'Arc Lightning' },
      reaper: { name: 'Blood Acolyte', role: 'Hunter', weaponLine: 'Seeker Shards' },
      paladin: { name: 'Iron Vanguard', role: 'Brawler', weaponLine: 'Orbiting Sawblades' },
    },
    maps: {
      courtyard: { name: 'Moss Courtyard', desc: 'Battlements, banners & torchlight' },
      cathedral: { name: 'Ruined Cathedral', desc: 'Carpet, stained glass, spikes · +20% Gold' },
      caverns: { name: 'Crystal Caverns', desc: 'Deep 76% darkness & crystals · +30% Gold' },
      foundry: { name: 'Molten Foundry', desc: 'Lava channel & steam vents · +40% Gold' },
      tundra: { name: 'Frozen Tundra', desc: 'Snowstorm, ice spikes & campfires · +50% Gold' },
    },
    weapons: {
      pulse: {
        name: 'Pulse Repeater',
        evolvedName: 'Storm Arbalest',
        role: 'Rapid multi-bolt bursts',
        evolvedRole: 'Relentless 5-bolt piercing bursts',
      },
      blades: {
        name: 'Orbiting Sawblades',
        evolvedName: 'Crimson Crescent',
        role: 'Spinning close guard',
        evolvedRole: '6 heavy blades spinning at high speed',
      },
      arc: {
        name: 'Arc Lightning',
        evolvedName: 'Magnetic Lightweb',
        role: 'Chain shock clusters',
        evolvedRole: '9-target lightning web with micro-stun',
      },
      nova: {
        name: 'Frost Ember Ring',
        evolvedName: 'Sunfire Ring',
        role: 'Radial frost & burn pulse',
        evolvedRole: 'Twin shockwave healing +2 HP per pulse',
      },
      seeker: {
        name: 'Seeker Shards',
        evolvedName: 'Soul Barrage',
        role: 'Homing elite missiles',
        evolvedRole: '5 homing warheads hunting Elites & Boss',
      },
      cleaver: {
        name: 'Ash Greatsword',
        evolvedName: 'Bloodedge Wave',
        role: 'Sweeping slash arc in front',
        evolvedRole: '3 piercing crimson blade waves',
      },
      mine: {
        name: 'Ashen Mine',
        evolvedName: 'Hellfire Minefield',
        role: 'Drops explosive proximity mines',
        evolvedRole: '3 hellfire cluster mines with burn',
      },
      lance: {
        name: 'Piercing Lance',
        evolvedName: 'Thunderbolt Lance',
        role: 'Throws high-pierce thrown lances',
        evolvedRole: '4 lightning lances skewering entire lines',
      },
      flail: {
        name: 'Meteor Flail',
        evolvedName: 'Doom Meteor',
        role: 'Sweeps heavy iron chain-mace arcs',
        evolvedRole: 'Twin meteor flails crushing surrounding foes',
      },
      lamp: {
        name: 'Vigil Lantern',
        evolvedName: 'Immortal Beacon',
        role: 'Orbits warm light while burning nearby foes',
        evolvedRole: '3 radiant beacons pushing back darkness & foes',
      },
    },
    passives: {
      haste: { name: 'Chrono Spurs', role: '+8% attack & +7% move speed' },
      magnet: { name: 'Lodestone Ring', role: '+35% XP pickup radius' },
      might: { name: 'Crimson Crest', role: '+14% all weapon damage' },
      vitality: { name: 'Heartwood Core', role: '+25 max HP & instant heal' },
      ward: { name: 'Ancient Wardplate', role: '-3 damage taken & thorns pulse' },
      eye: { name: 'Eagle Eye', role: '+6% crit chance & wider torchlight' },
      horn: { name: 'War Horn', role: '+12% blast radius & knockback' },
      regen: { name: 'Living Vein', role: 'Regenerates +1.2 HP per second' },
      clover: { name: 'Four-Leaf Clover', role: '+15% Gold, XP & drop luck' },
    },
    metaUpgrades: {
      armor: { name: 'Ancient Plate', desc: '+15 Max HP per rank' },
      edge: { name: 'Honed Edge', desc: '+6% Base Damage per rank' },
      stride: { name: 'Wind Stride', desc: '+6% Move Speed per rank' },
      greed: { name: 'Greed Satchel', desc: '+15% Gold & XP gain per rank' },
      fang: { name: 'Blood Fang', desc: 'Heal +1 HP every 12 kills per rank' },
      hourglass: { name: 'Shattered Hourglass', desc: '-4% weapon cooldown per rank' },
      crown: { name: 'Crown Fragment', desc: '+5% damage & +3% crit per rank' },
      bell: { name: 'Mourning Bell', desc: '+10% AoE & shockwave radius per rank' },
      soulLamp: { name: 'Soul Lantern', desc: '+18px light radius & +12% XP magnet' },
      skull: { name: 'Cursed Skull', desc: '+10% swarm density & +12% score' },
      feather: { name: 'Phoenix Feather', desc: '+10 Max Stamina & +8% stamina regen' },
      shield: { name: 'Ashen Buckler', desc: '-1 incoming damage taken per rank' },
    },
    tonicTitle: 'Heartwood Tonic',
    tonicSubtitle: 'Restore +35 HP & +500 Score',
    upgradeBoostLabel: 'Boost damage, cadence & count',
    newWeaponPrefix: 'New Weapon',
    skillsUi: {
      shieldLabel: 'Shield',
      unlockBanner: 'SKILL UNLOCKED',
      rankUpBanner: 'SKILL RANK UP',
      comboTag: 'COMBO!',
      unlockAtPrefix: 'Lv.',
      keys: { skill1: 'Q', skill2: 'E', ultimate: 'F' },
      slotLabels: { skill1: 'Skill 1', skill2: 'Skill 2', ultimate: 'Ultimate' },
      heroSkillsSection: 'Hero Skills',
      skillDamageLabel: 'Hero Skills',
      pauseSkillHint: 'Skills: Q Skill 1 · E Skill 2 · F Ultimate',
      unlockScheduleLabel: 'Unlocks: Q (Lv.1/3/5) · E (Lv.5/6) · F (Lv.7/9)',
      comboLabel: 'COMBO',
      allTabLabel: 'All',
      enemiesTabLabel: 'Enemies & 8 Bosses',
      weaponsTabLabel: 'Weapons & Relics',
      cancelBtn: 'CANCEL',
      dragToAimHint: 'Drag button to aim',
      aimControlHintPc: 'Manual Aim: Hold Q / E / F + cursor to aim, release to cast · Right-click cancels',
      aimControlHintMobile: 'Touch: Hold & drag skill button to aim · Drag to CANCEL to abort',
    },
    heroSkills: {
      volt_c1: { name: 'Volt Crescent', desc: 'Electric crescent slash marking foes with Shock for 4.5s.' },
      volt_c2: { name: 'Thunder Step', desc: 'Lightning dash with 0.22s invulnerability and afterimage bolts.' },
      volt_ult: { name: 'Stormfall', desc: 'Calls 8/10 lightning strikes onto dense packs and bosses.' },
      paladin_c1: { name: 'Iron Verdict', desc: '120° shield slam interrupting enemy windups & applying Verdict.' },
      paladin_c2: { name: 'Consecrated Ground', desc: 'Sanctuary aura reducing damage taken, pulsing damage & healing.' },
      paladin_ult: { name: 'Last Bastion', desc: 'Grants silver Shield + twin holy waves knocking back & slowing bosses.' },
      ranger_c1: { name: 'Thorn Volley', desc: 'Fires a piercing fan of 3/5/7 barbed arrows at priority threats.' },
      ranger_c2: { name: 'Briar Snare', desc: 'Roots and slows enemies in a thorny patch with Root Mark.' },
      ranger_ult: { name: 'Wild Hunt', desc: 'Rains 5 gilded arrow volleys onto dangerous targets.' },
      pyro_c1: { name: 'Cinder Fan', desc: 'Conical flame blast igniting enemies for 3.5s.' },
      pyro_c2: { name: 'Molten Aegis', desc: 'Grants Shield and scorches nearby enemies.' },
      pyro_ult: { name: 'Inferno Eruption', desc: '3 expanding lava rings burning foes & reducing damage taken.' },
      reaper_c1: { name: 'Blood Sigil', desc: 'Marks enemies for amplified damage & heals on kill.' },
      reaper_c2: { name: 'Soul Rend', desc: 'Pulls regular foes inward and cleaves to generate Shield.' },
      reaper_ult: { name: 'Requiem of Souls', desc: '3 spectral reaper sweeps across the arena stealing HP.' },
    },
    heroCombos: {
      volt: 'Thunder Step hitting Shocked foes triggers a 120px +60% blast & refunds 3s on Skill 1.',
      paladin: 'Judged foes inside Consecrated Ground take +40% damage and are slowed.',
      ranger: 'Thorn Volley on Rooted targets deals +50% damage & splinters 2 thorns.',
      pyro: 'Molten Aegis detonates all Burning foes nearby.',
      reaper: 'Soul Rend / Requiem hits on Blood Sigil foes deal 1.5x damage & spread sigils.',
    },
    continueBtn: 'CONTINUE',
    continueMeta: '{map} • Lv {level} • {time}',
    newRunConfirmTitle: 'START NEW RUN?',
    newRunConfirmBody: 'Starting a new run will erase your saved progress. Continue?',
    newRunConfirmConfirm: 'NEW RUN',
    newRunConfirmCancel: 'CANCEL',
    saveMissing: 'Saved run data is missing or could not be restored.',
    loadingSave: 'Loading saved run…',
    saving: 'Saving…',
    savingProgress: 'Saving progress…',
    saved: 'Saved',
    saveFailed: 'Could not save',
    settingSaveIndicator: 'Show saving indicator',
    crashRecoverTitle: 'SOMETHING WENT WRONG',
    crashRecoverBody:
      'An unexpected error occurred. You can continue from your last save or return to the main menu.',
    crashRecoverButton: 'CONTINUE FROM LAST SAVE',
    crashRecoverMenu: 'RETURN TO MENU',
    flameLabel: 'Flame',
    flameTiers: {
      ember: 'Ember',
      burning: 'Burning',
      blazing: 'Blazing',
    },
    flameStats: {
      ember: 'Light 70% · DMG x1.0',
      burning: 'Light 100% · DMG +10%',
      blazing: 'Light 130% · DMG +20%',
    },
    rerollBtn: 'REROLL',
    forgeBtn: 'FORGE',
    forgeCancelBtn: 'CANCEL',
    forgeModeHint: 'Pick a card above for +2 levels (Esc to cancel)',
    forgeTargetBadge: '+2 Lv',
    flameNoAlternatives: 'No other cards',
    flameNotEnough: 'Low flame',
    weaponBranchTitle: 'CHOOSE WEAPON BRANCH',
    weaponBranchSubtitle: 'Pick 1 permanent specialization for this run (no Flame cost)',
    weaponBranchBadge: 'BRANCH',
    pauseBranchLabel: 'Weapon Branch',
    weaponBranches: {
      pulse: {
        A: {
          name: 'Branch A · Pierce',
          desc: '+3 pierce, -2 bolts per volley (minimum 1).',
        },
        B: {
          name: 'Branch B · Ricochet',
          desc: 'Replaces pierce with bounce to nearest unhit foe within 160px (max 2 bounces, 70% DMG each).',
        },
      },
      blades: {
        A: {
          name: 'Branch A · Wide Orbit',
          desc: '+35% saw blade orbit radius around you.',
        },
        B: {
          name: 'Branch B · Saw Throw',
          desc: 'Every 3s, hurls a saw blade 220px forward that boomerangs back through enemies.',
        },
      },
      arc: {
        A: {
          name: 'Branch A · Chain',
          desc: '+3 chain targets per cast, dealing 70% damage per arc.',
        },
        B: {
          name: 'Branch B · Focus',
          desc: 'Strikes 1 single target for x2.2 damage.',
        },
      },
      nova: {
        A: {
          name: 'Branch A · Frost',
          desc: '50% stronger slow (63% speed reduction) with 1.5x duration.',
        },
        B: {
          name: 'Branch B · Blaze',
          desc: 'Doubles (x2) burn duration on enemies hit.',
        },
      },
      seeker: {
        A: {
          name: 'Branch A · Swarm',
          desc: 'Doubles (x2) shard count, dealing 60% damage per shard.',
        },
        B: {
          name: 'Branch B · Blast',
          desc: 'Halves shard count (minimum 1); hits explode in a 60px radius for 80% damage.',
        },
      },
    },
    bonusCards: {
      bonus_damage: {
        title: 'Tempered Might',
        subtitle: '+3% all damage dealt this run (stackable)',
        tag: '+3% DMG',
      },
      bonus_heal: {
        title: 'Warm Ember Draft',
        subtitle: 'Restore +35 HP immediately',
        tag: '+35 HP',
      },
      bonus_gold: {
        title: 'Spoils Pouch',
        subtitle: 'Gain +25 Gold immediately',
        tag: '+25 G',
      },
    },
    sigilSelectTitle: 'CHOOSE BOSS SIGIL',
    sigilSelectSubtitle: 'Select 1 permanent Sigil for this run (max 3)',
    sigilSelectBadge: 'SIGIL',
    pauseSigilsLabel: 'Active Sigils',
    sigils: {
      emberTrail: {
        name: 'Ember Trail',
        desc: 'Dashing leaves a 2s fire trail that deals 12 damage every 0.5s.',
      },
      ashBurst: {
        name: 'Ash Burst',
        desc: 'Slain enemies have a 15% chance to explode in a 70px radius for 25 damage without chaining.',
      },
      vigilShield: {
        name: 'Vigil Shield',
        desc: 'Standing still for 1s grants a 20 shield, at most once every 6s and non-stacking.',
      },
      bloodthirst: {
        name: 'Bloodthirst',
        desc: 'Gain +0.5% damage for each 1% missing HP, up to +40%.',
      },
      twinEcho: {
        name: 'Twin Echo',
        desc: 'Skills Q and E repeat their damage after 0.4s at 40% power with no cooldown cost.',
      },
    },
    bonfireTitle: 'ROADSIDE BONFIRE',
    bonfireSubtitle: 'Choose one blessing by the fire before fighting on',
    bonfireBadge: 'BONFIRE',
    bonfireFullSigilsNote: '3/3 Sigils owned',
    bonfireChoices: {
      rest: {
        name: 'Rest',
        desc: 'Restore 30% of Max HP immediately.',
        tag: '+30% HP',
      },
      kindle: {
        name: 'Kindle',
        desc: 'Fill the Flame gauge to 100.',
        tag: '100 Flame',
      },
      bloodSacrifice: {
        name: 'Blood Sacrifice',
        desc: 'Lose 20% Max HP for the run to pick 1 Sigil.',
        tag: '-20% MaxHP',
      },
    },
    unlocksBtn: 'UNLOCKS',
    unlocksModal: {
      title: 'UNLOCKS CODEX',
      subtitle: 'Complete run trials to unlock new Boss Sigils and gold rewards',
      unlockedBadge: 'UNLOCKED',
      lockedBadge: 'LOCKED',
      conditionLabel: 'Condition',
      newUnlocksTitle: 'NEW UNLOCKS',
      rewardTag: '+200 GOLD',
      items: {
        emberTrail: {
          name: 'Sigil: Ember Trail',
          tag: 'SIGIL',
          desc: 'Dashing leaves a 2s fire trail that deals 12 damage every 0.5s.',
          condition: 'Unlocked by default.',
        },
        ashBurst: {
          name: 'Sigil: Ash Burst',
          tag: 'SIGIL',
          desc: 'Slain enemies have a 15% chance to explode in a 70px radius for 25 damage.',
          condition: 'Unlocked by default.',
        },
        vigilShield: {
          name: 'Sigil: Vigil Shield',
          tag: 'SIGIL',
          desc: 'Standing still for 1s grants a 20 shield, at most once every 6s.',
          condition: 'Unlocked by default.',
        },
        twinEcho: {
          name: 'Sigil: Twin Echo',
          tag: 'SIGIL',
          desc: 'Skills Q and E repeat their damage after 0.4s at 40% power.',
          condition: 'Win any run.',
        },
        bloodthirst: {
          name: 'Sigil: Bloodthirst',
          tag: 'SIGIL',
          desc: 'Gain +0.5% damage for each 1% missing HP, up to +40%.',
          condition: 'Defeat the final boss in a run without ever using Reroll or Forge.',
        },
        blazing30s: {
          name: 'Unbroken Blaze',
          tag: 'TRIAL',
          desc: 'Grants +200 Gold immediately (one-time reward).',
          condition: 'Keep Flame at Blazing (67–100) continuously for 30s.',
        },
      },
    },
    tutorialBtn: 'HOW TO PLAY',
    tutorialModal: {
      title: 'NEWCOMER GUIDE',
      badge: 'TUTORIAL',
      skipBtn: 'Skip',
      prevBtn: 'Prev',
      nextBtn: 'Next',
      finishBtn: 'Start Playing',
      openHandbookBtn: 'Open Handbook',
      pageLabel: 'Page',
      swipeHint: 'Swipe horizontally to flip pages',
      keysHint: '←/→ Flip · Enter Next · Esc Close',
      pages: {
        goal: {
          title: 'GOAL & 3 MODES',
          tag: '01 · SURVIVAL',
          lines: [
            'Standard: survive 7 minutes (420s) and shatter the Dread Warden.',
            'Campaign: conquer 5 arenas in sequence (180s/stage) with forge breaks.',
            'Endless: no time limit · 8 rotating Bosses and infinitely scaling swarms.',
          ],
        },
        controls: {
          title: 'PC & TOUCH CONTROLS',
          tag: '02 · CONTROLS',
          lines: [
            'Main weapons auto-fire — focus on positioning, dodging, and collecting XP.',
            'PC: WASD/Arrows move · Tap Space/Shift Dash, hold Sprint · Hold Q/E/F to aim.',
            'Touch: Left half joystick · Right tap Dash, hold 0.22s Sprint · Drag Q/E/F to aim (CANCEL aborts).',
          ],
        },
        pickups: {
          title: 'DROPS & CHESTS',
          tag: '03 · PICKUPS',
          lines: [
            'XP Gems level you up, Gold builds Armory relics, Hearts heal, Lodestones pull all XP.',
            'Elite foes drop Relic Chests awarding Gold and an instant upgrade draft.',
            'Defeating any Boss drops a special Boss Chest to claim a permanent Sigil.',
          ],
        },
        levelup: {
          title: 'LEVEL UP & EVOLUTION',
          tag: '04 · ARSENAL',
          lines: [
            'Pick 1 of 3 cards on level-up (cap: 5 weapons + 5 passives, max Lv.5 each).',
            'Evolution: Lv.5 weapon + paired passive (Lv.1+) unlocks its Evolved form.',
            'Empty pools fill with 3 bonus cards (+3% DMG, +35 HP heal, +25 Gold).',
          ],
        },
        flame: {
          title: 'FLAME GAUGE 0–100',
          tag: '05 · THE FLAME',
          lines: [
            'Starts at 40 and drains -1/s. Kills restore +1 (max 2/s), Elite +10, Boss +25.',
            'Ember (0–33): 0.7x light · Burning (34–66): 1.1x DMG · Blazing (67–100): 1.3x light, 1.2x DMG.',
            'Hold Blazing for 30s continuously to earn a one-time +200 Gold reward.',
          ],
        },
        flameActions: {
          title: 'REROLL [Z] & FORGE [X]',
          tag: '06 · EMBER CRAFT',
          lines: [
            'On level-up, spend 20 Flame with Reroll [Z] to draw 3 fresh cards.',
            'Spend 40 Flame with Forge [X], then click a non-max card for an instant +2 levels.',
            'Your Flame level is preserved in mid-run saves whenever you pause or exit.',
          ],
        },
        branches: {
          title: 'LV.3 WEAPON BRANCHES',
          tag: '07 · SPECIALIZE',
          lines: [
            '5 weapons (Pulse, Blades, Arc, Nova, Seeker) pick Branch A or B at Lv.3.',
            'Pulse example: Branch A Pierce (+3 pierce, -2 bolts) or Branch B Ricochet (2 hops, 160px, 70% DMG).',
            'Press [1]/[2] or tap to lock your build for the run — costs 0 Flame.',
          ],
        },
        boss: {
          title: 'BOSS TELEGRAPHS & CROWN',
          tag: '08 · BOSS FIGHT',
          lines: [
            'Every Boss wears a golden crown overhead with a dedicated top HP bar.',
            'A red 110° cone (110px) telegraphs a slash for 0.45s — Dash sideways out of it.',
            'Staying >260px away triggers a 2.4x speed charge — dodge perpendicular, never straight back.',
          ],
        },
        sigils: {
          title: 'BOSS SIGILS',
          tag: '09 · SIGILS',
          lines: [
            'Boss Chests offer up to 3 unowned Sigils (max 3/run, carried across Campaign stages).',
            'Ember Trail (dash burn), Ash Burst (15% corpse blast), Vigil Shield (stand 1s -> 20 shield).',
            'Bloodthirst (missing HP boosts DMG up to +40%) & Twin Echo (Q/E echo at 40% after 0.4s).',
          ],
        },
        bonfire: {
          title: 'FIELD BONFIRES',
          tag: '10 · BONFIRE',
          lines: [
            'Follow the orange edge flame arrow (Standard spawns at 135s & 300s).',
            'Stand inside the 60px ring for 3s before the 25s timer expires to ignite it.',
            'Choose [1] Rest (+30% Max HP), [2] Kindle (100 Flame), or [3] Sacrifice 20% Max HP for a Sigil.',
          ],
        },
        tips: {
          title: 'DARKNESS & ARMORY TIPS',
          tag: '11 · FIELD TIPS',
          lines: [
            'Stay near torches, braziers, forges, or crystals to carve safe vision in darkness.',
            'Glowing eyes in the shadow reveal approaching enemies before they hit light.',
            'Invest Gold into 12 permanent Armory relics and inspect all 8 Bosses in the Handbook.',
          ],
        },
      },
    },
  },
};
