/**
 * PIXEL SWARM — Điều khiển cảm ứng Canvas2D (Joystick cố định tại điểm chạm + Nút Lướt/Chạy).
 *
 * - Chạm bất cứ đâu ở nửa trái: khung joystick hiện tại đó (kẹp giữ trong nửa trái & safe area) rồi ĐỨNG YÊN đến khi nhả tay.
 * - Chỉ núm di chuyển; kéo xa thì núm dừng ở mép và vẫn giữ đúng hướng từ điểm chạm ban đầu (origin).
 * - Chạm nhẹ chưa kéo trả về (0, 0).
 * - Nút Lướt/Chạy bên phải hoạt động đa chạm độc lập: chạm lướt ngay, giữ >= 0.22s chuyển chạy.
 */
import { computeSafeCornerCss, computeSafeEdgeCss } from './viewport';

export interface TouchControlsOptions {
  onMove: (x: number, y: number) => void;
  onDash: () => boolean | void;
  onSprint: (on: boolean) => void;
  dashCost?: number;
  bottomReserve?: number | (() => number);
  haptics?: boolean;
  isRotated?: () => boolean;
  labels?: { dash: string; sprint: string; hint: string };
}

interface Particle {
  on: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
}

interface SpringState {
  x: number;
  v: number;
}

const C = {
  ink: '#080a08',
  stoneDark: '#141713',
  stone: '#222722',
  stoneLight: '#333a31',
  edge: '#595241',
  bronzeDark: '#8a5f22',
  bronze: '#d99b38',
  gold: '#f2cf7e',
  white: '#fff6dc',
  red: '#b93838',
};

const DEADZONE = 0.12;
const HOLD_TO_SPRINT = 0.22;
const MAX_PARTICLES = 64;
const STICK_EXTENT = 1.42;
const TAU = Math.PI * 2;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const damp = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt);

function stepSpring(s: SpringState, target: number, k: number, c: number, dt: number) {
  const n = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (-k * (s.x - target) - c * s.v) * h;
    s.x += s.v * h;
  }
}

const makePool = (): Particle[] =>
  Array.from({ length: MAX_PARTICLES }, () => ({
    on: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    max: 1,
    size: 2,
  }));

function emit(
  pool: Particle[],
  x: number,
  y: number,
  vx: number,
  vy: number,
  life: number,
  size: number
) {
  for (const p of pool) {
    if (p.on) continue;
    p.on = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.life = life;
    p.max = life;
    p.size = size;
    return;
  }
}

function drawPool(g: CanvasRenderingContext2D, pool: Particle[], dt: number, color: string) {
  g.fillStyle = color;
  for (const p of pool) {
    if (!p.on) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.on = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const a = p.life / p.max;
    g.globalAlpha = a;
    const s = Math.max(1, p.size * a);
    g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
  }
  g.globalAlpha = 1;
}

function pixelDisc(
  cells: number,
  color: (r: number, nx: number, ny: number) => string | null
): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = cells;
  const g = cv.getContext('2d')!;
  const half = cells / 2;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const nx = (x + 0.5 - half) / half;
      const ny = (y + 0.5 - half) / half;
      const r = Math.hypot(nx, ny);
      if (r > 1) continue;
      const c = color(r, nx, ny);
      if (c) {
        g.fillStyle = c;
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  return cv;
}

