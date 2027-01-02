import React, { useEffect, useRef } from 'react';
import { GLOSSY_ASSETS } from '../data/foodArtAssets';

/**
 * Bright, lively sunlit Phnom Penh market street backdrop with warm golden sun motes
 * and gentle festival petals. Freezes cleanly on Pause and draws a single calm frame
 * under prefers-reduced-motion.
 */
export function StreetBackdropCanvas({
  decorLevel,
  paused,
  isFestivalDay = false,
  isMonsoon = false,
  festiveDecorLevel = 0,
  reducedMotion = false,
}: {
  decorLevel: number;
  paused: boolean;
  isFestivalDay?: boolean;
  isMonsoon?: boolean;
  festiveDecorLevel?: number;
  reducedMotion?: boolean;
}): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const stateRef = useRef<{
    motes: Array<{ x: number; y: number; r: number; sp: number; ph: number }>;
    petals: Array<{
      x: number;
      y: number;
      sz: number;
      vy: number;
      vx: number;
      rot: number;
      vr: number;
      color: string;
    }>;
    rain: Array<{ x: number; y: number; len: number; speed: number; alpha: number }>;
    simTime: number;
  } | null>(null);

  if (!stateRef.current) {
    stateRef.current = {
      motes: Array.from({ length: 14 }, (_, i) => ({
        x: (i * 0.077 + 0.05) % 1,
        y: (i * 0.13 + 0.1) % 0.88,
        r: 1.4 + (i % 3) * 0.7,
        sp: 0.012 + (i % 4) * 0.004,
        ph: i * 1.15,
      })),
      petals: Array.from({ length: 18 }, (_, i) => ({
        x: (i * 0.061 + 0.04) % 1,
        y: (i * 0.097 + 0.02) % 0.96,
        sz: 3.4 + (i % 3) * 1.3,
        vy: 0.044 + (i % 4) * 0.012,
        vx: (i % 2 === 0 ? 1 : -1) * (0.012 + (i % 3) * 0.005),
        rot: i * 0.9,
        vr: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.4),
        color: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#fb923c' : '#fecdd3',
      })),
      rain: Array.from({ length: 38 }, (_, i) => ({
        x: (i * 0.067 + (i % 5) * 0.031) % 1.12,
        y: (i * 0.089 + (i % 3) * 0.14) % 1.05,
        len: 15 + (i % 4) * 5,
        speed: 0.95 + (i % 5) * 0.18,
        alpha: 0.24 + (i % 4) * 0.08,
      })),
      simTime: 0,
    };
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced =
      reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 1;
    let height = 1;
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      const st = stateRef.current!;
      const isPaused = pausedRef.current;

      if (!isPaused && !reduced) {
        st.simTime += dt;
      }
      const ts = st.simTime;

      ctx.clearRect(0, 0, width, height);

      if (isMonsoon) {
        // Cool tropical monsoon overcast atmospheric wash
        const stormGrad = ctx.createLinearGradient(0, 0, 0, height);
        stormGrad.addColorStop(0, 'rgba(30, 58, 95, 0.34)');
        stormGrad.addColorStop(0.55, 'rgba(51, 86, 128, 0.20)');
        stormGrad.addColorStop(1, 'rgba(30, 41, 59, 0.14)');
        ctx.fillStyle = stormGrad;
        ctx.fillRect(0, 0, width, height);
      } else {
        // Cheerful sunny warm Phnom Penh morning/golden-hour sunlight bloom
        const wash = ctx.createRadialGradient(
          width * 0.72,
          height * 0.1,
          16,
          width * 0.72,
          height * 0.1,
          width * 0.56
        );
        wash.addColorStop(
          0,
          `rgba(255, 236, 168, ${0.24 + decorLevel * 0.025 + (isFestivalDay ? 0.08 : 0) + festiveDecorLevel * 0.02})`
        );
        wash.addColorStop(0.55, 'rgba(255, 206, 108, 0.08)');
        wash.addColorStop(1, 'rgba(255, 206, 108, 0)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, width, height);
      }

      // Sparkling sunlit dust motes drifting lazily (suppressed during heavy monsoon rain)
      if (!reduced && !isMonsoon) {
        st.motes.forEach((m) => {
          if (!isPaused) {
            m.y -= m.sp * dt;
            if (m.y < -0.05) m.y = 0.94;
          }
          ctx.fillStyle = 'rgba(255, 252, 224, 0.62)';
          ctx.beginPath();
          ctx.arc(m.x * width + Math.sin(ts + m.ph) * 5, m.y * height, m.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Lightweight diagonal translucent monsoon rain streaks
      if (isMonsoon) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.35;
        for (let i = 0; i < st.rain.length; i++) {
          const r = st.rain[i];
          if (!isPaused && !reduced) {
            r.y += r.speed * dt;
            r.x -= r.speed * 0.24 * dt;
            if (r.y > 1.08) {
              r.y = -0.08;
              r.x = (((r.x + 0.37) % 1.12) + 1.12) % 1.12;
            }
            if (r.x < -0.06) r.x += 1.12;
          }
          const rx = r.x * width;
          const ry = r.y * height;
          ctx.strokeStyle = `rgba(219, 234, 254, ${r.alpha})`;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - r.len * 0.26, ry + r.len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Khmer New Year / festive golden marigold petals
      if (!reduced && (isFestivalDay || festiveDecorLevel >= 2)) {
        const activePetals = isFestivalDay ? st.petals.length : 8;
        ctx.save();
        ctx.globalAlpha = isFestivalDay ? 0.85 : 0.56;
        for (let i = 0; i < activePetals; i++) {
          const pt = st.petals[i];
          if (!isPaused) {
            pt.y += pt.vy * dt;
            pt.x += (pt.vx + Math.sin(ts * 1.4 + i) * 0.01) * dt;
            pt.rot += pt.vr * dt;
            if (pt.y > 1.04) {
              pt.y = -0.04;
              pt.x = (((i * 0.083 + ts * 0.03) % 1) + 1) % 1;
            }
            if (pt.x > 1.04) pt.x = -0.04;
            if (pt.x < -0.04) pt.x = 1.04;
          }
          ctx.save();
          ctx.translate(pt.x * width, pt.y * height);
          ctx.rotate(pt.rot);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.sz, pt.sz * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const handleResize = () => {
      resize();
      if (reduced) {
        draw(performance.now());
      }
    };

    window.addEventListener('resize', handleResize);

    if (reduced) {
      draw(performance.now());
    } else {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [decorLevel, festiveDecorLevel, isFestivalDay, isMonsoon, reducedMotion]);

  return (
    <div className="street-backdrop-layer" aria-hidden="true">
      <img
        src={GLOSSY_ASSETS.streetBackdrop}
        alt=""
        className="street-bg-art"
        draggable={false}
      />
      <div className="street-bg-scrim" />
      <canvas ref={canvasRef} className="street-canvas" />
    </div>
  );
}
