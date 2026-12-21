import { useState } from 'react';
import { Segmented, Slider, Stat, StatRow, Toggle } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { planets, MOON, SUN } from '../../data/planets';
import type { ExperienceProps } from '../../lib/types';

export default function PlanetSizes(_: ExperienceProps) {
  const [withSun, setSun] = useState(false);
  const [moon, setMoon] = useState(true);
  const [sel, setSel] = useState('earth');
  const [px, setPx] = useState(1);
  const bodies = [
    ...(withSun ? [{ id: 'sun', name: 'Sun', color: SUN.color, d: SUN.diameterKm }] : []),
    ...planets.map((p) => ({ id: p.id, name: p.name, color: p.color, d: p.diameterKm })),
    ...(moon ? [{ id: 'moon', name: 'Moon', color: '#cfd2d6', d: MOON.diameterKm }] : []),
  ].sort((a, b) => a.d - b.d);
  const biggest = Math.max(...bodies.map((b) => b.d));
  const { ref } = useCanvas((ctx, w, h) => {
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--text').trim() || '#e2e8f0';
    const pad = 14; const gap = 10;
    const maxD = (w - pad * 2 - gap * (bodies.length - 1)) / bodies.length * 0 + 1;
    void maxD;
    const total = bodies.reduce((s, b) => s + b.d, 0);
    const scale = Math.min((h - 60) / biggest, (w - pad * 2 - gap * (bodies.length - 1)) / total) * px;
    let x = pad;
    ctx.textAlign = 'center'; ctx.font = '11px system-ui';
    bodies.forEach((b) => {
      const r = Math.max(1.5, (b.d * scale) / 2);
      const cy = h - 36 - r;
      const g = ctx.createRadialGradient(x + r * 0.7, cy - r * 0.3, r * 0.1, x + r, cy, r);
      g.addColorStop(0, '#ffffffaa'); g.addColorStop(0.25, b.color); g.addColorStop(1, b.color + '99');
      ctx.fillStyle = b.id === sel ? g : g; ctx.beginPath(); ctx.arc(x + r, cy, r, 0, 7); ctx.fill();
      if (b.id === sel) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + r, cy, r + 3, 0, 7); ctx.stroke(); }
      ctx.fillStyle = ink; ctx.save(); ctx.translate(x + r, h - 22); if (r * 2 < 38) { ctx.rotate(-0.6); ctx.textAlign = 'right'; } ctx.fillText(b.name, 0, 0); ctx.restore();
      x += r * 2 + gap;
    });
  }, { aspect: 0.5 });
  const all = [...planets.map((p) => ({ id: p.id, name: p.name, d: p.diameterKm })), { id: 'moon', name: 'Moon', d: MOON.diameterKm }, { id: 'sun', name: 'Sun', d: SUN.diameterKm }];
  const s = all.find((a) => a.id === sel) ?? all[2];
  const earth = 12756;
  const fits = Math.pow(s.d / earth, 3);
  return (
    <div className="lab">
      <div className="lab-stage"><canvas ref={ref} className="x-space-cv" role="img" aria-label="Planets drawn to the same scale, smallest to largest" /></div>
      <div className="lab-controls panel">
        <Segmented label="Pick a world" options={all.filter((a) => a.id !== 'sun' || true).map((a) => ({ value: a.id, label: a.name }))} value={sel} onChange={setSel} />
        <Toggle label="Include the Sun" checked={withSun} onChange={setSun} hint="The Sun makes every planet look tiny - that is the point." />
        <Toggle label="Include the Moon" checked={moon} onChange={setMoon} />
        <Slider label="Zoom" value={px} min={0.5} max={1} step={0.05} onChange={setPx} format={(v) => Math.round(v * 100) + '%'} />
      </div>
      <div className="lab-below">
        <StatRow>
          <Stat label={`${s.name} diameter`} value={Math.round(s.d).toLocaleString('en-US')} unit="km" />
          <Stat label="Compared with Earth" value={(s.d / earth).toFixed(s.d / earth < 1 ? 2 : 1)} unit="× wide" />
          <Stat label="Earths that fit inside" value={fits < 10 ? fits.toFixed(2) : Math.round(fits).toLocaleString('en-US')} tone="b" />
        </StatRow>
      </div>
    </div>
  );
}
