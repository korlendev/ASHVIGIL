import { getSprite } from './sprites';
import type { HeroId, MapId } from './types';

const HERO_BG_W = 360;
const HERO_BG_H = 220;

const ARENA_BG_W = 360;
const ARENA_BG_H = 220;

const BANNER_W = 420;
const BANNER_H = 88;

const heroBgCache = new Map<HeroId, string>();
const arenaBgCache = new Map<MapId, string>();
const modalBannerCache = new Map<ModalBannerKind, string>();

export type ModalBannerKind =
  | 'armory'
  | 'handbook'
  | 'pause'
  | 'levelup'
  | 'victory'
  | 'defeat';

function makeRng(seedStart: number): () => number {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  inner: string,
  outer = 'rgba(0,0,0,0)'
): void {
  const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(Math.floor(x - r), Math.floor(y - r), Math.ceil(r * 2), Math.ceil(r * 2));
}

function drawPixelBrickWall(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseDark: string,
  stoneA: string,
  stoneB: string,
  mortar: string,
  brickW = 24,
  brickH = 14
): void {
  ctx.fillStyle = baseDark;
  ctx.fillRect(0, 0, w, h);

  let row = 0;
  for (let y = 0; y < h; y += brickH) {
    const offset = (row % 2) * (brickW >> 1);
    for (let x = -brickW; x < w + brickW; x += brickW) {
      const hash = ((x * 13 + y * 31 + row * 7) & 7);
      ctx.fillStyle = hash < 3 ? stoneA : stoneB;
      ctx.fillRect(x + offset + 1, y + 1, brickW - 2, brickH - 2);
      if (hash === 0 || hash === 5) {
        ctx.fillStyle = 'rgba(255,255,255,0.035)';
        ctx.fillRect(x + offset + 2, y + 2, brickW - 4, 2);
      }
      ctx.fillStyle = mortar;
      ctx.fillRect(x + offset, y, brickW, 1);
      ctx.fillRect(x + offset, y, 1, brickH);
    }
    row++;
  }
}

function drawGothicArch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  width: number,
  height: number,
  stoneEdge: string,
  stoneTrim: string,
  innerFill: string
): void {
  const half = width >> 1;
  // Recessed dark archway interior
  ctx.fillStyle = innerFill;
  ctx.beginPath();
  ctx.moveTo(cx - half + 8, topY + height);
  ctx.lineTo(cx - half + 8, topY + 34);
  ctx.quadraticCurveTo(cx, topY - 12, cx + half - 8, topY + 34);
  ctx.lineTo(cx + half - 8, topY + height);
  ctx.closePath();
  ctx.fill();

  // Outer carved stone arch frame
  ctx.strokeStyle = stoneEdge;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - half, topY + height);
  ctx.lineTo(cx - half, topY + 34);
  ctx.quadraticCurveTo(cx, topY - 14, cx + half, topY + 34);
  ctx.lineTo(cx + half, topY + height);
  ctx.stroke();

  ctx.strokeStyle = stoneTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - half + 4, topY + height);
  ctx.lineTo(cx - half + 4, topY + 34);
  ctx.quadraticCurveTo(cx, topY - 10, cx + half - 4, topY + 34);
  ctx.lineTo(cx + half - 4, topY + height);
  ctx.stroke();
}

const HERO_SANCTUARY_THEMES: Record<
  HeroId,
  {
    wallDark: string;
    stoneA: string;
    stoneB: string;
    mortar: string;
    archEdge: string;
    archTrim: string;
    archVoid: string;
    floorTop: string;
    floorBot: string;
    runeColor: string;
    glowColor: string;
    propSprite: 'torch' | 'lavaForge' | 'crystalNode' | 'candelabra' | 'banner';
    sideSprite: 'wall' | 'statue' | 'stalagmite' | 'stainedGlass' | 'banner';
  }
