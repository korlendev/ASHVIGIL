// flameBar.js — thanh Lửa có hoạt ảnh cho ASHVIGIL (Canvas2D, JS thuần, không phụ thuộc gì).
// Không tạo canvas mới, không cấp phát trong vòng lặp (hạt dùng mảng cố định).
// Dùng: const fx = createFlameBarFx();
//   mỗi frame: updateFlameBarFx(fx, dt, { fill, tier, flame, reduceMotion });
//   khi vẽ:    drawFlameBar(g, fx, {...})  (xem tham số ở dưới)

const MAX_P = 28;
const TIER_CFG = {
  // rate: hạt/giây, flow: tốc độ vệt nóng chảy, wave: biên độ đuôi lửa (đơn vị px nhỏ), glow: độ sáng quầng
  ember:   { rate: 2,  flow: 3,  wave: 0.6, glow: 0.00, icon: 0.8 },
  burning: { rate: 9,  flow: 8,  wave: 1.4, glow: 0.10, icon: 1.0 },
  blazing: { rate: 22, flow: 15, wave: 2.2, glow: 0.22, icon: 1.2 },
};
// Biểu tượng ngọn lửa 9x8: '#' thân, '+' viền sáng, '*' lõi (chỉ hiện ở mức Bùng/Cháy)
const ART = [
  '....+....',
  '...+#+...',
  '..+##++..',
  '.+###*#+.',
  '.+##***+.',
  '+###***#.',
  '.+##*##+.',
  '..+###+..',
];

const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
const tierOf = (t) => (t === 'blazing' || t === 'burning' ? t : 'ember');
const rank = (t) => (t === 'blazing' ? 2 : t === 'burning' ? 1 : 0);

export function createFlameBarFx() {
  return {
    t: 0,
    acc: 0,            // tích lũy để sinh hạt
    lastTier: null,
    burst: 0,          // số hạt cần xả ngay (khi lên mức)
    ash: 0,            // số hạt tro cần xả (khi tụt mức)
    shock: 0,          // 1 -> 0 : sóng sáng quét qua thanh khi đổi mức
    // hạt: x (0..1 theo chiều dài phần lửa), y (px, 0 = mép trên thanh, âm = bay lên), vy, ph, life, max, kind (0 lửa, 1 tro)
    px: new Float32Array(MAX_P), py: new Float32Array(MAX_P), vy: new Float32Array(MAX_P),
    ph: new Float32Array(MAX_P), life: new Float32Array(MAX_P), max: new Float32Array(MAX_P),
    kind: new Uint8Array(MAX_P),
  };
}

function spawn(fx, kind, s) {
  for (let i = 0; i < MAX_P; i++) {
    if (fx.life[i] > 0) continue;
    fx.px[i] = Math.random();
    fx.py[i] = 0;
    fx.vy[i] = (kind ? 7 + Math.random() * 6 : -(10 + Math.random() * 16)) * s;
    fx.ph[i] = Math.random() * 6.283;
    fx.max[i] = fx.life[i] = kind ? 0.7 + Math.random() * 0.4 : 0.5 + Math.random() * 0.6;
    fx.kind[i] = kind;
    return;
  }
}

// st: { fill 0..1 (đã làm mượt), tier, flame 0..100, reduceMotion, s (tỉ lệ HUD, mặc định 1) }
export function updateFlameBarFx(fx, dt, st) {
  dt = lim(dt, 0, 0.1);
  fx.t += dt;
  const tier = tierOf(st.tier);
  const s = st.s || 1;
  if (fx.lastTier !== null && fx.lastTier !== tier) {
    fx.shock = 1;
    if (rank(tier) > rank(fx.lastTier)) fx.burst = 12; else fx.ash = 8;
  }
  fx.lastTier = tier;
  fx.shock = Math.max(0, fx.shock - dt * 1.6);

  const still = !!st.reduceMotion || st.fill <= 0.01;
  if (!still) {
    const cfg = TIER_CFG[tier];
    fx.acc += cfg.rate * dt * (0.4 + st.fill);
    while (fx.acc >= 1) { fx.acc -= 1; spawn(fx, 0, s); }
    while (fx.burst > 0) { fx.burst--; spawn(fx, 0, s); }
    while (fx.ash > 0) { fx.ash--; spawn(fx, 1, s); }
  } else { fx.burst = 0; fx.ash = 0; }

  for (let i = 0; i < MAX_P; i++) {
    if (fx.life[i] <= 0) continue;
    fx.life[i] -= dt;
    fx.py[i] += fx.vy[i] * dt;
    fx.vy[i] *= fx.kind[i] ? 1 : 0.985;
  }
}

