import { getEyeGlowCanvas, getSprite } from './sprites';
import type { MapId } from './types';

const PREVIEW_W = 280;
const PREVIEW_H = 200;

const previewUrlCache = new Map<MapId, string>();

function makeRng(seedStart: number): () => number {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function drawRadialGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  innerRgba: string,
  outerRgba: string
): void {
  const grad = ctx.createRadialGradient(x, y, 2, x, y, radius);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(1, outerRgba);
  ctx.fillStyle = grad;
  ctx.fillRect(Math.floor(x - radius), Math.floor(y - radius), Math.ceil(radius * 2), Math.ceil(radius * 2));
}

function drawGroundedSprite(
  ctx: CanvasRenderingContext2D,
  spr: HTMLCanvasElement,
  cx: number,
  cy: number,
  shadowW = 14,
  shadowH = 5
): void {
  if (shadowW > 0 && shadowH > 0) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + Math.round(spr.height * 0.38), shadowW, shadowH, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.drawImage(spr, Math.round(cx - spr.width / 2), Math.round(cy - spr.height / 2));
}

function drawShadowLurker(
  ctx: CanvasRenderingContext2D,
  kind: 'bat' | 'spider' | 'wraith' | 'skeleton' | 'slime' | 'golem',
  cx: number,
  cy: number,
  scale: number
): void {
  const spr = getSprite(kind, scale);
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.drawImage(spr, Math.round(cx - spr.width / 2), Math.round(cy - spr.height / 2));
  const glow = getEyeGlowCanvas(kind, scale);
  if (glow) {
    ctx.drawImage(
      glow.canvas,
      Math.round(cx - spr.width / 2 - glow.pad),
      Math.round(cy - spr.height / 2 - glow.pad)
    );
  }
  ctx.restore();
}

function renderCourtyardScene(ctx: CanvasRenderingContext2D): void {
  const rand = makeRng(9 + 'courtyard'.length * 7);
  ctx.fillStyle = '#141914';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  // Authentic mossy cobblestone floor grid (36px scale)
  for (let gy = 0; gy < PREVIEW_H; gy += 36) {
    for (let gx = 0; gx < PREVIEW_W; gx += 36) {
      ctx.fillStyle = ((gx + gy) / 36) % 2 ? '#1f281f' : '#181f18';
      ctx.fillRect(gx, gy, 36, 36);
      ctx.fillStyle = '#0d100d';
      ctx.fillRect(gx, gy, 36, 2);
      ctx.fillRect(gx, gy, 2, 36);
      if (rand() < 0.55) {
        ctx.fillStyle = '#33482d';
        ctx.fillRect(gx + 5 + ((rand() * 16) | 0), gy + 6 + ((rand() * 18) | 0), 10, 3);
      }
      if (rand() < 0.3) {
        ctx.fillStyle = '#101410';
        ctx.fillRect(gx + 12, gy + 10, 2, 10);
      }
    }
  }

  // Courtyard inner stone sanctum frame
  ctx.strokeStyle = '#2d372b';
  ctx.lineWidth = 4;
  ctx.strokeRect(52, 58, 176, 104);
  ctx.strokeStyle = '#242b22';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 74, 136, 72);

  // Top castle battlements & crimson guild banners
  const wall = getSprite('wall', 2);
  const banner = getSprite('banner', 2);
  for (let wx = 0; wx < PREVIEW_W; wx += wall.width - 2) {
    ctx.drawImage(wall, wx, 6);
  }
  ctx.drawImage(banner, 26, 26);
  ctx.drawImage(banner, PREVIEW_W - 26 - banner.width, 26);

  // Warm torchlight pools
  drawRadialGlow(ctx, 64, 96, 82, 'rgba(242, 169, 44, 0.30)', 'rgba(242, 169, 44, 0)');
  drawRadialGlow(ctx, 216, 96, 82, 'rgba(242, 169, 44, 0.30)', 'rgba(242, 169, 44, 0)');
  drawRadialGlow(ctx, 140, 108, 66, 'rgba(255, 211, 90, 0.16)', 'rgba(255, 211, 90, 0)');

  // Highlight center: Ancient Soul Bell flanked by burning Braziers
  const bell = getSprite('bellTower', 3);
  const torch = getSprite('torch', 3);
  ctx.strokeStyle = 'rgba(255, 211, 90, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(140, 108, 28, 0, Math.PI * 2);
  ctx.stroke();

  drawGroundedSprite(ctx, torch, 64, 96, 13, 5);
  drawGroundedSprite(ctx, torch, 216, 96, 13, 5);
  drawGroundedSprite(ctx, bell, 140, 100, 16, 6);

  // Foreground torches & moss slime silhouettes in outer shadow
  drawGroundedSprite(ctx, getSprite('torch', 2), 46, 164, 10, 4);
  drawGroundedSprite(ctx, getSprite('torch', 2), 234, 164, 10, 4);
  drawShadowLurker(ctx, 'slime', 94, 152, 2);
  drawShadowLurker(ctx, 'bat', 194, 52, 2);
}

