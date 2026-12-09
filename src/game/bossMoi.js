// 4 boss mới của Pixel Swarm: sprite trong trận + thanh máu. Dùng chung với bossBar.
import { BOSS_THEMES, layer, compose, polar, orb } from './bossBar';

// ================= SPRITE =================
export const SW = 32, SH = 32;
// mỗi hàng là NỬA TRÁI (12 ô), tự lật sang phải
export const BOSS_SPRITES = {
  bangHau: {
    pal: { a: '#d8f6ff', b: '#7fcbea', c: '#3d7fb8', d: '#27507e', s: '#eef4ff', e: '#0aa8e0', w: '#ffffff' },
    ink: '#0a1426', legRow: 21, aura: '#9fe8ff',
    rows: [
      '............', '...........a', '......a....a', '......a...aw', '.......a..ab', '.......ab.bb',
      '.......abbbb', '......cccccc', '.....ccsssss', '.....cssssss', '.....csseess', '.....cssssss',
      '......cssssd', '....a..cssss', '...abbbccaaa', '..abbccbbbaw', '..bbc.cbbbba', '..ss..cbbbbb',
      '......cbbcbb', '.....cbbbcbb', '....cbbbbcbb', '...cbbbbccbb', '..cbabbbcbab', '..cacacacaca'],
    fx(fill, t, atk) { // mảnh băng bay quanh
      for (let i = 0; i < 4; i++) {
        const a = t * (1.4 + atk * 4) + i * Math.PI / 2;
        const x = Math.round(15.5 + Math.cos(a) * 14), y = Math.round(17 + Math.sin(a) * 6);
        fill(x, y - 2, 1, 5, '#7fcbea', 1); fill(x - 1, y - 1, 3, 3, '#d8f6ff', 1); fill(x, y - 1, 1, 2, '#ffffff', 1);
      }
    },
  },
  viemMa: {
    pal: { r: '#4a3236', R: '#7d5650', k: '#241418', o: '#ff7a1a', y: '#ffd23f' },
    ink: '#120608', legRow: 20, aura: '#ff7a1a',
    rows: [
      '............', '..y.........', '..oo........', '..oRo.......', '...Rr.......', '...rrr.RRRRR',
      '....rrRrrrrr', '.....Rrrrrro', '.....rrrrroo', '.....rkkrrrr', '.....rkyykrr', '..RRRrkkkrrr',
      '.RRrrrrrrrrr', 'RRrrrrkyoyoy', 'Rrrorrrkkkkk', 'rroork.RRrro', 'rrrork.rrroy', '.rrrk..rrroo',
      'RRRRr..rrrro', 'Rroorr.krrrr', 'rrrrrk.kkkkk', '.kkkk.rrrr..', '......RRrr..', '.....kkkkk..'],
    fx(fill, t, atk) { // tàn lửa bốc lên
      for (let i = 0; i < 9; i++) {
        const life = (t * (0.6 + atk) + i * 0.37) % 1;
        const x = Math.round(3 + (i * 11) % 26 + Math.sin(t * 4 + i)), y = Math.round(28 - life * 26);
        fill(x, y, 1, i % 3 ? 1 : 2, i % 2 ? '#ffd23f' : '#ff5a1a', 1 - life);
      }
    },
  },
  docHau: {
    pal: { p: '#6a235c', P: '#b44a96', q: '#3a1235', e: '#ff3d6e', g: '#b6ff4a', y: '#ffd35a', f: '#f3e9d0' },
    ink: '#14040f', legRow: 24, aura: '#b6ff4a',
    rows: [
      '............', '............', '............', '.......PPPPP', '.....PPppppp', '....Pppppppg',
      '...Pppppppgg', '...ppppppppg', '...qpppppppp', '....qqpppppp', '......qqqqqg', '.........y.y',
      '........yyyy', '.......Ppppp', '......Ppeepp', '......ppeepe', '......pppppp', '......qpeppp',
      '.......qpppp', '.......fqqqq', '.......ff...', '........f...', '............', '............'],
    // 8 chân vẽ riêng để bước được
    legs(line, t, atk) {
      const base = [[[11, 18], [6, 12], [1, 20]], [[11, 20], [4, 16], [0, 25]],
                    [[11, 21], [5, 21], [2, 29]], [[12, 22], [9, 24], [7, 30]]];
      base.forEach((leg, i) => {
        for (const side of [0, 1]) {
          const lift = Math.round(Math.max(0, Math.sin(t * 7 + i * Math.PI + side * Math.PI)) * 2 + (i === 0 ? atk * 3 : 0));
          const m = ([x, y]) => [side ? 31 - x : x, y];
          const [a, k, f] = leg, knee = m([k[0], k[1] - lift]), foot = m([f[0], f[1] - lift]);
          line(m(a), knee, '#8d3377'); line(knee, foot, '#6a235c');
          line(foot, foot, '#b6ff4a');
        }
      });
    },
    fx(fill, t, atk) { // giọt độc nhỏ xuống
      for (const [x, d] of [[11, 0], [20, 0.5]]) {
        const life = (t * (0.9 + atk) + d) % 1;
        fill(x, Math.round(27 + life * 4), 1, 2, '#b6ff4a', 1 - life * 0.6);
      }
    },
  },
  loiVuong: {
    pal: { m: '#5d73a8', M: '#b9c8e8', n: '#354066', v: '#7ff6ff', y: '#ffe14a', k: '#101830' },
    ink: '#080c1a', legRow: 20, aura: '#7fd8ff',
    rows: [
      '...y........', '...M........', '...n........', '...n...MMMMM', '...nn.Mmmmmy', '....nMmmmmyy',
      '......mmmmmm', '......kkkkkk', '......kvvvvv', '......kkkkkk', '.......mnmnm', '..MMMM.nnnnn',
      '.MmmmmMMMMMM', '.Mmymmmmmmmy', '.Mmmmnmmmmyy', '.nnnnnmmmyyy', '..mm..mmmmyy', '..MM..mmmmym',
      '.Mmmm.nmmmmm', '.Mmmm..nnnnn', '.nnnn..MMm..', '.......mmm..', '......Mmmm..', '......nnnn..'],
    fx(fill, t, atk) { // tia điện giữa hai ăng-ten
      const seed = Math.floor(t * 14);
      if (seed % 3 && !atk) return;
      let y = 5;
      for (let x = 8; x <= 23; x++) {
        y = Math.max(1, Math.min(7, y + (((seed * 31 + x * 17) % 3) - 1)));
        fill(x, y, 1, 1, x % 2 ? '#ffffff' : '#7ff6ff', 0.9);
      }
    },
  },
};

