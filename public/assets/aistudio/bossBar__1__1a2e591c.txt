// Thanh máu boss pixel art - Pixel Swarm. Không cần file ảnh.
// Dùng: const bar = createBossBar(BOSS_THEMES.mocVuong);
//       bar.update(dt, hp, maxHp);          // dt tính bằng giây
//       bar.draw(ctx, centerX, topY, 2);    // 2 = hệ số phóng, nên là số nguyên
export const W = 240, H = 60;
const BAR = { x0: 40, x1: 200, y: 31, h: 7, gap0: 103, gap1: 137 };

// ---------- bộ vẽ pixel ----------
export function layer() {
  const px = new Array(W * H).fill(null);
  const L = {
    px,
    set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; },
    get(x, y) { return x >= 0 && y >= 0 && x < W && y < H ? px[y * W + x] : null; },
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) L.set(x + i, y + j, c); },
    poly(pts, c) {
      for (let y = 0; y < H; y++) {
        const cy = y + 0.5, xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) xs.push(ax + (cy - ay) / (by - ay) * (bx - ax));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2)
          for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) L.set(x, y, c);
      }
    },
    disc(cx, cy, r, c) {
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r + r * 0.6) L.set(cx + x, cy + y, c);
    },
    // đường gấp khúc thon dần từ độ dày w0 về w1 (cành, rễ, sừng, lưỡi đao)
    limb(pts, w0, w1, c) {
      const n = pts.length - 1;
      for (let s = 0; s < n; s++) {
        const [ax, ay] = pts[s], [bx, by] = pts[s + 1];
        const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
        for (let i = 0; i <= steps; i++) {
          const f = i / steps, w = w0 + (w1 - w0) * ((s + f) / n);
          const x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
          if (w <= 1.2) L.set(Math.round(x), Math.round(y), c);
          else L.rect(Math.round(x - w / 2), Math.round(y - w / 2), Math.round(w), Math.round(w), c);
        }
      }
    },
    // viền sáng phía trên, tối phía dưới cho một màu
    bevel(base, light, dark) {
      const src = px.slice();
      const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? src[y * W + x] : null);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (at(x, y) !== base) continue;
        if (at(x, y - 1) !== base) px[y * W + x] = light;
        else if (at(x, y + 1) !== base) px[y * W + x] = dark;
      }
    },
    outline(c) {
      const src = px.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (src[y * W + x]) continue;
        if ((x > 0 && src[y * W + x - 1]) || (x < W - 1 && src[y * W + x + 1]) ||
            (y > 0 && src[(y - 1) * W + x]) || (y < H - 1 && src[(y + 1) * W + x])) px[y * W + x] = c;
      }
    },
    stamp(other) { other.px.forEach((c, i) => { if (c) px[i] = c; }); },
    mirror() { for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) if (px[y * W + x]) px[y * W + W - 1 - x] = px[y * W + x]; },
  };
  return L;
}
// ghép các phần, mỗi phần có viền đen riêng để tách lớp rõ
export function compose(ink, ...parts) {
  const out = layer();
  for (const p of parts) { p.outline(ink); out.stamp(p); }
  return out;
}

