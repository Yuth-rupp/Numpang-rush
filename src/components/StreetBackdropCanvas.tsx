import React, { useEffect, useRef } from 'react';
import streetGoldenHourImg from '../assets/images/street_golden_hour.webp';

interface StreetVehicle {
  type: 'tuk' | 'moto';
  dir: 1 | -1;
  x: number;
  laneY: number;
  speed: number;
  color: string;
  accent: string;
}

interface StreetWalker {
  dir: 1 | -1;
  x: number;
  laneY: number;
  speed: number;
  scale: number;
  stridePhase: number;
  shirt: string;
  pants: string;
  prop: 'none' | 'tote' | 'parasol';
}

/**
 * Golden-hour Phnom Penh boulevard matching title_cart_hero:
 * Soft depth-blurred sunlit shophouses, passing motos & tuk-tuks,
 * strolling sidewalk walkers with natural stride bob, and warm floating sun motes.
 * Freezes cleanly on Pause and draws a single calm static frame under prefers-reduced-motion.
 */
export function StreetBackdropCanvas({
  decorLevel,
  paused,
  isFestivalDay = false,
  festiveDecorLevel = 0,
}: {
  decorLevel: number;
  paused: boolean;
  isFestivalDay?: boolean;
  festiveDecorLevel?: number;
}): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const stateRef = useRef<{
    vehicles: StreetVehicle[];
    walkers: StreetWalker[];
    motes: Array<{ x: number; y: number; r: number; sp: number; ph: number }>;
    petals: Array<{ x: number; y: number; sz: number; vy: number; vx: number; rot: number; vr: number; color: string }>;
    simTime: number;
  } | null>(null);

  if (!stateRef.current) {
    stateRef.current = {
      motes: Array.from({ length: 12 }, (_, i) => ({
        x: (i * 0.087 + 0.06) % 1,
        y: (i * 0.14 + 0.12) % 0.85,
        r: 1.1 + (i % 3) * 0.55,
        sp: 0.01 + (i % 4) * 0.0035,
        ph: i * 1.2,
      })),
      petals: Array.from({ length: 18 }, (_, i) => ({
        x: (i * 0.061 + 0.04) % 1,
        y: (i * 0.097 + 0.02) % 0.96,
        sz: 3.2 + (i % 3) * 1.3,
        vy: 0.042 + (i % 4) * 0.012,
        vx: (i % 2 === 0 ? 1 : -1) * (0.012 + (i % 3) * 0.005),
        rot: i * 0.9,
        vr: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.4),
        color: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#fb923c' : '#fecdd3',
      })),
      vehicles: [
        { type: 'tuk', dir: 1, x: 0.18, laneY: 0.84, speed: 0.026, color: '#5c3c28', accent: '#c98838' },
        { type: 'moto', dir: -1, x: 0.78, laneY: 0.78, speed: 0.062, color: '#6b4228', accent: '#e09a42' },
        { type: 'moto', dir: 1, x: -0.08, laneY: 0.81, speed: 0.054, color: '#4d3629', accent: '#d97736' },
      ],
      walkers: [
        {
          dir: 1,
          x: 0.14,
          laneY: 0.72,
          speed: 0.018,
          scale: 0.92,
          stridePhase: 0.4,
          shirt: '#7a4b2c',
          pants: '#3a2417',
          prop: 'tote',
        },
        {
          dir: -1,
          x: 0.64,
          laneY: 0.7,
          speed: 0.016,
          scale: 0.86,
          stridePhase: 2.1,
          shirt: '#8b3e28',
          pants: '#362116',
          prop: 'parasol',
        },
        {
          dir: 1,
          x: 0.88,
          laneY: 0.74,
          speed: 0.021,
          scale: 0.96,
          stridePhase: 4.0,
          shirt: '#5e462d',
          pants: '#2f1d13',
          prop: 'none',
        },
        {
          dir: -1,
          x: 0.36,
          laneY: 0.69,
          speed: 0.015,
          scale: 0.82,
          stridePhase: 1.2,
          shirt: '#694e36',
          pants: '#342016',
          prop: 'tote',
        },
      ],
      simTime: 0,
    };
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

      // Gentle upper-left warm golden-hour sun & lantern bloom
      const wash = ctx.createRadialGradient(
        width * 0.15,
        height * 0.14,
        16,
        width * 0.15,
        height * 0.14,
        width * 0.58
      );
      wash.addColorStop(
        0,
        `rgba(255, 212, 118, ${0.18 + decorLevel * 0.03 + (isFestivalDay ? 0.08 : 0) + festiveDecorLevel * 0.025})`
      );
      wash.addColorStop(0.55, 'rgba(242, 177, 52, 0.06)');
      wash.addColorStop(1, 'rgba(242, 177, 52, 0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);

      // Soft-focus strolling Phnom Penh sidewalk walkers
      ctx.save();
      ctx.globalAlpha = 0.34;
      st.walkers.forEach((w) => {
        if (!isPaused && !reduced) {
          w.x += w.dir * w.speed * dt;
          if (w.dir > 0 && w.x > 1.08) w.x = -0.08;
          if (w.dir < 0 && w.x < -0.08) w.x = 1.08;
        }
        const stride = reduced ? 0 : Math.sin(ts * 6.2 + w.stridePhase);
        const bob = reduced ? 0 : Math.abs(stride) * 2.1;
        const wx = w.x * width;
        const wy = w.laneY * height - bob;

        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(w.dir * w.scale, w.scale);

        // Soft ground shadow
        ctx.fillStyle = 'rgba(30, 14, 6, 0.32)';
        ctx.beginPath();
        ctx.ellipse(0, 12 + bob, 6.5, 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Striding legs
        ctx.strokeStyle = w.pants;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-1, 2);
        ctx.lineTo(-1 + stride * 4.2, 11);
        ctx.moveTo(1, 2);
        ctx.lineTo(1 - stride * 4.2, 11);
        ctx.stroke();

        // Torso
        ctx.fillStyle = w.shirt;
        ctx.beginPath();
        ctx.roundRect(-4.2, -9.5, 8.4, 12.5, 3.2);
        ctx.fill();

        // Head
        ctx.fillStyle = '#4c2d1b';
        ctx.beginPath();
        ctx.arc(0.4, -13.2, 3.4, 0, Math.PI * 2);
        ctx.fill();

        // Market tote or sun parasol
        if (w.prop === 'tote') {
          ctx.fillStyle = '#b97a3a';
          ctx.beginPath();
          ctx.roundRect(3.2, -1.5, 5.2, 6.2, 1.4);
          ctx.fill();
        } else if (w.prop === 'parasol') {
          ctx.strokeStyle = '#3b2416';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(2.5, -5);
          ctx.lineTo(4, -20);
          ctx.stroke();
          ctx.fillStyle = '#c97636';
          ctx.beginPath();
          ctx.arc(4, -19.5, 8.5, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      });
      ctx.restore();

      // Subtle soft-focus passing tuk-tuk & moto silhouettes
      ctx.save();
      ctx.globalAlpha = 0.34;
      st.vehicles.forEach((v) => {
        if (!isPaused && !reduced) {
          v.x += v.dir * v.speed * dt;
          if (v.dir > 0 && v.x > 1.16) v.x = -0.16;
          if (v.dir < 0 && v.x < -0.16) v.x = 1.16;
        }
        const vx = v.x * width;
        const vy = v.laneY * height + (reduced ? 0 : Math.sin(ts * 7.5 + v.laneY * 22) * 0.55);
        ctx.save();
        ctx.translate(vx, vy);
        ctx.scale(v.dir, 1);

        // Warm golden headlight bokeh
        const hg = ctx.createRadialGradient(15, -4, 1, 20, -4, 20);
        hg.addColorStop(0, 'rgba(255, 240, 180, 0.78)');
        hg.addColorStop(1, 'rgba(255, 240, 180, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(17, -4, 20, 0, Math.PI * 2);
        ctx.fill();

        if (v.type === 'tuk') {
          // Phnom Penh remorque canopy & carriage
          ctx.fillStyle = v.accent;
          ctx.beginPath();
          ctx.roundRect(-18, -16, 22, 4, 2);
          ctx.fill();
          ctx.fillStyle = v.color;
          ctx.beginPath();
          ctx.roundRect(-17, -12, 32, 11, 3);
          ctx.fill();
          ctx.fillStyle = '#3b2416';
          ctx.beginPath();
          ctx.arc(-10, 1, 3.2, 0, Math.PI * 2);
          ctx.arc(9, 1, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Phnom Penh scooter/moto + rider silhouette
          ctx.fillStyle = v.color;
          ctx.beginPath();
          ctx.roundRect(-9, -6, 18, 5, 2.2);
          ctx.fill();
          // Rider torso & helmet
          ctx.fillStyle = '#472a19';
          ctx.beginPath();
          ctx.roundRect(-4.5, -13, 7, 8, 2.5);
          ctx.fill();
          ctx.fillStyle = v.accent;
          ctx.beginPath();
          ctx.arc(-0.5, -15.5, 3, 0, Math.PI * 2);
          ctx.fill();
          // Wheels
          ctx.fillStyle = '#2d1a0f';
          ctx.beginPath();
          ctx.arc(-6.5, 0.5, 2.7, 0, Math.PI * 2);
          ctx.arc(6.8, 0.5, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
      ctx.restore();

      // Sunlit golden dust motes drifting lazily
      if (!reduced) {
        st.motes.forEach((m) => {
          if (!isPaused) {
            m.y -= m.sp * dt;
            if (m.y < -0.05) m.y = 0.94;
          }
          ctx.fillStyle = 'rgba(255, 244, 210, 0.42)';
          ctx.beginPath();
          ctx.arc(m.x * width + Math.sin(ts + m.ph) * 4, m.y * height, m.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Khmer New Year drifting golden marigold & blossom petals
      if (!reduced && (isFestivalDay || festiveDecorLevel >= 2)) {
        const activePetals = isFestivalDay ? st.petals.length : 8;
        ctx.save();
        ctx.globalAlpha = isFestivalDay ? 0.78 : 0.48;
        for (let i = 0; i < activePetals; i++) {
          const pt = st.petals[i];
          if (!isPaused) {
            pt.y += pt.vy * dt;
            pt.x += (pt.vx + Math.sin(ts * 1.4 + i) * 0.01) * dt;
            pt.rot += pt.vr * dt;
            if (pt.y > 1.04) {
              pt.y = -0.04;
              pt.x = ((i * 0.083 + ts * 0.03) % 1 + 1) % 1;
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
  }, [decorLevel, festiveDecorLevel, isFestivalDay]);

  return (
    <div className="street-backdrop-layer" aria-hidden="true">
      <img
        src={streetGoldenHourImg}
        alt=""
        className="street-bg-art"
        draggable={false}
      />
      <div className="street-bg-scrim" />
      <canvas ref={canvasRef} className="street-canvas" />
    </div>
  );
}