function renderCathedralScene(ctx: CanvasRenderingContext2D): void {
  const rand = makeRng(9 + 'cathedral'.length * 7);
  ctx.fillStyle = '#1b1b24';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  // Cathedral slate flagstones with fracture lines
  for (let gy = 0; gy < PREVIEW_H; gy += 44) {
    for (let gx = 0; gx < PREVIEW_W; gx += 44) {
      ctx.fillStyle = ((gx + gy) / 44) % 2 ? '#262632' : '#1f1f29';
      ctx.fillRect(gx, gy, 44, 44);
      ctx.fillStyle = '#121219';
      ctx.fillRect(gx, gy, 44, 2);
      ctx.fillRect(gx, gy, 2, 44);
      ctx.strokeStyle = '#313140';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx + rand() * 44, gy);
      ctx.lineTo(gx + rand() * 44, gy + 44);
      ctx.stroke();
    }
  }

  // Grand crimson & brass central cathedral carpet cross-runner
  ctx.fillStyle = '#471b22';
  ctx.fillRect(102, 0, 76, PREVIEW_H);
  ctx.fillRect(0, 76, PREVIEW_W, 56);
  ctx.fillStyle = '#c49234';
  ctx.fillRect(102, 0, 3, 76);
  ctx.fillRect(175, 0, 3, 76);
  ctx.fillRect(102, 132, 3, PREVIEW_H - 132);
  ctx.fillRect(175, 132, 3, PREVIEW_H - 132);
  ctx.fillRect(0, 76, 102, 3);
  ctx.fillRect(178, 76, PREVIEW_W - 178, 3);
  ctx.fillRect(0, 129, 102, 3);
  ctx.fillRect(178, 129, PREVIEW_W - 178, 3);

  // Stained glass radiance + candle halos
  drawRadialGlow(ctx, 140, 46, 92, 'rgba(186, 122, 232, 0.28)', 'rgba(186, 122, 232, 0)');
  drawRadialGlow(ctx, 76, 62, 68, 'rgba(255, 184, 90, 0.28)', 'rgba(255, 184, 90, 0)');
  drawRadialGlow(ctx, 204, 62, 68, 'rgba(255, 184, 90, 0.28)', 'rgba(255, 184, 90, 0)');
  drawRadialGlow(ctx, 140, 106, 64, 'rgba(225, 29, 72, 0.22)', 'rgba(225, 29, 72, 0)');

  // Stained glass windows along upper nave
  drawGroundedSprite(ctx, getSprite('stainedGlass', 3), 140, 38, 0, 0);
  drawGroundedSprite(ctx, getSprite('stainedGlass', 2), 46, 30, 0, 0);
  drawGroundedSprite(ctx, getSprite('stainedGlass', 2), 234, 30, 0, 0);

  // Pews, statues, candelabra, and coffin
  drawGroundedSprite(ctx, getSprite('pew', 2), 46, 148, 12, 4);
  drawGroundedSprite(ctx, getSprite('pew', 2), 234, 148, 12, 4);
  drawGroundedSprite(ctx, getSprite('statue', 2), 42, 74, 10, 4);
  drawGroundedSprite(ctx, getSprite('coffin', 2), 236, 74, 10, 4);
  drawGroundedSprite(ctx, getSprite('candelabra', 3), 76, 64, 11, 4);
  drawGroundedSprite(ctx, getSprite('candelabra', 3), 204, 64, 11, 4);

  // Floor spike traps (one idle, one erupting)
  drawGroundedSprite(ctx, getSprite('spikeOff', 2), 84, 168, 0, 0);
  drawGroundedSprite(ctx, getSprite('spikeOn', 2), 196, 168, 0, 0);
  drawShadowLurker(ctx, 'wraith', 140, 104, 3);
}

