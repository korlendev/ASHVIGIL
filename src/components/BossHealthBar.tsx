import type { BossVariant, Language } from '../game/types';

export interface BossHealthBarProps {
  language: Language;
  bossKind: BossVariant;
  bossHp: number;
  bossMaxHp: number;
  bossHpPct: number;
  ghostBossPct: number;
  isBossEnraged: boolean;
  isCampaign: boolean;
  campaignStage: number;
  rageTag: string;
  compact: boolean;
}

interface BossPalette {
  splitTitle: Record<Language, [string, string]>;
  titleColor: string;
  barGrad: string;
  barTopHighlight: string;
  barBottomShadow: string;
  ghostColor: string;
  particleColor: string;
  glowRgba: string;
}

const BOSS_PALETTES: Record<BossVariant, BossPalette> = {
  treantBoss: {
    splitTitle: {
      vi: ['Mộc Vương', 'Bào Tử'],
      en: ['Blight', 'Treant'],
    },
    titleColor: '#a3e635',
    barGrad: 'linear-gradient(180deg, #a3e635 0%, #65a30d 52%, #3f6212 100%)',
    barTopHighlight: '#ecfccb',
    barBottomShadow: '#1a2e05',
    ghostColor: '#fde047',
    particleColor: '#a3e635',
    glowRgba: 'rgba(163, 230, 53, 0.35)',
  },
  crimsonBoss: {
    splitTitle: {
      vi: ['Huyết Giáp', 'Đao Vương'],
      en: ['Crimson', 'Executioner'],
    },
    titleColor: '#fda4af',
    barGrad: 'linear-gradient(180deg, #fb7185 0%, #dc2626 52%, #7f1d1d 100%)',
    barTopHighlight: '#ffe4e6',
    barBottomShadow: '#450a0a',
    ghostColor: '#fbbf24',
    particleColor: '#fb7185',
    glowRgba: 'rgba(244, 63, 94, 0.42)',
  },
  overlord: {
    splitTitle: {
      vi: ['Ác Thần', 'Nhật Thực'],
      en: ['Eclipse', 'Overlord'],
    },
    titleColor: '#e879f9',
    barGrad: 'linear-gradient(180deg, #f0abfc 0%, #a855f7 52%, #581c87 100%)',
    barTopHighlight: '#fae8ff',
    barBottomShadow: '#2e1065',
    ghostColor: '#f472b6',
    particleColor: '#e879f9',
    glowRgba: 'rgba(192, 132, 252, 0.42)',
  },
  boss: {
    splitTitle: {
      vi: ['Hắc Vương', 'Cổ Thành'],
      en: ['Dread', 'Warden'],
    },
    titleColor: '#fde047',
    barGrad: 'linear-gradient(180deg, #fde047 0%, #d97706 52%, #78350f 100%)',
    barTopHighlight: '#fef9c3',
    barBottomShadow: '#451a03',
    ghostColor: '#fef08a',
    particleColor: '#fbbf24',
    glowRgba: 'rgba(251, 191, 36, 0.42)',
  },
  bangHau: {
    splitTitle: {
      vi: ['Băng Hậu', 'Tuyết Nguyên'],
      en: ['Frost', 'Empress'],
    },
    titleColor: '#b8eeff',
    barGrad: 'linear-gradient(180deg, #e0f8ff 0%, #3aa3eb 52%, #19568f 100%)',
    barTopHighlight: '#f0f9ff',
    barBottomShadow: '#082040',
    ghostColor: '#bae6fd',
    particleColor: '#7dd3fc',
    glowRgba: 'rgba(56, 189, 248, 0.42)',
  },
  viemMa: {
    splitTitle: {
      vi: ['Viêm Ma', 'Nham Thạch'],
      en: ['Magma', 'Fiend'],
    },
    titleColor: '#ffb732',
    barGrad: 'linear-gradient(180deg, #fff0a8 0%, #ff5a1f 52%, #99220e 100%)',
    barTopHighlight: '#fffbeb',
    barBottomShadow: '#450a0a',
    ghostColor: '#fde047',
    particleColor: '#fb923c',
    glowRgba: 'rgba(249, 115, 22, 0.42)',
  },
  docHau: {
    splitTitle: {
      vi: ['Độc Hậu', 'Tri Chu'],
      en: ['Venom', 'Arachne'],
    },
    titleColor: '#f4a4d8',
    barGrad: 'linear-gradient(180deg, #ffc4e8 0%, #d84ca8 52%, #862066 100%)',
    barTopHighlight: '#fdf2f8',
    barBottomShadow: '#4a044e',
    ghostColor: '#bef264',
    particleColor: '#e879f9',
    glowRgba: 'rgba(217, 70, 239, 0.42)',
  },
  loiVuong: {
    splitTitle: {
      vi: ['Lôi Vương', 'Thiết Giáp'],
      en: ['Thunder', 'Overlord'],
    },
    titleColor: '#8ee6ff',
    barGrad: 'linear-gradient(180deg, #c2f4ff 0%, #3894ff 52%, #1a4ca8 100%)',
    barTopHighlight: '#ecfeff',
    barBottomShadow: '#172554',
    ghostColor: '#fde047',
    particleColor: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.42)',
  },
};