// thân + viền, trả về mảng màu SW*SH. step = 0 | 1 (nhịp thở) hoặc opts dịch thân/chân theo legRow
export function buildSprite(def, step, opts = null) {
  const px = new Array(SW * SH).fill(null);
  const torsoX = opts ? (opts.torsoX || 0) : 0;
  const torsoY = opts ? (opts.torsoY || 0) : (step ? 1 : 0);
  const liftLeft = opts ? (opts.liftLeft || 0) : 0;
  const liftRight = opts ? (opts.liftRight || 0) : 0;
  def.rows.forEach((half, r) => {
    const row = half + [...half].reverse().join('');
    const isTorso = r < def.legRow;
    [...row].forEach((ch, c) => {
      if (!def.pal[ch]) return;
      const dx = isTorso ? torsoX : 0;
      const dy = isTorso ? torsoY : (c < 12 ? -liftLeft : -liftRight);
      const x = c + 4 + dx;
      const y = r + 5 + dy;
      if (x >= 0 && x < SW && y >= 0 && y < SH) px[y * SW + x] = def.pal[ch];
    });
  });
  const src = px.slice(), on = (x, y) => x >= 0 && y >= 0 && x < SW && y < SH && src[y * SW + x];
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++)
    if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) px[y * SW + x] = def.ink;
  return px;
}