function renderCavernsScene(ctx: CanvasRenderingContext2D): void {
  const rand = makeRng(9 + 'caverns'.length * 7);
  ctx.fillStyle = '#121618';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  // Cavern organic stone floor
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#1b2023' : '#0d1012';
    ctx.beginPath();
    ctx.arc(rand() * PREVIEW_W, rand() * PREVIEW_H, 8 + rand() * 20, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = rand() < 0.55 ? '#3e8582' : '#9c7830';
    ctx.fillRect((rand() * PREVIEW_W) | 0, (rand() * PREVIEW_H) | 0, 2, 2);
  }
  ctx.strokeStyle = '#080a0c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    let cx = rand() * PREVIEW_W;
    let cy = rand() * PREVIEW_H;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let k = 0; k < 4; k++) {
      cx += rand() * 34 - 17;
      cy += rand() * 34 - 17;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Central engraved cavern ring
  ctx.strokeStyle = '#2d5856';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(140, 104, 62, 0, Math.PI * 2);
  ctx.stroke();

  // Crystal & lantern luminous glows
  drawRadialGlow(ctx, 140, 98, 92, 'rgba(56, 189, 248, 0.34)', 'rgba(56, 189, 248, 0)');
  drawRadialGlow(ctx, 64, 68, 70, 'rgba(90, 200, 190, 0.28)', 'rgba(90, 200, 190, 0)');
  drawRadialGlow(ctx, 218, 74, 72, 'rgba(235, 168, 52, 0.30)', 'rgba(235, 168, 52, 0)');
  drawRadialGlow(ctx, 76, 152, 58, 'rgba(255, 192, 96, 0.24)', 'rgba(255, 192, 96, 0)');

  // Stalagmites, minecart, glowing mushrooms, lantern, crystals
  drawGroundedSprite(ctx, getSprite('stalagmite', 2), 34, 40, 10, 4);
  drawGroundedSprite(ctx, getSprite('stalagmite', 2), 246, 42, 10, 4);
  drawGroundedSprite(ctx, getSprite('minecart', 2), 220, 146, 14, 5);
  drawGroundedSprite(ctx, getSprite('shroom', 2), 104, 154, 8, 3);
  drawGroundedSprite(ctx, getSprite('lantern', 2), 72, 150, 8, 3);

  drawGroundedSprite(ctx, getSprite('crystalTeal', 3), 64, 72, 14, 5);
  drawGroundedSprite(ctx, getSprite('crystalAmber', 3), 216, 76, 14, 5);

  // Centerpiece crystal node + electric pulse ring
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(140, 100, 27, 0, Math.PI * 2);
  ctx.stroke();
  drawGroundedSprite(ctx, getSprite('crystalNode', 3), 140, 98, 16, 6);

  drawShadowLurker(ctx, 'spider', 184, 158, 2);
}

function renderFoundryScene(ctx: CanvasRenderingContext2D): void {
  const rand = makeRng(9 + 'foundry'.length * 7);
  ctx.fillStyle = '#1b1614';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  // Riveted iron foundry floor plates
  for (let gy = 0; gy < PREVIEW_H; gy += 36) {
    for (let gx = 0; gx < PREVIEW_W; gx += 36) {
      ctx.fillStyle = ((gx + gy) / 36) % 2 ? '#26211d' : '#1f1b18';
      ctx.fillRect(gx, gy, 36, 36);
      ctx.fillStyle = '#0e0b0a';
      ctx.fillRect(gx, gy, 36, 2);
      ctx.fillRect(gx, gy, 2, 36);
      ctx.fillStyle = '#3f3833';
      ctx.fillRect(gx + 4, gy + 4, 2, 2);
      ctx.fillRect(gx + 30, gy + 4, 2, 2);
      ctx.fillRect(gx + 4, gy + 30, 2, 2);
      ctx.fillRect(gx + 30, gy + 30, 2, 2);
    }
  }

  // Magma floor fissures
  ctx.strokeStyle = '#7d2f12';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    let fx = rand() * PREVIEW_W;
    let fy = rand() * PREVIEW_H;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    for (let k = 0; k < 3; k++) {
      fx += rand() * 28 - 14;
      fy += rand() * 28 - 14;
      ctx.lineTo(fx, cyClamp(fy));
    }
    ctx.stroke();
  }

  // Iconic horizontal molten lava channel across the foundry
  ctx.fillStyle = '#5a1a08';
  ctx.fillRect(0, 126, PREVIEW_W, 38);
  ctx.fillStyle = '#b4450d';
  ctx.fillRect(0, 133, PREVIEW_W, 24);
  ctx.fillStyle = '#ff812c';
  ctx.fillRect(0, 140, PREVIEW_W, 10);
  ctx.fillStyle = '#ffd26b';
  ctx.fillRect(24, 143, 62, 3);
  ctx.fillRect(148, 144, 86, 3);

  // Molten lava & furnace ambient heat glow
  drawRadialGlow(ctx, 140, 144, 118, 'rgba(255, 118, 36, 0.34)', 'rgba(255, 118, 36, 0)');
  drawRadialGlow(ctx, 56, 62, 74, 'rgba(255, 104, 40, 0.32)', 'rgba(255, 104, 40, 0)');
  drawRadialGlow(ctx, 224, 62, 74, 'rgba(255, 104, 40, 0.32)', 'rgba(255, 104, 40, 0)');
  drawRadialGlow(ctx, 140, 76, 82, 'rgba(255, 150, 50, 0.28)', 'rgba(255, 150, 50, 0)');

  // Furnaces, central Lava Forge, Anvil, Lava Rocks & active Steam Vent
  drawGroundedSprite(ctx, getSprite('furnace', 3), 56, 60, 14, 5);
  drawGroundedSprite(ctx, getSprite('furnace', 3), 224, 60, 14, 5);
  drawGroundedSprite(ctx, getSprite('lavaForge', 3), 140, 74, 18, 6);
  drawGroundedSprite(ctx, getSprite('anvil', 2), 96, 104, 10, 4);
  drawGroundedSprite(ctx, getSprite('ventOn', 2), 186, 102, 0, 0);
  drawGroundedSprite(ctx, getSprite('lavaRock', 2), 42, 174, 10, 4);
  drawGroundedSprite(ctx, getSprite('lavaRock', 2), 238, 174, 10, 4);
  drawShadowLurker(ctx, 'golem', 142, 170, 2);
}

