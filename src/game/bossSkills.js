// Hitbox + chiêu thức riêng cho các boss. Không phụ thuộc engine, không đụng tới thanh máu.
// Toạ độ là toạ độ thế giới (pixel). boss = {x, y, hp, maxHp}; player = {x, y, r}

// ox, oy: lệch tâm so với tâm sprite; rx, ry: bán trục elip (đơn vị pixel sprite, nhân với scale)
export const BOSS_CONFIG = {
  mocVuong:  { scale: 3, hit: { ox: 0, oy: 4, rx: 11, ry: 9 },  cooldown: 3.2, damage: 14 },
  huyetGiap: { scale: 3, hit: { ox: 0, oy: 3, rx: 9,  ry: 11 }, cooldown: 2.8, damage: 18 },
  nhatThuc:  { scale: 3, hit: { ox: 0, oy: 1, rx: 7,  ry: 12 }, cooldown: 3.0, damage: 12 },
  hacVuong:  { scale: 4, hit: { ox: 0, oy: 3, rx: 11, ry: 11 }, cooldown: 3.4, damage: 16 },
  bangHau:   { scale: 3, hit: { ox: 0, oy: 2, rx: 9,  ry: 11 }, cooldown: 3.3, damage: 15 },
  viemMa:    { scale: 4, hit: { ox: 0, oy: 2, rx: 10, ry: 11 }, cooldown: 3.5, damage: 17 },
  docHau:    { scale: 3, hit: { ox: 0, oy: 2, rx: 11, ry: 9 },  cooldown: 3.6, damage: 14 },
  loiVuong:  { scale: 3, hit: { ox: 0, oy: 2, rx: 9,  ry: 11 }, cooldown: 3.3, damage: 16 },
};

// hình tròn (x, y, r) có chạm thân boss không: dùng cho đạn của người chơi và va chạm thân
export function hitsBoss(key, boss, x, y, r = 0) {
  const { scale: s, hit: h } = BOSS_CONFIG[key];
  const dx = (x - boss.x - h.ox * s) / (h.rx * s + r);
  const dy = (y - boss.y - h.oy * s) / (h.ry * s + r);
  return dx * dx + dy * dy <= 1;
}

// ---------- vẽ kiểu pixel ----------
const P = 3;
const snap = (v) => Math.round(v / P) * P;
function dot(g, x, y, s, c, a = 1) { g.globalAlpha = Math.max(0, Math.min(1, a)); g.fillStyle = c; g.fillRect(snap(x - s / 2), snap(y - s / 2), s, s); }
function disc(g, x, y, r, c, a = 1, flat = 1) {
  g.globalAlpha = Math.max(0, Math.min(1, a)); g.fillStyle = c;
  for (let j = -r * flat; j < r * flat; j += P) {
    const w = r * Math.sqrt(Math.max(0, 1 - ((j + P / 2) / (r * flat)) ** 2));
    g.fillRect(snap(x - w), snap(y + j), snap(w * 2), P);
  }
}
function ring(g, x, y, r, c, a = 1, flat = 1) {
  const n = Math.max(12, Math.round(r / 3));
  for (let i = 0; i < n; i++) { const d = i / n * Math.PI * 2; dot(g, x + Math.cos(d) * r, y + Math.sin(d) * r * flat, P, c, a); }
}
function lane(g, x, y, angle, from, to, width, c, a) {
  g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.fillStyle = c;
  g.translate(x, y); g.rotate(angle); g.fillRect(from, -width / 2, to - from, width); g.restore();
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const f = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * f, py - ay - dy * f);
}
const near = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) <= r + p.r;

// Mỗi "hazard": cảnh báo trong `warn` giây rồi gây sát thương trong `life` giây.
// test(p) = có trúng không; warnDraw / groundDraw / draw(g, k) với k chạy 0 -> 1
const hazard = (warn, life, o) => ({ t: -warn, warn, life, hit: false, tickTimer: 0, started: false, ...o });