// ---------- BOSS 1: Mộc Vương Bào Tử ----------
const mocVuong = {
  name: ['Mộc Vương', 'Bào Tử'],
  ink: '#07100a',
  text: '#b8f26a',
  hp: ['#e8ffb0', '#9be03c', '#5aa826', '#2f6a1c'], // sáng -> tối
  spore: ['#d9ff7a', '#7fe04a'],
  eyes: [[112, 29], [125, 29]],
  eyeColor: ['#fff7a8', '#ffd21f'],

  // vẽ nửa trái, hệ thống tự lật sang phải
  wing() {
    const ink = this.ink;
    const leaf = layer(); // màng cánh bằng lá
    leaf.poly([[52,29],[36,17],[20,11],[3,8],[9,18],[5,22],[14,28],[11,37],[21,35],[22,46],[30,39],[36,48],[41,38],[50,42],[54,34]], '#2c5e2a');
    leaf.bevel('#2c5e2a', '#4f8f3a', '#1b3d1f');
    for (const v of [[[40,28],[24,20],[11,15]], [[40,31],[27,28],[17,31]], [[43,33],[33,34],[26,40]], [[47,35],[42,38],[38,43]]])
      leaf.limb(v, 1, 1, '#1b3d1f');

    const wood = layer(); // xương cánh bằng cành gỗ
    wood.limb([[54,31],[44,24],[32,16],[18,10],[3,8]], 5, 1, '#7a5230');
    wood.limb([[33,17],[22,22],[13,28],[10,37]], 3, 1, '#7a5230');
    wood.limb([[40,22],[31,30],[24,37],[22,46]], 3, 1, '#7a5230');
    wood.limb([[47,27],[40,36],[36,48]], 3, 1, '#7a5230');
    wood.limb([[19,10],[14,4],[15,2]], 2, 1, '#7a5230');
    wood.limb([[31,15],[30,8],[34,4]], 2, 1, '#7a5230');
    wood.bevel('#7a5230', '#b4854c', '#4a301e');

    const pod = layer(); // túi bào tử phát sáng
    for (const [x, y, r] of [[34,5,2],[15,3,2],[32,16,3]]) {
      pod.disc(x, y, r, '#8fd63a'); pod.set(x - 1, y - 1, '#f0ffc0');
    }
    // đầu nối ôm lấy thanh máu
    const cap = layer();
    cap.poly([[40,27],[45,25],[48,29],[48,40],[45,44],[40,42],[43,38],[43,31]], '#8a6138');
    cap.bevel('#8a6138', '#c29458', '#523620');
    cap.rect(44, 33, 2, 3, '#b8f26a');
    return compose(ink, leaf, wood, cap, pod);
  },

  emblem() {
    const ink = this.ink;
    const horn = layer(); // sừng cành cây
    horn.limb([[110,22],[102,17],[99,9],[101,3]], 4, 1, '#8a6138');
    horn.limb([[102,15],[94,13],[91,8]], 2, 1, '#8a6138');
    horn.limb([[100,10],[105,6],[105,3]], 2, 1, '#8a6138');
    horn.limb([[107,38],[99,43],[96,50]], 3, 1, '#8a6138');
    horn.mirror();
    horn.bevel('#8a6138', '#c99c5e', '#4f331d');

    const face = layer(); // mặt gỗ
    face.poly([[108,18],[132,18],[139,26],[137,40],[130,46],[126,53],[123,47],[120,56],[117,47],[114,53],[110,46],[103,40],[101,26]], '#6d4a2c');
    face.bevel('#6d4a2c', '#a87b48', '#43291a');
    for (const g of [[[106,31],[108,39],[113,43]], [[134,31],[132,39],[127,43]], [[120,35],[120,41]], [[115,47],[116,50]], [[125,47],[124,50]]])
      face.limb(g, 1, 1, '#43291a');
    // hốc mắt, mày, miệng
    face.poly([[107,26],[118,30],[117,33],[110,33],[107,30]], '#120b06');
    face.poly([[133,26],[122,30],[123,33],[130,33],[133,30]], '#120b06');
    face.limb([[106,24],[118,29]], 2, 2, '#b4854c');
    face.limb([[134,24],[122,29]], 2, 2, '#b4854c');
    face.poly([[111,39],[129,39],[126,44],[114,44]], '#120b06');
    for (const x of [113,117,122,126]) face.poly([[x,39],[x+2,39],[x+1,42]], '#e8d9a8');

    const moss = layer(); // vương miện rêu
    moss.poly([[105,22],[103,16],[109,17],[111,9],[115,15],[120,5],[125,15],[129,9],[131,17],[137,16],[135,22],[129,20],[125,24],[120,21],[115,24],[111,20]], '#4f9a32');
    moss.bevel('#4f9a32', '#9bd857', '#2b5c22');

    const gem = layer(); // bào tử trung tâm
    gem.poly([[120,12],[124,17],[120,22],[116,17]], '#c8ff5a');
    gem.rect(119, 15, 1, 3, '#ffffff');
    for (const [x, y] of [[101,28],[138,28]]) { gem.disc(x, y, 2, '#8fd63a'); gem.set(x - 1, y - 1, '#f0ffc0'); }
    return compose(ink, horn, face, moss, gem);
  },
};

