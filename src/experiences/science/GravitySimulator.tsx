import { useRef } from 'react';
import { Lab, Btn, PlayPause, Segmented, Slider, Stat, StatRow, Toggle } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text, useRefresh } from './_shared';

/** Surface gravity (NASA fact sheet, rounded) and air density relative to Earth sea level (1.2 kg/m3; Mars ~0.02, Venus ~65 kg/m3). */
const WORLDS = {
  earth: { name: 'Earth', g: 9.81, air: 1 },
  moon: { name: 'Moon', g: 1.62, air: 0 },
  mars: { name: 'Mars', g: 3.71, air: 0.017 },
  venus: { name: 'Venus', g: 8.87, air: 54 },
} as const;
type World = keyof typeof WORLDS;

/** Drag constant k (a = -k|v|v, per metre) at Earth air density: terminal speed = sqrt(g/k). Ball ~ 40 m/s, feather ~ 1 m/s. */
const OBJ = [
  { name: 'Ball', k: 9.81 / 1600, color: '#ff8a3d' },
  { name: 'Feather', k: 9.81 / 1, color: '#3fd0c0' },
];
interface Body { x: number; y: number; vx: number; vy: number; done: boolean; tLand: number; vLand: number; strobe: { x: number; y: number }[]; nextS: number }

export default function GravitySimulator(_: ExperienceProps) {
  const [world, setWorld] = useUrlState<World>('w', 'earth');
  const [H, setH] = useUrlState('h', 20);
  const [vx0, setVx0] = useUrlState('vx', 0);
  const [air, setAir] = useUrlState('air', false);
  const { g, air: dens } = WORLDS[world];
  const th = useTheme();
  const mk = (): Body[] => OBJ.map(() => ({ x: 0, y: H, vx: vx0, vy: 0, done: false, tLand: 0, vLand: 0, strobe: [{ x: 0, y: H }], nextS: 0.5 }));
  const sim = useRef({ key: '', t: 0, b: mk() });
  const key = `${world}|${H}|${vx0}|${air}`;
  if (sim.current.key !== key) sim.current = { key, t: 0, b: mk() };
  const restart = () => { sim.current = { key, t: 0, b: mk() }; };

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    const s = sim.current;
    const tFall = Math.sqrt((2 * H) / g);
    if (dt > 0) {
      const n = 10, hs = dt / n;
      for (let i = 0; i < n; i++) {
        s.t += hs;
        s.b.forEach((b, j) => {
          if (b.done) return;
          const k = air ? OBJ[j].k * dens : 0;
          const sp = Math.hypot(b.vx, b.vy);
          b.vx += -k * sp * b.vx * hs; b.vy += (-g - k * sp * b.vy) * hs;
          const py = b.y; b.x += b.vx * hs; b.y += b.vy * hs;
          if (b.y <= 0) { const f = py / (py - b.y); b.done = true; b.tLand = s.t - hs + f * hs; b.vLand = Math.hypot(b.vx, b.vy); b.y = 0; }
          if (!b.done && s.t >= b.nextS) { b.strobe.push({ x: b.x, y: b.y }); b.nextS += 0.5; }
        });
      }
    }
    const gy = h - 34, top = 28, rmax = vx0 * tFall;
    const sc = Math.min((gy - top) / H, (w - 150) / Math.max(rmax, 1));
    const X = (m: number, j: number) => 60 + m * sc + j * 26, Y = (m: number) => gy - m * sc;
    ctx.fillStyle = th.line; ctx.fillRect(0, gy, w, 3);
    ctx.strokeStyle = th.muted; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(26, Y(H)); ctx.lineTo(w - 10, Y(H)); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(26, Y(H)); ctx.lineTo(26, gy); ctx.stroke();
    text(ctx, `${fmt(H, 3)} m`, 32, Y(H) - 6, th.muted, 12);
    text(ctx, `${WORLDS[world].name}: g = ${g} m/s²${air ? (dens === 0 ? ' · no air here' : ' · air on') : ' · no air'}`, w - 12, 20, th.ink, 13, 'right', true);
    s.b.forEach((b, j) => {
      b.strobe.forEach((p) => { ctx.fillStyle = OBJ[j].color + '66'; ctx.beginPath(); ctx.arc(X(p.x, j), Y(p.y), 3, 0, TAU); ctx.fill(); });
      ctx.fillStyle = OBJ[j].color; ctx.beginPath();
      if (j === 0) ctx.arc(X(b.x, j), Y(b.y) - 9, 9, 0, TAU); else ctx.ellipse(X(b.x, j), Y(b.y) - 7, 4, 9, 0.5, 0, TAU);
      ctx.fill();
      if (b.done) text(ctx, `${OBJ[j].name}: ${fmt(b.tLand, 3)} s`, X(b.x, j) + 12, gy + 24 - j * 14 - 4, OBJ[j].color, 12, 'left', true);
    });
    text(ctx, 'Dots show where each object was every 0.5 s', 12, h - 6, th.muted, 11);
  }, { animate: true, aspect: 0.8 });
  useRefresh(150, playing);

  const [bl, fe] = sim.current.b;
  const tNo = Math.sqrt((2 * H) / g), vNo = Math.sqrt(2 * g * H);
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`A ball and a feather dropped from ${H} metres on ${WORLDS[world].name}, gravity ${g} metres per second squared, air ${air ? 'on' : 'off'}. Without air both would land after ${fmt(tNo, 3)} seconds.`} />
        <Cap>Ball and feather are released together. Change the world, then try the air switch.</Cap>
      </>}
      controls={<>
        <Segmented label="Where are you?" value={world} onChange={setWorld} options={(Object.keys(WORLDS) as World[]).map((k) => ({ value: k, label: WORLDS[k].name }))} />
        <Slider label="Drop height" value={H} min={1} max={100} step={1} unit="m" onChange={setH} />
        <Slider label="Sideways throw speed" value={vx0} min={0} max={10} step={0.5} unit="m/s" onChange={setVx0} />
        <Toggle label="Air resistance" checked={air} onChange={setAir} hint={world === 'moon' ? 'The Moon has no air, so this changes nothing here.' : undefined} />
        <div className="row"><PlayPause playing={playing} onToggle={() => setPlaying(!playing)} /><Btn icon="reset" onClick={restart}>Drop again</Btn></div>
        <StatRow>
          <Stat tone="a" label="Fall time, no air" value={fmt(tNo, 3)} unit="s" />
          <Stat tone="b" label="Impact speed, no air" value={fmt(vNo, 3)} unit="m/s" />
          <Stat tone="c" label="Ball landed" value={bl.done ? fmt(bl.tLand, 3) : '…'} unit="s" />
          <Stat label="Feather landed" value={fe.done ? fmt(fe.tLand, 3) : '…'} unit="s" />
          <Stat label="Ball impact speed" value={bl.done ? fmt(bl.vLand, 3) : '…'} unit="m/s" />
        </StatRow>
        <Note>Without air, fall time is √(2 × height ÷ g) and does not depend on weight.</Note>
      </>}
    />
  );
}