// ---------- 1) MỘC VƯƠNG: Rễ Cổ Thụ + gọi Slime ----------
function mocVuong(boss, player, rage, add) {
  const aim = Math.atan2(player.y - boss.y, player.x - boss.x);
  const lines = rage ? 5 : 3;
  for (let l = 0; l < lines; l++) {
    const a = aim + (l - (lines - 1) / 2) * 0.45;
    for (let i = 0; i < 7; i++) {
      const x = boss.x + Math.cos(a) * (60 + i * 46), y = boss.y + Math.sin(a) * (60 + i * 46);
      add(hazard(0.8 + i * 0.08, 0.45, {
        test: (p) => near(p, x, y, 20),
        warnDraw(g, k) { // vết nứt đất
          disc(g, x, y, 22, '#6fae32', 0.25 + 0.35 * k, 0.55);
          ring(g, x, y, 22, '#b8f26a', 0.35 + 0.65 * k, 0.55);
          for (let j = -2; j <= 2; j++) dot(g, x + j * 7, y + (j % 2) * 4, P, '#b8f26a', k);
        },
        draw(g, k) { // rễ gai đâm lên rồi thụt xuống
          const h = Math.sin(Math.min(1, k * 1.2) * Math.PI * 0.85) * 46;
          for (const [ox, f] of [[-12, 0.65], [0, 1], [12, 0.8]])
            for (let y2 = 0; y2 < h * f; y2 += P) {
              const w = Math.max(P, snap(10 * (1 - y2 / (h * f))));
              g.globalAlpha = 1;
              g.fillStyle = '#1d1208'; g.fillRect(snap(x + ox - w / 2 - P), snap(y - y2), w + P * 2, P);
              g.fillStyle = y2 > h * f - 9 ? '#d4ff66' : '#8a5c34'; g.fillRect(snap(x + ox - w / 2), snap(y - y2), w, P);
            }
        },
      }));
    }
  }
  add(hazard(1.1, 0.1, {
    test: () => false,
    start(out) { const n = rage ? 5 : 3; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.summon.push({ type: 'slime', x: boss.x + Math.cos(a) * 80, y: boss.y + Math.sin(a) * 80 }); } },
  }));
  return { windup: 0.8, busy: 1.5 };
}

// ---------- 2) HUYẾT GIÁP: lao tới rồi Thập Tự Trảm ----------
function huyetGiap(boss, player, rage, add) {
  const cross = (at, delay, angles) => {
    for (const a of angles) {
      const c = Math.cos(a) * 180, s = Math.sin(a) * 180;
      add(hazard(delay, 0.22, {
        test: (p) => segDist(p.x, p.y, at.x - c, at.y - s, at.x + c, at.y + s) <= 18 + p.r,
        warnDraw(g, k) { if (k > 0 && at.ready) lane(g, at.x, at.y, a, -180, 180, 36, '#ff3b30', 0.12 + 0.3 * k); },
        draw(g, k) {
          lane(g, at.x, at.y, a, -180, 180, 36 * (1 - k), '#ff5a4a', 0.85);
          lane(g, at.x, at.y, a, -180, 180, 10 * (1 - k), '#ffffff', 1);
        },
      }));
    }
  };
  // một cú lao: ngắm lúc bắt đầu cảnh báo, không đổi hướng nữa nên né được
  const dash = (delay, last) => {
    const d = { x0: 0, y0: 0, x1: 0, y1: 0, ready: false }, at = { x: 0, y: 0, ready: false };
    add(hazard(delay, 0.26, {
      aimAt: delay - 0.55,
      aim(p) {
        const a = Math.atan2(p.y - boss.y, p.x - boss.x), len = Math.min(440, Math.hypot(p.x - boss.x, p.y - boss.y) + 90);
        Object.assign(d, { x0: boss.x, y0: boss.y, x1: boss.x + Math.cos(a) * len, y1: boss.y + Math.sin(a) * len, ready: true });
        Object.assign(at, { x: d.x1, y: d.y1, ready: true });
      },
      move(k) { boss.x = d.x0 + (d.x1 - d.x0) * k; boss.y = d.y0 + (d.y1 - d.y0) * k; },
      test: (p) => hitsBoss('huyetGiap', boss, p.x, p.y, p.r),
      warnDraw(g) {
        if (!d.ready) return;
        const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0), a = Math.atan2(d.y1 - d.y0, d.x1 - d.x0);
        lane(g, d.x0, d.y0, a, 0, len, 46, '#ff3b30', 0.22);
        for (let i = 40; i < len; i += 40) lane(g, d.x0, d.y0, a, i, i + 10, 30, '#ff9a8c', 0.6);
      },
      draw(g, k) { for (let i = 1; i <= 4; i++) { const f = Math.max(0, k - i * 0.12); disc(g, d.x0 + (d.x1 - d.x0) * f, d.y0 + (d.y1 - d.y0) * f, 24 - i * 4, '#ff3b30', 0.35 / i); } },
    }));
    cross(at, delay + 0.26 + 0.4, [Math.PI / 4, -Math.PI / 4]);
    if (last && rage) cross(at, delay + 0.26 + 0.9, [0, Math.PI / 2]);
  };
  const n = rage ? 3 : 1;
  for (let i = 0; i < n; i++) dash(0.7 + i * 1.15, i === n - 1);
  return { windup: 0.7, busy: 1.9 + (n - 1) * 1.15 + (rage ? 0.5 : 0) };
}