// ---------- hình dùng chung cho boss 2-4 ----------
// lưỡi đao từ chuôi (a) tới mũi (b), rộng w, sống đao cong theo bend
function blade(L, a, b, w, bend, color) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const at = (f, o) => [a[0] + dx * f + nx * o, a[1] + dy * f + ny * o];
  L.poly([at(0, w * 0.3), at(0.5, w * 0.55 + bend), at(0.82, w * 0.75 + bend), at(1, bend * 0.2),
          at(0.7, -w * 0.3 + bend * 0.6), at(0, -w * 0.3)], color);
}
// điểm theo toạ độ cực, góc tính bằng độ, 180 là bên trái
export const polar = (cx, cy, deg, r) => [cx + Math.cos(deg * Math.PI / 180) * r, cy + Math.sin(deg * Math.PI / 180) * r];
export function orb(L, x, y, r, body, shine) { L.disc(x, y, r, body); L.set(x - 1, y - 1, shine); }

// ---------- BOSS 2: Huyết Giáp Đao Vương ----------
const huyetGiap = {
  name: ['Huyết Giáp', 'Đao Vương'],
  ink: '#120406',
  text: '#ff7a6b',
  hp: ['#ffc2b8', '#f2483c', '#bb1f26', '#6e0c18'],
  spore: ['#ffb347', '#ff3b30'],
  eyes: [[111, 29], [125, 29]],
  eyeColor: ['#fff3c4', '#ffb020'],

  wing() {
    const parts = [];
    for (const [tip, w, bend] of [[[5, 5], 11, 3], [[2, 21], 10, 3], [[6, 43], 9, -3], [[22, 56], 7, -3]]) {
      const base = [47, 33];
      const f = (k) => [base[0] + (tip[0] - base[0]) * k, base[1] + (tip[1] - base[1]) * k];
      const steel = layer();
      blade(steel, f(0.2), tip, w, bend, '#8d96a8');
      steel.bevel('#8d96a8', '#e6ecf5', '#4a5062');
      steel.limb([f(0.34), f(0.72)], 1, 1, '#a3242c');
      const grip = layer();
      grip.limb([base, f(0.22)], 3, 3, '#a3242c');
      grip.limb([f(0.22), f(0.24)], 6, 6, '#d9a441');
      parts.push(steel, grip);
    }
    const guard = layer(); // giáp vai ôm đầu thanh máu
    guard.poly([[37,26],[44,22],[50,27],[49,42],[44,47],[37,43],[43,38],[43,31]], '#a3242c');
    guard.bevel('#a3242c', '#e0525a', '#5c0f18');
    guard.rect(45, 26, 2, 2, '#ffd35a'); guard.rect(45, 41, 2, 2, '#ffd35a');
    return compose(this.ink, ...parts, guard);
  },

  emblem() {
    const back = layer(); // hai đại đao bắt chéo
    blade(back, [139, 52], [95, 3], 9, -2, '#8d96a8');
    blade(back, [101, 52], [145, 3], 9, 2, '#8d96a8');
    back.bevel('#8d96a8', '#e6ecf5', '#4a5062');
    const grip = layer();
    for (const s of [[[139,52],[145,58]], [[101,52],[95,58]]]) grip.limb(s, 3, 3, '#5c0f18');
    for (const s of [[[135,53],[142,47]], [[98,47],[105,53]]]) grip.limb(s, 2, 2, '#d9a441');

    const horn = layer();
    horn.limb([[108,21],[100,17],[97,10],[100,2]], 5, 1, '#e8dcc0');
    horn.mirror();
    horn.bevel('#e8dcc0', '#fffaf0', '#9c8a68');

    const helm = layer();
    helm.poly([[104,28],[106,18],[113,12],[120,10],[127,12],[134,18],[136,28],[140,34],[138,44],[131,49],[126,55],[114,55],[109,49],[102,44],[100,34]], '#a3242c');
    helm.bevel('#a3242c', '#e0525a', '#5c0f18');
    for (const g of [[[103,35],[108,37],[110,48]], [[137,35],[132,37],[130,48]], [[112,15],[111,22]], [[128,15],[129,22]]])
      helm.limb(g, 1, 1, '#5c0f18');
    helm.poly([[106,27],[134,27],[132,34],[123,34],[120,31],[117,34],[108,34]], '#0d0204'); // khe mắt

    const mask = layer(); // mặt nạ thép có nanh
    mask.poly([[110,37],[117,36],[120,33],[123,36],[130,37],[127,47],[123,51],[117,51],[113,47]], '#7c8496');
    mask.bevel('#7c8496', '#d3dae6', '#444a5a');
    mask.rect(113, 42, 14, 4, '#0d0204');
    for (const x of [114, 117, 121, 124]) { mask.rect(x, 42, 2, 1, '#fff1d6'); mask.set(x, 43, '#fff1d6'); }
    for (const x of [116, 120, 123]) mask.set(x, 45, '#fff1d6');

    const crest = layer(); // quai mũ vàng
    crest.poly([[106,24],[113,21],[117,17],[120,6],[123,17],[127,21],[134,24],[134,27],[120,25],[106,27]], '#d9a441');
    crest.bevel('#d9a441', '#ffe49a', '#8a5f14');
    orb(crest, 120, 20, 2, '#ff3b30', '#ffd0c8');
    return compose(this.ink, back, grip, horn, helm, mask, crest);
  },
};