function cyClamp(v: number): number {
  return Math.max(0, Math.min(PREVIEW_H, v));
}

function renderTundraScene(ctx: CanvasRenderingContext2D): void {
  const rand = makeRng(9 + 'tundra'.length * 7);
  ctx.fillStyle = '#222d37';
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  // Tundra snow drifts & icy frost patches
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#2f455a' : '#1b242c';
    ctx.beginPath();
    ctx.ellipse(rand() * PREVIEW_W, rand() * PREVIEW_H, 18 + rand() * 34, 8 + rand() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(78, 120, 152, 0.34)';
  ctx.beginPath();
  ctx.ellipse(140, 114, 72, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = '#9db7ca';
    ctx.fillRect((rand() * PREVIEW_W) | 0, (rand() * PREVIEW_H) | 0, 2, 2);
  }

  // Warm central campfire glow vs crisp icy spike tint
  drawRadialGlow(ctx, 140, 110, 92, 'rgba(255, 154, 64, 0.38)', 'rgba(255, 154, 64, 0)');
  drawRadialGlow(ctx, 56, 72, 56, 'rgba(96, 165, 250, 0.18)', 'rgba(96, 165, 250, 0)');
  drawRadialGlow(ctx, 224, 72, 56, 'rgba(96, 165, 250, 0.18)', 'rgba(96, 165, 250, 0)');

  // Snow-laden pines, ice spikes, snow mounds, crackling campfire
  drawGroundedSprite(ctx, getSprite('snowPine', 3), 48, 66, 14, 5);
  drawGroundedSprite(ctx, getSprite('snowPine', 3), 232, 66, 14, 5);
  drawGroundedSprite(ctx, getSprite('iceSpike', 2), 92, 52, 10, 4);
  drawGroundedSprite(ctx, getSprite('iceSpike', 2), 188, 52, 10, 4);
  drawGroundedSprite(ctx, getSprite('snowMound', 2), 54, 154, 12, 4);
  drawGroundedSprite(ctx, getSprite('snowMound', 2), 226, 154, 12, 4);
  drawGroundedSprite(ctx, getSprite('campfire', 3), 140, 112, 14, 5);
  drawShadowLurker(ctx, 'wraith', 90, 154, 2);

  // Subtle frozen wind snow particles
  ctx.fillStyle = 'rgba(226, 240, 255, 0.72)';
  for (let i = 0; i < 24; i++) {
    ctx.fillRect((rand() * PREVIEW_W) | 0, (rand() * PREVIEW_H) | 0, 2, 2);
  }
}

export function getArenaPreviewDataUrl(mapId: MapId): string {
  const existing = previewUrlCache.get(mapId);
  if (existing) return existing;

  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = PREVIEW_W;
  canvas.height = PREVIEW_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = false;

  if (mapId === 'courtyard') {
    renderCourtyardScene(ctx);
  } else if (mapId === 'cathedral') {
    renderCathedralScene(ctx);
  } else if (mapId === 'caverns') {
    renderCavernsScene(ctx);
  } else if (mapId === 'foundry') {
    renderFoundryScene(ctx);
  } else {
    renderTundraScene(ctx);
  }

  // Authentic dark indoor dungeon vignette framing the highlighted arena center
  const vig = ctx.createRadialGradient(
    PREVIEW_W * 0.5,
    PREVIEW_H * 0.5,
    PREVIEW_W * 0.16,
    PREVIEW_W * 0.5,
    PREVIEW_H * 0.5,
    PREVIEW_W * 0.68
  );
  vig.addColorStop(0, 'rgba(6, 7, 11, 0)');
  vig.addColorStop(1, 'rgba(6, 7, 11, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

  const url = canvas.toDataURL();
  previewUrlCache.set(mapId, url);
  return url;
}