// ---------- 3) NHẬT THỰC: cầu nhật thực 10 hướng ----------
function nhatThuc(boss, player, rage, add) {
  const waves = rage ? 4 : 3, base = Math.atan2(player.y - boss.y, player.x - boss.x) + Math.PI / 10;
  const ox = boss.x, oy = boss.y;
  for (let w = 0; w < waves; w++) for (let i = 0; i < 10; i++) {
    const a0 = base + i * Math.PI / 5 + w * Math.PI / 10, curve = rage ? (w % 2 ? 0.35 : -0.35) : 0;
    const pos = (t) => [ox + Math.cos(a0 + curve * t) * 190 * t, oy + Math.sin(a0 + curve * t) * 190 * t];
    add(hazard(0.75 + w * 0.5, 2.6, {
      once: true, // trúng thì viên cầu biến mất
      test(p) { const [x, y] = pos(this.t); return near(p, x, y, 9); },
      warnDraw(g, k) { if (w === 0) lane(g, ox, oy, a0, 30, 30 + 150 * k, 4, '#ffd034', 0.35 + 0.4 * k); },
      draw(g, k) {
        const t = k * this.life;
        for (let j = 3; j >= 1; j--) { const [x, y] = pos(Math.max(0, t - j * 0.04)); disc(g, x, y, 9 - j * 2, '#ff7a1a', 0.5 / j); }
        const [x, y] = pos(t);
        disc(g, x, y, 12, '#ffd034'); disc(g, x, y, 8, '#1b0d12'); dot(g, x - 3, y - 3, P, '#fff3a8');
      },
    }));
  }
  return { windup: 0.75, busy: 0.75 + waves * 0.5 };
}

