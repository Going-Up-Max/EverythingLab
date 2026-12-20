import { useRef } from 'react';
import { Lab, Btn, PlayPause, Select, Slider, Stat, StatRow, Toggle, Callout, Tabs } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { clamp, fmt, mulberry32 } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text } from './_shared';
import { SOLIDS } from './_materials';

interface Layer { id: string; name: string; rho: number; color: string }
const JAR: Layer[] = [
  { id: 'honey', name: 'Honey', rho: 1420, color: '#e09a1c' },
  { id: 'salt', name: 'Salt water (dyed green)', rho: 1100, color: '#3fb27f' },
  { id: 'water', name: 'Water (dyed blue)', rho: 1000, color: '#3f9bff' },
  { id: 'oil', name: 'Cooking oil', rho: 920, color: '#f1dd4f' },
  { id: 'alc', name: 'Rubbing alcohol (dyed pink)', rho: 786, color: '#f08aa8' },
];
const DROPS = SOLIDS.filter((m) => m.id !== 'ice');
const SCALE: { name: string; rho: number }[] = [...SOLIDS.map((m) => ({ name: m.name.replace(' plastic', '').replace('Iron / steel', 'Iron'), rho: m.rho })), { name: 'WATER', rho: 1000 }].sort((a, b) => a.rho - b.rho);

