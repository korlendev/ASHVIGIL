import { EYE_GLOW_SPECS, getEyeGlowCanvas, getSprite, type SpriteName } from './sprites';
import type { MapId } from './types';

const ART_W = 480;
const ART_H = 270;

export interface MenuSlideMeta {
  id: string;
  altEn: string;
  altVi: string;
}

export interface LoadingSlideMeta {
  id: MapId | 'overlord';
  altEn: string;
  altVi: string;
}

export const MENU_SLIDES: MenuSlideMeta[] = [
  {
    id: 'sanctum_moon',
    altEn: 'Moonlit Citadel Gate under starry night sky',
    altVi: 'Cổng Cổ Thành Ánh Trăng dưới bầu trời đêm đầy sao',
  },
  {
    id: 'cloister_statues',
    altEn: 'Whispering Relic Cloister lit by stained glass',
    altVi: 'Hành Lang Thánh Tích rực sáng qua khung kính màu',
  },
  {
    id: 'abyss_crystal',
    altEn: 'Bioluminescent Crystal Abyss reflecting over cavern waters',
    altVi: 'Vực Tinh Thể phát quang soi bóng xuống mặt hồ ngầm',
  },
  {
    id: 'forge_vault',
    altEn: 'Dormant Titan Forge glowing with molten embers',
    altVi: 'Lò Rèn Cổ Đại âm ỉ ánh than hồng và dung nham',
  },
  {
    id: 'frost_bastion',
    altEn: 'Aurora Crown Peak overlooking frozen pines and watchtower',
    altVi: 'Đỉnh Bắc Cực Quang soi rọi rừng thông tuyết phủ',
  },
  {
    id: 'crimson_belfry',
    altEn: 'Crimson Harvest Moon rising behind the ruined clocktower',
    altVi: 'Trăng Huyết Cổ Tự phía sau tháp chuông đổ nát',
  },
];

export const LOADING_SLIDES: LoadingSlideMeta[] = [
  {
    id: 'courtyard',
    altEn: 'Moss Courtyard — Ranger firing amber bolts under castle torches',
    altVi: 'Sân Đá Cổ Thành — Xạ Thủ bắn tên trong ánh đuốc cổ thành',
  },
  {
    id: 'cathedral',
    altEn: 'Ruined Cathedral — Sentinel casting frost and flame rings',
    altVi: 'Thánh Đường Đổ Nát — Vệ Binh tung vòng băng hỏa giữa kính màu',
  },
  {
    id: 'caverns',
    altEn: 'Crystal Caverns — Blademaster cleaving golems with lightning',
    altVi: 'Hang Tinh Thể — Kiếm Sĩ Lôi Ảnh chém sét qua bầy quái đá',
  },
  {
    id: 'foundry',
    altEn: 'Molten Foundry — Blood Cleric unleashing crimson soul shards',
    altVi: 'Xưởng Rèn Nham Thạch — Huyết Tu Sĩ phóng mảnh truy hồn',
  },
  {
    id: 'overlord',
    altEn: 'Obsidian Throne — Vanguard confronting the Shadow Crown Overlord',
    altVi: 'Ngai Bóng Tối — Kỵ Sĩ đối đầu Hắc Vương Cổ Thành',
  },
];

const menuSlideCache = new Map<number, string>();
const loadingSlideCache = new Map<LoadingSlideMeta['id'], string>();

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