export function resolveBossPose(anim, phase, facing, t, atk) {
  const dir = facing < 0 ? -1 : 1;
  const mode = anim || 'idle';
  if (mode === 'walk') {
    const f = Math.floor((phase !== undefined ? phase : t * 4) % 4 + 4) % 4;
    if (f === 1) return { pose: 'walk_1', torsoX: 0, torsoY: -1, liftLeft: 1, liftRight: 0, legScale: 1.6, dir, slashAlpha: 0, dustFrame: -1 };
    if (f === 2) return { pose: 'walk_2', torsoX: 0, torsoY: 1, liftLeft: 0, liftRight: 0, legScale: 1.6, dir, slashAlpha: 0, dustFrame: -1 };
    if (f === 3) return { pose: 'walk_3', torsoX: 0, torsoY: -1, liftLeft: 0, liftRight: 1, legScale: 1.6, dir, slashAlpha: 0, dustFrame: -1 };
    return { pose: 'idle_0', torsoX: 0, torsoY: 0, liftLeft: 0, liftRight: 0, legScale: 1.6, dir, slashAlpha: 0, dustFrame: -1 };
  }
  if (mode === 'run') {
    const f = Math.floor((phase !== undefined ? phase : t * 8) % 4 + 4) % 4;
    if (f === 1) return { pose: `run_${dir}_1`, torsoX: dir * 2, torsoY: -1, liftLeft: 1, liftRight: 0, legScale: 3.2, dir, slashAlpha: 0, dustFrame: f };
    if (f === 2) return { pose: `run_${dir}_2`, torsoX: dir * 1, torsoY: 1, liftLeft: 0, liftRight: 0, legScale: 3.2, dir, slashAlpha: 0, dustFrame: f };
    if (f === 3) return { pose: `run_${dir}_3`, torsoX: dir * 2, torsoY: -1, liftLeft: 0, liftRight: 1, legScale: 3.2, dir, slashAlpha: 0, dustFrame: f };
    return { pose: `run_${dir}_0`, torsoX: dir * 1, torsoY: 0, liftLeft: 0, liftRight: 0, legScale: 3.2, dir, slashAlpha: 0, dustFrame: f };
  }
  if (mode === 'melee') {
    const p = Math.max(0, Math.min(1, phase !== undefined ? phase : (t % 1)));
    if (p < 0.15) return { pose: `melee_${dir}_back1`, torsoX: -dir, torsoY: 0, liftLeft: 0, liftRight: 0, legScale: 1, dir, slashAlpha: 0, slashK: 0, dustFrame: -1 };
    if (p < 0.45) return { pose: `melee_${dir}_back2`, torsoX: -dir * 2, torsoY: 1, liftLeft: 0, liftRight: 0, legScale: 1, dir, slashAlpha: 0, slashK: 0, dustFrame: -1 };
    if (p < 0.78) {
      const k = (p - 0.45) / 0.33;
      return { pose: `melee_${dir}_lunge`, torsoX: dir * 3, torsoY: 0, liftLeft: 0, liftRight: 0, legScale: 1, dir, slashAlpha: 0.95, slashK: k, dustFrame: -1 };
    }
    if (p < 0.9) return { pose: `melee_${dir}_rec1`, torsoX: dir, torsoY: 0, liftLeft: 0, liftRight: 0, legScale: 1, dir, slashAlpha: 0.45, slashK: 1, dustFrame: -1 };
    return { pose: 'idle_0', torsoX: 0, torsoY: 0, liftLeft: 0, liftRight: 0, legScale: 1, dir, slashAlpha: 0.15, slashK: 1, dustFrame: -1 };
  }
  const step = Math.floor(t * (atk ? 8 : 2.5)) % 2;
  return { pose: step ? 'idle_1' : 'idle_0', torsoX: 0, torsoY: step ? 1 : 0, liftLeft: 0, liftRight: 0, legScale: 1, dir, slashAlpha: 0, slashK: 0, dustFrame: -1 };
}

function drawRunDust(fill, dir, dustFrame) {
  const trail = -dir;
  const bx = 15 + trail * (4 + (dustFrame % 2) * 3);
  const bx2 = 15 + trail * (8 + ((dustFrame + 1) % 2) * 2);
  fill(bx, 29, 2, 2, '#d6ccb4', 0.55);
  fill(bx + trail, 28, 1, 1, '#f3ebd8', 0.45);
  fill(bx2, 28 - (dustFrame % 2), 2, 1, '#9c927d', 0.42);
}