// ---------- 4) HẮC VƯƠNG: mưa cầu tối ----------
function hacVuong(boss, player, rage, add) {
  const n = rage ? 22 : 13;
  const drop = (delay, r, follow, i) => {
    const at = { x: 0, y: 0, ready: false };
    add(hazard(delay + 0.9, 0.3, {
      aimAt: delay,
      aim(p) { // cứ 3 quả thì 1 quả nhắm thẳng người chơi
        const a = i * 2.4, d = follow ? 0 : 60 + (i * 53) % 170;
        Object.assign(at, { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.75, ready: true });
      },
      test: (p) => near(p, at.x, at.y, r),
      warnDraw(g) {
        if (!at.ready) return;
        const k = Math.max(0, Math.min(1, (this.t + 0.9) / 0.9));
        disc(g, at.x, at.y, r * k, '#8430cc', 0.35);
        ring(g, at.x, at.y, r, '#d9a8ff', 0.5 + 0.5 * k);
        const y = at.y - (1 - k * k) * 360; // quả cầu đang rơi
        for (let j = 1; j <= 4; j++) disc(g, at.x, y - j * 12, r * 0.4 - j * 2, '#8a4fbd', 0.4 / j);
        disc(g, at.x, y, r * 0.45, '#2c0f4a'); disc(g, at.x, y, r * 0.3, '#b45cff'); dot(g, at.x - 4, y - 4, P * 2, '#f1d8ff');
      },
      draw(g, k) {
        disc(g, at.x, at.y, r * (1 - k * 0.3), '#b45cff', 0.6 * (1 - k));
        ring(g, at.x, at.y, r * (0.6 + k), '#f1d8ff', 1 - k);
        for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; dot(g, at.x + Math.cos(a) * r * k * 1.4, at.y + Math.sin(a) * r * k * 1.4, P * 2, '#d9a8ff', 1 - k); }
      },
    }));
  };
  for (let i = 0; i < n; i++) drop(i * 0.13, 30, i % 3 === 0, i);
  if (rage) drop(n * 0.13 + 0.4, 80, true, n); // quả đại hắc cầu kết thúc
  return { windup: 0.9, busy: 1.4 };
}

// ---------- 5) BĂNG HẬU: bắn vòng 12 gai băng, trúng thì chậm 2s ----------
function bangHau(boss, player, rage, add) {
  const base = Math.atan2(player.y - boss.y, player.x - boss.x);
  const ox = boss.x, oy = boss.y;
  const speed = rage ? 255 : 225;
  const volleys = rage ? 2 : 1;
  for (let v = 0; v < volleys; v++) {
    const delay = 0.8 + v * 0.55;
    for (let i = 0; i < 12; i++) {
      const a = base + (i * Math.PI * 2) / 12 + (v * Math.PI) / 12;
      const pos = (t) => [ox + Math.cos(a) * (24 + speed * t), oy + Math.sin(a) * (24 + speed * t)];
      add(hazard(delay, 2.2, {
        once: true,
        slow: { duration: 2.0, factor: 0.52 },
        test(p) { const [x, y] = pos(this.t); return near(p, x, y, 10); },
        warnDraw(g, k) {
          if (v === 0 && i === 0) ring(g, ox, oy, 36 * k + 18, '#7dd3fc', 0.45 + 0.35 * k);
          if (v === 0 || k > 0.35) {
            lane(g, ox, oy, a, 24, 24 + 170 * k, 5, '#7dd3fc', 0.25 + 0.45 * k);
            dot(g, ox + Math.cos(a) * (24 + 170 * k), oy + Math.sin(a) * (24 + 170 * k), P * 2, '#e0f2fe', k);
          }
        },
        draw(g, k) {
          const t = k * this.life;
          const [x, y] = pos(t);
          for (let j = 2; j >= 1; j--) {
            const [tx, ty] = pos(Math.max(0, t - j * 0.045));
            dot(g, tx, ty, P * (3 - j), '#7dd3fc', 0.45 / j);
          }
          lane(g, x, y, a, -14, 14, 9, '#0c4a6e', 0.95);
          lane(g, x, y, a, -11, 16, 6, '#38bdf8', 1);
          lane(g, x, y, a, -4, 18, 3, '#e0f2fe', 1);
        },
      }));
    }
  }
  return { windup: 0.8, busy: 1.05 + (volleys - 1) * 0.55 };
}