function drawPixelStars(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  count: number,
  maxY: number,
  colorA = '#f8fafc',
  colorB = '#93c5fd'
): void {
  for (let i = 0; i < count; i++) {
    const sx = (rand() * ART_W) | 0;
    const sy = (rand() * maxY) | 0;
    const big = i % 9 === 0;
    ctx.globalAlpha = 0.3 + rand() * 0.65;
    ctx.fillStyle = i % 3 === 0 ? colorB : colorA;
    ctx.fillRect(sx, sy, big ? 2 : 1, big ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}

function drawPixelMoon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rimColor: string,
  coreColor: string,
  glowColor: string,
  crescentCutColor?: string
): void {
  drawGlow(ctx, cx, cy, r * 3.2, glowColor);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const dist = dx * dx + dy * dy;
      if (dist <= r * r) {
        if (crescentCutColor) {
          const cutX = dx - r * 0.42;
          const cutY = dy + r * 0.16;
          if (cutX * cutX + cutY * cutY <= r * r * 0.78) continue;
        }
        ctx.fillStyle = dist > r * r * 0.68 ? rimColor : coreColor;
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }
}

function drawBrickBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  stoneA: string,
  stoneB: string,
  mortar: string,
  bw = 20,
  bh = 11
): void {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  let row = 0;
  for (let yy = y; yy < y + h; yy += bh) {
    const off = (row % 2) * (bw >> 1);
    for (let xx = x - bw; xx < x + w + bw; xx += bw) {
      const drawX = Math.max(x, xx + off + 1);
      const endX = Math.min(x + w, xx + off + bw - 1);
      if (endX <= drawX) continue;
      const hash = ((xx * 11 + yy * 29 + row * 5) & 7);
      ctx.fillStyle = hash < 3 ? stoneA : stoneB;
      ctx.fillRect(drawX, yy + 1, endX - drawX, Math.min(bh - 2, y + h - yy - 1));
      ctx.fillStyle = mortar;
      ctx.fillRect(drawX, yy, endX - drawX, 1);
    }
    row++;
  }
}

function drawStoneArch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  stoneEdge: string,
  stoneTrim: string,
  voidFill: string
): void {
  const half = w >> 1;
  ctx.fillStyle = voidFill;
  ctx.beginPath();
  ctx.moveTo(cx - half + 6, topY + h);
  ctx.lineTo(cx - half + 6, topY + 28);
  ctx.quadraticCurveTo(cx, topY - 12, cx + half - 6, topY + 28);
  ctx.lineTo(cx + half - 6, topY + h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = stoneEdge;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx - half, topY + h);
  ctx.lineTo(cx - half, topY + 28);
  ctx.quadraticCurveTo(cx, topY - 12, cx + half, topY + 28);
  ctx.lineTo(cx + half, topY + h);
  ctx.stroke();

  ctx.strokeStyle = stoneTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - half + 4, topY + h);
  ctx.lineTo(cx - half + 4, topY + 28);
  ctx.quadraticCurveTo(cx, topY - 8, cx + half - 4, topY + 28);
  ctx.lineTo(cx + half - 4, topY + h);
  ctx.stroke();
}

function drawSpriteAt(
  ctx: CanvasRenderingContext2D,
  name: SpriteName,
  cx: number,
  cy: number,
  scale: number,
  options?: { flipX?: boolean; alpha?: number; glowEyes?: boolean }
): void {
  const spr = getSprite(name, scale);
  ctx.save();
  if (typeof options?.alpha === 'number') {
    ctx.globalAlpha = options.alpha;
  }
  ctx.translate(Math.round(cx), Math.round(cy));
  if (options?.flipX) ctx.scale(-1, 1);
  ctx.drawImage(spr, Math.round(-spr.width * 0.5), Math.round(-spr.height * 0.5));
  if (options?.glowEyes && EYE_GLOW_SPECS[name]) {
    const eyeRes = getEyeGlowCanvas(name, scale);
    if (eyeRes) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(
        eyeRes.canvas,
        Math.round(-spr.width * 0.5 - eyeRes.pad),
        Math.round(-spr.height * 0.5 - eyeRes.pad)
      );
    }
  }
  ctx.restore();
}