function drawMeleeSlash(fill, def, angle, slashAlpha, slashK) {
  const span = 1.65;
  const centerR = 12;
  const steps = 16;
  const startA = angle - span * 0.5;
  const endA = angle - span * 0.5 + span * Math.max(0.25, Math.min(1, slashK * 1.15));
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = startA + (endA - startA) * u;
    const ox = Math.round(15.5 + Math.cos(a) * centerR);
    const oy = Math.round(16 + Math.sin(a) * centerR);
    const ix = Math.round(15.5 + Math.cos(a) * (centerR - 1.5));
    const iy = Math.round(16 + Math.sin(a) * (centerR - 1.5));
    if (ox >= 0 && ox < SW && oy >= 0 && oy < SH) fill(ox, oy, 2, 2, def.aura, slashAlpha);
    if (ix >= 0 && ix < SW && iy >= 0 && iy < SH) fill(ix, iy, 1, 1, '#ffffff', slashAlpha * 0.9);
  }
}

// s = { t: giây, attack: 0..1, hit: true/false, anim?, phase?, facing?, aimAngle? }
export function paintSprite(fill, def, s, drawBody, anim, phase) {
  const opts = s || { t: 0 };
  const t = opts.t || 0;
  const atk = opts.attack || 0;
  const resolvedAnim = anim !== undefined ? anim : opts.anim;
  const resolvedPhase = phase !== undefined ? phase : opts.phase;
  const pose = resolveBossPose(resolvedAnim, resolvedPhase, opts.facing ?? 1, t, atk);

  // bóng dưới chân
  fill(8, 29, 16, 2, '#000000', 0.35);
  if (pose.dustFrame >= 0) {
    drawRunDust(fill, pose.dir, pose.dustFrame);
  }
  if (atk) { // vòng báo hiệu sắp đánh (chiêu đặc biệt)
    const r = 12 + ((t * 14) % 4);
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI * 2;
      fill(Math.round(15.5 + Math.cos(a) * r), Math.round(27 + Math.sin(a) * r * 0.32), 1, 1, def.aura, atk);
    }
  }
  if (def.legs) {
    const line = (a, b, c) => {
      const n = Math.max(1, Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])));
      for (let i = 0; i <= n; i++) {
        const x = Math.round(a[0] + (b[0] - a[0]) * i / n), y = Math.round(a[1] + (b[1] - a[1]) * i / n);
        fill(x, y + 1, 1, 1, def.ink, 1); fill(x, y, 1, 1, c, 1);
      }
    };
    const legAtk = resolvedAnim === 'melee' && pose.slashAlpha > 0.5 ? Math.max(atk, 0.85) : atk;
    def.legs(line, t * pose.legScale, legAtk);
  }
  if (resolvedAnim || resolvedPhase !== undefined) {
    drawBody(pose.pose, !!opts.hit);
  } else {
    const legacyStep = pose.pose === 'idle_1' ? 1 : 0;
    drawBody(legacyStep, !!opts.hit);
  }
  if (pose.slashAlpha > 0) {
    const slashAngle = opts.aimAngle !== undefined ? opts.aimAngle : (pose.dir < 0 ? Math.PI : 0);
    drawMeleeSlash(fill, def, slashAngle, pose.slashAlpha, pose.slashK || 1);
  }
  def.fx(fill, t, atk);
}