const noise = (a: number, b: number) => {
  const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

const stickBase = () =>
  pixelDisc(48, (r, x, y) => {
    if (r > 0.95) return C.ink;
    if (r > 0.88) return y < -x ? C.edge : C.stoneLight;
    if (r > 0.84) return C.ink;
    if (r > 0.52 && r < 0.57) return C.bronzeDark;
    if (r < 0.5) return 'rgba(8,10,8,0.72)';
    return noise(x, y) > 0.8 ? 'rgba(51,58,49,0.9)' : 'rgba(24,27,23,0.85)';
  });

const stickKnob = () =>
  pixelDisc(22, (r, x, y) => {
    if (r > 0.88) return C.ink;
    if (r > 0.68) return y < -x ? C.gold : C.bronzeDark;
    if (r > 0.56) return C.ink;
    if (Math.abs(x) + Math.abs(y) < 0.4) return y < -x ? C.white : C.gold;
    return y < -x ? C.stoneLight : C.stone;
  });

const buttonFace = () =>
  pixelDisc(36, (r, x, y) => {
    if (r > 0.92) return C.ink;
    if (r > 0.82) return y < -x ? C.edge : C.stoneLight;
    if (noise(y, x) > 0.84) return C.stone;
    return y < -0.25 ? '#1d211c' : C.stoneDark;
  });

const DASH_ICON = [
  '++....++....',
  '+++...+++...',
  '.+++...+++..',
  '..+++...+++.',
  '.###...###..',
  '###...###...',
  '##....##....',
];

export class TouchControls {
  private root = document.createElement('div');
  private zone = document.createElement('div');
  private hit = document.createElement('div');
  private stickCv = document.createElement('canvas');
  private btnCv = document.createElement('canvas');
  private sg = this.stickCv.getContext('2d')!;
  private bg = this.btnCv.getContext('2d')!;
  private art: { base: HTMLCanvasElement; knob: HTMLCanvasElement; face: HTMLCanvasElement };
  private abort = new AbortController();
  private observer: ResizeObserver;
  private opt: Required<TouchControlsOptions>;

  private raf = 0;
  private last = 0;
  private time = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private R = 60;
  private B = 48;
  private pad = { t: 0, r: 0, b: 0, l: 0 };
  private home = { x: 0, y: 0 };
  private center = { x: 0, y: 0 };
  private origin = { x: 0, y: 0 };
  private stickId: number | null = null;
  private knob = { x: 0, y: 0 };
  private knobX: SpringState = { x: 0, v: 0 };
  private knobY: SpringState = { x: 0, v: 0 };
  private glow = 0;
  private ripple = 1;
  private trail = makePool();

  private btnId: number | null = null;
  private held = 0;
  private sprinting = false;
  private sprintLocked = false;
  private press: SpringState = { x: 0, v: 0 };
  private energy = 1;
  private shownEnergy = 1;
  private cooldown = 0;
  private burst = 1;
  private readyFlash = 1;
  private deny = 0;
  private embers = makePool();

  constructor(container: HTMLElement, options: TouchControlsOptions) {
    this.art = { base: stickBase(), knob: stickKnob(), face: buttonFace() };
    this.opt = {
      dashCost: 0.25,
      bottomReserve: 36,
      haptics: true,
      isRotated: () => false,
      labels: { dash: 'LƯỚT', sprint: 'CHẠY', hint: 'GIỮ ĐỂ CHẠY' },
      ...options,
    };

    const base =
      'position:absolute;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;';
    this.root.style.cssText = base + 'inset:0;z-index:20;pointer-events:none;overflow:hidden;';
    this.zone.style.cssText = base + 'left:0;top:0;width:50%;height:100%;pointer-events:auto;';
    this.zone.setAttribute('data-testid', 'touch-joystick-zone');
    this.hit.style.cssText = base + 'border-radius:50%;pointer-events:auto;';
    this.hit.setAttribute('role', 'button');
    this.hit.setAttribute('data-testid', 'touch-dash-btn');
    this.hit.setAttribute('aria-label', this.opt.labels.dash);
    this.stickCv.style.cssText = base + 'left:0;top:0;pointer-events:none;will-change:transform;';
    this.btnCv.style.cssText = base + 'left:0;top:0;pointer-events:none;';

    this.root.append(this.zone, this.stickCv, this.btnCv, this.hit);
    container.appendChild(this.root);

    this.bind();
    this.observer = new ResizeObserver(() => this.layout());
    this.observer.observe(this.root);
    this.layout();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.time += dt;
    if (this.btnId !== null) {
      this.held += dt;
      if (this.energy <= 0.01 && this.sprinting) {
        this.sprintLocked = true;
      }
      this.setSprint(this.held >= HOLD_TO_SPRINT && !this.sprintLocked && this.energy > 0.01);
    }
    if (this.w > 0 && this.h > 0) {
      this.drawStick(dt);
      this.drawButton(dt);
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  /** energy: 0..1 · cooldownLeft: 1 = vừa lướt, 0 = sẵn sàng */
  setState(energy: number, cooldownLeft: number) {
    const next = clamp(cooldownLeft, 0, 1);
    if (this.cooldown > 0 && next === 0) {
      this.readyFlash = 0;
    }
    this.energy = clamp(energy, 0, 1);
    this.cooldown = next;
  }

  setDashCost(dashCost: number) {
    this.opt.dashCost = dashCost;
  }

  setLabels(labels: { dash: string; sprint: string; hint: string }) {
    this.opt.labels = labels;
    this.hit.setAttribute('aria-label', labels.dash);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.release();
    this.abort.abort();
    this.observer.disconnect();
    this.root.remove();
  }

  layout() {
    const nextW = this.root.offsetWidth;
    const nextH = this.root.offsetHeight;
    if (nextW <= 0 || nextH <= 0) return;
    const prevW = this.w;
    const prevH = this.h;
    const prevDpr = this.dpr;
    this.w = nextW;
    this.h = nextH;

    const rotated = this.opt.isRotated();
    const topCss = computeSafeEdgeCss(rotated ? 'right' : 'top', 8);
    const rightCss = computeSafeCornerCss(rotated ? 'tr' : 'br', 10);
    const botCss = computeSafeEdgeCss(rotated ? 'left' : 'bottom', 6);
    const leftCss = computeSafeCornerCss(rotated ? 'br' : 'bl', 10);
    this.root.style.padding = `${topCss} ${rightCss} ${botCss} ${leftCss}`;
    const cs = getComputedStyle(this.root);
    this.pad = {
      t: parseFloat(cs.paddingTop) || 0,
      r: parseFloat(cs.paddingRight) || 0,
      b: parseFloat(cs.paddingBottom) || 0,
      l: parseFloat(cs.paddingLeft) || 0,
    };
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const short = Math.min(this.w, this.h);
    const fit = (this.w / 2 - this.pad.l) / (STICK_EXTENT * 2);
    this.R = Math.min(clamp(short * 0.145, 42, 68), fit);
    this.B = clamp(short * 0.12, 36, 56);
    const m = clamp(short * 0.015, 2, 8);
    const res = this.opt.bottomReserve;
    const bottom = this.h - this.pad.b - (typeof res === 'function' ? res() : res) - m;
    this.home = this.keepLeft(this.pad.l + m + this.R * STICK_EXTENT, bottom - this.R * STICK_EXTENT);
    this.center = { ...this.home };
    this.size(this.stickCv, this.R * 3.2);
    this.size(this.btnCv, this.B * 3.2);
    const bx = this.w - this.pad.r - m - this.B * 1.15;
    const by = bottom - this.B * 1.15;
    this.btnCv.style.transform = `translate3d(${bx - this.B * 1.6}px,${by - this.B * 1.6}px,0)`;
    const hr = this.B * 1.2;
    Object.assign(this.hit.style, {
      left: `${bx - hr}px`,
      top: `${by - hr}px`,
      width: `${hr * 2}px`,
      height: `${hr * 2}px`,
    });
    if (prevW !== this.w || prevH !== this.h || prevDpr !== this.dpr) {
      this.release();
    }
    this.drawStick(0);
    this.drawButton(0);
  }

  private size(cv: HTMLCanvasElement, css: number) {
    const px = Math.round(css * this.dpr);
    if (cv.width !== px || cv.height !== px) {
      cv.width = cv.height = px;
    }
    cv.style.width = cv.style.height = `${css}px`;
  }

  private bind() {
    const o = { signal: this.abort.signal };
    this.zone.addEventListener(
      'pointerdown',
      (e) => {
        if (this.stickId !== null) return;
        e.preventDefault();
        this.stickId = e.pointerId;
        this.capture(this.zone, e.pointerId);
        const p = this.local(e);
        // Chạm đâu đặt gốc tại đó và giữ cố định đến khi nhả tay; chỉ chạm chưa kéo thì (0, 0).
        this.origin = { ...p };
        this.center = this.keepLeft(p.x, p.y);
        this.ripple = 0;
        this.drag(p.x, p.y);
      },
      o
    );

    this.zone.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerId !== this.stickId) return;
        const p = this.local(e);
        this.drag(p.x, p.y);
      },
      o
    );

    this.hit.addEventListener(
      'pointerdown',
      (e) => {
        if (this.btnId !== null) return;
        e.preventDefault();
        this.btnId = e.pointerId;
        this.capture(this.hit, e.pointerId);
        this.held = 0;
        this.sprintLocked = false;
        this.dash();
      },
      o
    );

    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      this.zone.addEventListener(
        type,
        (e) => {
          if (e.pointerId === this.stickId) this.releaseStick();
        },
        o
      );
      this.hit.addEventListener(
        type,
        (e) => {
          if (e.pointerId === this.btnId) this.releaseButton();
        },
        o
      );
    }

    window.addEventListener(
      'resize',
      () =>
        requestAnimationFrame(() => {
          if (!this.abort.signal.aborted) this.layout();
        }),
      o
    );
    window.addEventListener(
      'ashvigil-safe-area',
      () =>
        requestAnimationFrame(() => {
          if (!this.abort.signal.aborted) this.layout();
        }),
      o
    );
    window.addEventListener('blur', () => this.release(), o);
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.release();
      },
      o
    );
    this.root.addEventListener('contextmenu', (e) => e.preventDefault(), o);
  }

  private capture(el: HTMLElement, id: number) {
    try {
      el.setPointerCapture(id);
    } catch {
      /* Pointer may already be released */
    }
  }

  private local(e: PointerEvent) {
    const r = this.root.getBoundingClientRect();
    return this.opt.isRotated()
      ? { x: e.clientY - r.top, y: r.right - e.clientX }
      : { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /** Giữ toàn bộ hình joystick trong nửa trái và vùng an toàn. */
  private keepLeft(x: number, y: number) {
    const e = this.R * STICK_EXTENT;
    return {
      x: clamp(x, this.pad.l + e, this.w / 2 - e),
      y: clamp(y, this.pad.t + e, this.h - this.pad.b - e),
    };
  }

  private drag(px: number, py: number) {
    const max = this.R * 0.58;
    const dx = px - this.origin.x;
    const dy = py - this.origin.y;
    const d = Math.hypot(dx, dy);
    const k = d > max ? max / d : 1;
    this.knob.x = dx * k;
    this.knob.y = dy * k;
    const mag = Math.min(1, d / max);
    if (mag < DEADZONE || d <= 0.0001) {
      this.opt.onMove(0, 0);
      return;
    }
    const out = (mag - DEADZONE) / (1 - DEADZONE);
    this.opt.onMove((dx / d) * out, (dy / d) * out);
  }

  private releaseStick() {
    if (this.stickId === null) return;
    this.stickId = null;
    this.knobX = { x: this.knob.x, v: 0 };
    this.knobY = { x: this.knob.y, v: 0 };
    this.knob = { x: 0, y: 0 };
    this.opt.onMove(0, 0);
  }

  private releaseButton() {
    this.btnId = null;
    this.setSprint(false);
  }

  release() {
    this.releaseStick();
    this.releaseButton();
  }

  private dash() {
    const ok = this.opt.onDash() !== false;
    if (!ok) {
      this.deny = 1;
      return;
    }
    this.burst = 0;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const v = this.B * (2 + (i % 3) * 0.6);
      emit(
        this.embers,
        Math.cos(a) * this.B * 0.8,
        Math.sin(a) * this.B * 0.8,
        Math.cos(a) * v,
        Math.sin(a) * v,
        0.38,
        5
      );
    }
    if (this.opt.haptics) navigator.vibrate?.(14);
  }

  private setSprint(on: boolean) {
    if (on === this.sprinting) return;
    this.sprinting = on;
    this.opt.onSprint(on);
  }

  private drawStick(dt: number) {
    const g = this.sg;
    const R = this.R;
    const active = this.stickId !== null;
    const half = R * 1.6;
    if (!active) {
      this.center.x = damp(this.center.x, this.home.x, 10, dt);
      this.center.y = damp(this.center.y, this.home.y, 10, dt);
      stepSpring(this.knobX, 0, 420, 24, dt);
      stepSpring(this.knobY, 0, 420, 24, dt);
    }
    const kx = active ? this.knob.x : this.knobX.x;
    const ky = active ? this.knob.y : this.knobY.x;
    const mag = Math.min(1, Math.hypot(kx, ky) / (R * 0.58));
    const angle = Math.atan2(ky, kx);
    this.glow = damp(this.glow, active ? 1 : 0, 14, dt);
    this.stickCv.style.transform = `translate3d(${this.center.x - half}px,${this.center.y - half}px,0)`;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, half * 2, half * 2);
    g.translate(half, half);
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 0.7 + this.glow * 0.3;
    g.drawImage(this.art.base, -R, -R, R * 2, R * 2);

    const spin = this.time * (0.25 + mag * 1.6);
    const px = Math.max(2, R * 0.05);
    for (let i = 0; i < 16; i++) {
      const a = spin + (i / 16) * TAU;
      g.fillStyle = i % 4 === 0 ? C.gold : C.edge;
      g.fillRect(Math.cos(a) * R * 0.75 - px / 2, Math.sin(a) * R * 0.75 - px / 2, px, px);
    }

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      const lit = mag > DEADZONE ? Math.max(0, Math.cos(angle - a)) * mag : 0;
      g.save();
      g.rotate(a);
      g.translate(R * (1.24 + lit * 0.07), 0);
      g.globalAlpha = 0.65 + lit * 0.35;
      g.fillStyle = lit > 0.5 ? C.gold : C.bronzeDark;
      for (let j = -2; j <= 2; j++) {
        g.fillRect((2 - Math.abs(j)) * px - px, j * px - px / 2, px, px);
      }
      g.restore();
    }

    if (this.ripple < 1) {
      this.ripple = Math.min(1, this.ripple + dt * 3);
      g.globalAlpha = 1 - this.ripple;
      g.strokeStyle = C.gold;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, R * (0.45 + this.ripple * 0.85), 0, TAU);
      g.stroke();
      g.globalAlpha = 1;
    }

    drawPool(g, this.trail, dt, C.bronze);
    const k = R * (0.42 - this.glow * 0.02 + Math.sin(this.time * 2.4) * 0.008 * (1 - this.glow));
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath();
    g.arc(kx * 0.9, ky * 0.9 + R * 0.08, k, 0, TAU);
    g.fill();
    g.drawImage(this.art.knob, kx - k, ky - k, k * 2, k * 2);

    if (mag > DEADZONE) {
      for (let i = -7; i <= 7; i++) {
        const a = angle + i * 0.085;
        const s = px * (1.9 - Math.abs(i) * 0.16);
        g.globalAlpha = mag * (1 - Math.abs(i) / 9);
        g.fillStyle = i === 0 ? C.white : C.bronze;
        g.fillRect(Math.cos(a) * R * 1.07 - s / 2, Math.sin(a) * R * 1.07 - s / 2, s, s);
      }
      if (Math.random() < dt * 40 * mag) {
        emit(this.trail, kx, ky, -Math.cos(angle) * R, -Math.sin(angle) * R, 0.3, px * 2);
      }
    }
    g.globalAlpha = 1;
  }

  private drawButton(dt: number) {
    const g = this.bg;
    const B = this.B;
    const half = B * 1.6;
    const down = this.btnId !== null;
    stepSpring(this.press, down ? 1 : 0, 600, 22, dt);
    this.shownEnergy = damp(this.shownEnergy, this.energy, 18, dt);
    this.deny = Math.max(0, this.deny - dt * 3.5);
    const low = this.energy < this.opt.dashCost;

    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, half * 2, half * 2);
    g.translate(half + Math.sin(this.time * 70) * this.deny * B * 0.09, half);
    g.imageSmoothingEnabled = false;

    if (this.sprinting) {
      if (Math.random() < dt * 45) {
        const a = Math.random() * TAU;
        emit(
          this.embers,
          Math.cos(a) * B,
          Math.sin(a) * B,
          -B * (1 + Math.random()),
          -B * Math.random(),
          0.45,
          5
        );
      }
      g.strokeStyle = C.gold;
      g.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = this.time * 7 + (i / 5) * TAU;
        g.globalAlpha = 0.75;
        g.beginPath();
        g.arc(0, 0, B * (1.3 + (i % 2) * 0.1), a, a + 0.42);
        g.stroke();
      }
      g.globalAlpha = 1;
    }

    const seg = Math.max(3, B * 0.1);
    const filled = this.shownEnergy * 24;
    for (let i = 0; i < 24; i++) {
      const a = -Math.PI / 2 + (i / 24) * TAU;
      g.save();
      g.rotate(a);
      g.fillStyle = C.ink;
      g.fillRect(B * 1.02, -seg * 0.75, seg * 1.5, seg * 1.5);
      const f = clamp(filled - i, 0, 1);
      g.globalAlpha = f > 0 ? 0.35 + f * 0.65 : 1;
      g.fillStyle =
        f > 0
          ? low
            ? C.red
            : i % 6 === Math.floor(this.time * 8) % 6
              ? C.gold
              : C.bronze
          : C.stoneLight;
      g.fillRect(B * 1.02 + 1.5, -seg * 0.75 + 1.5, seg * 1.5 - 3, seg * 1.5 - 3);
      g.restore();
    }

    g.save();
    g.rotate(-Math.PI / 2 + this.opt.dashCost * TAU);
    g.fillStyle = C.white;
    g.fillRect(B * 0.98, -1, seg * 2.1, 2);
    g.restore();

    const scale = 1 - this.press.x * 0.09;
    g.save();
    g.scale(scale, scale);
    g.drawImage(this.art.face, -B, -B, B * 2, B * 2);
    const u = (B * 0.82) / 12;
    const slide = this.sprinting
      ? Math.sin(this.time * 16) * u * 0.9
      : Math.sin(this.time * 2.6) * u * 0.3;
    const ready = this.sprinting || (this.cooldown === 0 && !low);

    DASH_ICON.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        g.fillStyle = !ready ? C.edge : row[x] === '+' ? C.gold : C.bronze;
        g.fillRect((x - 5) * u + slide, -B * 0.52 + y * u, u + 0.5, u + 0.5);
      }
    });

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = ready ? C.gold : '#9b927a';
    g.font = `700 ${Math.max(11, Math.round(B * 0.29))}px "Chakra Petch", system-ui, sans-serif`;
    g.fillText(this.sprinting ? this.opt.labels.sprint : this.opt.labels.dash, 0, B * 0.23, B * 1.45);
    g.fillStyle = '#b8ad8e';
    g.font = `600 ${Math.max(11, Math.round(B * 0.2))}px "Be Vietnam Pro", system-ui, sans-serif`;
    g.fillText(this.opt.labels.hint, 0, B * 0.52, B * 1.48);

    if (this.cooldown > 0) {
      g.fillStyle = 'rgba(4,5,4,0.62)';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, B * 0.82, -Math.PI / 2 + (1 - this.cooldown) * TAU, Math.PI * 1.5);
      g.fill();
    }
    if (this.deny > 0) {
      g.globalAlpha = this.deny * 0.5;
      g.fillStyle = C.red;
      g.beginPath();
      g.arc(0, 0, B * 0.82, 0, TAU);
      g.fill();
      g.globalAlpha = 1;
    }
    g.restore();

    this.ring(g, 'burst', dt, 2.8, C.gold, 0.9, 0.65);
    this.ring(g, 'readyFlash', dt, 2.4, C.white, 0.85, 0.45);
    drawPool(g, this.embers, dt, C.gold);
  }

  private ring(
    g: CanvasRenderingContext2D,
    key: 'burst' | 'readyFlash',
    dt: number,
    speed: number,
    color: string,
    from: number,
    grow: number
  ) {
    if (this[key] >= 1) return;
    this[key] = Math.min(1, this[key] + dt * speed);
    const t = this[key];
    const ease = 1 - (1 - t) ** 3;
    g.globalAlpha = 1 - t;
    g.strokeStyle = color;
    g.lineWidth = 2 + (1 - t) * 6;
    g.beginPath();
    g.arc(0, 0, this.B * (from + ease * grow), 0, TAU);
    g.stroke();
    g.globalAlpha = 1;
  }
}