function renderMenuSlideCanvas(index: number): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = ART_W;
  canvas.height = ART_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  const rand = makeRng(701 + index * 97);

  if (index === 0) {
    // 1. Moonlit Citadel Gate (dramatic spires & gatehouse right-of-center)
    const sky = ctx.createLinearGradient(0, 0, 0, ART_H);
    sky.addColorStop(0, '#070a12');
    sky.addColorStop(0.55, '#111b29');
    sky.addColorStop(1, '#090c0e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ART_W, ART_H);

    drawPixelStars(ctx, rand, 65, 165, '#f1f5f9', '#bae6fd');
    drawPixelMoon(ctx, 368, 58, 22, '#cbd5e1', '#fef9c3', 'rgba(219, 234, 254, 0.28)', '#111b29');

    // Far silhouette mountain ridges & distant citadel keep
    ctx.fillStyle = '#0d141d';
    ctx.beginPath();
    ctx.moveTo(0, 196);
    ctx.lineTo(95, 148);
    ctx.lineTo(185, 174);
    ctx.lineTo(270, 118);
    ctx.lineTo(355, 145);
    ctx.lineTo(445, 96);
    ctx.lineTo(ART_W, 132);
    ctx.lineTo(ART_W, ART_H);
    ctx.lineTo(0, ART_H);
    ctx.closePath();
    ctx.fill();

    // Tall gothic citadel spires & gatehouse on right-center
    ctx.fillStyle = '#12171e';
    const spires = [
      [255, 92, 24],
      [288, 54, 30],
      [330, 82, 28],
      [392, 66, 34],
      [432, 98, 26],
    ];
    for (const [sx, sy, sw] of spires) {
      ctx.fillRect(sx, sy, sw, ART_H - sy);
      ctx.fillRect(sx + (sw >> 1) - 2, sy - 16, 4, 16);
      ctx.fillRect(sx - 2, sy, 4, 6);
      ctx.fillRect(sx + sw - 2, sy, 4, 6);
    }
    drawStoneArch(ctx, 342, 112, 74, 96, '#232c38', '#475569', '#07090d');
    drawGlow(ctx, 342, 174, 58, 'rgba(255, 190, 84, 0.22)');

    // Flagstone courtyard ground
    ctx.fillStyle = '#141918';
    ctx.fillRect(0, 198, ART_W, ART_H - 198);
    ctx.fillStyle = '#2a332e';
    ctx.fillRect(0, 198, ART_W, 3);
    for (let x = 0; x < ART_W; x += 26) {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(x, 201, 2, ART_H - 201);
    }

    // Battlement ramparts + mossy stones + flickering torches
    const wall = getSprite('wall', 3);
    for (let wx = 180; wx < ART_W; wx += wall.width - 4) {
      ctx.drawImage(wall, wx, 184);
    }
    drawGlow(ctx, 290, 164, 54, 'rgba(251, 146, 60, 0.28)');
    drawGlow(ctx, 394, 164, 54, 'rgba(251, 146, 60, 0.28)');
    drawSpriteAt(ctx, 'torch', 290, 184, 2);
    drawSpriteAt(ctx, 'torch', 394, 184, 2);
    drawSpriteAt(ctx, 'banner', 320, 140, 2);
    drawSpriteAt(ctx, 'banner', 364, 140, 2);
    drawSpriteAt(ctx, 'tree', 220, 182, 3, { alpha: 0.9 });
  } else if (index === 1) {
    // 2. Whispering Relic Cloister (stained-glass abbey shafts & stone statues)
    drawBrickBand(ctx, 0, 0, ART_W, 206, '#100c15', '#1b1423', '#15101c', '#08050b');
    drawStoneArch(ctx, 260, 18, 108, 190, '#2a2038', '#8b5cf6', '#09060d');
    drawStoneArch(ctx, 394, 24, 96, 184, '#2a2038', '#be185d', '#09060d');

    drawGlow(ctx, 260, 74, 95, 'rgba(192, 132, 252, 0.32)');
    drawGlow(ctx, 394, 78, 90, 'rgba(244, 63, 94, 0.28)');
    drawSpriteAt(ctx, 'stainedGlass', 260, 74, 3, { alpha: 0.92 });
    drawSpriteAt(ctx, 'stainedGlass', 394, 78, 3, { alpha: 0.88 });

    // Angled translucent shafts of light onto marble floor
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ray = ctx.createLinearGradient(250, 70, 200, 260);
    ray.addColorStop(0, 'rgba(216, 180, 254, 0.18)');
    ray.addColorStop(1, 'rgba(216, 180, 254, 0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(234, 96);
    ctx.lineTo(286, 96);
    ctx.lineTo(240, 268);
    ctx.lineTo(148, 268);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Checkered crimson-marble cathedral floor
    ctx.fillStyle = '#18111c';
    ctx.fillRect(0, 204, ART_W, ART_H - 204);
    ctx.fillStyle = '#4c1d3d';
    ctx.fillRect(216, 204, 210, ART_H - 204);
    ctx.fillStyle = '#b48a3e';
    ctx.fillRect(216, 204, 210, 3);

    drawGlow(ctx, 206, 178, 48, 'rgba(255, 203, 87, 0.26)');
    drawGlow(ctx, 330, 178, 48, 'rgba(255, 203, 87, 0.26)');
    drawGlow(ctx, 444, 178, 48, 'rgba(255, 203, 87, 0.26)');
    drawSpriteAt(ctx, 'statue', 326, 174, 3);
    drawSpriteAt(ctx, 'candelabra', 206, 182, 2);
    drawSpriteAt(ctx, 'candelabra', 444, 182, 2);
    drawSpriteAt(ctx, 'pew', 268, 216, 2);
  } else if (index === 2) {
    // 3. Bioluminescent Crystal Abyss (glowing crystal spires & subterranean water reflection)
    const cav = ctx.createLinearGradient(0, 0, 0, ART_H);
    cav.addColorStop(0, '#050c11');
    cav.addColorStop(0.62, '#0b1a22');
    cav.addColorStop(1, '#04090d');
    ctx.fillStyle = cav;
    ctx.fillRect(0, 0, ART_W, ART_H);

    // Jagged ceiling stalactites
    ctx.fillStyle = '#09151c';
    for (let x = 0; x < ART_W; x += 20) {
      const h = 22 + ((x * 13) % 48);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 10, h);
      ctx.lineTo(x + 20, 0);
      ctx.fill();
    }

    // Glowing cavern blooms
    drawGlow(ctx, 240, 146, 90, 'rgba(45, 212, 191, 0.28)');
    drawGlow(ctx, 355, 134, 110, 'rgba(56, 189, 248, 0.26)');
    drawGlow(ctx, 428, 152, 78, 'rgba(245, 158, 11, 0.24)');

    // Underground mirror lake strip
    const lake = ctx.createLinearGradient(0, 190, 0, ART_H);
    lake.addColorStop(0, '#09222d');
    lake.addColorStop(1, '#051018');
    ctx.fillStyle = lake;
    ctx.fillRect(0, 190, ART_W, ART_H - 190);
    ctx.fillStyle = 'rgba(94, 234, 212, 0.22)';
    for (let wy = 198; wy < ART_H; wy += 9) {
      ctx.fillRect(210 + ((wy * 7) % 60), wy, 56 + ((wy * 3) % 44), 1);
    }

    // Rocky ledges & giant glowing crystal clusters
    ctx.fillStyle = '#0f2029';
    ctx.fillRect(190, 178, 290, 18);
    drawSpriteAt(ctx, 'stalagmite', 214, 158, 3);
    drawSpriteAt(ctx, 'crystalTeal', 252, 154, 4);
    drawSpriteAt(ctx, 'crystalNode', 348, 146, 4);
    drawSpriteAt(ctx, 'crystalAmber', 426, 156, 4);
    drawSpriteAt(ctx, 'lantern', 302, 166, 2);
    drawSpriteAt(ctx, 'minecart', 392, 174, 2);
  } else if (index === 3) {
    // 4. Dormant Titan Forge (basalt arches, molten magma river, forge & anvil)
    drawBrickBand(ctx, 0, 0, ART_W, 198, '#140a07', '#21110b', '#190d09', '#090403');
    drawStoneArch(ctx, 336, 16, 176, 182, '#3b1c10', '#ea580c', '#120603');

    // Molten lava cascade glow inside the arch
    const lava = ctx.createLinearGradient(0, 48, 0, 240);
    lava.addColorStop(0, 'rgba(234, 88, 12, 0.14)');
    lava.addColorStop(0.7, 'rgba(249, 115, 22, 0.42)');
    lava.addColorStop(1, 'rgba(251, 191, 36, 0.55)');
    ctx.fillStyle = lava;
    ctx.fillRect(262, 56, 148, 142);

    // Molten magma moat across lower foreground
    ctx.fillStyle = '#1b0d09';
    ctx.fillRect(0, 196, ART_W, ART_H - 196);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 222, ART_W, 28);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 228, ART_W, 16);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(210, 233, 250, 5);

    drawGlow(ctx, 272, 154, 72, 'rgba(251, 146, 60, 0.34)');
    drawGlow(ctx, 404, 154, 72, 'rgba(251, 146, 60, 0.34)');
    drawGlow(ctx, 336, 178, 88, 'rgba(250, 204, 21, 0.25)');

    drawSpriteAt(ctx, 'furnace', 270, 168, 3);
    drawSpriteAt(ctx, 'furnace', 402, 168, 3);
    drawSpriteAt(ctx, 'lavaForge', 336, 172, 3);
    drawSpriteAt(ctx, 'anvil', 336, 206, 3);
    drawSpriteAt(ctx, 'lavaRock', 218, 184, 3);
    drawSpriteAt(ctx, 'lavaRock', 452, 184, 3);
  } else if (index === 4) {
    // 5. Aurora Crown Peak (emerald/cyan aurora sky, jagged snowy mountains, frosted watchtower)
    const sky = ctx.createLinearGradient(0, 0, 0, ART_H);
    sky.addColorStop(0, '#050d16');
    sky.addColorStop(0.58, '#0c2033');
    sky.addColorStop(1, '#07111a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ART_W, ART_H);

    drawPixelStars(ctx, rand, 72, 150, '#e0f2fe', '#a7f3d0');

    // Luminous pixel aurora ribbons curving overhead
    drawGlow(ctx, 250, 52, 120, 'rgba(52, 211, 153, 0.26)');
    drawGlow(ctx, 370, 48, 125, 'rgba(56, 189, 248, 0.28)');
    for (let ax = 120; ax < ART_W; ax += 4) {
      const wave = Math.sin(ax * 0.032) * 14 + Math.cos(ax * 0.015) * 9;
      const colH = 26 + ((ax * 7) % 18);
      ctx.fillStyle = ax % 8 === 0 ? 'rgba(110, 231, 183, 0.34)' : 'rgba(56, 189, 248, 0.24)';
      ctx.fillRect(ax, Math.round(36 + wave), 3, colH);
    }

    // Jagged alpine mountain peaks
    ctx.fillStyle = '#0d1b28';
    for (let x = 80; x < ART_W; x += 56) {
      const peak = 82 + ((x * 5) % 52);
      ctx.beginPath();
      ctx.moveTo(x - 18, 205);
      ctx.lineTo(x + 28, 205 - peak);
      ctx.lineTo(x + 74, 205);
      ctx.fill();
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath();
      ctx.moveTo(x + 17, 205 - peak + 22);
      ctx.lineTo(x + 28, 205 - peak);
      ctx.lineTo(x + 39, 205 - peak + 22);
      ctx.fill();
      ctx.fillStyle = '#0d1b28';
    }

    // Frozen tundra plateau
    ctx.fillStyle = '#142636';
    ctx.fillRect(0, 198, ART_W, ART_H - 198);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(0, 198, ART_W, 2);

    drawGlow(ctx, 326, 196, 68, 'rgba(251, 146, 60, 0.34)');
    drawSpriteAt(ctx, 'snowPine', 238, 172, 3);
    drawSpriteAt(ctx, 'snowPine', 418, 168, 4);
    drawSpriteAt(ctx, 'iceSpike', 284, 176, 3);
    drawSpriteAt(ctx, 'iceSpike', 372, 174, 3);
    drawSpriteAt(ctx, 'campfire', 326, 196, 3);
    drawSpriteAt(ctx, 'snowMound', 450, 206, 3);
  } else {
    // 6. Crimson Harvest Belfry (huge glowing amber-crimson moon behind ruined bell spire)
    const sky = ctx.createLinearGradient(0, 0, 0, ART_H);
    sky.addColorStop(0, '#0d060a');
    sky.addColorStop(0.6, '#230b12');
    sky.addColorStop(1, '#0b0608');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ART_W, ART_H);

    drawPixelStars(ctx, rand, 50, 155, '#fecaca', '#fde68a');
    drawPixelMoon(ctx, 356, 84, 42, '#f97316', '#fde047', 'rgba(239, 68, 68, 0.32)');

    // Ruined abbey spires silhouetted in front of the harvest moon
    ctx.fillStyle = '#0f070a';
    ctx.fillRect(286, 52, 46, 156);
    ctx.beginPath();
    ctx.moveTo(282, 52);
    ctx.lineTo(309, 14);
    ctx.lineTo(336, 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(392, 92, 38, 116);
    ctx.fillRect(222, 124, 52, 84);

    // Misty cemetery terrace
    ctx.fillStyle = '#140b0f';
    ctx.fillRect(0, 200, ART_W, ART_H - 200);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 200, ART_W, 2);

    drawGlow(ctx, 310, 176, 70, 'rgba(251, 191, 36, 0.25)');
    drawSpriteAt(ctx, 'bellTower', 310, 168, 4);
    drawSpriteAt(ctx, 'coffin', 246, 194, 3);
    drawSpriteAt(ctx, 'candelabra', 376, 184, 2);
    drawSpriteAt(ctx, 'candelabra', 428, 184, 2);
    drawSpriteAt(ctx, 'bones', 274, 214, 2);
  }

  // Scattered mystical ambient motes on the right 70%
  const moteColors = ['#fef08a', '#bae6fd', '#5eead4', '#fb923c', '#a7f3d0', '#fda4af'];
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.22 + rand() * 0.55;
    ctx.fillStyle = moteColors[index] ?? '#fde047';
    ctx.fillRect((140 + rand() * (ART_W - 145)) | 0, (18 + rand() * (ART_H - 34)) | 0, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Left negative space & crisp framing scrim so the left menu stack always stays ultra-readable
  const leftMask = ctx.createLinearGradient(0, 0, ART_W, 0);
  leftMask.addColorStop(0, 'rgba(6, 7, 11, 0.88)');
  leftMask.addColorStop(0.36, 'rgba(6, 7, 11, 0.58)');
  leftMask.addColorStop(0.68, 'rgba(6, 7, 11, 0.08)');
  leftMask.addColorStop(1, 'rgba(6, 7, 11, 0.36)');
  ctx.fillStyle = leftMask;
  ctx.fillRect(0, 0, ART_W, ART_H);

  const url = canvas.toDataURL();
  menuSlideCache.set(index, url);
  return url;
}