// ---------- 6) VIÊM MA: đập đất tạo sóng tròn, để lại vệt lửa 3s ----------
function viemMa(boss, player, rage, add) {
  const ox = boss.x, oy = boss.y;
  const aim = Math.atan2(player.y - oy, player.x - ox);
  const maxR = rage ? 225 : 190;
  // Sóng tròn đập đất
  add(hazard(0.8, 0.48, {
    test(p) {
      const k = Math.min(1, this.t / this.life);
      const waveR = 28 + (maxR - 28) * k;
      const d = Math.hypot(p.x - ox, p.y - oy);
      return d >= waveR - 26 - p.r && d <= waveR + 20 + p.r;
    },
    warnDraw(g, k) {
      disc(g, ox, oy, maxR * k, '#ff5a1f', 0.14 + 0.18 * k);
      ring(g, ox, oy, maxR, '#ffb732', 0.4 + 0.55 * k);
      ring(g, ox, oy, Math.max(24, maxR * k), '#ff7a1a', 0.75);
      for (let i = 0; i < 8; i++) {
        const a = aim + (i * Math.PI) / 4;
        lane(g, ox, oy, a, 24, maxR * k, 4, '#ffd034', 0.35 + 0.4 * k);
      }
    },
    draw(g, k) {
      const waveR = 28 + (maxR - 28) * k;
      const a = 1 - k * 0.45;
      ring(g, ox, oy, waveR, '#ff5a1f', a);
      ring(g, ox, oy, Math.max(12, waveR - 7), '#ffb732', a);
      ring(g, ox, oy, Math.max(8, waveR - 13), '#fff7ed', a * 0.9);
    },
  }));
  // Để lại vệt lửa cháy trên mặt đất trong 3.0s
  const patchCount = rage ? 10 : 8;
  for (let i = 0; i < patchCount; i++) {
    const a = aim + (i % 2 === 0 ? (i * 0.65) : -(i * 0.65));
    const dist = 58 + (i % 4) * 42;
    const fx = ox + Math.cos(a) * dist;
    const fy = oy + Math.sin(a) * dist;
    const delay = 0.8 + Math.min(0.28, (dist / maxR) * 0.32);
    add(hazard(delay, 3.0, {
      damageScale: 0.55,
      tickInterval: 0.5,
      test: (p) => near(p, fx, fy, 24),
      warnDraw(g, k) {
        ring(g, fx, fy, 24, '#ff7a1a', 0.25 + 0.45 * k, 0.72);
      },
      groundDraw(g, k) {
        const fade = k > 0.8 ? (1 - k) / 0.2 : 1;
        const flick = Math.sin(k * 45 + i * 2) * 3;
        disc(g, fx, fy, 26, '#5c1408', 0.55 * fade, 0.68);
        disc(g, fx, fy, 19 + flick * 0.4, '#ff5a1f', 0.72 * fade, 0.68);
        disc(g, fx, fy, 11, '#ffb732', 0.85 * fade, 0.68);
        dot(g, fx - 5, fy - 6 + flick, P * 2, '#fff0a8', 0.9 * fade);
        dot(g, fx + 6, fy - 4 - flick, P, '#ff7a1a', 0.85 * fade);
      },
    }));
  }
  return { windup: 0.8, busy: 1.35 };
}