export function createBossSprite(key) {
  const def = BOSS_SPRITES[key];
  const make = () => { const c = document.createElement('canvas'); c.width = SW; c.height = SH; return c; };
  const bake = (px, white) => {
    const c = make(), g = c.getContext('2d');
    px.forEach((color, i) => { if (color) { g.fillStyle = white ? '#ffffff' : color; g.fillRect(i % SW, (i / SW) | 0, 1, 1); } });
    return c;
  };
  const bakePair = (opts) => {
    const px = buildSprite(def, 0, opts);
    return [bake(px, false), bake(px, true)];
  };
  const poseMap = {
    idle_0: bakePair({ torsoX: 0, torsoY: 0, liftLeft: 0, liftRight: 0 }),
    idle_1: bakePair({ torsoX: 0, torsoY: 1, liftLeft: 0, liftRight: 0 }),
    walk_1: bakePair({ torsoX: 0, torsoY: -1, liftLeft: 1, liftRight: 0 }),
    walk_2: bakePair({ torsoX: 0, torsoY: 1, liftLeft: 0, liftRight: 0 }),
    walk_3: bakePair({ torsoX: 0, torsoY: -1, liftLeft: 0, liftRight: 1 }),
  };
  for (const dir of [1, -1]) {
    poseMap[`run_${dir}_0`] = bakePair({ torsoX: dir, torsoY: 0, liftLeft: 0, liftRight: 0 });
    poseMap[`run_${dir}_1`] = bakePair({ torsoX: dir * 2, torsoY: -1, liftLeft: 1, liftRight: 0 });
    poseMap[`run_${dir}_2`] = bakePair({ torsoX: dir, torsoY: 1, liftLeft: 0, liftRight: 0 });
    poseMap[`run_${dir}_3`] = bakePair({ torsoX: dir * 2, torsoY: -1, liftLeft: 0, liftRight: 1 });
    poseMap[`melee_${dir}_back1`] = bakePair({ torsoX: -dir, torsoY: 0, liftLeft: 0, liftRight: 0 });
    poseMap[`melee_${dir}_back2`] = bakePair({ torsoX: -dir * 2, torsoY: 1, liftLeft: 0, liftRight: 0 });
    poseMap[`melee_${dir}_lunge`] = bakePair({ torsoX: dir * 3, torsoY: 0, liftLeft: 0, liftRight: 0 });
    poseMap[`melee_${dir}_rec1`] = bakePair({ torsoX: dir, torsoY: 0, liftLeft: 0, liftRight: 0 });
  }
  const buf = make(), g = buf.getContext('2d');
  const fill = (x, y, w, h, c, a) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.fillStyle = c; g.fillRect(x, y, w, h); };
  const drawBody = (poseKeyOrStep, hit) => {
    const keyName = typeof poseKeyOrStep === 'number' ? (poseKeyOrStep ? 'idle_1' : 'idle_0') : poseKeyOrStep;
    const pair = poseMap[keyName] || poseMap.idle_0;
    g.globalAlpha = 1;
    g.drawImage(pair[hit ? 1 : 0], 0, 0);
  };
  return {
    // (x, y) = tâm sprite trên màn hình
    draw(ctx, x, y, scale = 3, state = { t: 0 }, anim, phase) {
      g.clearRect(0, 0, SW, SH);
      paintSprite(fill, def, state, drawBody, anim, phase);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buf, Math.round(x - SW * scale / 2), Math.round(y - SH * scale / 2), SW * scale, SH * scale);
      ctx.restore();
    },
  };
}

