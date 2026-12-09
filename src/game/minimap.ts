/**
 * PIXEL SWARM — Bản đồ nhỏ góc trên phải (Canvas2D, không phụ thuộc thư viện).
 *
 *   const map = new Minimap(wrapperEl, { world: { x: 0, y: 0, width: 2000, height: 2000 }, torches });
 *   map.setState({ player: { x, y, dirX, dirY }, enemies, hearts }); // truyền tham chiếu, không cần copy
 *   map.reservedWidth();  // px tính từ mép phải: đặt nút tạm dừng, đồng hồ bên trái mốc này
 *   map.destroy();
 */
import { computeSafeCornerCss, computeSafeEdgeCss } from './viewport';

export interface MapPoint { x: number; y: number }
export interface MapEnemy extends MapPoint { kind: 'normal' | 'elite' | 'boss' }
export interface MinimapState {
  player: MapPoint & { dirX: number; dirY: number };
  enemies: ArrayLike<MapEnemy>;
  hearts?: ArrayLike<MapPoint>;
  bonfire?: MapPoint | null;
}
export interface MinimapOptions {
  world: { x: number; y: number; width: number; height: number };
  torches?: MapPoint[];
  isRotated?: () => boolean;
}

const M = {
  ink: '#070907', bronzeDark: '#7a541f', bronze: '#d99b38', gold: '#f2cf7e', white: '#fffbe9',
  floorA: '#273026', floorB: '#2d372b', grout: '#1e251d', moss: '#48663a', mossLight: '#628648',
  wall: '#8b836b', wallDark: '#4f4a3c',
  enemy: '#ff5d52', elite: '#ff9d2e', boss: '#ff2f55', heart: '#8ff59a',
};
const TAU = Math.PI * 2;
const rnd = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Minimap {
  private root = document.createElement('div');
  private cv = document.createElement('canvas');
  private g = this.cv.getContext('2d')!;
  private terrain = document.createElement('canvas');
  private abort = new AbortController();
  private observer: ResizeObserver;
  private state: MinimapState | null = null;
  private raf = 0; private last = 0; private time = 0;
  private dpr = 1; private size = 90; private margin = 8; private pr = 0;
  private angle = -Math.PI / 2;
  private danger = 0; private bossFlash = 0; private hadBoss = false;

  constructor(container: HTMLElement, private opt: MinimapOptions) {
    this.root.style.cssText = 'position:absolute;inset:0;z-index:11;pointer-events:none;overflow:hidden;box-sizing:border-box;';
    this.cv.style.cssText = 'position:absolute;display:block;';
    this.cv.setAttribute('aria-hidden', 'true');
    this.root.append(this.cv);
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

  setState(state: MinimapState) { this.state = state; }
  setTorches(torches: MapPoint[]) { this.opt.torches = torches; }
  reservedWidth() { return this.pr + this.margin + this.size; }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.observer.disconnect();
    this.root.remove();
  }

  layout() {
    const w = this.root.offsetWidth, h = this.root.offsetHeight;
    if (w <= 0 || h <= 0) return;
    const compact = w < 960 || h < 520;
    const rotated = this.opt.isRotated?.() ?? false;
    const topCss = computeSafeEdgeCss(rotated ? 'right' : 'top', compact ? 8 : 12);
    const rightCss = computeSafeCornerCss(rotated ? 'br' : 'tr', compact ? 10 : 14);
    const botCss = computeSafeEdgeCss(rotated ? 'left' : 'bottom', compact ? 6 : 10);
    const leftCss = computeSafeCornerCss(rotated ? 'bl' : 'tl', compact ? 10 : 14);
    this.root.style.padding = `${topCss} ${rightCss} ${botCss} ${leftCss}`;
    const cs = getComputedStyle(this.root);
    const pt = parseFloat(cs.paddingTop) || 0;
    this.pr = parseFloat(cs.paddingRight) || 0;
    // Gọn hơn trên điện thoại/màn hình thấp, giữ nguyên kích thước máy tính.
    this.size = compact
      ? Math.round(Math.max(48, Math.min(80, Math.min(w * 0.082, h * 0.145))))
      : Math.round(Math.max(68, Math.min(108, Math.min(w, h) * 0.19)));
    this.margin = compact ? 6 : 8;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(this.size * this.dpr);
    if (this.cv.width !== px || this.cv.height !== px) {
      this.cv.width = this.cv.height = px;
    }
    Object.assign(this.cv.style, {
      width: `${this.size}px`, height: `${this.size}px`,
      left: `${w - this.pr - this.size}px`, top: `${pt}px`,
    });
    if (this.terrain.width !== 48) {
      this.paintTerrain();
    }
    if (this.size > 0) this.draw(0);
  }

  /** Đổi toạ độ thế giới sang toạ độ trên bản đồ. */
  private project(p: MapPoint) {
    const { world } = this.opt;
    const inner = this.size - 12;
    const k = inner / Math.max(world.width, world.height);
    return {
      x: 6 + (inner - world.width * k) / 2 + (p.x - world.x) * k,
      y: 6 + (inner - world.height * k) / 2 + (p.y - world.y) * k,
    };
  }

  /** Nền sân đá vẽ sẵn một lần, mỗi frame chỉ drawImage. */
  private paintTerrain() {
    const cells = 48;
    const t = this.terrain;
    t.width = t.height = cells;
    const g = t.getContext('2d')!;
    g.fillStyle = M.grout; g.fillRect(0, 0, cells, cells);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        g.fillStyle = rnd(x * 13 + y * 7) > 0.5 ? M.floorA : M.floorB;
        g.fillRect(x * 6, y * 6, 5, 5);
      }
    }
    // Mảng rêu
    for (let i = 0; i < 11; i++) {
      const cx = rnd(i + 1) * cells, cy = rnd(i + 31) * cells;
      for (let j = 0; j < 16; j++) {
        g.fillStyle = j % 5 === 0 ? M.mossLight : M.moss;
        g.globalAlpha = 0.75;
        g.fillRect(Math.round(cx + (rnd(i * 50 + j) - 0.5) * 8), Math.round(cy + (rnd(i * 90 + j) - 0.5) * 6), 1, 1);
      }
    }
    g.globalAlpha = 1;
    // Hoa văn cổ giữa sân
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      g.fillStyle = M.bronzeDark;
      g.fillRect(Math.round(24 + Math.cos(a) * 9), Math.round(24 + Math.sin(a) * 9), 1, 1);
    }
    g.fillRect(23, 18, 2, 12); g.fillRect(18, 23, 12, 2);
  }

  private frame = (now: number) => {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now; this.time += dt;
    if (this.size > 0) this.draw(dt);
    this.raf = requestAnimationFrame(this.frame);
  };

  private draw(dt: number) {
    const g = this.g, S = this.size, st = this.state;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, S, S);
    g.imageSmoothingEnabled = false;

    let boss = false;
    if (st) for (let i = 0; i < st.enemies.length; i++) if (st.enemies[i].kind === 'boss') { boss = true; break; }
    if (boss && !this.hadBoss) this.bossFlash = 1;
    this.hadBoss = boss;
    this.danger += ((boss ? 1 : 0) - this.danger) * (1 - Math.exp(-6 * dt));
    this.bossFlash = Math.max(0, this.bossFlash - dt * 1.4);

    g.save();
    g.beginPath(); g.rect(4, 4, S - 8, S - 8); g.clip();
    g.drawImage(this.terrain, 4, 4, S - 8, S - 8);

    // Đuốc bập bùng
    this.opt.torches?.forEach((t, i) => {
      const p = this.project(t);
      const f = 0.7 + Math.sin(this.time * 9 + i * 2.1) * 0.2 + Math.sin(this.time * 23 + i) * 0.1;
      g.fillStyle = M.bronze;
      g.globalAlpha = 0.2 * f;
      g.fillRect(p.x - 4, p.y - 4, 8, 8);
      g.globalAlpha = f;
      g.fillStyle = M.gold;
      g.fillRect(p.x - 1, p.y - 1.5 - f, 2, 2 + f);
      g.globalAlpha = 1;
    });

    if (st) {
      const hearts = st.hearts;
      if (hearts) for (let i = 0; i < hearts.length; i++) {
        const p = this.project(hearts[i]);
        const r = 2.5 + Math.sin(this.time * 6 + i) * 0.8;
        g.fillStyle = M.ink; g.fillRect(p.x - r - 1, p.y - 2, r * 2 + 2, 4); g.fillRect(p.x - 2, p.y - r - 1, 4, r * 2 + 2);
        g.fillStyle = M.heart; g.fillRect(p.x - r, p.y - 1, r * 2, 2); g.fillRect(p.x - 1, p.y - r, 2, r * 2);
      }

      if (st.bonfire) {
        const p = this.project(st.bonfire);
        const pulse = 0.75 + Math.sin(this.time * 7) * 0.25;
        const r = Math.max(2.6, S * 0.034);
        g.save();
        g.translate(p.x, p.y);
        g.rotate(Math.PI / 4);
        g.fillStyle = M.ink;
        g.fillRect(-r - 1, -r - 1, (r + 1) * 2, (r + 1) * 2);
        g.fillStyle = '#f97316';
        g.globalAlpha = pulse;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.fillStyle = M.gold;
        g.globalAlpha = 1;
        g.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
        g.restore();
      }

      this.drawPlayer(g, st.player, dt);

      // Quái vẽ sau người chơi nên không bao giờ bị tam giác che mất.
      const dot = Math.max(2, S * 0.028);
      for (let i = 0; i < st.enemies.length; i++) {
        const e = st.enemies[i];
        if (e.kind === 'boss') continue;
        const p = this.project(e);
        if (e.kind === 'elite') {
          g.save(); g.translate(p.x, p.y); g.rotate(Math.PI / 4);
          g.fillStyle = M.ink; g.fillRect(-dot, -dot, dot * 2, dot * 2);
          g.fillStyle = M.elite; g.fillRect(-dot + 1, -dot + 1, dot * 2 - 2, dot * 2 - 2);
          g.restore();
        } else {
          g.fillStyle = M.enemy; g.fillRect(p.x - dot / 2, p.y - dot / 2, dot, dot);
        }
      }
      for (let i = 0; i < st.enemies.length; i++) {
        if (st.enemies[i].kind !== 'boss') continue;
        const p = this.project(st.enemies[i]);
        const wave = (this.time * 1.4) % 1;
        g.strokeStyle = M.boss; g.lineWidth = 1.5; g.globalAlpha = 1 - wave;
        g.beginPath(); g.arc(p.x, p.y, 4 + wave * S * 0.14, 0, TAU); g.stroke();
        g.globalAlpha = 1;
        const u = Math.max(1.3, S * 0.017);
        ['#...#', '#####', '#.#.#', '#####', '.#.#.'].forEach((row, y) => {
          for (let x = 0; x < 5; x++) {
            if (row[x] !== '#') continue;
            g.fillStyle = M.ink; g.fillRect(p.x + (x - 2.5) * u - 1, p.y + (y - 2.5) * u - 1, u + 2, u + 2);
          }
        });
        ['#...#', '#####', '#.#.#', '#####', '.#.#.'].forEach((row, y) => {
          for (let x = 0; x < 5; x++) {
            if (row[x] === '#') { g.fillStyle = y < 2 ? M.gold : M.boss; g.fillRect(p.x + (x - 2.5) * u, p.y + (y - 2.5) * u, u + 0.3, u + 0.3); }
          }
        });
      }
    }

    // Viền tối trong lòng bản đồ để chấm quái nổi hơn
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(4, 4, S - 8, S - 8);
    g.restore();
    this.drawFrame(g);
  }

  private drawPlayer(g: CanvasRenderingContext2D, player: MinimapState['player'], dt: number) {
    const p = this.project(player);
    if (player.dirX || player.dirY) {
      const target = Math.atan2(player.dirY, player.dirX);
      const diff = Math.atan2(Math.sin(target - this.angle), Math.cos(target - this.angle));
      this.angle += diff * (1 - Math.exp(-18 * dt));
    }
    const wave = (this.time * 0.9) % 1;
    g.strokeStyle = M.gold; g.lineWidth = 1; g.globalAlpha = (1 - wave) * 0.65;
    g.beginPath(); g.arc(p.x, p.y, 3 + wave * this.size * 0.09, 0, TAU); g.stroke();
    g.globalAlpha = 1;
    const r = Math.max(3.6, this.size * 0.047);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(this.angle);
    g.beginPath(); g.moveTo(r * 1.15, 0); g.lineTo(-r * 0.85, -r * 0.8); g.lineTo(-r * 0.4, 0); g.lineTo(-r * 0.85, r * 0.8); g.closePath();
    g.lineJoin = 'miter'; g.strokeStyle = M.ink; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = M.white; g.fill();
    g.fillStyle = M.bronze;
    g.beginPath(); g.moveTo(r * 1.15, 0); g.lineTo(-r * 0.85, r * 0.8); g.lineTo(-r * 0.4, 0); g.closePath(); g.fill();
    g.restore();
  }

  private drawFrame(g: CanvasRenderingContext2D) {
    const S = this.size, red = this.danger;
    const pulse = (Math.sin(this.time * 7) + 1) / 2;
    const box = (i: number, w: number, color: string) => {
      g.strokeStyle = color; g.lineWidth = w; g.strokeRect(i, i, S - i * 2, S - i * 2);
    };
    box(1, 2, M.ink);
    box(3, 2, M.bronzeDark);
    box(4.5, 1, M.ink);
    if (red > 0.01) { g.globalAlpha = red * (0.45 + pulse * 0.55); box(3, 2, M.boss); g.globalAlpha = 1; }

    // Hai vệt sáng chạy quanh viền, có đuôi mờ dần
    const side = S - 6, total = side * 4;
    const speed = 0.2 + red * 0.35;
    const at = (d: number) => {
      d = ((d % total) + total) % total;
      if (d < side) return [3 + d, 3];
      if (d < side * 2) return [S - 3, 3 + d - side];
      if (d < side * 3) return [S - 3 - (d - side * 2), S - 3];
      return [3, S - 3 - (d - side * 3)];
    };
    for (let c = 0; c < 2; c++) {
      const head = this.time * speed * total + (c * total) / 2;
      for (let i = 15; i >= 0; i--) {
        const [x, y] = at(head - i * 2.2);
        g.globalAlpha = 1 - i / 16;
        g.fillStyle = i === 0 ? M.white : red > 0.5 ? M.boss : M.gold;
        g.fillRect(x - 1.25, y - 1.25, 2.5, 2.5);
      }
    }
    g.globalAlpha = 1;

    // Đinh ngọc ở 4 góc
    [[3.5, 3.5], [S - 3.5, 3.5], [S - 3.5, S - 3.5], [3.5, S - 3.5]].forEach(([x, y], i) => {
      const glow = (Math.sin(this.time * 3 - i * 1.57) + 1) / 2;
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4);
      g.fillStyle = M.ink; g.fillRect(-3.5, -3.5, 7, 7);
      g.fillStyle = red > 0.5 ? M.boss : M.bronze; g.fillRect(-2.3, -2.3, 4.6, 4.6);
      g.globalAlpha = glow; g.fillStyle = M.white; g.fillRect(-1.2, -1.2, 2.4, 2.4);
      g.restore();
    });

    if (this.bossFlash > 0) {
      g.globalAlpha = this.bossFlash * 0.45; g.fillStyle = M.boss; g.fillRect(4, 4, S - 8, S - 8); g.globalAlpha = 1;
    }
  }
}