// ---------- 7) ĐỘC HẬU: phun 3 vũng độc, giăng tơ làm chậm, gọi 4 nhện con ----------
function docHau(boss, player, rage, add) {
  const ox = boss.x, oy = boss.y;
  // 3 vũng độc phun quanh vị trí người chơi (có báo trước)
  const puddles = [
    { offA: 0, dist: 0, ready: false, x: 0, y: 0 },
    { offA: 0.58, dist: 96, ready: false, x: 0, y: 0 },
    { offA: -0.58, dist: 96, ready: false, x: 0, y: 0 },
  ];
  for (let i = 0; i < puddles.length; i++) {
    const pd = puddles[i];
    add(hazard(0.8, 3.2, {
      damageScale: 0.55,
      tickInterval: 0.55,
      aimAt: 0.72,
      aim(p) {
        const baseA = Math.atan2(p.y - oy, p.x - ox);
        const targetDist = Math.min(340, Math.hypot(p.x - ox, p.y - oy));
        const a = baseA + pd.offA;
        pd.x = ox + Math.cos(a) * Math.max(70, targetDist + (i === 0 ? 0 : 12));
        pd.y = oy + Math.sin(a) * Math.max(70, targetDist + (i === 0 ? 0 : 12));
        pd.ready = true;
      },
      test: (p) => pd.ready && near(p, pd.x, pd.y, 44),
      warnDraw(g, k) {
        if (!pd.ready) return;
        disc(g, pd.x, pd.y, 44 * k, '#22c55e', 0.16 + 0.2 * k, 0.75);
        ring(g, pd.x, pd.y, 44, '#a3e635', 0.45 + 0.55 * k, 0.75);
        const arcX = ox + (pd.x - ox) * k;
        const arcY = oy + (pd.y - oy) * k - Math.sin(k * Math.PI) * 52;
        disc(g, arcX, arcY, 8, '#84cc16', 0.9);
      },
      groundDraw(g, k) {
        const fade = k > 0.82 ? (1 - k) / 0.18 : 1;
        disc(g, pd.x, pd.y, 44, '#14532d', 0.62 * fade, 0.72);
        disc(g, pd.x, pd.y, 35, '#22c55e', 0.58 * fade, 0.72);
        disc(g, pd.x - 8, pd.y + 2, 12, '#a3e635', 0.72 * fade, 0.72);
        const b = Math.sin(k * 28 + i * 3) * 5;
        dot(g, pd.x + 12, pd.y - 4 + b * 0.4, P * 2, '#d9f99d', 0.9 * fade);
        dot(g, pd.x - 14, pd.y - 6 - b * 0.4, P * 2, '#84cc16', 0.85 * fade);
      },
    }));
  }

  // Giăng tơ nhện làm chậm người chơi
  const webAngles = rage ? [-0.45, 0, 0.45] : [-0.35, 0.35];
  for (let i = 0; i < webAngles.length; i++) {
    const wb = { x: 0, y: 0, ready: false };
    add(hazard(0.8, 4.6, {
      damageScale: 0,
      tickInterval: 0.2,
      slow: { duration: 0.7, factor: 0.5 },
      aimAt: 0.72,
      aim(p) {
        const a = Math.atan2(p.y - oy, p.x - ox) + webAngles[i];
        const d = Math.max(85, Math.min(280, Math.hypot(p.x - ox, p.y - oy) * 0.85));
        wb.x = ox + Math.cos(a) * d;
        wb.y = oy + Math.sin(a) * d;
        wb.ready = true;
      },
      test: (p) => wb.ready && near(p, wb.x, wb.y, 60),
      warnDraw(g, k) {
        if (!wb.ready) return;
        ring(g, wb.x, wb.y, 60, '#cbd5e1', 0.25 + 0.45 * k, 0.78);
      },
      groundDraw(g, k) {
        const fade = k > 0.85 ? (1 - k) / 0.15 : 1;
        for (let s = 0; s < 8; s++) {
          const sa = (s * Math.PI) / 4;
          lane(g, wb.x, wb.y, sa, 0, 58, 2, '#cbd5e1', 0.55 * fade);
        }
        ring(g, wb.x, wb.y, 22, '#e2e8f0', 0.6 * fade, 0.85);
        ring(g, wb.x, wb.y, 40, '#e2e8f0', 0.55 * fade, 0.85);
        ring(g, wb.x, wb.y, 56, '#94a3b8', 0.45 * fade, 0.85);
      },
    }));
  }

  // Gọi 4 nhện con
  add(hazard(0.85, 0.1, {
    test: () => false,
    warnDraw(g, k) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        ring(g, ox + Math.cos(a) * 84, oy + Math.sin(a) * 84, 16 * k + 6, '#c084fc', 0.45 + 0.45 * k);
      }
    },
    start(out) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        out.summon.push({ type: 'spider', x: boss.x + Math.cos(a) * 84, y: boss.y + Math.sin(a) * 84 });
      }
    },
  }));
  return { windup: 0.8, busy: 1.4 };
}

