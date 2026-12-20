import { useRef } from 'react';
import { Lab, Btn, PlayPause, Slider, Stat, StatRow, Segmented } from '../../components/controls';
import { useCanvas, pointerPos } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, clamp, fmt, hashString } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, useRefresh } from './_shared';

/** Tiny 2D physics: circles and non-rotating boxes, impulse collisions with restitution and Coulomb friction. Units: pixels, 100 px = 1 m. */
interface Body { id: number; kind: 'ball' | 'box'; x: number; y: number; vx: number; vy: number; hw: number; hh: number; im: number; hue: number }
const PXM = 100, MAX = 36, STEP = 1 / 240;

/** Returns contact normal (from a to b) and penetration depth, or null. */
function contact(a: Body, b: Body): { nx: number; ny: number; pen: number } | null {
  if (a.kind === 'ball' && b.kind === 'ball') {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), r = a.hw + b.hw;
    if (d >= r) return null; const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : 1; return { nx, ny, pen: r - d };
  }
  if (a.kind === 'box' && b.kind === 'box') {
    const dx = b.x - a.x, dy = b.y - a.y, ox = a.hw + b.hw - Math.abs(dx), oy = a.hh + b.hh - Math.abs(dy);
    if (ox <= 0 || oy <= 0) return null;
    return ox < oy ? { nx: Math.sign(dx) || 1, ny: 0, pen: ox } : { nx: 0, ny: Math.sign(dy) || 1, pen: oy };
  }
  const swap = a.kind === 'box', ball = swap ? b : a, box = swap ? a : b;       // ball vs box
  const px = clamp(ball.x, box.x - box.hw, box.x + box.hw), py = clamp(ball.y, box.y - box.hh, box.y + box.hh);
  let dx = ball.x - px, dy = ball.y - py; const d = Math.hypot(dx, dy);
  let nx: number, ny: number, pen: number;                                      // normal pointing from box towards ball
  if (d > 1e-6) { if (d >= ball.hw) return null; nx = dx / d; ny = dy / d; pen = ball.hw - d; }
  else { dx = ball.x - box.x; dy = ball.y - box.y; const ox = box.hw - Math.abs(dx), oy = box.hh - Math.abs(dy); if (ox < oy) { nx = Math.sign(dx) || 1; ny = 0; pen = ox + ball.hw; } else { nx = 0; ny = Math.sign(dy) || 1; pen = oy + ball.hw; } }
  return swap ? { nx, ny, pen } : { nx: -nx, ny: -ny, pen };                    // we want a -> b
}