function BossWingSvg({
  bossKind,
  mirrored = false,
  className,
}: {
  bossKind: BossVariant;
  mirrored?: boolean;
  className?: string;
}) {
  const transformClass = mirrored ? 'scale-x-[-1]' : '';

  if (bossKind === 'treantBoss') {
    return (
      <svg
        viewBox="0 0 60 48"
        shapeRendering="crispEdges"
        className={`${className ?? ''} ${transformClass}`}
        aria-hidden="true"
      >
        {/* Dark leaf membrane webbing */}
        <path
          d="M4 10 L22 14 L38 22 L44 36 L34 33 L28 40 L20 32 L13 38 L8 26 L2 21 Z"
          fill="#1b4320"
          stroke="#0a0e09"
          strokeWidth="2"
        />
        {/* Lighter layered leaf ridges */}
        <path d="M6 12 L22 16 L18 28 L10 24 Z" fill="#275e2c" />
        <path d="M18 17 L32 21 L27 33 L19 29 Z" fill="#2f6f33" />
        <path d="M29 22 L41 26 L36 33 L30 30 Z" fill="#275e2c" />

        {/* Gnarled wooden wing branches & dark outline */}
        <path
          d="M2 8 H16 L24 14 L34 10 L36 14 L27 17 L44 21 L52 24 L50 28 L38 23 L24 19 L14 13 H2 Z"
          fill="#784a22"
          stroke="#0a0e09"
          strokeWidth="1.6"
        />
        {/* Branch upper bark highlight */}
        <rect x="4" y="9" width="12" height="2" fill="#9c6635" />
        <rect x="26" y="13" width="8" height="2" fill="#9c6635" />
        <rect x="33" y="19" width="14" height="2" fill="#9c6635" />
        {/* Lower clawing branches */}
        <path d="M16 14 L12 24 L8 34 L12 35 L16 25 L20 17 Z" fill="#5e3919" stroke="#0a0e09" strokeWidth="1.4" />
        <path d="M26 19 L25 30 L21 41 L25 42 L29 31 L30 21 Z" fill="#5e3919" stroke="#0a0e09" strokeWidth="1.4" />
        <path d="M36 22 L38 33 L42 40 L45 38 L41 29 L40 22 Z" fill="#5e3919" stroke="#0a0e09" strokeWidth="1.4" />

        {/* Wooden claw clutching the bar cap */}
        <path
          d="M44 19 H55 V24 H58 V31 H52 V27 H48 V34 H52 V37 H44 V29 L41 24 Z"
          fill="#85552b"
          stroke="#0a0e09"
          strokeWidth="1.8"
        />
        <rect x="47" y="21" width="6" height="2" fill="#a8703d" />
        <rect x="52" y="26" width="3" height="3" fill="#a3e635" />

        {/* 3 Glowing Lime Spore Berries matching specimen */}
        <g>
          <rect x="14" y="3" width="6" height="6" fill="#0a0e09" />
          <rect x="15" y="4" width="4" height="4" fill="#84cc16" />
          <rect x="15" y="4" width="2" height="2" fill="#ecfccb" />

          <rect x="33" y="1" width="7" height="7" fill="#0a0e09" />
          <rect x="34" y="2" width="5" height="5" fill="#84cc16" />
          <rect x="35" y="2" width="2" height="2" fill="#ecfccb" />

          <rect x="21" y="12" width="8" height="8" fill="#0a0e09" />
          <rect x="22" y="13" width="6" height="6" fill="#a3e635" />
          <rect x="23" y="14" width="3" height="3" fill="#ecfccb" />
        </g>
      </svg>
    );
  }

  if (bossKind === 'crimsonBoss') {
    return (
      <svg
        viewBox="0 0 60 48"
        shapeRendering="crispEdges"
        className={`${className ?? ''} ${transformClass}`}
        aria-hidden="true"
      >
        {/* Jagged Crimson War-Blades */}
        <path
          d="M2 10 L26 13 L42 20 L44 37 L33 31 L26 40 L18 30 L9 36 L6 23 L1 18 Z"
          fill="#690f17"
          stroke="#090a0d"
          strokeWidth="2"
        />
        <path d="M5 12 L25 15 L19 25 L8 21 Z" fill="#b91c1c" />
        <path d="M18 16 L36 21 L29 33 L21 26 Z" fill="#dc2626" />
        <path d="M31 21 L42 24 L37 32 L32 28 Z" fill="#991b1b" />
        {/* Golden Forged Spine & Trim */}
        <path
          d="M2 8 H18 L28 14 L46 20 L52 24 L50 28 L32 21 L16 14 H2 Z"
          fill="#ca8a04"
          stroke="#090a0d"
          strokeWidth="1.6"
        />
        <rect x="6" y="9" width="12" height="2" fill="#fef08a" />
        <rect x="29" y="16" width="14" height="2" fill="#fde047" />
        {/* Gauntlet Claw clutching bar */}
        <path
          d="M44 19 H56 V25 H59 V32 H51 V28 H48 V36 H53 V38 H44 V29 L41 23 Z"
          fill="#7f1d1d"
          stroke="#090a0d"
          strokeWidth="1.8"
        />
        <rect x="46" y="21" width="7" height="2" fill="#eab308" />
        <rect x="52" y="26" width="3" height="3" fill="#4ade80" />
        {/* Blood-Ruby Gems */}
        <rect x="14" y="4" width="6" height="6" fill="#090a0d" />
        <rect x="15" y="5" width="4" height="4" fill="#f43f5e" />
        <rect x="15" y="5" width="2" height="2" fill="#ffe4e6" />

        <rect x="33" y="3" width="6" height="6" fill="#090a0d" />
        <rect x="34" y="4" width="4" height="4" fill="#fb7185" />
        <rect x="34" y="4" width="2" height="2" fill="#fff1f2" />

        <rect x="22" y="13" width="7" height="7" fill="#090a0d" />
        <rect x="23" y="14" width="5" height="5" fill="#fde047" />
        <rect x="24" y="15" width="2" height="2" fill="#ffffff" />
      </svg>
    );
  }

  if (bossKind === 'overlord') {
    return (
      <svg
        viewBox="0 0 60 48"
        shapeRendering="crispEdges"
        className={`${className ?? ''} ${transformClass}`}
        aria-hidden="true"
      >
        {/* Obsidian & Void Bat-Dragon Wing Membrane */}
        <path
          d="M2 9 L24 12 L42 21 L44 38 L34 32 L26 42 L18 32 L10 38 L6 24 L2 18 Z"
          fill="#4c1d95"
          stroke="#07050c"
          strokeWidth="2"
        />
        <path d="M6 12 L22 15 L17 27 L9 22 Z" fill="#7e22ce" />
        <path d="M18 16 L35 21 L28 34 L20 27 Z" fill="#9333ea" />
        <path d="M30 21 L42 25 L36 33 L31 28 Z" fill="#a855f7" />
        {/* Obsidian Bone Rib Frame */}
        <path
          d="M2 7 H18 L28 13 L46 20 L52 24 L50 28 L33 21 L16 12 H2 Z"
          fill="#312e81"
          stroke="#07050c"
          strokeWidth="1.6"
        />
        <rect x="5" y="8" width="13" height="2" fill="#818cf8" />
        <rect x="28" y="15" width="15" height="2" fill="#c084fc" />
        {/* Void Talon Clutching Bar */}
        <path
          d="M44 19 H56 V25 H59 V32 H51 V28 H48 V36 H53 V38 H44 V29 L41 23 Z"
          fill="#1e1b4b"
          stroke="#07050c"
          strokeWidth="1.8"
        />
        <rect x="46" y="21" width="7" height="2" fill="#c084fc" />
        <rect x="52" y="26" width="3" height="3" fill="#f0abfc" />
        {/* Levitating Eclipse Void Shards */}
        <rect x="13" y="2" width="5" height="7" fill="#07050c" />
        <rect x="14" y="3" width="3" height="5" fill="#e879f9" />
        <rect x="33" y="1" width="5" height="8" fill="#07050c" />
        <rect x="34" y="2" width="3" height="6" fill="#f0abfc" />
        <rect x="22" y="12" width="7" height="7" fill="#07050c" />
        <rect x="23" y="13" width="5" height="5" fill="#d946ef" />
        <rect x="24" y="14" width="2" height="2" fill="#fae8ff" />
      </svg>
    );
  }

  // boss (Dread Warden / Hắc Vương Cổ Thành)
  return (
    <svg
      viewBox="0 0 60 48"
      shapeRendering="crispEdges"
      className={`${className ?? ''} ${transformClass}`}
      aria-hidden="true"
    >
      {/* Forged Dark-Steel Battlement Wing */}
      <path
        d="M3 9 L25 13 L42 20 L44 37 L34 32 L26 40 L18 31 L9 37 L6 23 L2 18 Z"
        fill="#1e293b"
        stroke="#08090c"
        strokeWidth="2"
      />
      <path d="M6 12 L23 15 L18 26 L9 22 Z" fill="#334155" />
      <path d="M18 16 L35 21 L28 33 L21 26 Z" fill="#475569" />
      <path d="M31 21 L42 25 L37 32 L32 28 Z" fill="#334155" />
      {/* Royal Gold Spine */}
      <path
        d="M2 7 H18 L28 13 L46 20 L52 24 L50 28 L33 21 L16 12 H2 Z"
        fill="#d97706"
        stroke="#08090c"
        strokeWidth="1.6"
      />
      <rect x="5" y="8" width="13" height="2" fill="#fef08a" />
      <rect x="28" y="15" width="15" height="2" fill="#fbbf24" />
      {/* Armored Gauntlet Clutching Bar */}
      <path
        d="M44 19 H56 V25 H59 V32 H51 V28 H48 V36 H53 V38 H44 V29 L41 23 Z"
        fill="#334155"
        stroke="#08090c"
        strokeWidth="1.8"
      />
      <rect x="46" y="21" width="7" height="2" fill="#fde047" />
      <rect x="52" y="26" width="3" height="3" fill="#fbbf24" />
      {/* Golden Torch/Sun Nodes */}
      <rect x="14" y="3" width="6" height="6" fill="#08090c" />
      <rect x="15" y="4" width="4" height="4" fill="#fbbf24" />
      <rect x="15" y="4" width="2" height="2" fill="#fef9c3" />

      <rect x="33" y="2" width="6" height="6" fill="#08090c" />
      <rect x="34" y="3" width="4" height="4" fill="#fde047" />
      <rect x="34" y="3" width="2" height="2" fill="#ffffff" />

      <rect x="22" y="13" width="7" height="7" fill="#08090c" />
      <rect x="23" y="14" width="5" height="5" fill="#ef4444" />
      <rect x="24" y="15" width="2" height="2" fill="#fecaca" />
    </svg>
  );
}