// ================= THANH MÁU =================
const bangHau = {
  name: ['Băng Hậu', 'Tuyết Nguyên'], ink: '#071222', text: '#bdeeff',
  hp: ['#f0fdff', '#8fdcff', '#3a9fe0', '#1d5a99'], spore: ['#ffffff', '#9fe0ff'],
  eyes: [[112, 30], [124, 30]], eyeColor: ['#ffffff', '#16c8ff'],
  wing() {
    const parts = [];
    const shard = (deg, len, half, base, light, dark) => {
      const L = layer(), c = [52, 34];
      L.poly([polar(...c, deg - half * 2, 12), polar(...c, deg - half, len * 0.75), polar(...c, deg, len),
              polar(...c, deg + half, len * 0.65), polar(...c, deg + half * 2, 12)], base);
      L.bevel(base, light, dark);
      L.limb([polar(...c, deg, 14), polar(...c, deg, len * 0.82)], 1, 1, light);
      parts.push(L);
    };
    for (const [d, l] of [[214, 48], [190, 50], [166, 46], [143, 33]]) shard(d, l, 6, '#4f9fd4', '#c4efff', '#25598c');
    for (const [d, l] of [[226, 33], [202, 35], [178, 34], [155, 28], [122, 22]]) shard(d, l, 5, '#a8e2fa', '#ffffff', '#5ba3cf');
    const cap = layer();
    cap.poly([[39,27],[46,23],[50,29],[50,40],[46,47],[39,42],[43,38],[43,31]], '#8fb4dc');
    cap.bevel('#8fb4dc', '#eef8ff', '#48688f');
    orb(cap, 46, 34, 2, '#16c8ff', '#ffffff');
    return compose(this.ink, ...parts, cap);
  },
  emblem() {
    const collar = layer();
    collar.poly([[120,38],[106,32],[94,22],[99,35],[92,41],[103,43],[100,54],[112,50],[120,59],[128,50],[140,54],[137,43],[148,41],[141,35],[146,22],[134,32]], '#5aa8dc');
    collar.bevel('#5aa8dc', '#d4f4ff', '#27598c');
    const hair = layer();
    hair.poly([[108,18],[132,18],[138,28],[137,46],[132,52],[129,40],[111,40],[108,52],[103,46],[102,28]], '#3d7fb8');
    hair.bevel('#3d7fb8', '#7fcbea', '#244e7c');
    const face = layer();
    face.poly([[109,23],[131,23],[133,36],[126,46],[120,50],[114,46],[107,36]], '#e4eefc');
    face.bevel('#e4eefc', '#ffffff', '#a8bcd8');
    face.poly([[110,30],[118,31],[117,34],[111,33]], '#122844');
    face.poly([[130,30],[122,31],[123,34],[129,33]], '#122844');
    face.rect(117, 42, 6, 1, '#3d7fb8'); face.rect(118, 43, 4, 1, '#7fa8cc');
    const crown = layer();
    crown.poly([[105,25],[100,9],[109,16],[112,5],[116,15],[120,0],[124,15],[128,5],[131,16],[140,9],[135,25],[127,21],[120,25],[113,21]], '#a8e2fa');
    crown.bevel('#a8e2fa', '#ffffff', '#4f9fd4');
    orb(crown, 120, 19, 2, '#16c8ff', '#ffffff');
    return compose(this.ink, collar, hair, face, crown);
  },
};

const viemMa = {
  name: ['Viêm Ma', 'Nham Thạch'], ink: '#140506', text: '#ff9a4a',
  hp: ['#ffe3a0', '#ff9a26', '#e24a0c', '#8a1f06'], spore: ['#ffd23f', '#ff5a1a'],
  eyes: [[111, 28], [125, 28]], eyeColor: ['#fff6b0', '#ff9a1a'],
  wing() {
    const flame = layer();
    flame.poly([[52,32],[40,16],[38,24],[30,6],[27,19],[16,3],[17,19],[3,10],[10,28],[1,32],[16,36],[8,46],[26,40],[30,46],[50,38]], '#e24a0c');
    flame.bevel('#e24a0c', '#ffb02e', '#8a1f06');
    flame.poly([[48,31],[34,21],[34,27],[22,15],[23,27],[11,22],[20,33],[14,38],[30,36],[48,36]], '#ffb02e');
    const rocks = [];
    for (const pts of [
      [[38,24],[50,28],[50,39],[40,42],[35,33]], [[25,20],[36,23],[34,34],[24,36],[20,28]],
      [[13,22],[22,24],[21,33],[13,35],[9,28]], [[3,25],[9,24],[10,31],[5,33]],
      [[26,40],[35,38],[37,48],[29,52]], [[14,42],[21,40],[22,48],[17,50]]]) {
      const L = layer();
      L.poly(pts, '#4a3236');
      L.bevel('#4a3236', '#8a625a', '#241418');
      const [a, , c] = pts;
      L.limb([[a[0] + 2, a[1] + 3], [(a[0] + c[0]) / 2 + 1, (a[1] + c[1]) / 2], [c[0] - 2, c[1] - 2]], 1, 1, '#ff9a26');
      rocks.push(L);
    }
    return compose(this.ink, flame, ...rocks);
  },
  emblem() {
    const horn = layer();
    horn.limb([[108,23],[99,20],[94,12],[96,3]], 7, 1, '#4a3236');
    horn.limb([[105,44],[97,46],[93,40]], 4, 1, '#4a3236');
    horn.mirror();
    horn.bevel('#4a3236', '#8a625a', '#241418');
    for (const x of [96, 143]) horn.rect(x, 3, 1, 3, '#ffd23f');
    const head = layer();
    head.poly([[110,14],[130,14],[138,22],[140,38],[134,43],[133,53],[124,56],[116,56],[107,53],[106,43],[100,38],[102,22]], '#4a3236');
    head.bevel('#4a3236', '#8a625a', '#241418');
    head.poly([[106,26],[119,30],[117,34],[108,33]], '#12040a');
    head.poly([[134,26],[121,30],[123,34],[132,33]], '#12040a');
    head.limb([[105,23],[118,29]], 3, 3, '#8a625a');
    head.limb([[135,23],[122,29]], 3, 3, '#8a625a');
    head.poly([[109,40],[131,40],[128,49],[112,49]], '#ff7a1a'); // miệng dung nham
    head.poly([[112,43],[128,43],[126,47],[114,47]], '#ffd23f');
    for (const x of [111, 116, 122, 127]) { head.poly([[x,39],[x+3,39],[x+1.5,44]], '#2c1a1e'); head.poly([[x,50],[x+3,50],[x+1.5,45]], '#2c1a1e'); }
    for (const c of [[[120,14],[118,20],[121,25],[120,31]], [[104,36],[109,37],[111,40]], [[136,36],[131,37],[129,40]]])
      head.limb(c, 1, 1, '#ff9a26');
    return compose(this.ink, horn, head);
  },
};

