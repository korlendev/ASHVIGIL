import { useEffect, useRef } from 'react';

interface AnimatedLogoBannerProps {
  subtitle: string;
  compact: boolean;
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

export function AnimatedLogoBanner({ subtitle, compact }: AnimatedLogoBannerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<EmberParticle[]>([]);
  const burstRef = useRef(0);
  const subtitleRef = useRef(subtitle);

  subtitleRef.current = subtitle;

  const spawnEmber = (x: number, y: number, isBurst: boolean) => {
    const angle = isBurst
      ? Math.random() * Math.PI * 2
      : -Math.PI / 2 + (Math.random() - 0.5) * 0.75;
    const speed = isBurst ? 55 + Math.random() * 175 : 18 + Math.random() * 34;
    particlesRef.current.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: isBurst ? (Math.random() < 0.5 ? 4 : 3) : Math.random() < 0.6 ? 3 : 2,
      life: 1,
      decay: isBurst ? 0.02 + Math.random() * 0.02 : 0.014 + Math.random() * 0.014,
      color: Math.random() < 0.35 ? '#ffffff' : Math.random() < 0.72 ? '#fde047' : '#f97316',
    });
  };

  const triggerBurst = () => {
    burstRef.current = 1;
    const canvas = canvasRef.current;
    const w = canvas ? canvas.width : 520;
    const h = canvas ? canvas.height : 132;
    const cx = w * 0.5;
    const cy = h * 0.56;
    const count = compact ? 34 : 56;
    for (let i = 0; i < count; i++) {
      spawnEmber(cx + (Math.random() - 0.5) * (w * 0.62), cy + (Math.random() - 0.5) * 32, true);
    }
  };

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      triggerBurst();
    }, 220);

    let rafId = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      if (now - lastTs < 38) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      const time = now / 1000;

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
      const cx = w * 0.5;
      const topY = compact ? 8 : 14;

      if (burstRef.current > 0) {
        burstRef.current = Math.max(0, burstRef.current - dt * 2.1);
      }

      ctx.clearRect(0, 0, w, h);
      ctx.save();

      // 1. Warm radiant aura behind logo
      const burstScale = 1 + burstRef.current * 0.28;
      const auraR = (compact ? 145 : 225) * burstScale;
      const aura = ctx.createRadialGradient(cx, h * 0.56, 12, cx, h * 0.56, auraR);
      aura.addColorStop(0, `rgba(255, 195, 65, ${0.34 + burstRef.current * 0.35})`);
      aura.addColorStop(0.5, 'rgba(217, 119, 6, 0.14)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, h * 0.56, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Shockwave ellipse on burst
      if (burstRef.current > 0) {
        const ringR = (1 - burstRef.current) * (compact ? 155 : 230) + 32;
        ctx.strokeStyle = `rgba(254, 240, 138, ${burstRef.current * 0.82})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, h * 0.56, ringR * 1.25, ringR * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Dark beveled Crest Shield behind text
      const shieldW = compact ? w * 0.78 : w * 0.82;
      const shieldH = compact ? 62 : 98;
      const sx = cx - shieldW * 0.5;
      const sy = topY + (compact ? 8 : 12);

      ctx.fillStyle = 'rgba(13, 15, 20, 0.92)';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + shieldW, sy);
      ctx.lineTo(sx + shieldW - 10, sy + shieldH - 18);
      ctx.lineTo(cx, sy + shieldH + 6);
      ctx.lineTo(sx + 10, sy + shieldH - 18);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#d99b26';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Side metallic sword wings
      const wingW = compact ? 22 : 34;
      const wingY = sy + (compact ? 21 : 32);
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - wingW - 2, wingY, wingW, compact ? 7 : 9);
      ctx.fillRect(sx + shieldW + 2, wingY, wingW, compact ? 7 : 9);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - wingW + 1, wingY + 2, wingW - 5, 3);
      ctx.fillRect(sx + shieldW + 4, wingY + 2, wingW - 5, 3);

      // 3. Floating cracked glowing pixel Crown above shield
      const crownFloat = Math.sin(time * 3.2) * (compact ? 2 : 3.2);
      const crownY = topY - (compact ? 2 : 2) + crownFloat;
      const cp = compact ? 1.55 : 2.15;
      const crownLeft = cx - 10 * cp;

      const cGlow = ctx.createRadialGradient(cx, crownY + 10, 2, cx, crownY + 10, compact ? 22 : 32);
      cGlow.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
      cGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = cGlow;
      ctx.beginPath();
      ctx.arc(cx, crownY + 10, compact ? 22 : 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090a0d';
      ctx.fillRect(crownLeft - cp, crownY, 22 * cp, 13 * cp);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(crownLeft + 1 * cp, crownY + 3 * cp, 2 * cp, 7 * cp);
      ctx.fillRect(crownLeft + 3 * cp, crownY + 5 * cp, 3 * cp, 5 * cp);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(crownLeft + 6 * cp, crownY + 1 * cp, 3 * cp, 9 * cp);

      const crackAlpha = 0.65 + 0.35 * Math.sin(time * 8);
      ctx.fillStyle = `rgba(255, 255, 255, ${crackAlpha})`;
      ctx.fillRect(crownLeft + 9 * cp, crownY + 2 * cp, 1 * cp, 3 * cp);
      ctx.fillRect(crownLeft + 10 * cp, crownY + 5 * cp, 1 * cp, 3 * cp);
      ctx.fillRect(crownLeft + 9 * cp, crownY + 8 * cp, 1 * cp, 2 * cp);

      ctx.fillStyle = '#fde047';
      ctx.fillRect(crownLeft + 12 * cp, crownY + 2 * cp, 3 * cp, 8 * cp);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(crownLeft + 15 * cp, crownY + 6 * cp, 3 * cp, 4 * cp);
      ctx.fillRect(crownLeft + 18 * cp, crownY + 4 * cp, 2 * cp, 6 * cp);

      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(crownLeft + 1 * cp, crownY + 10 * cp, 8 * cp, 2 * cp);
      ctx.fillRect(crownLeft + 11 * cp, crownY + 10 * cp, 9 * cp, 2 * cp);

      // 4. Bright animated ASHVIGIL letters + metallic sweep glint
      const fontSize = compact ? 20 : 32;
      ctx.font = `bold ${fontSize}px "Press Start 2P", "Chakra Petch", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const charSpacing = fontSize * 1.12;
      const totalWidth = (LOGO_LETTERS.length - 1) * charSpacing;
      const startX = cx - totalWidth * 0.5;
      const baseTextY = sy + (compact ? 29 : 48);

      const sweepCycle = (time % 2.8) / 2.8;
      const sweepX = startX - 70 + sweepCycle * (totalWidth + 140);

      for (let idx = 0; idx < LOGO_LETTERS.length; idx++) {
        const ch = LOGO_LETTERS[idx];
        const isVigil = idx >= 3;
        const waveY = Math.sin(time * 4.2 - idx * 0.55) * (compact ? 2.1 : 3.4);
        const burstJump = burstRef.current * Math.sin((idx + 1) * 1.2) * (compact ? 5 : 8.5);
        const lx = startX + idx * charSpacing;
        const ly = baseTextY + waveY - Math.abs(burstJump);

        if (isVigil && Math.random() < 0.09 && particlesRef.current.length < 90) {
          spawnEmber(lx + (Math.random() - 0.5) * 14, ly + fontSize * 0.35, false);
        }

        // 3D beveled shadow extrusion
        ctx.fillStyle = isVigil ? '#7c2d12' : '#1e293b';
        ctx.fillText(ch, lx, ly + (compact ? 4 : 5));
        ctx.fillStyle = '#050608';
        ctx.fillText(ch, lx, ly + (compact ? 5.5 : 7));

        // Crisp dark outline
        ctx.lineWidth = compact ? 4 : 6;
        ctx.strokeStyle = '#07080b';
        ctx.strokeText(ch, lx, ly);

        // Bright silver / ember-gold gradient fill
        const grad = ctx.createLinearGradient(lx, ly - fontSize * 0.5, lx, ly + fontSize * 0.5);
        if (!isVigil) {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.55, '#f1f5f9');
          grad.addColorStop(1, '#94a3b8');
        } else {
          grad.addColorStop(0, '#fef9c3');
          grad.addColorStop(0.45, '#fbbf24');
          grad.addColorStop(1, '#ea580c');
        }

        ctx.save();
        ctx.shadowColor = isVigil ? 'rgba(251, 191, 36, 0.72)' : 'rgba(248, 250, 252, 0.42)';
        ctx.shadowBlur = (compact ? 8 : 13) + burstRef.current * 12;
        ctx.fillStyle = grad;
        ctx.fillText(ch, lx, ly);
        ctx.restore();

        const distToSweep = Math.abs(lx - sweepX);
        if (distToSweep < 42) {
          const glintAlpha = (1 - distToSweep / 42) * 0.85;
          ctx.fillStyle = `rgba(255, 255, 255, ${glintAlpha})`;
          ctx.fillText(ch, lx, ly);
        }
      }

      // 5. Subtitle with clean Vietnamese-safe Chakra Petch font
      const tagY = sy + shieldH - (compact ? 8 : 11);
      ctx.font = `700 ${compact ? 10 : 12}px "Chakra Petch", "Be Vietnam Pro", sans-serif`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#07080b';
      ctx.strokeText(subtitleRef.current, cx, tagY);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(subtitleRef.current, cx, tagY);

      // 6. Ember particles
      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 22 * dt;
        p.life -= p.decay * (dt * 60);
        if (p.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.clearTimeout(initialTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [compact]);

  return (
    <div
      className={`relative flex items-center justify-center select-none pointer-events-none ${
        compact ? 'w-[280px] h-[78px] mb-0' : 'w-full max-w-[500px] h-[116px] sm:h-[132px] mb-0.5'
      }`}
      aria-label={`ASHVIGIL — ${subtitle}`}
    >
      <canvas
        ref={canvasRef}
        width={compact ? 360 : 520}
        height={compact ? 88 : 136}
        className="w-full h-full block"
      />
    </div>
  );
}