> = {
  ranger: {
    wallDark: '#0e1310',
    stoneA: '#172019',
    stoneB: '#121914',
    mortar: '#090c0a',
    archEdge: '#273529',
    archTrim: '#4d7c52',
    archVoid: '#080c09',
    floorTop: '#19221a',
    floorBot: '#0c100d',
    runeColor: 'rgba(134, 239, 172, 0.42)',
    glowColor: 'rgba(134, 239, 172, 0.25)',
    propSprite: 'torch',
    sideSprite: 'banner',
  },
  pyro: {
    wallDark: '#160d0b',
    stoneA: '#241612',
    stoneB: '#1b100d',
    mortar: '#0b0706',
    archEdge: '#3d2219',
    archTrim: '#b45309',
    archVoid: '#0b0605',
    floorTop: '#26140f',
    floorBot: '#100807',
    runeColor: 'rgba(251, 146, 60, 0.45)',
    glowColor: 'rgba(249, 115, 22, 0.28)',
    propSprite: 'lavaForge',
    sideSprite: 'wall',
  },
  volt: {
    wallDark: '#0b1018',
    stoneA: '#141e2c',
    stoneB: '#0f1722',
    mortar: '#070a10',
    archEdge: '#233852',
    archTrim: '#38bdf8',
    archVoid: '#060a10',
    floorTop: '#132030',
    floorBot: '#080d14',
    runeColor: 'rgba(125, 211, 252, 0.48)',
    glowColor: 'rgba(56, 189, 248, 0.28)',
    propSprite: 'crystalNode',
    sideSprite: 'stalagmite',
  },
  reaper: {
    wallDark: '#160a10',
    stoneA: '#24111b',
    stoneB: '#1b0d14',
    mortar: '#0b0508',
    archEdge: '#3f1829',
    archTrim: '#e11d48',
    archVoid: '#090407',
    floorTop: '#241019',
    floorBot: '#0d060a',
    runeColor: 'rgba(253, 164, 175, 0.45)',
    glowColor: 'rgba(225, 29, 72, 0.28)',
    propSprite: 'candelabra',
    sideSprite: 'stainedGlass',
  },
  paladin: {
    wallDark: '#14120c',
    stoneA: '#221d14',
    stoneB: '#1a160f',
    mortar: '#0a0906',
    archEdge: '#3c321e',
    archTrim: '#eab308',
    archVoid: '#0a0906',
    floorTop: '#231e13',
    floorBot: '#0e0c08',
    runeColor: 'rgba(253, 224, 71, 0.45)',
    glowColor: 'rgba(250, 204, 21, 0.26)',
    propSprite: 'torch',
    sideSprite: 'statue',
  },
};