function renderLoadingSlideCanvas(id: LoadingSlideMeta['id']): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = ART_W;
  canvas.height = ART_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  const rand = makeRng(911 + id.length * 43);

  if (id === 'courtyard') {
    ctx.fillStyle = '#111612';
    ctx.fillRect(0, 0, ART_W, ART_H);
    for (let y = 0; y < ART_H; y += 24) {
      for (let x = 0; x < ART_W; x += 24) {
        ctx.fillStyle = (x + y) % 48 === 0 ? '#161d17' : '#131914';
        ctx.fillRect(x + 1, y + 1, 22, 22);
      }
    }
    const wall = getSprite('wall', 3);
    for (let wx = 0; wx < ART_W; wx += wall.width - 3) {
      ctx.drawImage(wall, wx, 24);
    }
    drawGlow(ctx, 96, 128, 78, 'rgba(255, 180, 74, 0.28)');
    drawGlow(ctx, 384, 128, 78, 'rgba(255, 180, 74, 0.28)');
    drawGlow(ctx, 180, 146, 95, 'rgba(134, 239, 172, 0.24)');
    drawSpriteAt(ctx, 'torch', 96, 120, 3);
    drawSpriteAt(ctx, 'torch', 384, 120, 3);
    drawSpriteAt(ctx, 'banner', 240, 62, 3);
    drawSpriteAt(ctx, 'archer', 176, 146, 4);
    // Flying crossbow bolts toward advancing monsters
    drawSpriteAt(ctx, 'arrow', 238, 138, 3);
    drawSpriteAt(ctx, 'arrow', 274, 152, 3);
    drawSpriteAt(ctx, 'saw', 142, 114, 3);
    drawSpriteAt(ctx, 'slime', 300, 168, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'wasp', 318, 118, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'treantBoss', 378, 152, 4, { flipX: true, glowEyes: true });
  } else if (id === 'cathedral') {
    drawBrickBand(ctx, 0, 0, ART_W, 92, '#140d19', '#211629', '#1a1121', '#09060c');
    ctx.fillStyle = '#18101c';
    ctx.fillRect(0, 92, ART_W, ART_H - 92);
    ctx.fillStyle = '#4c1623';
    ctx.fillRect(0, 124, ART_W, 56);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 124, ART_W, 3);
    ctx.fillRect(0, 177, ART_W, 3);

    drawGlow(ctx, 140, 48, 66, 'rgba(192, 132, 252, 0.26)');
    drawGlow(ctx, 340, 48, 66, 'rgba(244, 63, 94, 0.26)');
    drawSpriteAt(ctx, 'stainedGlass', 140, 46, 3);
    drawSpriteAt(ctx, 'stainedGlass', 340, 46, 3);
    drawSpriteAt(ctx, 'candelabra', 80, 108, 3);
    drawSpriteAt(ctx, 'candelabra', 402, 108, 3);

    // Expanding frost-flame nova ring around Guard
    drawGlow(ctx, 184, 150, 96, 'rgba(251, 146, 60, 0.30)');
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(184, 150, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(184, 150, 42, 0, Math.PI * 2);
    ctx.stroke();

    drawSpriteAt(ctx, 'guard', 184, 150, 4);
    drawSpriteAt(ctx, 'bat', 284, 106, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'skeleton', 324, 148, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'wraith', 368, 126, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'crimsonBoss', 404, 154, 4, { flipX: true, glowEyes: true });
  } else if (id === 'caverns') {
    ctx.fillStyle = '#081217';
    ctx.fillRect(0, 0, ART_W, ART_H);
    drawGlow(ctx, 90, 96, 86, 'rgba(45, 212, 191, 0.26)');
    drawGlow(ctx, 390, 92, 86, 'rgba(245, 158, 11, 0.24)');
    drawGlow(ctx, 190, 150, 90, 'rgba(56, 189, 248, 0.28)');

    drawSpriteAt(ctx, 'crystalTeal', 82, 92, 4);
    drawSpriteAt(ctx, 'crystalAmber', 398, 92, 4);
    drawSpriteAt(ctx, 'stalagmite', 250, 74, 3);
    drawSpriteAt(ctx, 'crystalNode', 188, 94, 3);

    // Jagged lightning arcs from Knight to Golem & Spiders
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(192, 142);
    ctx.lineTo(234, 126);
    ctx.lineTo(272, 154);
    ctx.lineTo(314, 134);
    ctx.lineTo(362, 150);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawSpriteAt(ctx, 'knight', 182, 146, 4);
    drawSpriteAt(ctx, 'spider', 282, 166, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'slimeFog', 302, 116, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'golem', 368, 148, 4, { flipX: true, glowEyes: true });
  } else if (id === 'foundry') {
    ctx.fillStyle = '#150b09';
    ctx.fillRect(0, 0, ART_W, ART_H);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 174, ART_W, 44);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 182, ART_W, 28);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 192, ART_W, 6);

    drawGlow(ctx, 100, 108, 72, 'rgba(249, 115, 22, 0.3)');
    drawGlow(ctx, 376, 108, 72, 'rgba(249, 115, 22, 0.3)');
    drawGlow(ctx, 176, 132, 84, 'rgba(244, 63, 94, 0.25)');

    drawSpriteAt(ctx, 'furnace', 94, 96, 3);
    drawSpriteAt(ctx, 'anvil', 252, 92, 3);
    drawSpriteAt(ctx, 'lavaForge', 392, 96, 3);
    drawSpriteAt(ctx, 'acolyte', 166, 136, 4);
    drawSpriteAt(ctx, 'orbRed', 228, 126, 3);
    drawSpriteAt(ctx, 'orbRed', 262, 142, 3);
    drawSpriteAt(ctx, 'mineEvo', 238, 162, 3);
    drawSpriteAt(ctx, 'shieldman', 308, 138, 4, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'bomber', 352, 120, 3, { flipX: true, glowEyes: true });
    drawSpriteAt(ctx, 'mage', 394, 144, 3, { flipX: true, glowEyes: true });
  } else {
    // overlord throne confrontation
    const thr = ctx.createLinearGradient(0, 0, 0, ART_H);
    thr.addColorStop(0, '#090612');
    thr.addColorStop(0.6, '#170d2b');
    thr.addColorStop(1, '#080c14');
    ctx.fillStyle = thr;
    ctx.fillRect(0, 0, ART_W, ART_H);

    drawGlow(ctx, 354, 128, 125, 'rgba(192, 132, 252, 0.36)');
    drawGlow(ctx, 146, 146, 90, 'rgba(250, 204, 21, 0.28)');
    drawSpriteAt(ctx, 'iceSpike', 82, 98, 4);
    drawSpriteAt(ctx, 'iceSpike', 426, 98, 4);
    drawSpriteAt(ctx, 'bellTower', 240, 74, 3);

    // Clash burst between Vanguard and Eclipse Overlord
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(262, 138, 44, -0.9, 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(210, 142, 38, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();

    drawSpriteAt(ctx, 'vanguard', 152, 146, 4);
    drawSpriteAt(ctx, 'lanceEvo', 216, 136, 3);
    drawSpriteAt(ctx, 'orbDark', 284, 122, 3);
    drawSpriteAt(ctx, 'orbDark', 274, 158, 3);
    drawSpriteAt(ctx, 'overlord', 354, 132, 5, { flipX: true, glowEyes: true });
  }

  for (let i = 0; i < 36; i++) {
    ctx.globalAlpha = 0.25 + rand() * 0.55;
    ctx.fillStyle = id === 'overlord' ? '#f0abfc' : id === 'caverns' ? '#5eead4' : '#fde047';
    ctx.fillRect((rand() * ART_W) | 0, (rand() * ART_H) | 0, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Frame vignette keeping middle bright & edges crisp
  const vig = ctx.createRadialGradient(ART_W * 0.5, ART_H * 0.48, 84, ART_W * 0.5, ART_H * 0.5, ART_W * 0.65);
  vig.addColorStop(0, 'rgba(6, 7, 10, 0)');
  vig.addColorStop(1, 'rgba(5, 6, 9, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, ART_W, ART_H);

  const url = canvas.toDataURL();
  loadingSlideCache.set(id, url);
  return url;
}

export function getMenuSlideUrl(index: number): string {
  const safeIdx = ((index % MENU_SLIDES.length) + MENU_SLIDES.length) % MENU_SLIDES.length;
  const cached = menuSlideCache.get(safeIdx);
  if (cached) return cached;
  return renderMenuSlideCanvas(safeIdx);
}

export function getAllMenuSlideUrls(): string[] {
  return MENU_SLIDES.map((_, idx) => getMenuSlideUrl(idx));
}

export function getLoadingSlideUrl(id: LoadingSlideMeta['id']): string {
  const cached = loadingSlideCache.get(id);
  if (cached) return cached;
  return renderLoadingSlideCanvas(id);
}

export function getOrderedLoadingSlides(mapId: MapId): Array<LoadingSlideMeta & { src: string }> {
  const startIdx =
    mapId === 'cathedral'
      ? 1
      : mapId === 'caverns'
        ? 2
        : mapId === 'foundry'
          ? 3
          : mapId === 'tundra'
            ? 4
            : 0;
  return LOADING_SLIDES.map((_, idx) => {
    const meta = LOADING_SLIDES[(startIdx + idx) % LOADING_SLIDES.length];
    return {
      ...meta,
      src: getLoadingSlideUrl(meta.id),
    };
  });
}

let prewarmed = false;

/** Synchronously warms slide 0 (instant frame-0 paint), then warms the remaining slides across macrotasks without blocking startup. */
export function prewarmSceneArt(priorityMapId?: MapId): void {
  if (typeof document === 'undefined') return;
  getMenuSlideUrl(0);
  if (priorityMapId) {
    const startId = priorityMapId === 'tundra' ? 'overlord' : priorityMapId;
    getLoadingSlideUrl(startId);
  }
  if (prewarmed) return;
  prewarmed = true;

  const tasks: Array<() => void> = [];
  for (let i = 1; i < MENU_SLIDES.length; i++) {
    const idx = i;
    tasks.push(() => {
      getMenuSlideUrl(idx);
    });
  }
  for (const slide of LOADING_SLIDES) {
    tasks.push(() => {
      getLoadingSlideUrl(slide.id);
    });
  }

  let cursor = 0;
  const step = () => {
    if (cursor >= tasks.length) return;
    tasks[cursor++]();
    if (cursor < tasks.length) {
      window.setTimeout(step, 16);
    }
  };
  window.setTimeout(step, 24);
}