// ---------- BOSS 3: Ác Thần Nhật Thực ----------
const nhatThuc = {
  name: ['Ác Thần', 'Nhật Thực'],
  ink: '#150a02',
  text: '#ffd35a',
  hp: ['#fff6c2', '#ffd034', '#f08a14', '#9c4406'],
  spore: ['#ffe066', '#ff7a1a'],
  eyes: [[112, 28], [124, 28]],
  eyeColor: ['#ffffff', '#ff9d1a'],

  wing() {
    const rays = layer(), inner = layer(), orbs = layer(), cx = 52, cy = 34;
    const ray = (L, deg, r0, r1, half, color) =>
      L.poly([polar(cx, cy, deg - half, r0), polar(cx, cy, deg, r1), polar(cx, cy, deg + half, r0)], color);
    for (const [deg, r] of [[212, 49], [193, 50], [174, 51], [155, 40], [136, 29]]) ray(rays, deg, 14, r, 11, '#e8740f');
    rays.bevel('#e8740f', '#ffb52e', '#9c3d06');
    for (const [deg, r] of [[222, 34], [202, 36], [183, 38], [164, 32], [145, 25], [124, 20]]) ray(inner, deg, 10, r, 10, '#ffd034');
    inner.bevel('#ffd034', '#fff3a8', '#d98a0c');
    const band = layer(); // cung vành nhật
    const arc = [];
    for (let d = 112; d <= 248; d += 8) arc.push(polar(cx, cy, d, 18));
    band.limb(arc, 3, 3, '#3a1c08');
    for (let d = 128; d <= 232; d += 26) { const [x, y] = polar(cx, cy, d, 18); band.set(Math.round(x), Math.round(y), '#ffd034'); }
    for (const [deg, r] of [[212, 45], [190, 47], [166, 45]]) {
      const [x, y] = polar(cx, cy, deg, r).map(Math.round);
      orb(orbs, x, y, 3, '#2a1204', '#ffffff'); orbs.disc(x, y, 1, '#ffb52e');
    }
    const cap = layer();
    cap.poly([[40,27],[46,24],[49,29],[49,40],[46,45],[40,42],[43,38],[43,31]], '#d99a1c');
    cap.bevel('#d99a1c', '#ffe27a', '#80520a');
    return compose(this.ink, rays, inner, band, orbs, cap);
  },

  emblem() {
    const flare = layer(), cx = 120, cy = 31;
    for (let i = 0; i < 10; i++) { // 10 tia = đòn bắn 10 hướng
      const d = -90 + i * 36;
      flare.poly([polar(cx, cy, d - 15, 17), polar(cx, cy, d, 29), polar(cx, cy, d + 15, 17)], '#f08a14');
    }
    flare.bevel('#f08a14', '#ffc93c', '#a34405');
    const ring = layer();
    ring.disc(cx, cy, 20, '#ffd034');
    ring.bevel('#ffd034', '#fff3a8', '#c77a0a');
    const dark = layer();
    dark.disc(cx, cy, 17, '#1b0d12');
    dark.bevel('#1b0d12', '#6a3418', '#0a0406');
    const mask = layer(); // mặt nạ vàng
    mask.poly([[109,24],[115,22],[120,26],[125,22],[131,24],[130,36],[125,43],[120,47],[115,43],[110,36]], '#e0a21c');
    mask.bevel('#e0a21c', '#ffe27a', '#8a560a');
    mask.poly([[110,27],[118,30],[117,33],[111,32]], '#140802');
    mask.poly([[130,27],[122,30],[123,33],[129,32]], '#140802');
    mask.limb([[120,31],[120,37]], 1, 1, '#8a560a');
    mask.poly([[114,39],[117,40],[120,39],[123,40],[126,39],[123,43],[117,43]], '#140802');
    const eye = layer(); // mắt thứ ba
    eye.poly([[120,15],[124,19],[120,23],[116,19]], '#ff4a1c');
    eye.rect(119, 17, 2, 4, '#fff3a8');
    return compose(this.ink, flare, ring, dark, mask, eye);
  },
};