export default function PhysicsPlayground(_: ExperienceProps) {
  const [grav, setGrav] = useUrlState('g', 9.81);
  const [bounce, setBounce] = useUrlState('e', 0.6);
  const [fric, setFric] = useUrlState('f', 0.3);
  const [size, setSize] = useUrlState('size', 24);
  const [kind, setKind] = useUrlState<'ball' | 'box'>('kind', 'ball');
  const th = useTheme();
  const world = useRef({ bodies: [] as Body[], next: 1, grab: null as null | { id: number; tx: number; ty: number }, seeded: false, hist: [] as { x: number; y: number; t: number }[], clock: 0 });

  const make = (k: 'ball' | 'box', x: number, y: number, s: number, vx = 0, vy = 0): Body => {
    const wd = world.current, area = k === 'ball' ? Math.PI * s * s : 4 * s * s, id = wd.next++;
    return { id, kind: k, x, y, vx, vy, hw: s, hh: s, im: 1 / (area / 1000), hue: hashString(String(id * 77)) % 360 };
  };
  const add = (k: 'ball' | 'box') => {
    const c = ref.current; if (!c) return; const wd = world.current; if (wd.bodies.length >= MAX) wd.bodies.shift();
    wd.bodies.push(make(k, c.clientWidth * (0.2 + Math.random() * 0.6), 40, size, (Math.random() - 0.5) * 300, 0));
  };

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    const wd = world.current, B = wd.bodies, G = grav * PXM;
    if (!wd.seeded) { wd.seeded = true; B.push(make('ball', w * 0.3, 80, 26, 120, 0), make('box', w * 0.6, 100, 24), make('ball', w * 0.8, 50, 16, -80, 0)); }
    if (dt > 0) {
      wd.clock += dt; let acc = dt;
      while (acc > 1e-9) {
        const s = Math.min(STEP, acc); acc -= s;
        for (const b of B) {
          const gr = wd.grab && wd.grab.id === b.id;
          if (gr) { b.vx = (wd.grab!.tx - b.x) * 18; b.vy = (wd.grab!.ty - b.y) * 18; const sp = Math.hypot(b.vx, b.vy); if (sp > 1800) { b.vx *= 1800 / sp; b.vy *= 1800 / sp; } }
          else b.vy += G * s;
          b.x += b.vx * s; b.y += b.vy * s;
        }
        for (let it = 0; it < 3; it++) {
          for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
            const a = B[i], b = B[j]; const c = contact(a, b); if (!c) continue;
            const imS = a.im + b.im, corr = Math.max(c.pen - 0.4, 0) * 0.6 / imS;
            a.x -= c.nx * corr * a.im; a.y -= c.ny * corr * a.im; b.x += c.nx * corr * b.im; b.y += c.ny * corr * b.im;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * c.nx + rvy * c.ny;
            if (vn < 0) {
              const e = -vn > 40 ? bounce : 0, jn = (-(1 + e) * vn) / imS;
              a.vx -= jn * c.nx * a.im; a.vy -= jn * c.ny * a.im; b.vx += jn * c.nx * b.im; b.vy += jn * c.ny * b.im;
              const tx = -c.ny, ty = c.nx, vt = rvx * tx + rvy * ty, jt = clamp(-vt / imS, -fric * jn, fric * jn);
              a.vx -= jt * tx * a.im; a.vy -= jt * ty * a.im; b.vx += jt * tx * b.im; b.vy += jt * ty * b.im;
            }
          }
          for (const b of B) {                                                        // walls: floor, left, right
            const hit = (pen: number, nx: number, ny: number) => {                    // normal points into the arena
              b.x += nx * pen; b.y += ny * pen;
              const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return;
              const e = -vn > 40 ? bounce : 0, jn = -(1 + e) * vn, tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, jt = clamp(-vt, -fric * jn, fric * jn);
              b.vx += jn * nx + jt * tx; b.vy += jn * ny + jt * ty;
            };
            if (b.y + b.hh > h) hit(b.y + b.hh - h, 0, -1);
            if (b.x - b.hw < 0) hit(b.hw - b.x, 1, 0);
            if (b.x + b.hw > w) hit(b.x + b.hw - w, -1, 0);
            if (b.y - b.hh < 0 && b.vy < 0) { b.y = b.hh; b.vy = -b.vy * bounce; }
          }
        }
      }
    }
    // draw
    ctx.fillStyle = th.line; ctx.fillRect(0, h - 3, w, 3);
    for (const b of B) {
      ctx.fillStyle = `hsl(${b.hue} 75% ${th.dark ? 58 : 52}%)`; ctx.strokeStyle = th.ink; ctx.lineWidth = 2;
      if (b.kind === 'ball') { ctx.beginPath(); ctx.arc(b.x, b.y, b.hw, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(b.x - b.hw * 0.5, b.y); ctx.lineTo(b.x + b.hw * 0.5, b.y); ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1; }
      else { ctx.fillRect(b.x - b.hw, b.y - b.hh, b.hw * 2, b.hh * 2); ctx.strokeRect(b.x - b.hw, b.y - b.hh, b.hw * 2, b.hh * 2); }
      if (wd.grab && wd.grab.id === b.id) { ctx.strokeStyle = th.warm; ctx.lineWidth = 3; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(b.x, b.y, Math.max(b.hw, b.hh) + 6, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    }
  }, { animate: true, aspect: 0.7 });

  const hit = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!, { x, y } = pointerPos(e, c), B = world.current.bodies;
    for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (b.kind === 'ball' ? Math.hypot(b.x - x, b.y - y) <= b.hw + 8 : Math.abs(b.x - x) <= b.hw + 8 && Math.abs(b.y - y) <= b.hh + 8) return b; }
    return null;
  };
  const tgt = (e: React.PointerEvent<HTMLCanvasElement>) => { const c = ref.current!, p = pointerPos(e, c); return { x: clamp(p.x, 0, c.clientWidth), y: clamp(p.y, 0, c.clientHeight) }; };
  useRefresh(200, true);
  const B = world.current.bodies;
  const fastest = B.reduce((m, b) => Math.max(m, Math.hypot(b.vx, b.vy)), 0) / PXM;
  const kick = () => B.forEach((b) => { b.vy -= 450 + Math.random() * 300; b.vx += (Math.random() - 0.5) * 300; });
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`A box of ${B.length} balls and boxes falling and bouncing. Gravity ${grav} metres per second squared, bounciness ${bounce}, friction ${fric}. Drag any object and let go to throw it.`}
          onPointerDown={(e) => { const b = hit(e); if (b) { (e.target as Element).setPointerCapture(e.pointerId); const t = tgt(e); world.current.grab = { id: b.id, tx: t.x, ty: t.y }; } }}
          onPointerMove={(e) => { const g = world.current.grab; if (g) { const t = tgt(e); g.tx = t.x; g.ty = t.y; } }}
          onPointerUp={() => { world.current.grab = null; }} onPointerCancel={() => { world.current.grab = null; }} />
        <Cap>Drag an object and let go to throw it. Use “Add” for more, and the sliders to change the rules of the world.</Cap>
      </>}
      controls={<>
        <Slider label="Gravity" value={grav} min={0} max={25} step={0.1} unit="m/s²" onChange={setGrav} marks={[{ value: 0, label: 'Space' }, { value: 1.62, label: 'Moon' }, { value: 9.81, label: 'Earth' }]} />
        <Slider label="Bounciness" value={bounce} min={0} max={1} step={0.05} onChange={setBounce} hint="0 = lump of clay, 1 = perfect bounce." />
        <Slider label="Friction" value={fric} min={0} max={1} step={0.05} onChange={setFric} hint="High friction: things grip and stop sliding." />
        <Segmented label="Add a…" value={kind} onChange={setKind} options={[{ value: 'ball', label: 'Ball' }, { value: 'box', label: 'Box' }]} />
        <Slider label="Size of new object" value={size} min={10} max={44} step={1} unit="px" onChange={setSize} hint="Bigger objects are heavier." />
        <div className="row">
          <Btn icon="sparkles" variant="primary" onClick={() => add(kind)}>Add {kind}</Btn>
          <Btn onClick={kick}>Kick them up</Btn>
          <Btn icon="trash" onClick={() => { world.current.bodies.length = 0; world.current.grab = null; }}>Clear</Btn>
          <PlayPause playing={playing} onToggle={() => setPlaying(!playing)} />
        </div>
        <StatRow>
          <Stat tone="a" label="Objects" value={B.length} />
          <Stat tone="b" label="Gravity" value={fmt(grav, 3)} unit="m/s²" />
          <Stat tone="c" label="Fastest at last redraw" value={fmt(fastest, 2)} unit="m/s" />
        </StatRow>
        <Note>Bounciness below 1 loses energy every bounce, so each bounce is lower.</Note>
      </>}
    />
  );
}
