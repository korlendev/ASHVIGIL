/**
 * PIXEL SWARM — Thanh Máu, Năng lượng, XP (Canvas2D, không phụ thuộc thư viện).
 *
 *   const hud = new HudBars(wrapperEl, { dashCost: 0.25, difficulty: 'TRUNG BÌNH' });
 *   hud.setState({ hp, maxHp, energy, xp, xpNext, level });  // gọi mỗi frame; energy 0..1
 *   hud.topHeight();      // px: đặt hàng icon vũ khí ngay dưới mốc này
 *   hud.bottomReserve();  // px: truyền cho TouchControls để joystick, nút không đè thanh XP
 *   hud.destroy();
 *
 * Toàn bộ HUD là pointer-events: none nên không chặn thao tác chạm.
 */
import { createFlameBarFx, drawFlameBar, updateFlameBarFx } from './flameBar';
import { FLAME_START, getFlameTier } from './rules';
import type { FlameTier } from './types';
import { computeSafeCornerCss, computeSafeEdgeCss, type SafeAreaSide, type SafeCorner } from './viewport';

export interface HudState {
  hp: number; maxHp: number; shield?: number; energy: number; flame?: number; flameTier?: FlameTier; flameCharging?: boolean; xp: number; xpNext: number; level: number;
}

export interface HudBarsOptions {
  dashCost?: number;
  difficulty?: string;
  labels?: { hp: string; xp: string; flameTiers?: Record<FlameTier, string> };
  isRotated?: () => boolean;
}

const H = {
  ink: '#080a08', track: '#151915', edge: '#595241', edgeLight: '#837860',
  bronze: '#d99b38', gold: '#f2cf7e', white: '#fff6dc',
  hp: ['#ef6a5e', '#b93838', '#7d2329'], hpTrail: '#f2cf7e', heal: '#8fe08a',
  shield: ['#e0f2fe', '#7dd3fc', '#38bdf8'],
  en: ['#ffe08a', '#e3a62f', '#99661b'], enLow: ['#b08b62', '#7a5a3c', '#523a27'],
  flameEmber: ['#c2785c', '#8a4b38', '#4a251b'],
  flameBurn: ['#fbbf24', '#ea580c', '#9a3412'],
  flameBlaze: ['#fef08a', '#f97316', '#dc2626'],
  xp: ['#c4f27a', '#74b843', '#44752c'],
};

const HEART = ['.##...##.', '#++#.####', '#+#######', '#########', '.#######.', '..#####..', '...###...', '....#....'];
const BOLT = ['....+++', '...++#.', '..++#..', '.+++++#', '...+#..', '..+#...', '.+#....', '.#.....'];

const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

export class HudBars {
  private root = document.createElement('div');
  private topProbe = document.createElement('div');
  private top = document.createElement('canvas');
  private bottom = document.createElement('canvas');
  private tg = this.top.getContext('2d')!;
  private bg = this.bottom.getContext('2d')!;
  private abort = new AbortController();
  private observer: ResizeObserver;
  private opt: Required<HudBarsOptions>;
  private raf = 0; private last = 0; private time = 0;
  private dpr = 1; private s = 1;
  private topW = 0; private topH = 0; private botW = 0; private botH = 0;

  private state: HudState = { hp: 1, maxHp: 1, shield: 0, energy: 1, flame: FLAME_START, flameTier: getFlameTier(FLAME_START), xp: 0, xpNext: 1, level: 1 };
  private started = false;
  private hpFill = 1; private hpTrail = 1; private hpWait = 0;
  private shieldFill = 0;
  private hurt = 0; private healed = 0;
  private enFill = 1; private enTrail = 1; private enReady = 0;
  private flameFill = FLAME_START / 100; private flameTierFlash = 0;
  private flameFx = createFlameBarFx();
  private flameFont = '700 11px "JetBrains Mono", ui-monospace, monospace';
  private readonly reduceMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  private xpFill = 0; private level = 1; private gain = 0; private levelUp = 0;

