import { useRef, useState } from 'react';
import { Lab, Btn, PlayPause, Segmented, Select, Slider, Stat, StatRow, Toggle } from '../../components/controls';
import { useCanvas, pointerPos } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, clamp, deg, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text } from './_shared';

const POLE = 1.1, SOFT = 0.18, XMAX = 4.2, YMAX = 2.6;     // world units: the screen is 9 units wide
interface Compass { x: number; y: number }
const START: Compass[] = [{ x: -2.7, y: 1.5 }, { x: 0.2, y: -1.9 }, { x: 2.6, y: 0.9 }];

export default function Magnetism(_: ExperienceProps) {
  const [flip, setFlip] = useUrlState('flip', false);
  const [view, setView] = useUrlState<'lines' | 'filings'>('view', 'lines');
  const [strength, setStrength] = useUrlState('s', 50);
  const [earth, setEarth] = useUrlState('earth', false);
  const [cs, setCs] = useState<Compass[]>(START);
  const [sel, setSel] = useState(0);
  const th = useTheme();
  const phys = useRef({ ang: [0, 0, 0], vel: [0, 0, 0], drag: -1, init: false });
  const sgn = flip ? -1 : 1;          // +1: north pole on the right

  /** Field of a bar magnet modelled as a +pole and a -pole (inverse-square from each, softened near the poles). */
  const magField = (x: number, y: number): [number, number] => {
    let bx = 0, by = 0;
    for (const q of [1, -1]) {
      const dx = x - q * sgn * POLE, dy = y; const d2 = dx * dx + dy * dy + SOFT * SOFT; const inv = q / (d2 * Math.sqrt(d2));
      bx += dx * inv; by += dy * inv;
    }
    return [bx, by];
  };
  const total = (x: number, y: number): [number, number] => {
    const [mx, my] = magField(x, y); const k = strength / 10;
    return [mx * k, my * k + (earth ? 1 : 0)];
  };

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    const u = w / 9, cx = w / 2, cy = h / 2;
    const sx = (x: number) => cx + x * u, sy = (y: number) => cy - y * u;
    // iron filings
    if (view === 'filings') {
      ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      for (let gx = 8; gx < w; gx += 15) for (let gy = 8; gy < h; gy += 15) {
        const x = (gx - cx) / u, y = (cy - gy) / u;
        if (Math.abs(x) < 1.6 && Math.abs(y) < 0.45) continue;
        const [bx, by] = magField(x, y), m = Math.hypot(bx, by) || 1e-9;
        const a = clamp(0.18 + Math.sqrt(m) * 0.55, 0, 0.95), ux = bx / m, uy = -by / m;
        ctx.strokeStyle = th.ink; ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(gx - ux * 5, gy - uy * 5); ctx.lineTo(gx + ux * 5, gy + uy * 5); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      // field lines, traced from the north pole to the south pole
      ctx.strokeStyle = th.accent; ctx.lineWidth = 1.6; ctx.fillStyle = th.accent;
      const n = 16, xn = sgn * POLE, xs = -sgn * POLE;
      for (let i = 0; i < n; i++) {
        const a0 = (i + 0.5) * (TAU / n); let x = xn + 0.2 * Math.cos(a0), y = 0.2 * Math.sin(a0);
        ctx.beginPath(); ctx.moveTo(sx(x), sy(y)); let mid: [number, number, number, number] | null = null;
        for (let s = 0; s < 900; s++) {
          const [b1x, b1y] = magField(x, y), m1 = Math.hypot(b1x, b1y);
          const hx = x + (b1x / m1) * 0.03, hy = y + (b1y / m1) * 0.03;
          const [b2x, b2y] = magField(hx, hy), m2 = Math.hypot(b2x, b2y);
          x += (b2x / m2) * 0.06; y += (b2y / m2) * 0.06;
          ctx.lineTo(sx(x), sy(y));
          if (s === 40) mid = [sx(x), sy(y), b2x / m2, -b2y / m2];
          if (Math.hypot(x - xs, y) < 0.16 || Math.abs(x) > XMAX + 1 || Math.abs(y) > YMAX + 1) break;
        }
        ctx.stroke();
        if (mid) { const [mx, my, ux, uy] = mid; ctx.beginPath(); ctx.moveTo(mx + ux * 6, my + uy * 6); ctx.lineTo(mx - ux * 4 - uy * 4, my - uy * 4 + ux * 4); ctx.lineTo(mx - ux * 4 + uy * 4, my - uy * 4 - ux * 4); ctx.closePath(); ctx.fill(); }
      }
    }
    // the bar magnet
    const bw = 3.0 * u, bh = 0.78 * u, left = cx - bw / 2;
    const north = '#e5484d', south = '#3b82f6';
    ctx.fillStyle = sgn > 0 ? south : north; ctx.fillRect(left, cy - bh / 2, bw / 2, bh);
    ctx.fillStyle = sgn > 0 ? north : south; ctx.fillRect(cx, cy - bh / 2, bw / 2, bh);
    ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.strokeRect(left, cy - bh / 2, bw, bh);
    text(ctx, sgn > 0 ? 'S' : 'N', cx - bw / 4, cy + 7, '#fff', 20, 'center', true);
    text(ctx, sgn > 0 ? 'N' : 'S', cx + bw / 4, cy + 7, '#fff', 20, 'center', true);
    // compasses (needle follows the field; a little damped wobble)
    const p = phys.current;
    cs.forEach((c, i) => {
      const [bx, by] = total(c.x, c.y); const target = -Math.atan2(by, bx);       // canvas angle (y down)
      if (!p.init || dt === 0) { p.ang[i] = target; p.vel[i] = 0; }
      else {
        for (let k = 0; k < 4; k++) {
          let e = target - p.ang[i]; e = Math.atan2(Math.sin(e), Math.cos(e));
          p.vel[i] += (150 * e - 2 * 0.4 * 12 * p.vel[i]) * (dt / 4); p.ang[i] += p.vel[i] * (dt / 4);
        }
      }
      const x = sx(c.x), y = sy(c.y), R = 21;
      ctx.fillStyle = th.dark ? 'rgba(20,28,50,.92)' : 'rgba(255,255,255,.94)'; ctx.strokeStyle = i === sel ? th.warm : th.muted; ctx.lineWidth = i === sel ? 3 : 1.5;
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); ctx.stroke();
      const a = p.ang[i], ca = Math.cos(a), sa = Math.sin(a);
      ctx.fillStyle = north; ctx.beginPath(); ctx.moveTo(x + ca * (R - 3), y + sa * (R - 3)); ctx.lineTo(x - sa * 4.5, y + ca * 4.5); ctx.lineTo(x + sa * 4.5, y - ca * 4.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = th.muted; ctx.beginPath(); ctx.moveTo(x - ca * (R - 3), y - sa * (R - 3)); ctx.lineTo(x - sa * 4.5, y + ca * 4.5); ctx.lineTo(x + sa * 4.5, y - ca * 4.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = th.ink; ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
      text(ctx, String(i + 1), x, y - R - 5, th.muted, 11, 'center', true);
    });
    p.init = true;
    if (earth) { text(ctx, 'Earth’s north ↑', w - 10, 18, th.muted, 12, 'right'); }
    text(ctx, 'Red needle end = north-seeking end', 10, h - 8, th.muted, 11);
  }, { animate: true, aspect: 0.62 });

  const move = (i: number, e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!; const { x, y } = pointerPos(e, c); const u = c.clientWidth / 9;
    const nx = clamp((x - c.clientWidth / 2) / u, -XMAX, XMAX), ny = clamp((c.clientHeight / 2 - y) / u, -YMAX, YMAX);
    setCs((arr) => arr.map((q, j) => (j === i ? { x: nx, y: ny } : q)));
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!; const { x, y } = pointerPos(e, c); const u = c.clientWidth / 9;
    let best = -1, bd = 34;
    cs.forEach((q, i) => { const d = Math.hypot(c.clientWidth / 2 + q.x * u - x, c.clientHeight / 2 - q.y * u - y); if (d < bd) { bd = d; best = i; } });
    phys.current.drag = best;
    if (best >= 0) { setSel(best); (e.target as Element).setPointerCapture(e.pointerId); move(best, e); }
  };

  const q = cs[sel]; const [tbx, tby] = total(q.x, q.y); const [mmx, mmy] = magField(q.x, q.y);
  const pointing = ((90 - deg(Math.atan2(tby, tbx))) + 360) % 360;
  const ratio = (strength / 10) * Math.hypot(mmx, mmy);
  const comp = (n: string) => ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'][Math.round(pointing / 45) % 8] + n;
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`A bar magnet with its north pole on the ${flip ? 'left' : 'right'}, shown with ${view === 'lines' ? 'field lines' : 'iron filings'} and three compasses. Compass ${sel + 1} points ${comp('')}.`}
          onPointerDown={down} onPointerMove={(e) => { if (phys.current.drag >= 0) move(phys.current.drag, e); }}
          onPointerUp={() => { phys.current.drag = -1; }} onPointerCancel={() => { phys.current.drag = -1; }} />
        <Cap>Drag a compass around the magnet. Its red end points along the field - away from the magnet’s north pole, towards its south pole.</Cap>
      </>}
      controls={<>
        <Segmented label="Show the field as" value={view} onChange={setView} options={[{ value: 'lines', label: 'Field lines' }, { value: 'filings', label: 'Iron filings' }]} />
        <div className="row"><Btn icon="reset" onClick={() => setFlip(!flip)}>Flip the magnet</Btn><PlayPause playing={playing} onToggle={() => setPlaying(!playing)} label="compass wobble" /></div>
        <Slider label="Magnet strength" value={strength} min={1} max={100} step={1} onChange={setStrength} unit="%" hint="Matters most when Earth’s field is on." />
        <Toggle label="Include Earth’s magnetic field" checked={earth} onChange={setEarth} hint="Adds a weak, steady push towards the top of the screen." />
        <Select label="Move compass (keyboard friendly)" value={sel} onChange={setSel} options={[{ value: 0, label: 'Compass 1' }, { value: 1, label: 'Compass 2' }, { value: 2, label: 'Compass 3' }]} />
        <Slider label="Left ↔ right" value={q.x} min={-XMAX} max={XMAX} step={0.1} onChange={(v) => setCs((a) => a.map((c, j) => (j === sel ? { ...c, x: v } : c)))} format={(v) => v.toFixed(1)} />
        <Slider label="Down ↔ up" value={q.y} min={-YMAX} max={YMAX} step={0.1} onChange={(v) => setCs((a) => a.map((c, j) => (j === sel ? { ...c, y: v } : c)))} format={(v) => v.toFixed(1)} />
        <StatRow>
          <Stat tone="a" label={`Compass ${sel + 1} points`} value={`${fmt(pointing, 3)}°`} />
          <Stat tone="b" label="Direction" value={comp('')} />
          <Stat tone="c" label="Magnet pull vs Earth" value={earth ? `${fmt(ratio, 2)} ×` : 'Earth off'} />
        </StatRow>
        <Note>Degrees are measured clockwise from the top of the screen.</Note>
      </>}
    />
  );
}