// ---------- BOSS 4 (trùm cuối): Hắc Vương Cổ Thành ----------
const hacVuong = {
  name: ['Hắc Vương', 'Cổ Thành'],
  ink: '#08040f',
  text: '#d9a8ff',
  hp: ['#f1d8ff', '#bd6cff', '#8430cc', '#47127a'],
  spore: ['#e2b0ff', '#9b45ff'],
  eyes: [[112, 29], [124, 29]],
  eyeColor: ['#ffffff', '#c46bff'],

  wing() {
    const cape = layer(); // áo choàng rách
    cape.poly([[52,24],[36,19],[18,18],[2,10],[7,24],[3,36],[10,33],[9,50],[17,40],[20,56],[26,43],[33,53],[36,43],[43,50],[47,40],[54,42]], '#3d1d5c');
    cape.bevel('#3d1d5c', '#6d3c99', '#22103a');
    for (const f of [[[38,26],[12,34]], [[40,31],[20,46]], [[44,35],[33,47]]]) cape.limb(f, 1, 1, '#22103a');

    const wall = layer(); // tháp thành đổ
    const tower = (x, top, w, bottom) => {
      wall.rect(x, top + 3, w, bottom - top - 3, '#5d5870');
      for (let i = 0; i < w - 1; i += 4) wall.rect(x + i, top, 2, 3, '#5d5870');
    };
    tower(8, 13, 8, 28); tower(20, 8, 10, 29); tower(34, 3, 10, 30);
    wall.poly([[6,27],[48,27],[48,32],[6,30]], '#5d5870');
    wall.bevel('#5d5870', '#9a94b0', '#34304a');
    for (const [x, y] of [[11,19], [24,15], [38,10], [38,19]]) {
      wall.rect(x, y, 2, 4, '#c46bff'); wall.set(x, y, '#f1d8ff');
    }
    for (const [x, y] of [[9,24], [27,23], [22,25], [41,25], [35,15]]) wall.rect(x, y, 3, 1, '#34304a');

    const chain = layer();
    for (const [x, y, n] of [[14, 40, 4], [29, 40, 5]])
      for (let i = 0; i < n; i++) chain.rect(x + (i % 2), y + i * 3, i % 2 ? 1 : 3, 3, '#d9a441');

    const cap = layer(); // móng vàng giữ thanh máu
    cap.poly([[38,22],[45,24],[50,29],[50,41],[45,46],[38,50],[43,41],[43,30]], '#d9a441');
    cap.bevel('#d9a441', '#ffe49a', '#8a5f14');
    orb(cap, 46, 35, 2, '#9b45ff', '#f1d8ff');
    return compose(this.ink, cape, wall, chain, cap);
  },

  emblem() {
    const collar = layer(); // cổ áo gai
    collar.poly([[119,34],[107,28],[93,14],[96,31],[91,36],[99,41],[96,54],[110,50],[120,59],[130,50],[144,54],[141,41],[149,36],[144,31],[147,14],[133,28],[121,34]], '#4a2270');
    collar.bevel('#4a2270', '#8a4fbd', '#27113f');
    const trim = layer();
    trim.limb([[97,20],[103,34],[108,46],[120,55]], 2, 2, '#d9a441');
    trim.mirror();

    const head = layer();
    head.poly([[108,19],[132,19],[136,28],[134,41],[127,48],[120,52],[113,48],[106,41],[104,28]], '#251a36');
    head.bevel('#251a36', '#55427a', '#120b1e');
    head.poly([[108,27],[119,30],[117,34],[110,33]], '#05020a');
    head.poly([[132,27],[121,30],[123,34],[130,33]], '#05020a');
    head.limb([[107,25],[118,29]], 2, 2, '#6d5596');
    head.limb([[133,25],[122,29]], 2, 2, '#6d5596');
    head.poly([[112,40],[128,40],[124,44],[116,44]], '#05020a');
    for (const x of [113, 126]) head.poly([[x,40],[x+2,40],[x+1,44]], '#e6dcf5');

    const crown = layer(); // vương miện
    crown.poly([[104,22],[101,7],[108,14],[111,4],[115,13],[120,0],[125,13],[129,4],[132,14],[139,7],[136,22],[128,21],[120,24],[112,21]], '#e8b130');
    crown.bevel('#e8b130', '#fff0a8', '#8a5f10');
    crown.limb([[106,19],[113,18],[120,21],[127,18],[134,19]], 1, 1, '#8a5f10');
    const gems = layer();
    gems.poly([[120,10],[124,15],[120,20],[116,15]], '#b45cff');
    gems.rect(119, 13, 1, 3, '#ffffff');
    for (const x of [109, 131]) orb(gems, x, 18, 2, '#b45cff', '#f1d8ff');
    gems.poly([[120,48],[124,52],[120,57],[116,52]], '#b45cff');
    gems.set(119, 51, '#ffffff');
    return compose(this.ink, collar, trim, head, crown, gems);
  },
};

