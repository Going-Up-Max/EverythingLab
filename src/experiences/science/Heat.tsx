import { useRef } from 'react';
import { Lab, Btn, PlayPause, Segmented, Select, NumberField, Slider, Stat, StatRow, Tabs, Callout } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { clamp, fmt, fmtDuration } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text, useRefresh } from './_shared';

/** Thermal conductivity k (W/m/K), density (kg/m3) and specific heat c (J/kg/K): rounded handbook values near room temperature. */
const SOLIDS = {
  copper: { name: 'Copper', k: 400, rho: 8960, c: 385 },
  aluminium: { name: 'Aluminium', k: 237, rho: 2700, c: 900 },
  iron: { name: 'Iron', k: 80, rho: 7870, c: 449 },
  glass: { name: 'Glass', k: 1.0, rho: 2500, c: 840 },
  wood: { name: 'Pine wood', k: 0.12, rho: 500, c: 1700 },
} as const;
type Solid = keyof typeof SOLIDS;
const C_WATER = 4.186;            // J per gram per degree C
const NODES = 40, BAR_LEN = 0.2, T_ROOM = 20;
const STOPS: [number, number, number][] = [[40, 90, 255], [150, 60, 200], [235, 60, 60], [255, 170, 40], [255, 235, 120]];
/** Temperature fraction (0 = cold ... 1 = hot) to a blue-to-yellow colour. */
const tint = (f: number) => { const x = clamp(f, 0, 1) * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(x)), u = x - i; return `rgb(${STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * u)).join(',')})`; };
const toC = (v: number, u: 'C' | 'F' | 'K') => (u === 'C' ? v : u === 'F' ? ((v - 32) * 5) / 9 : v - 273.15);

interface Bar { T: number[]; tHalf: number | null }
const fresh = (): Bar => ({ T: Array(NODES).fill(T_ROOM), tHalf: null });