  constructor(container: HTMLElement, options: HudBarsOptions = {}) {
    this.opt = {
      dashCost: 0.25, difficulty: '', labels: { hp: 'Máu', xp: 'XP' }, isRotated: () => false,
      ...options,
    };
    this.root.style.cssText = 'position:absolute;inset:0;z-index:10;pointer-events:none;overflow:hidden;box-sizing:border-box;';
    this.topProbe.style.cssText = 'position:absolute;inset:0;visibility:hidden;pointer-events:none;box-sizing:border-box;';
    this.top.style.cssText = this.bottom.style.cssText = 'position:absolute;display:block;';
    this.root.append(this.topProbe, this.top, this.bottom);
    container.appendChild(this.root);
    this.observer = new ResizeObserver(() => this.layout());
    this.observer.observe(this.root);
    window.addEventListener('resize', () => requestAnimationFrame(() => {
      if (!this.abort.signal.aborted) this.layout();
    }), { signal: this.abort.signal });
    window.addEventListener('ashvigil-safe-area', () => requestAnimationFrame(() => {
      if (!this.abort.signal.aborted) this.layout();
    }), { signal: this.abort.signal });
    this.layout();
    this.raf = requestAnimationFrame(this.frame);
  }

  setState(next: HudState) {
    const prev = this.state;
    this.state = { ...next };
    const hp = lim(next.hp / next.maxHp, 0, 1);
    const sh = lim((next.shield ?? 0) / Math.max(1, next.maxHp), 0, 1);
    const fl = lim((next.flame ?? FLAME_START) / 100, 0, 1);
    if (!this.started || next.level < this.level) {
      // Lần đầu hoặc chơi lại: nhảy thẳng tới giá trị, không phát hiệu ứng.
      this.started = true;
      this.hpFill = this.hpTrail = hp;
      this.shieldFill = sh;
      this.enFill = this.enTrail = next.energy;
      this.flameFill = fl;
      this.flameTierFlash = 0;
      this.flameFx = createFlameBarFx();
      this.level = next.level;
      this.xpFill = lim(next.xp / next.xpNext, 0, 1);
      this.hurt = this.healed = this.gain = this.levelUp = 0;
      return;
    }
    if (next.hp < prev.hp - 0.01) { this.hurt = 1; this.hpWait = 0.4; this.hpFill = hp; }
    else if (next.hp > prev.hp + 0.5) this.healed = 1;
    if (prev.energy < this.opt.dashCost && next.energy >= this.opt.dashCost) this.enReady = 1;
    if (next.flameTier && prev.flameTier && next.flameTier !== prev.flameTier) this.flameTierFlash = 1;
    if (next.xp > prev.xp || next.level > prev.level) this.gain = 1;
  }

  setDifficulty(difficulty: string) {
    if (this.opt.difficulty === difficulty) return;
    this.opt.difficulty = difficulty;
    this.layout();
  }

  setLabels(labels: { hp: string; xp: string; flameTiers?: Record<FlameTier, string> }) {
    this.opt.labels = labels;
  }

  setDashCost(dashCost: number) {
    this.opt.dashCost = dashCost;
  }