export default function Density(_: ExperienceProps) {
  const [tab, setTab] = useUrlState<'calc' | 'tower'>('tab', 'calc');
  const [mass, setMass] = useUrlState('mass', 300);        // grams
  const [vol, setVol] = useUrlState('vol', 100);           // cm^3
  const [on, setOn] = useUrlState('layers', 'honey,water,oil');
  const [drop, setDrop] = useUrlState('drop', 'pine');
  const th = useTheme();
  const rho = mass / vol;                                   // g/cm^3
  const active = JAR.filter((l) => on.split(',').includes(l.id)).sort((a, b) => b.rho - a.rho);   // bottom -> top
  const toggle = (id: string, v: boolean) => { const set = new Set(on.split(',').filter(Boolean)); if (v) set.add(id); else set.delete(id); setOn(Array.from(set).join(',')); };
  const obj = DROPS.find((m) => m.id === drop) ?? DROPS[0];
  // where does the object stop? It sinks through layers lighter than itself and rests on the first denser one (or the bottom).
  let rest = -1; for (let i = active.length - 1; i >= 0; i--) { if (active[i].rho >= obj.rho) { rest = i; break; } }
  const sim = useRef({ y: NaN, key: '' });
  const key = `${drop}|${on}`;
  if (sim.current.key !== key) { sim.current.key = key; sim.current.y = NaN; }

  const closest = SOLIDS.map((m) => ({ m, d: Math.abs(m.rho / 1000 - rho) / rho })).sort((a, b) => a.d - b.d)[0];
  const match = closest.d < 0.15 ? `about the same as ${closest.m.name.toLowerCase()}` : 'not close to any material on the scale';

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    if (tab === 'calc') {
      // box whose size is the volume, filled with dots: more dots = more mass
      const side = 40 + 120 * Math.cbrt(vol / 1000), bx = w * 0.5 - side / 2, by = 24 + (170 - side) / 2 + 40;
      text(ctx, `Volume ${fmt(vol, 4)} cm³  ·  Mass ${fmt(mass, 4)} g`, w / 2, 20, th.ink, 13, 'center', true);
      ctx.fillStyle = 'rgba(80,150,255,.12)'; ctx.fillRect(bx, by, side, side); ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.strokeRect(bx, by, side, side);
      const rnd = mulberry32(7), n = Math.round(clamp(mass / 8, 1, 250));
      ctx.fillStyle = th.warm;
      for (let i = 0; i < n; i++) { const x = rnd(), y = rnd(); ctx.beginPath(); ctx.arc(bx + 6 + x * (side - 12), by + 6 + y * (side - 12), 2.6, 0, 6.3); ctx.fill(); }
      text(ctx, 'each dot = 8 g of stuff', w / 2, by + side + 16, th.muted, 11, 'center');
      // log scale of real materials
      const sy = h - 62, L = 22, R = w - 22, X = (d: number) => L + ((Math.log10(d) - Math.log10(0.2)) / 2) * (R - L);
      ctx.strokeStyle = th.line; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L, sy); ctx.lineTo(R, sy); ctx.stroke();
      [0.2, 0.5, 1, 2, 5, 10, 20].forEach((d) => { ctx.fillStyle = th.muted; ctx.fillRect(X(d) - 0.5, sy - 4, 1, 8); text(ctx, String(d), X(d), sy + 20, th.muted, 10.5, 'center'); });
      SCALE.forEach((m, i) => {
        const x = X(m.rho / 1000), lvl = i % 4; ctx.fillStyle = m.name === 'WATER' ? th.accent : th.muted; ctx.beginPath(); ctx.arc(x, sy, 4, 0, 6.3); ctx.fill();
        text(ctx, m.name, x, sy - 10 - lvl * 11, m.name === 'WATER' ? th.accent : th.muted, 10, 'center', m.name === 'WATER');
      });
      const xm = X(clamp(rho, 0.2, 20));
      ctx.fillStyle = th.warm; ctx.beginPath(); ctx.moveTo(xm, sy + 3); ctx.lineTo(xm - 7, sy + 17); ctx.lineTo(xm + 7, sy + 17); ctx.closePath(); ctx.fill();
      text(ctx, `yours: ${fmt(rho, 3)} g/cm³`, clamp(xm, 60, w - 60), sy + 40, th.warm, 12, 'center', true);
      text(ctx, 'density in g/cm³ (log scale)', w - 8, h - 6, th.muted, 10.5, 'right');
    } else {
      const jx = w * 0.18, jw = w * 0.34, jy = 26, jh = h - 56;
      const n = Math.max(active.length, 1), lh = jh / 5;
      ctx.strokeStyle = th.ink; ctx.lineWidth = 3;
      const layerTop = (i: number) => jy + jh - (i + 1) * lh;     // i = 0 is the bottom layer
      active.forEach((l, i) => {
        ctx.globalAlpha = 0.75; ctx.fillStyle = l.color; ctx.fillRect(jx, layerTop(i), jw, lh); ctx.globalAlpha = 1;
        text(ctx, `${l.name}`, jx + jw + 12, layerTop(i) + lh / 2 - 2, th.ink, 12, 'left', true);
        text(ctx, `${l.rho} kg/m³`, jx + jw + 12, layerTop(i) + lh / 2 + 12, th.muted, 11.5);
      });
      ctx.beginPath(); ctx.moveTo(jx, jy - 6); ctx.lineTo(jx, jy + jh); ctx.lineTo(jx + jw, jy + jh); ctx.lineTo(jx + jw, jy - 6); ctx.stroke();
      // the dropped cube
      const size = 26, floorY = jy + jh - size;
      let target = floorY;
      if (rest >= 0) { const frac = clamp(obj.rho / active[rest].rho, 0, 1); target = layerTop(rest) - (1 - frac) * size; }
      if (!Number.isFinite(sim.current.y)) sim.current.y = jy - size;       // (re)start above the jar
      if (dt > 0) sim.current.y += (target - sim.current.y) * Math.min(1, dt * 3);
      const y = sim.current.y;
      ctx.fillStyle = obj.color; ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.fillRect(jx + jw / 2 - size / 2, y, size, size); ctx.strokeRect(jx + jw / 2 - size / 2, y, size, size);
      text(ctx, `${obj.name} (${obj.rho} kg/m³)`, jx + jw / 2, jy - 12, th.ink, 12, 'center', true);
      if (n === 1 && active.length === 0) text(ctx, 'Add a liquid →', jx + jw / 2, jy + jh / 2, th.muted, 13, 'center');
    }
  }, { animate: true, aspect: 0.78 });

  const rid = rest >= 0 ? active[rest] : null;
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={tab === 'calc' ? `A ${vol} cubic centimetre block with a mass of ${mass} grams has a density of ${fmt(rho, 3)} grams per cubic centimetre, ${match}.` : `A jar with ${active.length} liquid layers, heaviest at the bottom. A ${obj.name} cube ${rid ? `rests on top of the ${rid.name} layer` : 'sinks to the bottom'}.`} />
        <Cap>{tab === 'calc' ? 'Density = mass ÷ volume. The orange marker shows where your block sits among real materials.' : 'Denser liquids sink to the bottom. A cube stops on the first layer denser than itself.'}</Cap>
      </>}
      controls={<>
        <Tabs label="Density experiments" value={tab} onChange={setTab} tabs={[{ id: 'calc', label: 'Mass & volume' }, { id: 'tower', label: 'Liquid tower' }]} />
        {tab === 'calc' ? <>
          <Slider label="Mass" value={mass} min={1} max={2000} step={1} unit="g" onChange={setMass} />
          <Slider label="Volume" value={vol} min={1} max={1000} step={1} unit="cm³" onChange={setVol} />
          <Select label="Make my block out of…" value="" onChange={(id) => { const m = SOLIDS.find((s) => s.id === id); if (m) setMass(clamp(Math.round((m.rho / 1000) * vol), 1, 2000)); }}
            options={[{ value: '', label: 'Choose a material' }, ...SOLIDS.map((m) => ({ value: m.id, label: m.name }))]} />
          <StatRow>
            <Stat tone="a" label="Density" value={fmt(rho, 3)} unit="g/cm³" />
            <Stat tone="b" label="In kg per m³" value={fmt(rho * 1000, 4)} unit="kg/m³" />
            <Stat tone="c" label="In water it…" value={rho < 1 ? 'floats' : rho > 1 ? 'sinks' : 'hovers'} />
          </StatRow>
          <Callout tone="info">Your block is {match}.</Callout>
        </> : <>
          {JAR.map((l) => <Toggle key={l.id} label={`${l.name} (${l.rho})`} checked={on.split(',').includes(l.id)} onChange={(v) => toggle(l.id, v)} />)}
          <Select label="Drop in a cube of…" value={drop} onChange={setDrop} options={DROPS.map((m) => ({ value: m.id, label: `${m.name} (${m.rho})` }))} />
          <div className="row"><PlayPause playing={playing} onToggle={() => setPlaying(!playing)} /><Btn icon="reset" onClick={() => { sim.current.y = NaN; }}>Drop again</Btn></div>
          <Callout tone="info">{rid ? `${obj.name} (${obj.rho}) is lighter than ${rid.name.toLowerCase()} (${rid.rho}), so it rests on top of it.` : active.length ? `${obj.name} is denser than every liquid here, so it sinks to the bottom.` : 'Switch on at least one liquid.'}</Callout>
        </>}
        <Note>Densities are in kg/m³: typical, rounded values. {tab === 'tower' ? 'Layers need gentle pouring; honey and syrup slowly mix with water in real life.' : ''}</Note>
      </>}
    />
  );
}