// ---------- 8) LÔI VƯƠNG: đánh sét 3 điểm đánh dấu rồi lao thẳng về người chơi ----------
function loiVuong(boss, _player, rage, add) {
  // Đánh sét vào 3 điểm đánh dấu (có báo trước)
  const strikeOffsets = [
    { d: 0, aOff: 0, delay: 0.8 },
    { d: 96, aOff: 0.9, delay: 1.0 },
    { d: 96, aOff: -0.9, delay: 1.2 },
  ];
  for (const spec of strikeOffsets) {
    const at = { x: 0, y: 0, ready: false };
    add(hazard(spec.delay, 0.28, {
      damageScale: 0.88,
      aimAt: 0.72,
      aim(p) {
        const dir = Math.atan2(p.y - boss.y, p.x - boss.x);
        const ax = spec.d === 0 ? 0 : Math.cos(dir + spec.aOff) * spec.d;
        const ay = spec.d === 0 ? 0 : Math.sin(dir + spec.aOff) * spec.d;
        at.x = p.x + ax;
        at.y = p.y + ay;
        at.ready = true;
      },
      test: (p) => at.ready && near(p, at.x, at.y, 44),
      warnDraw(g) {
        if (!at.ready) return;
        const k = Math.max(0, Math.min(1, (this.t + 0.8) / 0.8));
        disc(g, at.x, at.y, 44 * k, '#0284c7', 0.25);
        ring(g, at.x, at.y, 44, '#38bdf8', 0.5 + 0.5 * k);
        ring(g, at.x, at.y, Math.max(8, 44 * (1 - k * 0.7)), '#fde047', 0.7 + 0.3 * k);
        dot(g, at.x, at.y, P * 2, '#fef08a', k);
      },
      draw(g, k) {
        const fade = 1 - k;
        disc(g, at.x, at.y, 46, '#38bdf8', 0.45 * fade);
        disc(g, at.x, at.y, 26, '#fde047', 0.7 * fade);
        for (let seg = 0; seg < 6; seg++) {
          const y0 = at.y - 260 + seg * 44;
          const xOff = (seg % 2 === 0 ? -1 : 1) * 14 * (1 - seg / 7);
          lane(g, at.x + xOff, y0, Math.PI / 2, 0, 48, 8 * fade + 3, '#38bdf8', 0.95);
          lane(g, at.x + xOff, y0, Math.PI / 2, 0, 48, 4 * fade + 1, '#ffffff', 1);
        }
      },
    }));
  }

  // Sau 3 tia sét, cảnh báo 0.8s rồi lao thẳng về phía người chơi
  const dashCount = rage ? 2 : 1;
  for (let i = 0; i < dashCount; i++) {
    const delay = 2.15 + i * 1.15;
    const d = { x0: 0, y0: 0, x1: 0, y1: 0, ready: false };
    add(hazard(delay, 0.28, {
      aimAt: 0.8,
      aimWindup: 0.8,
      aim(p) {
        const a = Math.atan2(p.y - boss.y, p.x - boss.x);
        const len = Math.min(480, Math.hypot(p.x - boss.x, p.y - boss.y) + 110);
        Object.assign(d, {
          x0: boss.x,
          y0: boss.y,
          x1: boss.x + Math.cos(a) * len,
          y1: boss.y + Math.sin(a) * len,
          ready: true,
        });
      },
      move(k) {
        if (!d.ready) return;
        boss.x = d.x0 + (d.x1 - d.x0) * k;
        boss.y = d.y0 + (d.y1 - d.y0) * k;
      },
      test: (p) => hitsBoss('loiVuong', boss, p.x, p.y, p.r),
      warnDraw(g) {
        if (!d.ready) return;
        const k = Math.max(0, Math.min(1, (this.t + 0.8) / 0.8));
        const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
        const a = Math.atan2(d.y1 - d.y0, d.x1 - d.x0);
        lane(g, d.x0, d.y0, a, 0, len, 48, '#0284c7', 0.2 + 0.2 * k);
        for (let dist = 36; dist < len; dist += 38) {
          lane(g, d.x0, d.y0, a, dist, dist + 14, 32, '#fde047', 0.45 + 0.4 * k);
        }
      },
      draw(g, k) {
        if (!d.ready) return;
        const a = Math.atan2(d.y1 - d.y0, d.x1 - d.x0);
        const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
        lane(g, d.x0, d.y0, a, 0, len * k, 22 * (1 - k * 0.5), '#38bdf8', 0.55);
        for (let j = 1; j <= 4; j++) {
          const f = Math.max(0, k - j * 0.11);
          disc(g, d.x0 + (d.x1 - d.x0) * f, d.y0 + (d.y1 - d.y0) * f, 22 - j * 3, '#fde047', 0.4 / j);
        }
      },
    }));
  }

  return { windup: 0.8, busy: 2.55 + (dashCount - 1) * 1.15 };
}