function BossCenterEmblemSvg({
  bossKind,
  className,
}: {
  bossKind: BossVariant;
  className?: string;
}) {
  if (bossKind === 'treantBoss') {
    return (
      <svg
        viewBox="0 0 64 68"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        {/* Twin Branching Wooden Antlers */}
        <path
          d="M14 24 V14 L8 8 V4 H11 V9 L15 13 L18 7 H21 V11 L17 16 V24 Z"
          fill="#6d4522"
          stroke="#0a0e09"
          strokeWidth="1.6"
        />
        <rect x="15" y="14" width="2" height="8" fill="#8f5c31" />
        <path
          d="M50 24 V14 L56 8 V4 H53 V9 L49 13 L46 7 H43 V11 L47 16 V24 Z"
          fill="#6d4522"
          stroke="#0a0e09"
          strokeWidth="1.6"
        />
        <rect x="47" y="14" width="2" height="8" fill="#8f5c31" />

        {/* 3-Peaked Moss & Leaf Crown */}
        <path
          d="M15 24 L17 14 L24 19 L32 8 L40 19 L47 14 L49 24 L42 26 H22 Z"
          fill="#22c55e"
          stroke="#0a0e09"
          strokeWidth="1.8"
        />
        <path d="M18 22 L20 17 L25 21 L32 11 L39 21 L44 17 L46 22 Z" fill="#4ade80" />
        <rect x="21" y="23" width="22" height="3" fill="#15803d" />

        {/* Central Glowing Lime-Gold Diamond Gem */}
        <path d="M32 13 L37 19 L32 25 L27 19 Z" fill="#a3e635" stroke="#0a0e09" strokeWidth="1.6" />
        <rect x="30" y="16" width="4" height="6" fill="#fef9c3" />

        {/* Main Gnarled Bark Head Shield */}
        <path
          d="M14 26 H50 V40 L45 48 L40 55 L34 61 H30 L24 55 L19 48 L14 40 Z"
          fill="#6b4423"
          stroke="#0a0e09"
          strokeWidth="2"
        />
        {/* Sculpted Bark Cheek & Jaw Shading */}
        <path d="M17 28 H47 V39 L41 49 L35 58 H29 L23 49 L17 39 Z" fill="#57361a" />
        <rect x="20" y="27" width="24" height="3" fill="#8d5d33" />
        {/* Brow Furrow V-Ridges */}
        <path d="M18 30 L28 34 V37 L18 33 Z" fill="#9a6638" />
        <path d="M46 30 L36 34 V37 L46 33 Z" fill="#9a6638" />
        <rect x="31" y="34" width="2" height="7" fill="#3b2310" />

        {/* Deep Eye Sockets & Glowing Gold Eyes */}
        <rect x="19" y="33" width="10" height="7" fill="#0a0e09" />
        <rect x="21" y="35" width="6" height="4" fill="#f59e0b" />
        <rect x="22" y="36" width="4" height="2" fill="#fef08a" />

        <rect x="35" y="33" width="10" height="7" fill="#0a0e09" />
        <rect x="37" y="35" width="6" height="4" fill="#f59e0b" />
        <rect x="38" y="36" width="4" height="2" fill="#fef08a" />

        {/* Wide Gaping Mouth + 4 Bone Teeth */}
        <path d="M21 43 H43 L40 50 H24 Z" fill="#0a0e09" />
        <rect x="23" y="44" width="3" height="3" fill="#fef3c7" />
        <rect x="28" y="44" width="3" height="3" fill="#e7e5e4" />
        <rect x="33" y="44" width="3" height="3" fill="#fef3c7" />
        <rect x="38" y="44" width="3" height="3" fill="#e7e5e4" />

        {/* Pointed Bark Beard Tips */}
        <rect x="25" y="54" width="3" height="4" fill="#492c14" />
        <rect x="36" y="54" width="3" height="4" fill="#492c14" />
        <rect x="31" y="58" width="2" height="5" fill="#6b4423" />

        {/* 2 Temple Spore Orbs */}
        <rect x="9" y="29" width="7" height="7" fill="#0a0e09" />
        <rect x="10" y="30" width="5" height="5" fill="#84cc16" />
        <rect x="11" y="31" width="2" height="2" fill="#ecfccb" />

        <rect x="48" y="29" width="7" height="7" fill="#0a0e09" />
        <rect x="49" y="30" width="5" height="5" fill="#84cc16" />
        <rect x="50" y="31" width="2" height="2" fill="#ecfccb" />

        {/* 4 Hanging Root Tendrils below Left/Right Jaw */}
        <path d="M17 44 L11 49 V56 H14 V51 L19 46 Z" fill="#5e3919" stroke="#0a0e09" strokeWidth="1.2" />
        <path d="M20 48 L17 53 V58 H19 V54 L22 49 Z" fill="#492c14" stroke="#0a0e09" strokeWidth="1.1" />
        <path d="M47 44 L53 49 V56 H50 V51 L45 46 Z" fill="#5e3919" stroke="#0a0e09" strokeWidth="1.2" />
        <path d="M44 48 L47 53 V58 H45 V54 L42 49 Z" fill="#492c14" stroke="#0a0e09" strokeWidth="1.1" />
      </svg>
    );
  }

  if (bossKind === 'crimsonBoss') {
    return (
      <svg
        viewBox="0 0 64 68"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        {/* Curved Crimson War-Horns */}
        <path
          d="M15 24 L10 11 L15 5 L19 10 L18 22 Z"
          fill="#991b1b"
          stroke="#090a0d"
          strokeWidth="1.6"
        />
        <rect x="14" y="8" width="2" height="10" fill="#f87171" />
        <path
          d="M49 24 L54 11 L49 5 L45 10 L46 22 Z"
          fill="#991b1b"
          stroke="#090a0d"
          strokeWidth="1.6"
        />
        <rect x="48" y="8" width="2" height="10" fill="#f87171" />

        {/* Gold & Crimson Spiked Crown */}
        <path
          d="M16 24 L19 14 L25 19 L32 8 L39 19 L45 14 L48 24 H16 Z"
          fill="#eab308"
          stroke="#090a0d"
          strokeWidth="1.8"
        />
        <rect x="20" y="21" width="24" height="3" fill="#a16207" />
        {/* Emerald-Gold Crown Gem */}
        <path d="M32 13 L36 19 L32 24 L28 19 Z" fill="#4ade80" stroke="#090a0d" strokeWidth="1.5" />
        <rect x="31" y="16" width="2" height="4" fill="#dcfce7" />

        {/* Crimson Executioner Greathelm */}
        <path
          d="M15 25 H49 V43 L42 54 L35 60 H29 L22 54 L15 43 Z"
          fill="#7f1d1d"
          stroke="#090a0d"
          strokeWidth="2"
        />
        <path d="M18 27 H46 V41 L40 51 H24 L18 41 Z" fill="#450a0a" />
        {/* Gold Visor Trim */}
        <path d="M18 28 L31 33 H33 L46 28 V32 L32 37 L18 32 Z" fill="#d97706" />
        {/* Burning Red/Orange Slit Eyes */}
        <rect x="20" y="34" width="9" height="5" fill="#090a0d" />
        <rect x="21" y="35" width="7" height="3" fill="#ef4444" />
        <rect x="23" y="35" width="3" height="2" fill="#fef08a" />
        <rect x="35" y="34" width="9" height="5" fill="#090a0d" />
        <rect x="36" y="35" width="7" height="3" fill="#ef4444" />
        <rect x="38" y="35" width="3" height="2" fill="#fef08a" />
        {/* Steel Fanged Jaw Grate */}
        <rect x="22" y="43" width="20" height="7" fill="#090a0d" />
        <rect x="24" y="44" width="3" height="5" fill="#cbd5e1" />
        <rect x="29" y="44" width="3" height="5" fill="#e2e8f0" />
        <rect x="34" y="44" width="3" height="5" fill="#cbd5e1" />
        <rect x="38" y="44" width="3" height="5" fill="#94a3b8" />

        {/* Temple Rivet Gems + Dangling Chain Tassels */}
        <rect x="10" y="30" width="6" height="6" fill="#090a0d" />
        <rect x="11" y="31" width="4" height="4" fill="#fde047" />
        <rect x="48" y="30" width="6" height="6" fill="#090a0d" />
        <rect x="49" y="31" width="4" height="4" fill="#fde047" />

        <path d="M17 47 L13 54 V60 H16 V55 L20 49 Z" fill="#94a3b8" stroke="#090a0d" strokeWidth="1.2" />
        <path d="M47 47 L51 54 V60 H48 V55 L44 49 Z" fill="#94a3b8" stroke="#090a0d" strokeWidth="1.2" />
      </svg>
    );
  }

  if (bossKind === 'overlord') {
    return (
      <svg
        viewBox="0 0 64 68"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        {/* Obsidian Crescent Void-Horns */}
        <path
          d="M16 25 L8 13 L12 4 L17 11 L20 23 Z"
          fill="#312e81"
          stroke="#07050c"
          strokeWidth="1.6"
        />
        <rect x="12" y="9" width="2" height="10" fill="#a855f7" />
        <path
          d="M48 25 L56 13 L52 4 L47 11 L44 23 Z"
          fill="#312e81"
          stroke="#07050c"
          strokeWidth="1.6"
        />
        <rect x="50" y="9" width="2" height="10" fill="#a855f7" />

        {/* Eclipse Halo & Violet Crown */}
        <path
          d="M17 24 L21 14 L27 18 L32 7 L37 18 L43 14 L47 24 H17 Z"
          fill="#6b21a8"
          stroke="#07050c"
          strokeWidth="1.8"
        />
        <path d="M32 11 L37 18 L32 25 L27 18 Z" fill="#f0abfc" stroke="#07050c" strokeWidth="1.5" />
        <rect x="31" y="15" width="2" height="5" fill="#ffffff" />

        {/* Hooded Eclipse Visage */}
        <path
          d="M15 25 H49 V41 L43 52 L35 61 H29 L21 52 L15 41 Z"
          fill="#2e1065"
          stroke="#07050c"
          strokeWidth="2"
        />
        <path d="M19 28 H45 V41 L38 51 H26 L19 41 Z" fill="#14072b" />
        {/* Glowing Magenta Void Eyes */}
        <rect x="20" y="33" width="10" height="7" fill="#07050c" />
        <rect x="21" y="35" width="8" height="3" fill="#d946ef" />
        <rect x="24" y="34" width="2" height="5" fill="#fae8ff" />

        <rect x="34" y="33" width="10" height="7" fill="#07050c" />
        <rect x="35" y="35" width="8" height="3" fill="#d946ef" />
        <rect x="38" y="34" width="2" height="5" fill="#fae8ff" />

        {/* Jagged Abyssal Maw */}
        <path d="M22 44 H42 L39 51 H25 Z" fill="#07050c" />
        <rect x="24" y="45" width="3" height="3" fill="#e9d5ff" />
        <rect x="30" y="45" width="4" height="3" fill="#f0abfc" />
        <rect x="37" y="45" width="3" height="3" fill="#e9d5ff" />

        {/* Temple Amethyst Orbs + Shadow Wisps */}
        <rect x="9" y="30" width="6" height="6" fill="#07050c" />
        <rect x="10" y="31" width="4" height="4" fill="#e879f9" />
        <rect x="49" y="30" width="6" height="6" fill="#07050c" />
        <rect x="50" y="31" width="4" height="4" fill="#e879f9" />

        <path d="M17 47 L12 54 V60 H15 V54 L19 49 Z" fill="#7e22ce" stroke="#07050c" strokeWidth="1.1" />
        <path d="M47 47 L52 54 V60 H49 V54 L45 49 Z" fill="#7e22ce" stroke="#07050c" strokeWidth="1.1" />
      </svg>
    );
  }

  // boss (Hắc Vương Cổ Thành / Dread Warden)
  return (
    <svg
      viewBox="0 0 64 68"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Royal Obsidian & Gold Battlement Horns */}
      <path
        d="M15 24 L10 12 L14 5 L18 11 L20 22 Z"
        fill="#334155"
        stroke="#08090c"
        strokeWidth="1.6"
      />
      <rect x="13" y="9" width="2" height="9" fill="#fbbf24" />
      <path
        d="M49 24 L54 12 L50 5 L46 11 L44 22 Z"
        fill="#334155"
        stroke="#08090c"
        strokeWidth="1.6"
      />
      <rect x="49" y="9" width="2" height="9" fill="#fbbf24" />

      {/* Majestic 3-Peak Golden Crown + Crimson Ruby */}
      <path
        d="M16 24 L19 13 L25 18 L32 7 L39 18 L45 13 L48 24 H16 Z"
        fill="#f59e0b"
        stroke="#08090c"
        strokeWidth="1.8"
      />
      <rect x="19" y="21" width="26" height="3" fill="#b45309" />
      <path d="M32 12 L37 18 L32 24 L27 18 Z" fill="#ef4444" stroke="#08090c" strokeWidth="1.5" />
      <rect x="31" y="16" width="2" height="4" fill="#fecaca" />

      {/* Dread Warden Obsidian Skull-Helm */}
      <path
        d="M15 25 H49 V42 L42 54 L35 61 H29 L22 54 L15 42 Z"
        fill="#334155"
        stroke="#08090c"
        strokeWidth="2"
      />
      <path d="M18 28 H46 V41 L39 51 H25 L18 41 Z" fill="#0f172a" />
      <rect x="20" y="28" width="24" height="3" fill="#64748b" />
      {/* Burning Golden-White Sovereign Eyes */}
      <rect x="20" y="34" width="9" height="6" fill="#08090c" />
      <rect x="21" y="35" width="7" height="4" fill="#fbbf24" />
      <rect x="23" y="36" width="3" height="2" fill="#ffffff" />

      <rect x="35" y="34" width="9" height="6" fill="#08090c" />
      <rect x="36" y="35" width="7" height="4" fill="#fbbf24" />
      <rect x="38" y="36" width="3" height="2" fill="#ffffff" />

      {/* Bone Fang Jaw */}
      <rect x="22" y="44" width="20" height="6" fill="#08090c" />
      <rect x="24" y="45" width="3" height="4" fill="#fef3c7" />
      <rect x="29" y="45" width="3" height="4" fill="#fef3c7" />
      <rect x="33" y="45" width="3" height="4" fill="#fef3c7" />
      <rect x="38" y="45" width="3" height="4" fill="#fef3c7" />

      {/* Sovereign Side Gems + Royal Mantle Chains */}
      <rect x="9" y="30" width="6" height="6" fill="#08090c" />
      <rect x="10" y="31" width="4" height="4" fill="#fbbf24" />
      <rect x="49" y="30" width="6" height="6" fill="#08090c" />
      <rect x="50" y="31" width="4" height="4" fill="#fbbf24" />

      <path d="M17 47 L13 54 V60 H16 V55 L20 49 Z" fill="#d97706" stroke="#08090c" strokeWidth="1.2" />
      <path d="M47 47 L51 54 V60 H48 V55 L44 49 Z" fill="#d97706" stroke="#08090c" strokeWidth="1.2" />
    </svg>
  );
}