  topHeight() { return this.top.offsetTop + this.topH; }
  bottomReserve() { return Math.round(34 * this.scale()); }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.observer.disconnect();
    this.root.remove();
  }

  private scale() {
    const w = this.root.offsetWidth || window.innerWidth || 844;
    const h = this.root.offsetHeight || window.innerHeight || 390;
    return lim(Math.min(w / 844, h / 390), 0.82, 1.35);
  }

  private compact = false;

  layout() {
    const w = this.root.offsetWidth, h = this.root.offsetHeight;
    if (w <= 0 || h <= 0) return;
    this.s = this.scale();
    this.compact = w < 960 || h < 520;
    const flameFontPx = this.compact ? Math.max(11, Math.round(9.5 * this.s)) : Math.round(9.5 * this.s);
    this.flameFont = `700 ${flameFontPx}px "JetBrains Mono", ui-monospace, monospace`;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rotated = this.opt.isRotated();
    const sideMinX = this.compact ? 10 : 14;
    const topMinY = this.compact ? 8 : 10;
    const botMinY = this.compact ? 6 : 10;

    const corners: Record<'tl' | 'tr' | 'br' | 'bl', SafeCorner> = rotated
      ? { tl: 'bl', tr: 'tl', br: 'tr', bl: 'br' }
      : { tl: 'tl', tr: 'tr', br: 'br', bl: 'bl' };
    const topSide: SafeAreaSide = rotated ? 'right' : 'top';
    const botSide: SafeAreaSide = rotated ? 'left' : 'bottom';

    const topCss = computeSafeEdgeCss(topSide, topMinY);
    const botCss = computeSafeEdgeCss(botSide, botMinY);
    const botRightCss = computeSafeCornerCss(corners.br, sideMinX);
    const botLeftCss = computeSafeCornerCss(corners.bl, sideMinX);
    const topLeftCss = computeSafeCornerCss(corners.tl, sideMinX);
    const topRightCss = computeSafeCornerCss(corners.tr, sideMinX);

    this.root.style.padding = `${topCss} ${botRightCss} ${botCss} ${botLeftCss}`;
    this.topProbe.style.padding = `${topCss} ${topRightCss} ${botCss} ${topLeftCss}`;

    const cs = getComputedStyle(this.root);
    const topCs = getComputedStyle(this.topProbe);
    const pt = parseFloat(cs.paddingTop) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    const pb = parseFloat(cs.paddingBottom) || 0;
    const pl = parseFloat(cs.paddingLeft) || 0;
    const topPl = parseFloat(topCs.paddingLeft) || pl;

    // Giới hạn bề rộng để chừa giữa màn hình cho thanh máu boss.
    const bossScale = Math.min(2, (w * 0.45) / 240, (h * 0.2) / 60);
    const maxLeftForBoss = Math.floor((w - 240 * bossScale) / 2) - topPl - 8;
    this.topW = this.compact
      ? Math.round(lim(Math.min(w * 0.24, maxLeftForBoss), 124, 210))
      : Math.round(lim(w * 0.3, 160, 330));
    this.topH = Math.round(
      (this.opt.difficulty ? (this.compact ? 87 : 82) : (this.compact ? 69 : 68)) * this.s
    );
    this.botW = Math.round(w - pl - pr);
    this.botH = Math.round(26 * this.s);
    this.fit(this.top, this.topW, this.topH, topPl, pt);
    this.fit(this.bottom, this.botW, this.botH, pl, h - pb - this.botH);
    if (this.topW > 0 && this.topH > 0) this.drawTop();
    if (this.botW > 0 && this.botH > 0) this.drawBottom();
  }

  private fit(cv: HTMLCanvasElement, w: number, h: number, x: number, y: number) {
    const pw = Math.round(w * this.dpr);
    const ph = Math.round(h * this.dpr);
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
    }
    Object.assign(cv.style, { width: `${w}px`, height: `${h}px`, left: `${x}px`, top: `${y}px` });
  }

  private frame = (now: number) => {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now; this.time += dt;
    this.update(dt);
    if (this.topW > 0 && this.topH > 0) this.drawTop();
    if (this.botW > 0 && this.botH > 0) this.drawBottom();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number) {
    const st = this.state;
    const hp = lim(st.hp / st.maxHp, 0, 1);
    const sh = lim((st.shield ?? 0) / Math.max(1, st.maxHp), 0, 1);
    this.hpFill = ease(this.hpFill, hp, hp > this.hpFill ? 7 : 30, dt);
    this.shieldFill = ease(this.shieldFill, sh, sh > this.shieldFill ? 16 : 22, dt);
    this.hpWait -= dt;
    if (this.hpTrail < this.hpFill) this.hpTrail = this.hpFill;
    else if (this.hpWait <= 0) this.hpTrail = ease(this.hpTrail, this.hpFill, 6, dt);
    this.enFill = ease(this.enFill, lim(st.energy, 0, 1), 22, dt);
    this.enTrail = this.enTrail < this.enFill ? this.enFill : ease(this.enTrail, this.enFill, 5, dt);
    this.flameFill = ease(this.flameFill, lim((st.flame ?? FLAME_START) / 100, 0, 1), 16, dt);
    const flame = lim(st.flame ?? FLAME_START, 0, 100);
    updateFlameBarFx(this.flameFx, dt, {
      fill: this.flameFill,
      tier: st.flameTier ?? getFlameTier(flame),
      flame,
      s: this.s,
      reduceMotion: this.reduceMotion,
    });
    if (st.level > this.level) {
      // Đổ đầy thanh trước rồi mới sang cấp mới.
      this.xpFill = ease(this.xpFill, 1, 16, dt);
      if (this.xpFill > 0.985) { this.level = st.level; this.xpFill = 0; this.levelUp = 1; }
    } else {
      this.xpFill = ease(this.xpFill, lim(st.xp / st.xpNext, 0, 1), 10, dt);
    }
    this.hurt = Math.max(0, this.hurt - dt * 3);
    this.healed = Math.max(0, this.healed - dt * 1.8);
    this.enReady = Math.max(0, this.enReady - dt * 2.4);
    this.flameTierFlash = Math.max(0, this.flameTierFlash - dt * 1.8);
    this.gain = Math.max(0, this.gain - dt * 3);
    this.levelUp = Math.max(0, this.levelUp - dt * 1.1);
  }

  /** Khung pixel có góc khuyết. */
  private frameBox(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rim: string) {
    const u = Math.max(1.5, 2 * this.s);
    g.fillStyle = H.ink;
    g.fillRect(x + u, y, w - u * 2, h); g.fillRect(x, y + u, w, h - u * 2);
    g.fillStyle = rim;
    g.fillRect(x + u, y + u, w - u * 2, h - u * 2);
    g.fillStyle = H.track;
    g.fillRect(x + u * 2, y + u * 2, w - u * 4, h - u * 4);
    return { x: x + u * 2, y: y + u * 2, w: w - u * 4, h: h - u * 4, u };
  }

  private fillBar(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string[], speed: number) {
    if (w <= 0.2) return;
    g.fillStyle = c[1]; g.fillRect(x, y, w, h);
    g.fillStyle = c[0]; g.fillRect(x, y, w, h * 0.3);
    g.fillStyle = c[2]; g.fillRect(x, y + h * 0.74, w, h * 0.26);
    // Vệt sáng chạy chéo dạng bậc thang pixel
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    const gap = 120 * this.s, off = (this.time * speed) % gap;
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let sx = x - gap + off; sx < x + w + gap; sx += gap) {
      for (let i = 0; i < 4; i++) g.fillRect(sx - i * h * 0.22, y + (i * h) / 4, 7 * this.s, h / 4 + 0.5);
    }
    g.restore();
    g.fillStyle = H.white;
    g.globalAlpha = 0.75; g.fillRect(x + w - Math.min(2, w), y, Math.min(2, w), h); g.globalAlpha = 1;
  }

  private ticks(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number) {
    g.fillStyle = 'rgba(8,10,8,0.55)';
    for (let i = 1; i < n; i++) g.fillRect(Math.round(x + (w * i) / n), y, 1.5, h);
  }

  private label(
    g: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: CanvasTextAlign = 'center',
    maxW?: number
  ) {
    const fontPx = this.compact ? Math.max(11, Math.round(size)) : Math.round(size);
    g.font = `700 ${fontPx}px "JetBrains Mono", ui-monospace, monospace`;
    g.textAlign = align; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(5,6,5,0.9)';
    if (maxW && maxW > 0) {
      g.strokeText(text, x, y + 0.5, maxW);
      g.fillStyle = color; g.fillText(text, x, y + 0.5, maxW);
    } else {
      g.strokeText(text, x, y + 0.5);
      g.fillStyle = color; g.fillText(text, x, y + 0.5);
    }
  }

  private icon(g: CanvasRenderingContext2D, art: string[], cx: number, cy: number, px: number, main: string, light: string) {
    const w = art[0].length, h = art.length;
    art.forEach((row, y) => {
      for (let x = 0; x < w; x++) {
        if (row[x] === '.') continue;
        g.fillStyle = row[x] === '+' ? light : main;
        g.fillRect(cx + (x - w / 2) * px, cy + (y - h / 2) * px, px + 0.4, px + 0.4);
      }
    });
  }

  private drawTop() {
    const g = this.tg, s = this.s, st = this.state;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.topW, this.topH);
    let y = 0;
    if (this.opt.difficulty) {
      const diffFontPx = this.compact ? Math.max(11, Math.round(10 * s)) : Math.round(9 * s);
      g.font = `700 ${diffFontPx}px "Chakra Petch", system-ui, sans-serif`;
      const tw = Math.min(this.topW - 2, g.measureText(this.opt.difficulty).width + 18 * s);
      const bh = this.compact ? 16 * s : 13 * s;
      this.frameBox(g, 0, 0, tw, bh, H.bronze);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = H.gold;
      g.fillText(this.opt.difficulty, tw / 2, bh / 2 + 0.5, Math.max(20, tw - 8 * s));
      y = bh + 2 * s;
    }
    const box = 24 * s, barX = box + 3 * s, barW = this.topW - barX - 4 * s;
    const low = st.hp / st.maxHp <= 0.3;
    const shake = Math.sin(this.time * 85) * this.hurt * 3 * s;

    // ── MÁU (+ KHIÊN) ──
    const shieldAmt = Math.max(0, Math.round(st.shield ?? 0));
    const hasShield = shieldAmt > 0 || this.shieldFill > 0.004;
    g.save();
    g.translate(shake, 0);
    const pulse = low ? (Math.sin(this.time * 8) + 1) / 2 : 0;
    const rim = this.hurt > 0.5 ? H.white : hasShield ? H.shield[1] : pulse > 0.5 ? H.hp[0] : H.edge;
    this.frameBox(g, 0, y, box, box, rim);
    const beat = Math.pow(Math.max(0, Math.sin(this.time * (low ? 9 : 4))), 6) * 0.18;
    this.icon(g, HEART, box / 2, y + box / 2, 1.55 * s * (1 + beat), H.hp[1], H.white);
    const a = this.frameBox(g, barX, y, barW, box, rim);
    const hpTarget = lim(st.hp / st.maxHp, 0, 1);
    if (this.hpTrail > this.hpFill) { g.fillStyle = H.hpTrail; g.fillRect(a.x, a.y, a.w * this.hpTrail, a.h); }
    if (hpTarget > this.hpFill) { g.fillStyle = 'rgba(143,224,138,0.55)'; g.fillRect(a.x, a.y, a.w * hpTarget, a.h); }
    this.fillBar(g, a.x, a.y, a.w * this.hpFill, a.h, H.hp, 45);
    if (hasShield) {
      const sw = Math.round(a.w * lim(this.shieldFill, 0, 1));
      if (sw >= 1) {
        g.save();
        g.globalAlpha = 0.82;
        g.fillStyle = H.shield[1];
        g.fillRect(a.x, a.y, sw, Math.max(3, Math.round(a.h * 0.42)));
        g.globalAlpha = 0.96;
        g.fillStyle = H.shield[0];
        g.fillRect(a.x, a.y, sw, Math.max(1.5, Math.round(2 * s)));
        g.fillRect(a.x + sw - Math.min(2, sw), a.y, Math.min(2, sw), a.h);
        g.globalAlpha = 0.32;
        g.fillStyle = H.shield[2];
        g.fillRect(a.x, a.y, sw, a.h);
        g.restore();
      }
    }
    this.ticks(g, a.x, a.y, a.w, a.h, 10);
    if (this.healed > 0) {
      g.globalAlpha = this.healed * 0.45; g.fillStyle = H.heal; g.fillRect(a.x, a.y, a.w * this.hpFill, a.h); g.globalAlpha = 1;
    }
    const hpText = shieldAmt > 0
      ? (this.compact
          ? `${Math.ceil(st.hp)}+${shieldAmt}/${Math.round(st.maxHp)}`
          : `${Math.ceil(st.hp)} (+${shieldAmt}) / ${Math.round(st.maxHp)} ${this.opt.labels.hp}`)
      : (this.compact
          ? `${Math.ceil(st.hp)}/${Math.round(st.maxHp)}`
          : `${Math.ceil(st.hp)} / ${Math.round(st.maxHp)} ${this.opt.labels.hp}`);
    this.label(g, hpText, a.x + a.w / 2, a.y + a.h / 2, 11.5 * s, H.white, 'center', Math.max(20, a.w - 4));
    g.restore();

    // ── NĂNG LƯỢNG ──
    const ey = y + box + 3 * s, eh = (this.compact ? 18 : 17) * s;
    const lowEn = st.energy < this.opt.dashCost;
    this.frameBox(g, 0, ey, box, eh, this.enReady > 0.3 ? H.white : H.edge);
    this.icon(g, BOLT, box / 2, ey + eh / 2, 1.3 * s, lowEn ? H.enLow[1] : H.en[1], lowEn ? H.enLow[0] : H.en[0]);
    const b = this.frameBox(g, barX, ey, barW * 0.86, eh, this.enReady > 0.3 ? H.white : H.edge);
    if (this.enTrail > this.enFill) { g.fillStyle = 'rgba(255,246,220,0.45)'; g.fillRect(b.x, b.y, b.w * this.enTrail, b.h); }
    this.fillBar(g, b.x, b.y, b.w * this.enFill, b.h, lowEn ? H.enLow : H.en, 80);
    this.ticks(g, b.x, b.y, b.w, b.h, Math.max(1, Math.round(1 / this.opt.dashCost)));
    g.fillStyle = H.white; g.fillRect(b.x + b.w * this.opt.dashCost - 1, ey, 2, eh);
    if (this.enReady > 0) { g.globalAlpha = this.enReady * 0.55; g.fillStyle = H.white; g.fillRect(b.x, b.y, b.w * this.enFill, b.h); g.globalAlpha = 1; }
    this.label(g, `${Math.round(st.energy * 100)}%`, b.x + b.w / 2, b.y + b.h / 2, 9.5 * s, H.white, 'center', Math.max(20, b.w - 4));

    // ── LỬA ──
    const fy = ey + eh + 3 * s;
    const fh = (this.compact ? 18 : 17) * s;
    const flameVal = Math.max(0, Math.min(100, Math.round(st.flame ?? FLAME_START)));
    const tier: FlameTier = st.flameTier ?? getFlameTier(flameVal);
    const tierLabel =
      this.opt.labels.flameTiers?.[tier] ??
      (tier === 'blazing' ? 'Bùng' : tier === 'burning' ? 'Cháy' : 'Tàn');
    const flameLabel = `${tierLabel} ${flameVal}`;
    const fBox = drawFlameBar(g, this.flameFx, {
      x: 0,
      y: fy,
      boxW: box,
      barX,
      barW,
      h: fh,
      s,
      fill: this.flameFill,
      flame: flameVal,
      tier,
      tierFlash: this.flameTierFlash,
      reduceMotion: this.reduceMotion,
      label: flameLabel,
      pal: { ember: H.flameEmber, burning: H.flameBurn, blazing: H.flameBlaze },
      rim: { ember: H.edge, burning: H.bronze },
      white: H.white,
      gold: H.gold,
      frameBox: (...a) => this.frameBox(...a),
      drawLabel: (...a) => this.label(...a),
    });
    if (st.flameCharging) {
      const blinkAlpha = this.reduceMotion
        ? 1
        : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.time * 10));
      const prevFont = g.font;
      g.font = this.flameFont;
      const labelW = Math.min(Math.max(20, fBox.w - 4), g.measureText(flameLabel).width);
      const arrowX = Math.min(fBox.x + fBox.w - 6 * s, fBox.x + fBox.w / 2 + labelW / 2 + 6 * s);
      g.save();
      g.globalAlpha = blinkAlpha;
      this.label(g, '▲', arrowX, fBox.y + fBox.h / 2, 8 * s, H.white, 'center');
      g.restore();
      g.font = prevFont;
    }
  }

  private drawBottom() {
    const g = this.bg, s = this.s, st = this.state;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.botW, this.botH);
    const h = this.botH, badge = 48 * s, barX = badge + 4 * s, barH = 18 * s, barY = (h - barH) / 2;
    const flash = this.levelUp;

    const lv = this.frameBox(g, 0, 0, badge, h, flash > 0.4 ? H.white : H.bronze);
    if (flash > 0) { g.globalAlpha = flash * 0.6; g.fillStyle = H.bronze; g.fillRect(lv.x, lv.y, lv.w, lv.h); g.globalAlpha = 1; }
    this.label(g, `Lv${this.level}`, badge / 2, h / 2, 12 * s * (1 + flash * 0.18), H.gold);

    const a = this.frameBox(g, barX, barY, this.botW - barX, barH, flash > 0.4 ? H.gold : H.edge);
    const w = a.w * this.xpFill;
    this.fillBar(g, a.x, a.y, w, a.h, H.xp, 60);
    this.ticks(g, a.x, a.y, a.w, a.h, 10);
    if (this.gain > 0 && w > 1) {
      // Hạt ngọc bắn ra ở đầu thanh khi nhặt XP
      g.fillStyle = H.xp[0]; g.globalAlpha = this.gain;
      for (let i = 0; i < 6; i++) {
        const d = (1 - this.gain) * 22 * s;
        g.fillRect(a.x + w + Math.cos(i * 1.9) * d, a.y + a.h / 2 + Math.sin(i * 2.7) * d * 0.5, 3 * s, 3 * s);
      }
      g.globalAlpha = 1;
    }
    if (flash > 0) {
      g.globalAlpha = flash * 0.7; g.fillStyle = H.gold; g.fillRect(a.x, a.y, a.w, a.h);
      g.globalAlpha = flash; g.fillStyle = H.white;
      g.fillRect(a.x + a.w * (1 - flash), a.y, 18 * s, a.h);
      g.globalAlpha = 1;
    }
    const shown = st.level > this.level ? st.xpNext : st.xp;
    this.label(g, `${this.opt.labels.xp} ${Math.floor(shown)} / ${Math.round(st.xpNext)}`, a.x + a.w / 2, a.y + a.h / 2, 10.5 * s, H.white, 'center', Math.max(20, a.w - 4));
  }
}