const docHau = {
  name: ['Độc Hậu', 'Tri Chu'], ink: '#14040f', text: '#ff8ad4',
  hp: ['#ffd6f2', '#ff6cc4', '#c42a8c', '#74124f'], spore: ['#d8ff8a', '#b6ff4a'],
  eyes: [[111, 29], [125, 29]], eyeColor: ['#ffd0dc', '#ff2d62'],
  wing() {
    const web = layer();
    const spokes = [[4, 6], [2, 24], [5, 45], [20, 56]];
    for (const p of spokes) web.limb([[48, 34], p], 1, 1, '#b9a8c4');
    for (const k of [0.35, 0.62, 0.88]) {
      const pts = spokes.map(([x, y]) => [48 + (x - 48) * k, 34 + (y - 34) * k]);
      for (let i = 0; i < 3; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        const mid = [(a[0] + b[0]) / 2 + 2.5, (a[1] + b[1]) / 2];
        web.limb([a, mid, b], 1, 1, '#8a769a');
      }
    }
    const legs = [];
    for (const [knee, tip] of [[[30, 3], [8, 16]], [[19, 16], [3, 34]], [[21, 34], [9, 53]], [[36, 45], [30, 58]]]) {
      const L = layer();
      L.limb([[49, 33], knee], 5, 3, '#8d3377');
      L.limb([knee, tip], 3, 1, '#8d3377');
      L.bevel('#8d3377', '#d462b4', '#4a1740');
      orb(L, knee[0], knee[1], 2, '#b44a96', '#ffc4ea');
      L.set(tip[0], tip[1], '#b6ff4a'); L.set(tip[0], tip[1] + 1, '#b6ff4a');
      legs.push(L);
    }
    const cap = layer();
    cap.poly([[41,27],[47,25],[50,30],[50,40],[47,44],[41,42],[44,38],[44,31]], '#6a235c');
    cap.bevel('#6a235c', '#b44a96', '#3a1235');
    return compose(this.ink, web, ...legs, cap);
  },
  emblem() {
    const sac = layer();
    sac.disc(120, 22, 17, '#6a235c');
    sac.bevel('#6a235c', '#b44a96', '#3a1235');
    sac.poly([[120,7],[125,13],[120,18],[115,13]], '#b6ff4a');
    for (const x of [108, 129]) sac.rect(x, 14, 3, 3, '#b6ff4a');
    const head = layer();
    head.poly([[107,24],[133,24],[139,34],[135,45],[126,50],[114,50],[105,45],[101,34]], '#7c2b6b');
    head.bevel('#7c2b6b', '#c455a6', '#42153a');
    head.poly([[109,28],[118,29],[118,34],[110,34]], '#12020c');
    head.poly([[131,28],[122,29],[122,34],[130,34]], '#12020c');
    for (const [x, y] of [[105,31],[133,31],[114,37],[124,37]]) { head.rect(x, y, 2, 2, '#ff2d62'); head.set(x, y, '#ffd0dc'); }
    const fang = layer();
    fang.limb([[112,43],[108,50],[113,57]], 5, 1, '#f3e9d0');
    fang.mirror();
    fang.bevel('#f3e9d0', '#ffffff', '#a8987c');
    for (const x of [113, 126]) fang.rect(x, 57, 1, 2, '#b6ff4a');
    const crown = layer();
    crown.poly([[110,27],[108,18],[114,22],[117,15],[120,21],[123,15],[126,22],[132,18],[130,27],[120,24]], '#e8b130');
    crown.bevel('#e8b130', '#fff0a8', '#8a5f10');
    return compose(this.ink, sac, head, fang, crown);
  },
};

