import { useEffect, useRef } from 'react';

interface AnimatedLogoBannerProps {
  subtitle: string;
  compact: boolean;
  align?: 'left' | 'center';
  widthPx?: number;
  heightPx?: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  decay: number;
  color: string;
}

const LOGO_LETTERS = ['A', 'S', 'H', 'V', 'I', 'G', 'I', 'L'];

export function AnimatedLogoBanner({
  subtitle,
  compact,
  align = 'left',
  widthPx,
  heightPx,
}: AnimatedLogoBannerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<EmberParticle[]>([]);
  const subtitleRef = useRef(subtitle);

  subtitleRef.current = subtitle;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let cachedAshGrad: CanvasGradient | null = null;
    let cachedVigilGrad: CanvasGradient | null = null;
    let cachedMetricsKey = '';

    const spawnEmber = (x: number, y: number) => {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 14,
        vy: -(16 + Math.random() * 26),
        size: Math.random() < 0.6 ? 2 : 3,
        life: 1,
        decay: 0.75 + Math.random() * 0.55,
        color: Math.random() < 0.3 ? '#fef9c3' : Math.random() < 0.75 ? '#fbbf24' : '#f97316',
      });
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const time = now * 0.001;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const fontSize = compact ? 24 : 34;
      const charSpacing = fontSize * 1.12;
      const wordSpan = (LOGO_LETTERS.length - 1) * charSpacing + fontSize * 0.9;
      const marginX = align === 'left' ? 6 : (w - wordSpan) * 0.5;
      const startX = marginX + fontSize * 0.45;
      const baseTextY = compact ? 22 : 31;

      const metricsKey = `${fontSize}:${baseTextY}`;
      if (metricsKey !== cachedMetricsKey) {
        cachedMetricsKey = metricsKey;
        cachedAshGrad = ctx.createLinearGradient(0, baseTextY - fontSize * 0.5, 0, baseTextY + fontSize * 0.5);
        cachedAshGrad.addColorStop(0, '#ffffff');
        cachedAshGrad.addColorStop(0.65, '#f1f5f9');
        cachedAshGrad.addColorStop(1, '#cbd5e1');

        cachedVigilGrad = ctx.createLinearGradient(0, baseTextY - fontSize * 0.5, 0, baseTextY + fontSize * 0.5);
        cachedVigilGrad.addColorStop(0, '#fef08a');
        cachedVigilGrad.addColorStop(0.5, '#fbbf24');
        cachedVigilGrad.addColorStop(1, '#ea580c');
      }

      ctx.font = `bold ${fontSize}px "Press Start 2P", "Chakra Petch", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const sweepCycle = (time % 3.4) / 3.4;
      const sweepX = startX - 60 + sweepCycle * (wordSpan + 120);

      for (let idx = 0; idx < LOGO_LETTERS.length; idx++) {
        const ch = LOGO_LETTERS[idx];
        const isVigil = idx >= 3;
        const waveY = Math.sin(time * 2.8 - idx * 0.55) * (compact ? 1.2 : 1.8);
        const lx = startX + idx * charSpacing;
        const ly = baseTextY + waveY;

        if (isVigil && particlesRef.current.length < 28 && Math.random() < dt * 7) {
          spawnEmber(lx + (Math.random() - 0.5) * 14, ly + fontSize * 0.35);
        }

        // Crisp 3D pixel bevel drop shadow (no blurry halo box)
        ctx.fillStyle = isVigil ? '#78350f' : '#1e293b';
        ctx.fillText(ch, lx, ly + (compact ? 3 : 4));
        ctx.fillStyle = '#07080b';
        ctx.fillText(ch, lx + 1, ly + (compact ? 4 : 5));

        ctx.lineWidth = compact ? 3.5 : 5;
        ctx.strokeStyle = '#07080b';
        ctx.strokeText(ch, lx, ly);

        ctx.fillStyle = isVigil ? cachedVigilGrad! : cachedAshGrad!;
        ctx.fillText(ch, lx, ly);

        const distToSweep = Math.abs(lx - sweepX);
        if (distToSweep < 38) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(1 - distToSweep / 38) * 0.55})`;
          ctx.fillText(ch, lx, ly);
        }
      }

      // Subtle drifting ember specks above letters
      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life * 0.85);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      const subText = subtitleRef.current;
      const subLeft = marginX + 2;
      const minSubWidth = compact ? 248 : 120;
      const subRight = Math.min(w - 6, Math.max(marginX + wordSpan - 2, subLeft + minSubWidth));
      const subWidth = Math.max(minSubWidth, subRight - subLeft);
      const subY = baseTextY + (compact ? 25 : 37);
      const subFontSize = compact ? 11 : 12.5;
      ctx.font = `700 ${subFontSize}px "Chakra Petch", "Be Vietnam Pro", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#07080b';
      ctx.fillStyle = '#e2e8f0';

      // Spread subtitle characters cleanly beneath ASHVIGIL with >= 11px readability
      const rawChars = subText.split('');
      const charCount = Math.max(2, rawChars.length - 1);
      ctx.textAlign = 'center';
      const stepX = (subWidth - 8) / charCount;
      for (let i = 0; i < rawChars.length; i++) {
        const cx = subLeft + 4 + i * stepX;
        const ch = rawChars[i];
        if (ch === ' ') continue;
        ctx.strokeText(ch, cx, subY);
        ctx.fillText(ch, cx, subY);
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [compact, align]);

  return (
    <div
      className={`relative select-none pointer-events-none ${
        widthPx && heightPx
          ? ''
          : compact
            ? 'w-[248px] h-[58px]'
            : 'w-[344px] sm:w-[376px] h-[84px]'
      }`}
      style={widthPx && heightPx ? { width: `${widthPx}px`, height: `${heightPx}px` } : undefined}
      aria-label={`ASHVIGIL — ${subtitle}`}
    >
      <canvas
        ref={canvasRef}
        width={compact ? 276 : 376}
        height={compact ? 62 : 84}
        className="w-full h-full block"
      />
    </div>
  );
}