const SKILLS = { mocVuong, huyetGiap, nhatThuc, hacVuong, bangHau, viemMa, docHau, loiVuong };

export function createBossSkill(key) {
  const cfg = BOSS_CONFIG[key];
  let list = [], cooldown = 1.5, busy = 0, windup = 0;
  return {
    // Trả về { damage, slow, slowFactor, summon: [{type, x, y}], attack: 0|1, busy: bool, rage: bool }
    update(dt, boss, player) {
      const out = { damage: 0, slow: 0, slowFactor: 1, summon: [], attack: 0, busy: false, rage: boss.hp / boss.maxHp < 0.4 };
      busy -= dt; windup -= dt;
      if (busy <= 0) cooldown -= dt;
      if (cooldown <= 0) {
        const r = SKILLS[key](boss, player, out.rage, (h) => list.push(h));
        busy = r.busy; windup = r.windup;
        cooldown = cfg.cooldown * (out.rage ? 0.75 : 1);
      }
      for (const h of list) {
        h.t += dt;
        if (h.aim && !h.aimed && h.t + h.warn >= h.aimAt) {
          h.aim(player);
          h.aimed = true;
          if (h.aimWindup) windup = Math.max(windup, h.aimWindup);
        }
        if (h.t < 0) continue;
        if (!h.started) { h.started = true; if (h.start) h.start(out); }
        if (h.move) h.move(Math.min(1, h.t / h.life));
        if (h.hit && h.tickInterval) {
          h.tickTimer -= dt;
          if (h.tickTimer <= 0) h.hit = false;
        }
        if (!h.hit && h.test(player)) {
          h.hit = true;
          if (h.tickInterval) h.tickTimer = h.tickInterval;
          const dmg = h.damage !== undefined ? h.damage : Math.round(cfg.damage * (h.damageScale ?? 1));
          if (dmg > 0) out.damage += dmg;
          if (h.slow) {
            out.slow = Math.max(out.slow, h.slow.duration);
            out.slowFactor = Math.min(out.slowFactor, h.slow.factor ?? 0.52);
          }
          if (h.once) h.t = h.life;
        }
      }
      list = list.filter((h) => h.t < h.life);
      out.attack = windup > 0 ? 1 : 0;
      out.busy = busy > 0;
      return out;
    },
    // gọi TRƯỚC khi vẽ nhân vật (vùng cảnh báo & mặt đất) và SAU khi vẽ (đòn đánh)
    drawGround(g, camX = 0, camY = 0) {
      g.save(); g.translate(-camX, -camY);
      for (const h of list) {
        if (h.t < 0 && h.warnDraw) h.warnDraw(g, Math.max(0, 1 + h.t / h.warn));
        else if (h.t >= 0 && h.groundDraw) h.groundDraw(g, Math.min(1, h.t / h.life));
      }
      g.restore();
    },
    drawTop(g, camX = 0, camY = 0) {
      g.save(); g.translate(-camX, -camY);
      for (const h of list) if (h.t >= 0 && h.draw) h.draw(g, Math.min(1, h.t / h.life));
      g.restore();
    },
    reset() { list = []; cooldown = 1.5; busy = 0; windup = 0; },
  };
}