export const BOSS_THEMES = { mocVuong, huyetGiap, nhatThuc, hacVuong };

// ---------- phần dùng chung cho mọi boss ----------
// Dựng phần tĩnh một lần (mảng màu W*H)
export function buildArt(theme) {
  const wings = theme.wing(); wings.mirror();
  return { wings: wings.px, emblem: theme.emblem().px };
}

// Vẽ một khung hình qua hàm fill(x, y, w, h, màu, alpha)
export function paintFrame(fill, theme, art, s, drawStatic) {
  const { x0, x1, y, h, gap0, gap1 } = BAR;
  // drawStatic: trình duyệt vẽ lại lớp đã cache; không có thì vẽ từng pixel
  const stamp = (key) => drawStatic ? drawStatic(key) : art[key].forEach((c, i) => { if (c) fill(i % W, (i / W) | 0, 1, 1, c, 1); });
  // máu chạy qua 2 đoạn nhìn thấy được, bỏ qua phần bị huy hiệu che
  const left = gap0 - x0, total = left + (x1 - gap1);
  const span = (ratio, fn) => {
    const n = ratio > 0 ? Math.max(1, Math.round(ratio * total)) : 0;
    if (n > 0) fn(x0, Math.min(n, left));
    if (n > left) fn(gap1, n - left);
    return n;
  };
  fill(x0 - 1, y - 1, x1 - x0 + 2, h + 2, theme.ink, 1);
  fill(x0, y, x1 - x0, h, '#1a1d18', 1);
  span(s.trail, (x, w) => fill(x, y, w, h, '#fff1c4', 1));
  const [hi, mid, base, dark] = theme.hp;
  const n = span(s.ratio, (x, w) => {
    fill(x, y, w, h, base, 1);
    fill(x, y + 1, w, 2, mid, 1);
    fill(x, y + 1, w, 1, hi, 1);
    fill(x, y + h - 2, w, 2, dark, 1);
  });
  // vạch chia 10% và vệt sáng chạy
  for (let i = 1; i < 10; i++) {
    const p = Math.round(total * i / 10);
    fill(p < left ? x0 + p : gap1 + p - left, y + 2, 1, h - 2, theme.ink, 0.45);
  }
  const sweep = Math.floor((s.t * 70) % (total + 90));
  for (let k = 0; k < 6; k++) {
    const p = sweep - k;
    if (p >= 0 && p < n) fill(p < left ? x0 + p : gap1 + p - left, y, 1, h, '#ffffff', 0.45 - k * 0.07);
  }
  stamp('wings');
  stamp('emblem');
  // mắt phát sáng, máu dưới 30% thì chuyển đỏ và nháy nhanh
  const rage = s.ratio < 0.3;
  const glow = 0.5 + 0.5 * Math.sin(s.t * (rage ? 11 : 3));
  const [eyeHi, eyeLo] = rage ? ['#ffd0b0', '#ff3b1f'] : theme.eyeColor;
  for (const [ex, ey] of theme.eyes) {
    fill(ex - 1, ey, 6, 3, eyeLo, 0.15 + glow * 0.3);
    fill(ex, ey + 1, 4, 2, eyeLo, 1);
    fill(ex + 1, ey + 1, 2, 1, eyeHi, 1);
  }
  // bào tử bay lên
  for (let i = 0; i < 16; i++) {
    const life = (s.t * (0.22 + (i % 5) * 0.04) + i * 0.618) % 1;
    const bx = i % 2 ? 8 + (i * 13) % 88 : 144 + (i * 17) % 88;
    const px = Math.round(bx + Math.sin(s.t * 2 + i) * 3);
    const py = Math.round(48 - life * 40);
    fill(px, py, i % 4 ? 1 : 2, i % 4 ? 1 : 2, theme.spore[i % 2], Math.sin(life * Math.PI));
  }
}

