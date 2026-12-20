import { useRef } from 'react';
import { Lab, PlayPause, Segmented, Slider, Stat, StatRow } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, clamp, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text } from './_shared';

type Pt = [number, number];
interface Seg { pts: Pt[]; cur: number }          // a wire path (unit coordinates) and the current in it (A)
const RATED_W = 3;                                // a bulb glows at full brightness at about this power (for the picture only)

export default function Electricity(_: ExperienceProps) {
  const [volts, setVolts] = useUrlState('v', 6);
  const [r1, setR1] = useUrlState('r1', 12);
  const [r2, setR2] = useUrlState('r2', 12);
  const [mode, setMode] = useUrlState<'series' | 'parallel'>('mode', 'series');
  const th = useTheme();
  const par = mode === 'parallel';

  // Ohm's law: V = I R
  const rTot = par ? (r1 * r2) / (r1 + r2) : r1 + r2;
  const iTot = volts / rTot;
  const i1 = par ? volts / r1 : iTot, i2 = par ? volts / r2 : iTot;
  const v1 = par ? volts : i1 * r1, v2 = par ? volts : i2 * r2;
  const p1 = v1 * i1, p2 = v2 * i2, pTot = volts * iTot;

  const phase = useRef<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    const P = (x: number, y: number): Pt => [x * w, y * h];
    const segs: Seg[] = par ? [
      { pts: [[0.12, 0.8], [0.12, 0.2], [0.42, 0.2]], cur: iTot },
      { pts: [[0.42, 0.2], [0.82, 0.2], [0.82, 0.8], [0.42, 0.8]], cur: i2 },
      { pts: [[0.42, 0.2], [0.42, 0.8]], cur: i1 },
      { pts: [[0.42, 0.8], [0.12, 0.8]], cur: iTot },
    ] : [{ pts: [[0.12, 0.8], [0.12, 0.2], [0.88, 0.2], [0.88, 0.8], [0.12, 0.8]], cur: iTot }];
    // wires
    ctx.strokeStyle = th.muted; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    segs.forEach((s) => { ctx.beginPath(); s.pts.forEach((p, i) => { const [x, y] = P(...p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); });
    // battery (long plate = +, at the top)
    const [bx, by] = P(0.12, 0.5);
    ctx.fillStyle = th.bg; ctx.fillRect(bx - 22, by - 30, 44, 60);
    ctx.strokeStyle = th.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx - 20, by - 8); ctx.lineTo(bx + 20, by - 8); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bx - 11, by + 8); ctx.lineTo(bx + 11, by + 8); ctx.stroke();
    text(ctx, '+', bx + 28, by - 6, th.ink, 18, 'left', true); text(ctx, '−', bx + 28, by + 16, th.ink, 18, 'left', true);
    text(ctx, `${fmt(volts, 3)} V`, bx, by + 50, th.ink, 12, 'center', true);
    // moving dots: speed shows the current (scaled so it stays watchable)
    segs.forEach((s, si) => {
      let len = 0; const L: number[] = [];
      for (let i = 1; i < s.pts.length; i++) { const [x0, y0] = P(...s.pts[i - 1]), [x1, y1] = P(...s.pts[i]); const l = Math.hypot(x1 - x0, y1 - y0); L.push(l); len += l; }
      const speed = clamp(40 * Math.sqrt(s.cur) * 2.2, 0, 330);
      if (dt > 0) phase.current[si] = (phase.current[si] + speed * dt) % 26;
      ctx.fillStyle = th.warm;
      for (let d = phase.current[si] % 26; d < len; d += 26) {
        let rest = d, i = 0; while (i < L.length - 1 && rest > L[i]) { rest -= L[i]; i++; }
        const [x0, y0] = P(...s.pts[i]), [x1, y1] = P(...s.pts[i + 1]); const f = rest / L[i];
        ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 3.2, 0, TAU); ctx.fill();
      }
    });
    // bulbs
    const bulb = (x: number, y: number, pw: number, name: string, r: number, vv: number, ii: number) => {
      const glow = clamp(Math.sqrt(pw / RATED_W), 0, 1);
      if (glow > 0.02) { const g = ctx.createRadialGradient(x, y, 4, x, y, 20 + 46 * glow); g.addColorStop(0, `rgba(255,214,90,${0.82 * glow})`); g.addColorStop(1, 'rgba(255,214,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 20 + 46 * glow, 0, TAU); ctx.fill(); }
      ctx.fillStyle = `rgb(${Math.round(70 + 185 * glow)},${Math.round(70 + 150 * glow)},${Math.round(60 + 30 * glow)})`; ctx.strokeStyle = th.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 7, y + 7); ctx.lineTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.lineTo(x + 7, y - 7); ctx.stroke();
      return [name, `${fmt(r, 3)} Ω`, `${fmt(vv, 3)} V · ${fmt(ii, 3)} A`, `${fmt(pw, 3)} W`];
    };
    const place = par ? [P(0.42, 0.5), P(0.82, 0.5)] : [P(0.4, 0.2), P(0.66, 0.2)];
    const info = [bulb(place[0][0], place[0][1], p1, 'Bulb 1', r1, v1, i1), bulb(place[1][0], place[1][1], p2, 'Bulb 2', r2, v2, i2)];
    info.forEach((lines, i) => {
      const [x, y] = place[i]; const lx = par ? x - 26 : x; const ly = par ? y - 14 : y + 38;
      lines.forEach((s, k) => text(ctx, s, lx, ly + k * 14, k === 0 ? th.ink : th.muted, 11.5, par ? 'right' : 'center', k === 0));
    });
    text(ctx, par ? 'Parallel: each bulb gets the full battery voltage' : 'Series: one loop, the same current through everything', w / 2, h - 8, th.muted, 12, 'center');
  }, { animate: true, aspect: 0.64 });

  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`A ${mode} circuit: a ${volts} volt battery with two bulbs of ${r1} and ${r2} ohms. Total resistance ${fmt(rTot, 3)} ohms, battery current ${fmt(iTot, 3)} amps, total power ${fmt(pTot, 3)} watts.`} />
        <Cap>Yellow dots show current flowing out of the + end. More current = faster dots (scaled so you can watch them).</Cap>
      </>}
      controls={<>
        <Segmented label="How are the bulbs connected?" value={mode} onChange={setMode} options={[{ value: 'series', label: 'Series' }, { value: 'parallel', label: 'Parallel' }]} />
        <Slider label="Battery voltage" value={volts} min={1.5} max={12} step={0.5} unit="V" onChange={setVolts} />
        <Slider label="Bulb 1 resistance" value={r1} min={2} max={100} step={1} unit="Ω" onChange={setR1} />
        <Slider label="Bulb 2 resistance" value={r2} min={2} max={100} step={1} unit="Ω" onChange={setR2} />
        <PlayPause playing={playing} onToggle={() => setPlaying(!playing)} label="current dots" />
        <StatRow>
          <Stat tone="a" label="Total resistance" value={fmt(rTot, 3)} unit="Ω" />
          <Stat tone="b" label="Battery current (I = V ÷ R)" value={fmt(iTot, 3)} unit="A" />
          <Stat tone="c" label="Total power (P = I × V)" value={fmt(pTot, 3)} unit="W" />
        </StatRow>
        <Note>{par ? 'Parallel: 1/R = 1/R₁ + 1/R₂. Currents add up: ' : 'Series: R = R₁ + R₂. Voltages add up: '}{par ? `${fmt(i1, 3)} A + ${fmt(i2, 3)} A = ${fmt(i1 + i2, 3)} A.` : `${fmt(v1, 3)} V + ${fmt(v2, 3)} V = ${fmt(v1 + v2, 3)} V.`}</Note>
      </>}
    />
  );
}