const loiVuong = {
  name: ['Lôi Vương', 'Thiết Giáp'], ink: '#060a18', text: '#8ab8ff',
  hp: ['#e4f4ff', '#6fb4ff', '#2f66e0', '#1a3284'], spore: ['#ffffff', '#ffe14a'],
  eyes: [[112, 29], [124, 29]], eyeColor: ['#ffffff', '#3ff0ff'],
  wing() {
    const plates = [];
    for (const pts of [
      [[50,28],[36,18],[5,6],[14,18],[40,31]], [[50,32],[34,27],[2,24],[12,33],[42,38]],
      [[50,36],[34,36],[7,43],[18,48],[44,42]]]) {
      const L = layer();
      L.poly(pts, '#5d73a8');
      L.bevel('#5d73a8', '#c4d4f4', '#2c3658');
      const [a, , c] = pts;
      L.limb([[a[0] - 6, a[1]], [c[0] + 7, c[1] + 3]], 1, 1, '#3ff0ff');
      plates.push(L);
    }
    const bolt = layer();
    bolt.poly([[37,3],[27,19],[33,19],[22,34],[40,16],[33,16],[44,3]], '#ffe14a');
    bolt.poly([[30,37],[22,48],[27,48],[19,59],[34,45],[29,45],[36,37]], '#ffe14a');
    bolt.bevel('#ffe14a', '#fffbd0', '#c88a10');
    const coil = layer();
    coil.rect(40, 24, 9, 20, '#354066');
    for (let y = 26; y < 43; y += 4) coil.rect(39, y, 11, 2, '#d99a3c');
    orb(coil, 44, 20, 3, '#3ff0ff', '#ffffff');
    return compose(this.ink, ...plates, bolt, coil);
  },
  emblem() {
    const ant = layer();
    ant.limb([[107,26],[96,22],[96,8]], 3, 3, '#8296c4');
    ant.disc(96, 6, 3, '#ffe14a');
    ant.mirror();
    const gear = layer();
    for (let d = 0; d < 360; d += 45) gear.limb([[120, 33], polar(120, 33, d + 22, 24)], 7, 6, '#d99a3c');
    gear.disc(120, 33, 20, '#d99a3c');
    gear.bevel('#d99a3c', '#ffd488', '#7c5214');
    const helm = layer();
    helm.poly([[111,13],[129,13],[137,21],[139,40],[132,52],[108,52],[101,40],[103,21]], '#5d73a8');
    helm.bevel('#5d73a8', '#c4d4f4', '#2c3658');
    helm.poly([[105,27],[135,27],[133,35],[107,35]], '#081024');
    helm.poly([[110,40],[130,40],[127,49],[113,49]], '#354066');
    for (const x of [114, 118, 122, 126]) helm.rect(x, 41, 1, 7, '#081024');
    for (const [x, y] of [[106,23],[133,23],[106,46],[133,46]]) helm.rect(x, y, 2, 2, '#c4d4f4');
    const bolt = layer();
    bolt.poly([[123,8],[114,20],[119,20],[116,27],[127,16],[121,16],[127,8]], '#ffe14a');
    bolt.bevel('#ffe14a', '#fffbd0', '#c88a10');
    return compose(this.ink, ant, gear, helm, bolt);
  },
};

Object.assign(BOSS_THEMES, { bangHau, viemMa, docHau, loiVuong });