export function createBossBar(theme) {
  const art = buildArt(theme);
  const buf = document.createElement('canvas');
  buf.width = W; buf.height = H;
  const g = buf.getContext('2d');
  const fill = (x, y, w, h, c, a) => { g.globalAlpha = Math.max(0, a); g.fillStyle = c; g.fillRect(x, y, w, h); };
  const cache = {};
  for (const key of ['wings', 'emblem']) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const cg = c.getContext('2d');
    art[key].forEach((color, i) => { if (color) { cg.fillStyle = color; cg.fillRect(i % W, (i / W) | 0, 1, 1); } });
    cache[key] = c;
  }
  const drawStatic = (key) => { g.globalAlpha = 1; g.drawImage(cache[key], 0, 0); };
  const s = { ratio: 1, trail: 1, t: 0, hold: 0, shake: 0, hp: 0, max: 0 };
  return {
    update(dt, hp, maxHp) {
      const r = Math.max(0, Math.min(1, hp / maxHp));
      if (r < s.ratio) { s.hold = 0.35; s.shake = 0.18; }
      s.ratio = r; s.hp = hp; s.max = maxHp; s.t += dt;
      s.hold -= dt; s.shake = Math.max(0, s.shake - dt);
      if (s.trail < r) s.trail = r;
      else if (s.hold <= 0) s.trail += (r - s.trail) * (1 - Math.exp(-dt * 6));
    },
    draw(ctx, centerX, topY, scale = 2) {
      g.clearRect(0, 0, W, H);
      paintFrame(fill, theme, art, s, drawStatic);
      const dx = s.shake > 0 ? Math.round(Math.sin(s.t * 90) * 2) * scale : 0;
      const x = Math.round(centerX - W * scale / 2) + dx;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buf, x, topY, W * scale, H * scale);
      ctx.font = `700 ${8 * scale}px "Chakra Petch", sans-serif`;
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.lineJoin = 'round'; ctx.lineWidth = 2.5 * scale; ctx.strokeStyle = theme.ink;
      const label = (text, lx, ly, color) => { ctx.strokeText(text, lx, ly); ctx.fillStyle = color; ctx.fillText(text, lx, ly); };
      label(theme.name[0], x + 70 * scale, topY + 21 * scale, theme.text);
      label(theme.name[1], x + 170 * scale, topY + 21 * scale, theme.text);
      const num = (v) => Math.ceil(v).toLocaleString('en-US');
      label(`${num(s.hp)} / ${num(s.max)}`, x + 170 * scale, topY + 47 * scale, '#ffffff');
      label(`${Math.ceil(s.ratio * 100)}%`, x + 70 * scale, topY + 47 * scale, '#ffffff');
      ctx.restore();
    },
  };
}