/**
 * Vẽ cả hàng Lửa (ô biểu tượng + thanh). Tham số o:
 *  x, y        góc trên trái của hàng (px canvas)
 *  boxW        bề rộng ô biểu tượng;  barX, barW  vị trí và bề rộng thanh;  h  chiều cao hàng
 *  s           tỉ lệ HUD hiện có;  fill  0..1 đã làm mượt;  flame  0..100 (số thật)
 *  tier        'ember' | 'burning' | 'blazing';  tierFlash  0..1 (flash đổi mức hiện có)
 *  label       chữ giữa thanh (vd "Cháy 52");  reduceMotion  bool
 *  pal         { ember, burning, blazing } mỗi cái là [sáng, giữa, tối]; ink, rim, white, gold
 *  frameBox(g,x,y,w,h,rimColor) -> {x,y,w,h}  = hàm khung hiện có của HudBars
 *  drawLabel(g,text,cx,cy,sizePx,color,align,maxW) = hàm label hiện có
 */
export function drawFlameBar(g, fx, o) {
  const tier = tierOf(o.tier);
  const cfg = TIER_CFG[tier];
  const col = o.pal[tier];
  const t = o.reduceMotion ? 0 : fx.t;
  const s = o.s || 1;
  const p = Math.max(2, Math.round(1.5 * s));     // "pixel" của hiệu ứng, giữ nét pixel-art
  const low = o.flame <= 12;
  const pulse = 0.5 + 0.5 * Math.sin(t * (low ? 9 : 3));

  // Viền: đỏ nhấp nháy khi sắp tắt, vàng/đồng theo mức, trắng khi vừa đổi mức
  let rim = tier === 'blazing' ? o.gold : tier === 'burning' ? o.rim.burning : o.rim.ember;
  if (o.tierFlash > 0.35) rim = o.white;
  else if (low && pulse > 0.5) rim = '#ef6a5e';

  // Quầng nhiệt sau thanh (Cháy nhẹ, Bùng mạnh)
  if (cfg.glow > 0) {
    const gl = cfg.glow * (0.8 + 0.2 * Math.sin(t * 5));
    g.fillStyle = col[0];
    for (let k = 3; k >= 1; k--) {
      g.globalAlpha = gl / k;
      g.fillRect(o.x - k * p, o.y - k * p, o.boxW + (o.barX - o.boxW) + o.barW + 2 * k * p, o.h + 2 * k * p);
    }
    g.globalAlpha = 1;
  }

  // ── Ô biểu tượng: ngọn lửa lắc, to nhỏ theo mức ──
  const ib = o.frameBox(g, o.x, o.y, o.boxW, o.h, rim);
  const ip = Math.max(1, Math.round(1.15 * s * cfg.icon * (low ? 0.8 : 1)));
  const rows = ART.length;
  const iw = 9 * ip, ih = rows * ip;
  const ix0 = Math.round(ib.x + ib.w / 2 - iw / 2);
  const iy0 = Math.round(ib.y + ib.h / 2 + ih / 2 - ih + (low ? ip : 0));
  const flick = low ? (Math.sin(t * 23) > 0.2 ? 1 : 0.35) : 1;   // sắp tắt: chập chờn
  g.globalAlpha = flick;
  for (let r = 0; r < rows; r++) {
    const up = (rows - 1 - r) / (rows - 1);                       // hàng càng cao càng lắc
    const sway = Math.round(Math.sin(t * 7 + r * 0.7) * up * ip * (tier === 'ember' ? 0.8 : 1.6));
    const line = ART[r];
    for (let c = 0; c < 9; c++) {
      const ch = line[c];
      if (ch === '.') continue;
      if (ch === '*' && tier === 'ember') { g.fillStyle = col[1]; }
      else if (ch === '*') g.fillStyle = tier === 'blazing' ? o.white : col[0];
      else g.fillStyle = ch === '+' ? col[0] : col[1];
      g.fillRect(ix0 + c * ip + sway, iy0 + r * ip, ip, ip);
    }
  }
  g.globalAlpha = 1;

  // ── Thanh ──
  const b = o.frameBox(g, o.barX, o.y, o.barW, o.h, rim);
  const fw = Math.round(b.w * lim(o.fill, 0, 1));
  const rowsN = Math.max(3, Math.floor(b.h / p));
  const rh = b.h / rowsN;
  const barAlpha = low ? 0.6 + 0.4 * pulse : 1;

  if (fw > 0) {
    g.save();
    g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();         // đuôi lửa không tràn khỏi khung
    g.globalAlpha = barAlpha;
    const flow = Math.floor(t * cfg.flow);
    for (let r = 0; r < rowsN; r++) {
      const v = r / (rowsN - 1);                                  // 0 trên, 1 dưới
      const base = v < 0.34 ? col[0] : v < 0.72 ? col[1] : col[2];
      const edge = Math.round(Math.sin(t * 6 + r * 0.9) * cfg.wave * p + Math.sin(t * 3.1 + r * 1.7) * cfg.wave * p * 0.5);
      const w = Math.max(0, fw + edge);
      const ry = Math.round(b.y + r * rh), rhh = Math.ceil(rh);
      g.fillStyle = base; g.fillRect(b.x, ry, w, rhh);
      // vệt nóng chảy chạy dọc thanh (ô sáng/tối so le theo hàng)
      g.fillStyle = col[0]; g.globalAlpha = barAlpha * 0.55;
      for (let x = 0; x < w; x += p) {
        if ((((x / p) | 0) + r * 2 - flow) % 7 === 0) g.fillRect(b.x + x, ry, p, rhh);
      }
      g.globalAlpha = barAlpha;
    }
    // sóng sáng quét qua khi đổi mức
    if (fx.shock > 0) {
      const sx = b.x + (1 - fx.shock) * (fw + 6 * p) - 3 * p;
      g.fillStyle = o.white; g.globalAlpha = fx.shock * 0.8;
      g.fillRect(Math.round(sx), b.y, 3 * p, b.h);
    }
    // mép đầu thanh sáng như than hồng
    g.globalAlpha = barAlpha * (0.6 + 0.4 * Math.sin(t * 8));
    g.fillStyle = tier === 'blazing' ? o.white : col[0];
    g.fillRect(Math.max(b.x, b.x + fw - p), b.y, p, b.h);
    g.restore();
  }
  g.globalAlpha = 1;

  // Vạch mốc 33 / 66: sáng lên khi lửa đã vượt mốc
  for (let i = 0; i < 2; i++) {
    const mx = Math.round(b.x + b.w * (i ? 0.665 : 0.335));
    g.fillStyle = o.fill * b.w > mx - b.x ? 'rgba(255,246,220,0.75)' : 'rgba(255,246,220,0.3)';
    g.fillRect(mx, b.y, Math.max(1, Math.round(s * 0.75)), b.h);
  }

  // ── Hạt tàn lửa bay lên (hoặc tro rơi xuống khi tụt mức) ──
  if (!o.reduceMotion) {
    const top = b.y;
    for (let i = 0; i < MAX_P; i++) {
      const L = fx.life[i];
      if (L <= 0) continue;
      const k = L / fx.max[i];
      const ash = fx.kind[i] === 1;
      const x = b.x + fx.px[i] * Math.max(p, fw) + Math.sin(fx.t * 5 + fx.ph[i]) * p;
      const y = top + (ash ? b.h * 0.5 : 0) + fx.py[i];
      if (y < top - b.h * 0.9 || y > top + b.h * 1.6) continue;   // không bay quá xa khỏi thanh
      g.globalAlpha = Math.min(1, k * 1.4);
      g.fillStyle = ash ? '#6b6560' : k > 0.6 ? o.white : k > 0.3 ? col[0] : col[1];
      g.fillRect(Math.round(x), Math.round(y), p, p);
    }
    g.globalAlpha = 1;
  }

  if (o.label) o.drawLabel(g, o.label, b.x + b.w / 2, b.y + b.h / 2, 9.5 * s, o.white, 'center', Math.max(20, b.w - 4));
  return b;
}