export default function Heat(_: ExperienceProps) {
  const [tab, setTab] = useUrlState<'mix' | 'conduct' | 'scales'>('tab', 'mix');
  // mixing water
  const [m1, setM1] = useUrlState('m1', 200); const [t1, setT1] = useUrlState('t1', 80);
  const [m2, setM2] = useUrlState('m2', 300); const [t2, setT2] = useUrlState('t2', 15);
  // conduction
  const [a, setA] = useUrlState<Solid>('a', 'copper'); const [b, setB] = useUrlState<Solid>('b', 'wood');
  const [hot, setHot] = useUrlState('hot', 100); const [speedE, setSpeedE] = useUrlState('spd', 2.5);
  // scales
  const [unit, setUnit] = useUrlState<'C' | 'F' | 'K'>('u', 'C'); const [val, setVal] = useUrlState('val', 37);
  const th = useTheme();

  const tf = (m1 * t1 + m2 * t2) / (m1 + m2), heat = m1 * C_WATER * (t1 - tf);
  const pour = useRef({ p: 0, target: 0 });
  const bars = useRef({ A: fresh(), B: fresh(), t: 0, key: '' });
  const key = `${a}|${b}|${hot}`;
  if (bars.current.key !== key) bars.current = { A: fresh(), B: fresh(), t: 0, key };
  useRefresh(200, tab === 'conduct');

  const cRaw = toC(val, unit), c = Math.max(cRaw, -273.15), f = (c * 9) / 5 + 32, kel = c + 273.15;

  const step = (bar: Bar, mat: (typeof SOLIDS)[Solid], total: number) => {
    const alpha = mat.k / (mat.rho * mat.c), dx = BAR_LEN / (NODES - 1), dtMax = (0.4 * dx * dx) / alpha;
    const n = Math.min(4000, Math.ceil(total / dtMax)), dt = total / n, r = (alpha * dt) / (dx * dx), T = bar.T;
    for (let s = 0; s < n; s++) {
      let prev = hot; T[0] = hot;
      for (let i = 1; i < NODES; i++) {
        const next = i === NODES - 1 ? T[i - 1] : T[i + 1], cur = T[i];
        T[i] = cur + r * (prev - 2 * cur + next); prev = cur;
      }
    }
    return n * dt;
  };

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    if (tab === 'mix') {
      const p = pour.current; if (dt > 0) p.p = clamp(p.p + Math.sign(p.target - p.p) * Math.min(Math.abs(p.target - p.p), dt * 0.7), 0, 1); else p.p = p.target;
      const bw = Math.min(w * 0.24, 110), bh = h * 0.62, y0 = h - 54, cap = 1000, xs = [w * 0.17, w * 0.5, w * 0.83];
      const beaker = (cx: number, grams: number, temp: number, label: string, show = true) => {
        const lv = (grams / cap) * bh;
        if (lv > 0.5) { ctx.fillStyle = tint(temp / 100); ctx.globalAlpha = 0.85; ctx.fillRect(cx - bw / 2 + 1, y0 - lv, bw - 2, lv); ctx.globalAlpha = 1; }
        ctx.strokeStyle = th.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - bw / 2, y0 - bh); ctx.lineTo(cx - bw / 2, y0); ctx.lineTo(cx + bw / 2, y0); ctx.lineTo(cx + bw / 2, y0 - bh); ctx.stroke();
        text(ctx, label, cx, y0 + 18, th.ink, 12, 'center', true);
        text(ctx, show ? `${fmt(temp, 3)} °C` : '…', cx, y0 + 34, th.muted, 12, 'center');
        if (grams > 0.5) text(ctx, `${Math.round(grams)} g`, cx, y0 - lv - 6, th.ink, 12, 'center');
      };
      beaker(xs[0], m1 * (1 - p.p), t1, 'Hot water'); beaker(xs[1], m2 * (1 - p.p), t2, 'Cold water');
      beaker(xs[2], (m1 + m2) * p.p, tf, 'Mixed', p.p > 0.98);
      text(ctx, '+', (xs[0] + xs[1]) / 2, y0 - bh / 3, th.muted, 26, 'center', true); text(ctx, '→', (xs[1] + xs[2]) / 2, y0 - bh / 3, th.muted, 26, 'center', true);
      text(ctx, `Mixed temperature = (${m1}×${t1} + ${m2}×${t2}) ÷ ${m1 + m2} = ${fmt(tf, 3)} °C`, w / 2, 22, th.ink, 12.5, 'center', true);
    } else if (tab === 'conduct') {
      const st = bars.current, speed = Math.pow(10, speedE);
      if (dt > 0) {
        const total = dt * speed;
        const d1 = step(st.A, SOLIDS[a], total); step(st.B, SOLIDS[b], total); st.t += d1;
        const half = T_ROOM + (hot - T_ROOM) / 2;
        [st.A, st.B].forEach((bar) => { if (bar.tHalf === null && bar.T[NODES - 1] >= half) bar.tHalf = st.t; });
      }
      const L = 92, R = w - 14, bh = Math.min(50, h * 0.14);
      [[st.A, SOLIDS[a], h * 0.3, 'A'], [st.B, SOLIDS[b], h * 0.62, 'B']].forEach(([bar, mat, y, tag]) => {
        const bb = bar as Bar, mm = mat as (typeof SOLIDS)[Solid], yy = y as number, cw = (R - L) / NODES;
        ctx.fillStyle = '#ff7a2f'; ctx.fillRect(10, yy - bh / 2 - 6, L - 16, bh + 12); text(ctx, `${hot} °C`, 10 + (L - 16) / 2, yy + 4, '#1a0d00', 12, 'center', true);
        for (let i = 0; i < NODES; i++) { ctx.fillStyle = tint((bb.T[i] - T_ROOM) / (hot - T_ROOM) * 0.9); ctx.fillRect(L + i * cw, yy - bh / 2, cw + 0.6, bh); }
        ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.strokeRect(L, yy - bh / 2, R - L, bh);
        text(ctx, `${tag}: ${mm.name}  (k = ${mm.k} W/m/K)`, L, yy - bh / 2 - 12, th.ink, 12.5, 'left', true);
        text(ctx, `far end ${fmt(bb.T[NODES - 1], 3)} °C · middle ${fmt(bb.T[Math.floor(NODES / 2)], 3)} °C`, L, yy + bh / 2 + 16, th.muted, 12);
        if (bb.tHalf !== null) text(ctx, `halfway at ${fmtDuration(bb.tHalf)}`, R, yy + bh / 2 + 16, th.accent, 12, 'right', true);
      });
      text(ctx, `Elapsed (sped-up) time: ${fmtDuration(st.t)}  ·  heat source on the left, right end insulated`, 10, h - 8, th.muted, 11.5);
    } else {
      const tx = w / 2, top = 34, bot = h - 30, lo = -50, hi = 150, Y = (cc: number) => bot - ((clamp(cc, lo, hi) - lo) / (hi - lo)) * (bot - top);
      ctx.fillStyle = th.line; ctx.fillRect(tx - 9, top - 8, 18, bot - top + 24); ctx.beginPath(); ctx.arc(tx, bot + 16, 20, 0, 6.3); ctx.fill();
      ctx.fillStyle = tint((clamp(c, lo, hi) - lo) / (hi - lo)); ctx.fillRect(tx - 5, Y(c), 10, bot + 16 - Y(c)); ctx.beginPath(); ctx.arc(tx, bot + 16, 16, 0, 6.3); ctx.fill();
      const tick = (cc: number, label: string, side: -1 | 1, off: number) => { const y = Y(cc); ctx.fillStyle = th.muted; ctx.fillRect(tx + side * 9, y - 0.5, side * (7 + off), 1); text(ctx, label, tx + side * (20 + off), y + 4, th.muted, 11.5, side < 0 ? 'right' : 'left'); };
      for (let cc = -50; cc <= 150; cc += 25) tick(cc, String(cc), -1, 0);
      for (let ff = -50; ff <= 300; ff += 50) { const cc = ((ff - 32) * 5) / 9; if (cc >= lo && cc <= hi) tick(cc, String(ff), 1, 0); }
      for (let kk = 250; kk <= 400; kk += 50) tick(kk - 273.15, String(kk), 1, 52);
      text(ctx, '°C', tx - 26, top - 12, th.ink, 13, 'right', true); text(ctx, '°F', tx + 26, top - 12, th.ink, 13, 'left', true); text(ctx, 'K', tx + 80, top - 12, th.ink, 13, 'left', true);
      const yy = Y(c); ctx.strokeStyle = th.warm; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(10, yy); ctx.lineTo(w - 10, yy); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, `${fmt(c, 4)} °C = ${fmt(f, 4)} °F = ${fmt(kel, 5)} K${c < lo || c > hi ? ' (off this scale)' : ''}`, w / 2, h - 6, th.warm, 12.5, 'center', true);
    }
  }, { animate: true, aspect: 0.72 });

  const preset = (cc: number) => () => { setUnit('C'); setVal(cc); };
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={tab === 'mix' ? `Mixing ${m1} grams of water at ${t1} °C with ${m2} grams at ${t2} °C gives ${fmt(tf, 3)} °C.` : tab === 'conduct' ? `Two bars, ${SOLIDS[a].name} and ${SOLIDS[b].name}, heated at one end; the heat travels along each at a different speed.` : `Temperature ${fmt(c, 4)} degrees Celsius, ${fmt(f, 4)} Fahrenheit, ${fmt(kel, 5)} kelvin.`} />
        <Cap>{tab === 'mix' ? 'Press “Pour together” to mix the two beakers.' : tab === 'conduct' ? 'Both bars start at room temperature (20 °C). Time is sped up so slow conductors can be watched.' : 'One temperature, three different number scales.'}</Cap>
      </>}
      controls={<>
        <Tabs label="Heat experiments" value={tab} onChange={setTab} tabs={[{ id: 'mix', label: 'Mixing water' }, { id: 'conduct', label: 'Heat flow' }, { id: 'scales', label: 'Scales' }]} />
        {tab === 'mix' && <>
          <Slider label="Hot water amount" value={m1} min={50} max={500} step={10} unit="g" onChange={(v) => { setM1(v); }} />
          <Slider label="Hot water temperature" value={t1} min={30} max={100} step={1} unit="°C" onChange={setT1} />
          <Slider label="Cold water amount" value={m2} min={50} max={500} step={10} unit="g" onChange={setM2} />
          <Slider label="Cold water temperature" value={t2} min={0} max={30} step={1} unit="°C" onChange={setT2} />
          <div className="row"><Btn variant="primary" icon="play" onClick={() => { pour.current.target = pour.current.target ? 0 : 1; }}>Pour together / separate</Btn></div>
          <StatRow>
            <Stat tone="a" label="Mixed temperature" value={fmt(tf, 3)} unit="°C" />
            <Stat tone="b" label="Heat given by hot water" value={fmt(heat / 1000, 3)} unit="kJ" />
            <Stat tone="c" label="Heat taken by cold water" value={fmt(heat / 1000, 3)} unit="kJ" />
          </StatRow>
          <Callout tone="info">Hot water loses exactly the heat the cold water gains. The result sits closer to the temperature of whichever amount is bigger.</Callout>
        </>}
        {tab === 'conduct' && <>
          <Select label="Bar A" value={a} onChange={setA} options={(Object.keys(SOLIDS) as Solid[]).map((k) => ({ value: k, label: SOLIDS[k].name }))} />
          <Select label="Bar B" value={b} onChange={setB} options={(Object.keys(SOLIDS) as Solid[]).map((k) => ({ value: k, label: SOLIDS[k].name }))} />
          <Slider label="Heat source temperature" value={hot} min={50} max={200} step={5} unit="°C" onChange={setHot} />
          <Slider label="Time speed-up" value={speedE} min={0} max={4} step={0.1} onChange={setSpeedE} format={(v) => `×${fmt(Math.pow(10, v), 2)}`} />
          <div className="row"><PlayPause playing={playing} onToggle={() => setPlaying(!playing)} /><Btn icon="reset" onClick={() => { bars.current = { A: fresh(), B: fresh(), t: 0, key }; }}>Start again</Btn></div>
          <StatRow>
            <Stat tone="a" label="A spreads heat at" value={fmt((SOLIDS[a].k / (SOLIDS[a].rho * SOLIDS[a].c)) * 1e6, 3)} unit="mm²/s" />
            <Stat tone="b" label="B spreads heat at" value={fmt((SOLIDS[b].k / (SOLIDS[b].rho * SOLIDS[b].c)) * 1e6, 3)} unit="mm²/s" />
          </StatRow>
          <Note>Heat spreads faster in materials with high conductivity k and low heat storage (density × specific heat).</Note>
        </>}
        {tab === 'scales' && <>
          <Segmented label="I know the temperature in" value={unit} onChange={(u) => { const cc = Math.max(toC(val, unit), -273.15); setUnit(u); setVal(Number((u === 'C' ? cc : u === 'F' ? (cc * 9) / 5 + 32 : cc + 273.15).toFixed(2))); }} options={[{ value: 'C', label: '°C' }, { value: 'F', label: '°F' }, { value: 'K', label: 'K' }]} />
          <NumberField label="Temperature" value={val} onChange={setVal} step={1} unit={unit === 'K' ? 'K' : `°${unit}`} />
          <div className="x-science-chips" role="group" aria-label="Famous temperatures">
            <Btn size="sm" onClick={preset(0)}>Water freezes</Btn><Btn size="sm" onClick={preset(20)}>Room</Btn><Btn size="sm" onClick={preset(37)}>Body (typical)</Btn><Btn size="sm" onClick={preset(100)}>Water boils</Btn><Btn size="sm" onClick={preset(-273.15)}>Absolute zero</Btn><Btn size="sm" onClick={preset(-40)}>−40</Btn>
          </div>
          <StatRow>
            <Stat tone="a" label="Celsius" value={fmt(c, 4)} unit="°C" /><Stat tone="b" label="Fahrenheit" value={fmt(f, 4)} unit="°F" /><Stat tone="c" label="Kelvin" value={fmt(kel, 5)} unit="K" />
          </StatRow>
          {cRaw < -273.15 && <Callout tone="warn">Nothing can be colder than absolute zero (−273.15 °C), so the value was stopped there.</Callout>}
          <Note>°F = °C × 9/5 + 32 and K = °C + 273.15. Water freezes and boils at 0 °C and 100 °C at normal sea-level air pressure.</Note>
        </>}
      </>}
    />
  );
}