export function getHeroSanctuaryBackdropUrl(heroId: HeroId): string {
  const existing = heroBgCache.get(heroId);
  if (existing) return existing;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = HERO_BG_W;
  canvas.height = HERO_BG_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  const theme = HERO_SANCTUARY_THEMES[heroId];
  const rand = makeRng(101 + heroId.length * 17);

  // Masonry dungeon wall
  drawPixelBrickWall(ctx, HERO_BG_W, HERO_BG_H - 54, theme.wallDark, theme.stoneA, theme.stoneB, theme.mortar);

  // Central sanctuary stone arch alcove
  drawGothicArch(ctx, HERO_BG_W >> 1, 22, 164, HERO_BG_H - 72, theme.archEdge, theme.archTrim, theme.archVoid);

  // Side miniature arches
  drawGothicArch(ctx, 48, 36, 66, HERO_BG_H - 86, theme.archEdge, theme.mortar, theme.archVoid);
  drawGothicArch(ctx, HERO_BG_W - 48, 36, 66, HERO_BG_H - 86, theme.archEdge, theme.mortar, theme.archVoid);

  // Checkered stone dais floor
  const floorY = HERO_BG_H - 54;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, HERO_BG_H);
  floorGrad.addColorStop(0, theme.floorTop);
  floorGrad.addColorStop(1, theme.floorBot);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, HERO_BG_W, 54);
  ctx.fillStyle = theme.archTrim;
  ctx.fillRect(0, floorY, HERO_BG_W, 2);

  for (let gx = 0; gx < HERO_BG_W; gx += 24) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(gx, floorY + 2, 1, 52);
  }
  ctx.fillRect(0, floorY + 18, HERO_BG_W, 1);
  ctx.fillRect(0, floorY + 36, HERO_BG_W, 1);

  // Glowing arcane sanctuary circle on floor center
  drawGlow(ctx, HERO_BG_W >> 1, floorY + 6, 112, theme.glowColor);
  ctx.strokeStyle = theme.runeColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(HERO_BG_W >> 1, floorY + 14, 72, 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(HERO_BG_W >> 1, floorY + 14, 48, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Ambient sconce lights + props flanking the alcove
  drawGlow(ctx, 74, 96, 64, 'rgba(255, 194, 92, 0.24)');
  drawGlow(ctx, HERO_BG_W - 74, 96, 64, 'rgba(255, 194, 92, 0.24)');

  const sideSpr = getSprite(theme.sideSprite, 2);
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.drawImage(sideSpr, 48 - (sideSpr.width >> 1), 62);
  ctx.drawImage(sideSpr, HERO_BG_W - 48 - (sideSpr.width >> 1), 62);
  ctx.restore();

  const propSpr = getSprite(theme.propSprite, 2);
  ctx.drawImage(propSpr, 88 - (propSpr.width >> 1), floorY - propSpr.height + 6);
  ctx.drawImage(propSpr, HERO_BG_W - 88 - (propSpr.width >> 1), floorY - propSpr.height + 6);

  // Subtle floating rune dust pixels
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i % 3 === 0 ? theme.archTrim : 'rgba(255, 224, 150, 0.45)';
    ctx.globalAlpha = 0.25 + rand() * 0.45;
    ctx.fillRect((rand() * HERO_BG_W) | 0, (16 + rand() * (HERO_BG_H - 40)) | 0, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Framing vignette so foreground carousel stays crisp
  const vig = ctx.createRadialGradient(
    HERO_BG_W * 0.5,
    HERO_BG_H * 0.48,
    HERO_BG_W * 0.18,
    HERO_BG_W * 0.5,
    HERO_BG_H * 0.5,
    HERO_BG_W * 0.65
  );
  vig.addColorStop(0, 'rgba(8, 10, 15, 0.08)');
  vig.addColorStop(1, 'rgba(8, 10, 15, 0.82)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, HERO_BG_W, HERO_BG_H);

  const url = canvas.toDataURL();
  heroBgCache.set(heroId, url);
  return url;
}

export function getArenaBackdropUrl(mapId: MapId): string {
  const existing = arenaBgCache.get(mapId);
  if (existing) return existing;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = ARENA_BG_W;
  canvas.height = ARENA_BG_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  const rand = makeRng(211 + mapId.length * 19);

  if (mapId === 'courtyard') {
    const sky = ctx.createLinearGradient(0, 0, 0, ARENA_BG_H);
    sky.addColorStop(0, '#0a1012');
    sky.addColorStop(0.65, '#131d16');
    sky.addColorStop(1, '#090c0a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ARENA_BG_W, ARENA_BG_H);

    // Pale pixel crescent moon & faint stars behind distant castle battlements
    drawGlow(ctx, 282, 42, 62, 'rgba(216, 232, 198, 0.24)');
    ctx.fillStyle = '#e7f0d4';
    ctx.fillRect(276, 32, 10, 2);
    ctx.fillRect(273, 34, 8, 2);
    ctx.fillRect(272, 36, 5, 10);
    ctx.fillRect(273, 46, 8, 2);
    ctx.fillRect(276, 48, 10, 2);
    ctx.fillStyle = '#c2d3a8';
    ctx.fillRect(277, 34, 4, 2);
    ctx.fillRect(275, 36, 2, 10);
    ctx.fillRect(277, 46, 4, 2);

    // Distant gothic citadel silhouette
    ctx.fillStyle = '#121913';
    for (let x = 0; x < ARENA_BG_W; x += 18) {
      const towerH = 68 + ((x * 7) % 3) * 18;
      ctx.fillRect(x, ARENA_BG_H - towerH, 16, towerH);
      ctx.fillRect(x + 2, ARENA_BG_H - towerH - 6, 4, 6);
      ctx.fillRect(x + 10, ARENA_BG_H - towerH - 6, 4, 6);
    }
    const wall = getSprite('wall', 2);
    for (let wx = 0; wx < ARENA_BG_W; wx += wall.width - 2) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(wall, wx, ARENA_BG_H - 42);
    }
    ctx.globalAlpha = 1;
    drawGlow(ctx, 76, 160, 72, 'rgba(242, 169, 44, 0.20)');
    drawGlow(ctx, ARENA_BG_W - 76, 160, 72, 'rgba(242, 169, 44, 0.20)');
  } else if (mapId === 'cathedral') {
    drawPixelBrickWall(ctx, ARENA_BG_W, ARENA_BG_H, '#120d16', '#1e1624', '#17111d', '#09060c');
    drawGothicArch(ctx, ARENA_BG_W >> 1, 12, 176, ARENA_BG_H - 12, '#2d1c30', '#9f1239', '#0a060e');
    drawGlow(ctx, ARENA_BG_W >> 1, 74, 110, 'rgba(192, 132, 252, 0.22)');
    drawGlow(ctx, ARENA_BG_W >> 1, 130, 96, 'rgba(225, 29, 72, 0.18)');
    const glass = getSprite('stainedGlass', 3);
    ctx.globalAlpha = 0.55;
    ctx.drawImage(glass, (ARENA_BG_W >> 1) - (glass.width >> 1), 24);
    ctx.drawImage(glass, 26, 44);
    ctx.drawImage(glass, ARENA_BG_W - 26 - glass.width, 44);
    ctx.globalAlpha = 1;
  } else if (mapId === 'caverns') {
    const cav = ctx.createLinearGradient(0, 0, 0, ARENA_BG_H);
    cav.addColorStop(0, '#070e12');
    cav.addColorStop(0.55, '#0b181f');
    cav.addColorStop(1, '#060b0f');
    ctx.fillStyle = cav;
    ctx.fillRect(0, 0, ARENA_BG_W, ARENA_BG_H);

    // Jagged ceiling stalactites & bottom rocks
    ctx.fillStyle = '#0e1d24';
    for (let x = 0; x < ARENA_BG_W; x += 22) {
      const hTop = 18 + ((x * 13) % 34);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 11, hTop);
      ctx.lineTo(x + 22, 0);
      ctx.fill();
    }
    drawGlow(ctx, 64, 120, 82, 'rgba(45, 212, 191, 0.24)');
    drawGlow(ctx, ARENA_BG_W - 64, 120, 82, 'rgba(245, 158, 11, 0.22)');
    ctx.globalAlpha = 0.58;
    const ct = getSprite('crystalTeal', 3);
    const ca = getSprite('crystalAmber', 3);
    ctx.drawImage(ct, 22, ARENA_BG_H - ct.height - 14);
    ctx.drawImage(ca, ARENA_BG_W - 22 - ca.width, ARENA_BG_H - ca.height - 14);
    ctx.globalAlpha = 1;
  } else if (mapId === 'foundry') {
    drawPixelBrickWall(ctx, ARENA_BG_W, ARENA_BG_H, '#160b08', '#24130d', '#1c0f0a', '#0a0504');
    drawGothicArch(ctx, ARENA_BG_W >> 1, 20, 190, ARENA_BG_H - 20, '#3a1a0e', '#ea580c', '#140704');
    // Rising molten floor glow
    const lavaGlow = ctx.createLinearGradient(0, ARENA_BG_H - 80, 0, ARENA_BG_H);
    lavaGlow.addColorStop(0, 'rgba(234, 88, 12, 0)');
    lavaGlow.addColorStop(1, 'rgba(234, 88, 12, 0.45)');
    ctx.fillStyle = lavaGlow;
    ctx.fillRect(0, ARENA_BG_H - 80, ARENA_BG_W, 80);
    ctx.globalAlpha = 0.52;
    const fSpr = getSprite('furnace', 3);
    ctx.drawImage(fSpr, 16, ARENA_BG_H - fSpr.height - 8);
    ctx.drawImage(fSpr, ARENA_BG_W - 16 - fSpr.width, ARENA_BG_H - fSpr.height - 8);
    ctx.globalAlpha = 1;
  } else {
    // Tundra aurora + jagged ice peaks
    const sky = ctx.createLinearGradient(0, 0, 0, ARENA_BG_H);
    sky.addColorStop(0, '#07111a');
    sky.addColorStop(0.55, '#102436');
    sky.addColorStop(1, '#08121c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ARENA_BG_W, ARENA_BG_H);

    drawGlow(ctx, 110, 46, 95, 'rgba(56, 189, 248, 0.22)');
    drawGlow(ctx, 240, 52, 95, 'rgba(52, 211, 153, 0.16)');
    ctx.fillStyle = '#0d1b28';
    for (let x = 0; x < ARENA_BG_W; x += 44) {
      const peak = 56 + ((x * 5) % 44);
      ctx.beginPath();
      ctx.moveTo(x - 10, ARENA_BG_H);
      ctx.lineTo(x + 22, ARENA_BG_H - peak);
      ctx.lineTo(x + 54, ARENA_BG_H);
      ctx.fill();
    }
    ctx.globalAlpha = 0.55;
    const pine = getSprite('snowPine', 3);
    ctx.drawImage(pine, 18, ARENA_BG_H - pine.height - 6);
    ctx.drawImage(pine, ARENA_BG_W - 18 - pine.width, ARENA_BG_H - pine.height - 6);
    ctx.globalAlpha = 1;
  }

  // Scattered atmospheric dust/embers/snow
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle =
      mapId === 'foundry'
        ? '#fb923c'
        : mapId === 'tundra'
          ? '#e0f2fe'
          : mapId === 'caverns'
            ? '#5eead4'
            : mapId === 'cathedral'
              ? '#e879f9'
              : '#fde047';
    ctx.globalAlpha = 0.2 + rand() * 0.45;
    ctx.fillRect((rand() * ARENA_BG_W) | 0, (rand() * ARENA_BG_H) | 0, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Deepening vignette
  const vig = ctx.createRadialGradient(
    ARENA_BG_W * 0.5,
    ARENA_BG_H * 0.5,
    ARENA_BG_W * 0.16,
    ARENA_BG_W * 0.5,
    ARENA_BG_H * 0.5,
    ARENA_BG_W * 0.68
  );
  vig.addColorStop(0, 'rgba(8, 10, 14, 0.12)');
  vig.addColorStop(1, 'rgba(8, 10, 14, 0.84)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, ARENA_BG_W, ARENA_BG_H);

  const url = canvas.toDataURL();
  arenaBgCache.set(mapId, url);
  return url;
}

export function getModalBannerUrl(kind: ModalBannerKind): string {
  const existing = modalBannerCache.get(kind);
  if (existing) return existing;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = BANNER_W;
  canvas.height = BANNER_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  const rand = makeRng(401 + kind.length * 29);

  if (kind === 'armory') {
    drawPixelBrickWall(ctx, BANNER_W, BANNER_H, '#16100d', '#241813', '#1c120e', '#0a0705', 22, 12);
    drawGlow(ctx, 54, 48, 72, 'rgba(249, 115, 22, 0.34)');
    drawGlow(ctx, BANNER_W - 54, 48, 72, 'rgba(249, 115, 22, 0.34)');
    drawGlow(ctx, BANNER_W >> 1, 44, 110, 'rgba(255, 203, 87, 0.18)');
    ctx.globalAlpha = 0.72;
    const f1 = getSprite('furnace', 2);
    const anvil = getSprite('anvil', 2);
    ctx.drawImage(f1, 18, 22);
    ctx.drawImage(f1, BANNER_W - 18 - f1.width, 22);
    ctx.drawImage(anvil, 68, 44);
    ctx.drawImage(anvil, BANNER_W - 68 - anvil.width, 44);
    ctx.globalAlpha = 1;
  } else if (kind === 'handbook') {
    drawPixelBrickWall(ctx, BANNER_W, BANNER_H, '#0f131a', '#19202b', '#131922', '#080a0e', 24, 12);
    drawGlow(ctx, 48, 44, 68, 'rgba(251, 191, 36, 0.28)');
    drawGlow(ctx, BANNER_W - 48, 44, 68, 'rgba(251, 191, 36, 0.28)');
    ctx.globalAlpha = 0.75;
    const candle = getSprite('candelabra', 2);
    const glass = getSprite('stainedGlass', 2);
    ctx.drawImage(glass, 14, 14);
    ctx.drawImage(glass, BANNER_W - 14 - glass.width, 14);
    ctx.drawImage(candle, 56, 28);
    ctx.drawImage(candle, BANNER_W - 56 - candle.width, 28);
    ctx.globalAlpha = 1;
  } else if (kind === 'pause') {
    drawPixelBrickWall(ctx, BANNER_W, BANNER_H, '#0d1016', '#171c26', '#12161e', '#07090c', 22, 12);
    drawGlow(ctx, BANNER_W >> 1, 44, 120, 'rgba(255, 203, 87, 0.24)');
    ctx.globalAlpha = 0.7;
    const torch = getSprite('torch', 2);
    ctx.drawImage(torch, 24, 24);
    ctx.drawImage(torch, BANNER_W - 24 - torch.width, 24);
    ctx.globalAlpha = 1;
  } else if (kind === 'levelup') {
    drawPixelBrickWall(ctx, BANNER_W, BANNER_H, '#101812', '#19261b', '#131d15', '#080c09', 22, 12);
    drawGlow(ctx, BANNER_W >> 1, 44, 140, 'rgba(74, 222, 128, 0.25)');
    drawGlow(ctx, 64, 44, 58, 'rgba(250, 204, 21, 0.22)');
    drawGlow(ctx, BANNER_W - 64, 44, 58, 'rgba(250, 204, 21, 0.22)');
  } else if (kind === 'victory') {
    const dawn = ctx.createLinearGradient(0, 0, 0, BANNER_H);
    dawn.addColorStop(0, '#1e160a');
    dawn.addColorStop(0.6, '#4c3210');
    dawn.addColorStop(1, '#181410');
    ctx.fillStyle = dawn;
    ctx.fillRect(0, 0, BANNER_W, BANNER_H);
    drawGlow(ctx, BANNER_W >> 1, 56, 150, 'rgba(255, 214, 92, 0.42)');
    // Distant castle horizon in dawn gold
    ctx.fillStyle = '#14100b';
    for (let x = 0; x < BANNER_W; x += 20) {
      const h = 22 + ((x * 11) % 3) * 10;
      ctx.fillRect(x, BANNER_H - h, 18, h);
      ctx.fillRect(x + 2, BANNER_H - h - 4, 4, 4);
      ctx.fillRect(x + 12, BANNER_H - h - 4, 4, 4);
    }
    ctx.globalAlpha = 0.8;
    const banner = getSprite('banner', 2);
    ctx.drawImage(banner, 24, 16);
    ctx.drawImage(banner, BANNER_W - 24 - banner.width, 16);
    ctx.globalAlpha = 1;
  } else {
    // defeat
    const dusk = ctx.createLinearGradient(0, 0, 0, BANNER_H);
    dusk.addColorStop(0, '#14080a');
    dusk.addColorStop(0.65, '#2b0d12');
    dusk.addColorStop(1, '#100709');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, BANNER_W, BANNER_H);
    drawGlow(ctx, BANNER_W >> 1, 34, 120, 'rgba(220, 38, 38, 0.34)');
    // Ruined battlements against crimson moon glow
    ctx.fillStyle = '#0c0507';
    for (let x = 0; x < BANNER_W; x += 22) {
      const h = 18 + ((x * 7) % 4) * 8;
      ctx.fillRect(x, BANNER_H - h, 19, h);
    }
    ctx.globalAlpha = 0.72;
    const out = getSprite('torchOut', 2);
    ctx.drawImage(out, 28, 30);
    ctx.drawImage(out, BANNER_W - 28 - out.width, 30);
    ctx.globalAlpha = 1;
  }

  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = kind === 'defeat' ? '#f87171' : kind === 'levelup' ? '#86efac' : '#fde047';
    ctx.globalAlpha = 0.25 + rand() * 0.5;
    ctx.fillRect((rand() * BANNER_W) | 0, (rand() * BANNER_H) | 0, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Dark gradient fade into modal body
  const fade = ctx.createLinearGradient(0, 0, 0, BANNER_H);
  fade.addColorStop(0, 'rgba(10,12,16,0.18)');
  fade.addColorStop(1, 'rgba(16,18,24,0.88)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, BANNER_W, BANNER_H);

  const url = canvas.toDataURL();
  modalBannerCache.set(kind, url);
  return url;
}
