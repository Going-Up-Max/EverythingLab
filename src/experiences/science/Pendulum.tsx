import { useRef } from 'react';
import { Lab, Btn, PlayPause, Segmented, Slider, Stat, StatRow, Toggle } from '../../components/controls';
import { useCanvas, pointerPos } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, clamp, fmt, rad, deg } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';

const WORLDS = { earth: 9.81, moon: 1.62, mars: 3.71, jupiter: 24.8 } as const;
type World = keyof typeof WORLDS;

/** Reference experience: pattern for every module. Canvas + sliders + readouts + URL-shareable settings. */
export default function Pendulum(_: ExperienceProps) {
  const [len, setLen] = useUrlState('len', 1.0);
  const [angle0, setAngle0] = useUrlState('a', 40);
  const [world, setWorld] = useUrlState<World>('w', 'earth');
  const [damping, setDamping] = useUrlState('damp', false);
  const g = WORLDS[world];
  const th = useTheme();

  // simulation state lives in a ref (it changes every frame, React state would be wasteful)
  const sim = useRef({ theta: rad(40), omega: 0, trace: [] as number[], crossings: [] as number[], lastSign: 0, period: 0, t: 0, dragging: false, key: '' });
  const key = `${len}|${angle0}|${world}`;
  if (sim.current.key !== key) { Object.assign(sim.current, { key, theta: rad(angle0), omega: 0, trace: [], crossings: [], lastSign: 0, period: 0, t: 0 }); }

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    const s = sim.current;
    if (!s.dragging && dt > 0) {
      const steps = 8, h2 = dt / steps;
      for (let i = 0; i < steps; i++) {            // semi-implicit Euler, small steps: accurate enough for a classroom model
        const acc = -(g / len) * Math.sin(s.theta) - (damping ? 0.35 * s.omega : 0);
        s.omega += acc * h2; s.theta += s.omega * h2;
      }
      s.t += dt;
      const sign = Math.sign(s.omega);
      if (s.lastSign < 0 && sign > 0) { s.crossings.push(s.t); if (s.crossings.length > 1) s.period = s.crossings[s.crossings.length - 1] - s.crossings[s.crossings.length - 2]; }
      if (sign !== 0) s.lastSign = sign;
      s.trace.push(s.theta); if (s.trace.length > 360) s.trace.shift();
    }
    const split = w * 0.62, px = split / 2, py = 24;
    const scale = Math.min(h - 70, 300) / 3 * Math.min(1, 1);            // px per metre (max length 3 m)
    const L = len * scale;
    const bx = px + Math.sin(s.theta) * L, by = py + Math.cos(s.theta) * L;
    ctx.strokeStyle = th.line; ctx.lineWidth = 1; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + L + 20); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = th.muted; ctx.beginPath(); ctx.arc(px, py, 5, 0, TAU); ctx.fill();
    const grad = ctx.createRadialGradient(bx - 4, by - 4, 2, bx, by, 18);
    grad.addColorStop(0, '#ffe29a'); grad.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(bx, by, 16, 0, TAU); ctx.fill();
    // angle-vs-time graph on the right
    const gx = split + 16, gw = w - gx - 12, gy = h / 2, gh = h * 0.34;
    ctx.strokeStyle = th.line; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
    ctx.fillStyle = th.muted; ctx.font = '12px system-ui'; ctx.fillText('angle over time', gx, gy - gh - 8);
    ctx.strokeStyle = th.accent; ctx.lineWidth = 2; ctx.beginPath();
    s.trace.forEach((a, i) => { const x = gx + (i / 360) * gw, y = gy - (a / rad(90)) * gh; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
  }, { animate: true, aspect: 0.62 });

  const grab = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!; const { x, y } = pointerPos(e, c);
    const px = (c.clientWidth * 0.62) / 2;
    const a = clamp(Math.atan2(x - px, y - 24), -rad(80), rad(80));
    sim.current.theta = a; sim.current.omega = 0; sim.current.trace = []; sim.current.crossings = []; sim.current.lastSign = 0;
    setAngle0(Math.round(Math.abs(deg(a)))); // keeps slider in step with the drag
  };
  const theory = TAU * Math.sqrt(len / g);

  return (
    <Lab
      stage={
        <canvas ref={ref} role="img" aria-label={`A pendulum ${len} metres long on ${world}, released from ${angle0} degrees. Drag the weight to change its starting angle.`}
          onPointerDown={(e) => { sim.current.dragging = true; (e.target as Element).setPointerCapture(e.pointerId); grab(e); }}
          onPointerMove={(e) => { if (sim.current.dragging) grab(e); }}
          onPointerUp={() => { sim.current.dragging = false; }} />
      }
      controls={<>
        <Slider label="String length" value={len} min={0.2} max={3} step={0.05} unit="m" onChange={setLen} format={(v) => v.toFixed(2)} />
        <Slider label="Starting angle" value={angle0} min={5} max={80} step={1} unit="°" onChange={setAngle0} hint="Or drag the weight on the canvas." />
        <Segmented label="Where are you?" value={world} onChange={setWorld} options={[{ value: 'earth', label: 'Earth' }, { value: 'moon', label: 'Moon' }, { value: 'mars', label: 'Mars' }, { value: 'jupiter', label: 'Jupiter' }]} />
        <Toggle label="Add air friction" checked={damping} onChange={setDamping} />
        <div className="row"><PlayPause playing={playing} onToggle={() => setPlaying(!playing)} /><Btn icon="reset" onClick={() => { Object.assign(sim.current, { theta: rad(angle0), omega: 0, trace: [], crossings: [], lastSign: 0, t: 0 }); }}>Re-release</Btn></div>
        <StatRow>
          <Stat tone="a" label="Gravity here" value={fmt(g, 3)} unit="m/s²" />
          <Stat tone="b" label="Formula period" value={fmt(theory, 3)} unit="s" />
          <Stat tone="c" label="Measured swing" value={sim.current.period ? fmt(sim.current.period, 3) : '…'} unit="s" />
        </StatRow>
      </>}
    />
  );
}