export function BossHealthBar({
  language,
  bossKind,
  bossHp,
  bossMaxHp,
  bossHpPct,
  ghostBossPct,
  isBossEnraged,
  isCampaign,
  campaignStage,
  rageTag,
  compact,
}: BossHealthBarProps) {
  const palette = BOSS_PALETTES[bossKind];
  const [titleLeft, titleRight] = palette.splitTitle[language];
  const pctInt = bossHp <= 0 ? 0 : Math.min(100, Math.max(1, Math.ceil(bossHpPct)));
  const hitFlash = ghostBossPct - bossHpPct > 0.4;

  // Compact mobile fits cleanly between top-left HP and top-right Minimap; Desktop spans bold & proud
  const totalWidthClass = compact ? 'w-[284px]' : 'w-[412px] sm:w-[496px]';
  const barHeightClass = compact ? 'h-[12px]' : 'h-[18px] sm:h-[20px]';
  const wingSizeClass = compact ? 'w-[48px] h-[38px] -mr-[10px]' : 'w-[74px] sm:w-[88px] h-[58px] sm:h-[68px] -mr-[15px]';
  const wingRightSizeClass = compact ? 'w-[48px] h-[38px] -ml-[10px]' : 'w-[74px] sm:w-[88px] h-[58px] sm:h-[68px] -ml-[15px]';
  const emblemSizeClass = compact ? 'w-[42px] h-[46px]' : 'w-[62px] sm:w-[70px] h-[68px] sm:h-[76px]';

  return (
    <div
      data-testid="boss-bar"
      className={`relative flex flex-col items-center pointer-events-none select-none pt-1 ${totalWidthClass}`}
      style={{
        filter: isBossEnraged ? `drop-shadow(0 0 12px ${palette.glowRgba})` : undefined,
      }}
    >
      {/* Floating ambient pixel spores/embers framing the outer wings cleanly */}
      <span
        className="boss-ambient-dot absolute left-[9%] top-[14%] w-[3px] h-[3px]"
        style={{ backgroundColor: palette.particleColor }}
        aria-hidden="true"
      />
      <span
        className="boss-ambient-dot boss-ambient-dot-alt absolute right-[9%] top-[16%] w-[3px] h-[3px]"
        style={{ backgroundColor: palette.particleColor }}
        aria-hidden="true"
      />
      <span
        className="boss-ambient-dot absolute right-[13%] bottom-[14%] w-[2px] h-[2px]"
        style={{ backgroundColor: palette.particleColor }}
        aria-hidden="true"
      />

      {/* Optional compact stage / rage tag floating cleanly above crest */}
      {(isCampaign || isBossEnraged) && (
        <div className="flex items-center gap-1 -mb-1 z-30 font-mono-num">
          {isCampaign && (
            <span className="px-1.5 py-[1px] bg-[#14110c]/95 border border-[#d99b26] text-[8px] text-[#fef08a] leading-none">
              S{campaignStage}
            </span>
          )}
          {isBossEnraged && (
            <span className="px-1.5 py-[1px] bg-[#7f1d1d]/95 border border-[#ef4444] text-[8px] text-[#fecaca] animate-pulse leading-none">
              {rageTag}
            </span>
          )}
        </div>
      )}

      {/* Main Assembly Row: Left Wing + Segmented Bar + Central Crest + Right Wing */}
      <div className="relative w-full flex items-center justify-center">
        {/* Left Pixel-Art Wing */}
        <BossWingSvg
          bossKind={bossKind}
          className={`shrink-0 z-10 drop-shadow-[0_2px_0_#060807] ${wingSizeClass}`}
        />

        {/* Center Segmented HP Bar Container */}
        <div className="relative flex-1 flex flex-col items-center">
          {/* Split Boss Title ABOVE left & right bar halves */}
          <div
            className={`w-full grid grid-cols-2 items-end ${
              compact ? 'mb-[2px] px-1 gap-6' : 'mb-[4px] px-2 sm:px-3 gap-11 sm:gap-12'
            }`}
          >
            <span
              className={`font-pixel font-extrabold text-center truncate hud-text-stroke leading-none ${
                compact ? 'text-[9px]' : 'text-[13px] sm:text-[15px]'
              }`}
              style={{ color: palette.titleColor }}
            >
              {titleLeft}
            </span>
            <span
              className={`font-pixel font-extrabold text-center truncate hud-text-stroke leading-none ${
                compact ? 'text-[9px]' : 'text-[13px] sm:text-[15px]'
              }`}
              style={{ color: palette.titleColor }}
            >
              {titleRight}
            </span>
          </div>

          {/* Segmented Pixel Health Trough */}
          <div
            className={`relative w-full bg-[#0c0e11] border-2 border-[#080a07] overflow-hidden ${barHeightClass}`}
            style={{
              boxShadow: `0 0 14px ${palette.glowRgba}, inset 0 2px 4px rgba(0,0,0,0.95)`,
            }}
          >
            {/* Trailing hit-ghost bar */}
            <div
              className="absolute inset-y-0 left-0 transition-all duration-200 opacity-85"
              style={{
                width: `${ghostBossPct}%`,
                backgroundColor: palette.ghostColor,
              }}
            />

            {/* Primary Boss Fill with top pixel highlight + bottom shadow */}
            <div
              className="absolute inset-y-0 left-0 transition-[width] duration-75 overflow-hidden"
              style={{
                width: `${bossHpPct}%`,
                background: palette.barGrad,
              }}
            >
              <div
                className="h-[2px] w-full opacity-90"
                style={{ backgroundColor: palette.barTopHighlight }}
              />
              <div
                className="absolute bottom-0 inset-x-0 h-[2px] opacity-85"
                style={{ backgroundColor: palette.barBottomShadow }}
              />
              {/* Diagonal pixel sheen highlight matching specimen */}
              <div className="boss-diagonal-sheen absolute inset-y-0 w-10 pointer-events-none" />
            </div>

            {/* Crisp dark pixel segment dividers matching specimen */}
            <div
              className="mc-bossbar-segments absolute inset-0 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          {/* Split Bottom Stats: Left = "99%", Right = "5,322 / 5,376" */}
          <div
            className={`w-full grid grid-cols-2 items-start font-mono-num font-bold text-white hud-text-stroke leading-none ${
              compact ? 'mt-[3px] px-1 gap-6 text-[8.5px]' : 'mt-[5px] px-2 sm:px-3 gap-11 sm:gap-12 text-[11px] sm:text-[13px]'
            }`}
          >
            <span className="text-center tracking-wide">{pctInt}%</span>
            <span className="text-center whitespace-nowrap">
              {bossHp.toLocaleString()} / {bossMaxHp.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Central Overlapping Pixel Boss Head Medallion */}
        <div
          data-testid="boss-bar-portrait"
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex items-center justify-center ${emblemSizeClass} ${
            hitFlash ? 'scale-105' : ''
          } transition-transform duration-100`}
        >
          <BossCenterEmblemSvg
            bossKind={bossKind}
            className={`w-full h-full drop-shadow-[0_3px_0_#060807] ${
              isBossEnraged ? 'boss-crest-pulse' : ''
            }`}
          />
        </div>

        {/* Right Pixel-Art Wing (Symmetric Mirror) */}
        <BossWingSvg
          bossKind={bossKind}
          mirrored
          className={`shrink-0 z-10 drop-shadow-[0_2px_0_#060807] ${wingRightSizeClass}`}
        />
      </div>
    </div>
  );
}
