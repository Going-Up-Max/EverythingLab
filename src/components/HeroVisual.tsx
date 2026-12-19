import { useRef } from 'react';
import { useCanvas, pointerPos } from '../hooks/useCanvas';
import { TAU } from '../lib/utils';

interface Comet { x: number; y: number; vx: number; vy: number; trail: [number, number][]; life: number }
const BODIES = [
  { r: 0.2, s: 1.6, size: 4, c: '#22d3ee' }, { r: 0.32, s: 1.05, size: 6, c: '#a78bfa' },
  { r: 0.45, s: 0.7, size: 7, c: '#f472b6' }, { r: 0.6, s: 0.45, size: 5, c: '#34d399' }, { r: 0.76, s: 0.3, size: 8, c: '#ffb02e' },
];

/** Tiny gravity toy for the hero: click or tap anywhere to launch a comet that orbits the glowing core. */
export function HeroVisual() {
  const comets = useRef<Comet[]>([]);
  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, t, dt) => {
    const light = document.documentElement.dataset.theme === 'light';
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2;
    const ink = light ? '30,40,100' : '200,215,255';
    // core glow
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.22);
    g.addColorStop(0, '#fff6cf'); g.addColorStop(0.35, '#ffb02e'); g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 0.22, 0, TAU); ctx.fill();
    for (const b of BODIES) {
      ctx.strokeStyle = `rgba(${ink},.14)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, b.r * R, 0, TAU); ctx.stroke();
      const a = t * b.s + b.r * 9;
      const x = cx + Math.cos(a) * b.r * R, y = cy + Math.sin(a) * b.r * R;
      ctx.fillStyle = b.c; ctx.shadowColor = b.c; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, y, b.size, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    }
    // comets: simple inverse-square pull toward the core (semi-implicit Euler, small substeps)
    const GM = 9000 * (R / 250) ** 3;
    for (const c of comets.current) {
      const steps = 4; const h2 = dt / steps;
      for (let k = 0; k < steps; k++) {
        const dx = cx - c.x, dy = cy - c.y; const d2 = Math.max(dx * dx + dy * dy, 400); const d = Math.sqrt(d2);
        const ax = (GM / d2) * (dx / d), ay = (GM / d2) * (dy / d);
        c.vx += ax * h2; c.vy += ay * h2; c.x += c.vx * h2; c.y += c.vy * h2;
      }
      c.life -= dt; c.trail.push([c.x, c.y]); if (c.trail.length > 70) c.trail.shift();
      const alpha = Math.max(0, Math.min(1, c.life / 3));
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = 1; i < c.trail.length; i++) {
        ctx.strokeStyle = `rgba(${light ? '10,127,153' : '160,240,255'},${(i / c.trail.length) * 0.8 * alpha})`;
        ctx.beginPath(); ctx.moveTo(c.trail[i - 1][0], c.trail[i - 1][1]); ctx.lineTo(c.trail[i][0], c.trail[i][1]); ctx.stroke();
      }
      ctx.fillStyle = light ? '#0a7f99' : '#e6fbff'; ctx.beginPath(); ctx.arc(c.x, c.y, 3.2, 0, TAU); ctx.fill();
    }
    comets.current = comets.current.filter((c) => c.life > 0 && Math.hypot(c.x - cx, c.y - cy) < R * 2.2);
  }, { animate: true, aspect: 1 });

  const launch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current; if (!c) return;
    const { x, y } = pointerPos(e, c);
    const w = c.clientWidth, cx = w / 2, cy = w / 2, R = w / 2;
    const dx = x - cx, dy = y - cy; const d = Math.max(30, Math.hypot(dx, dy));
    const GM = 9000 * (R / 250) ** 3;
    const v = Math.sqrt(GM / d) * (0.7 + Math.random() * 0.45);  // a bit under/over circular speed -> ellipses
    comets.current.push({ x, y, vx: (-dy / d) * v, vy: (dx / d) * v, trail: [], life: 9 });
    if (comets.current.length > 10) comets.current.shift();
    if (!playing) setPlaying(true);
  };

  return (
    <div className="hero-visual">
      <canvas ref={ref} onPointerDown={launch} role="img" aria-label="Interactive orbit animation. Click or tap to launch a comet that circles the glowing core." />
      <span className="hero-hint">Tap to launch a comet ☄️</span>
    </div>
  );
}
