import { useState } from 'react';
import { PlayPause, Segmented, Slider, Stat, StatRow } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { planets, SUN } from '../../data/planets';
import type { ExperienceProps } from '../../lib/types';

export default function OrbitSimulator(_: ExperienceProps) {
  const [speed, setSpeed] = useState(60); // Earth days per real second
  const [view, setView] = useState<'inner' | 'all'>('inner');
  const list = view === 'inner' ? planets.slice(0, 4) : planets;
  const { ref, playing, setPlaying, resetClock, size } = useCanvas((ctx, w, h, t) => {
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--text-dim').trim() || '#94a3b8', line = css.getPropertyValue('--line').trim() || '#334155';
    const cx = w / 2, cy = h / 2; const maxAU = list[list.length - 1].distanceAU; const R = Math.min(w, h) / 2 - 18;
    // square-root distance scale so inner planets are visible (not to true scale)
    const rad = (au: number) => 14 + (Math.sqrt(au) / Math.sqrt(maxAU)) * (R - 14);
    const days = t * speed;
    ctx.strokeStyle = line; ctx.lineWidth = 1;
    list.forEach((p) => { ctx.beginPath(); ctx.arc(cx, cy, rad(p.distanceAU), 0, 7); ctx.stroke(); });
    ctx.fillStyle = SUN.color; ctx.shadowColor = SUN.color; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    list.forEach((p) => {
      const a = (days / p.orbitDays) * Math.PI * 2 - Math.PI / 2; const r = rad(p.distanceAU);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x, y, p.id === 'jupiter' || p.id === 'saturn' ? 6 : 4, 0, 7); ctx.fill();
      ctx.fillStyle = ink; ctx.fillText(p.name, x, y - 9);
    });
  }, { animate: true, aspect: 0.7 });
  void size;
  const yearsEarth = (days: number) => days;
  void yearsEarth;
  return (
    <div className="lab">
      <div className="lab-stage"><canvas ref={ref} className="x-space-cv" role="img" aria-label="Animated map of planets orbiting the Sun" /></div>
      <div className="lab-controls panel">
        <PlayPause playing={playing} onToggle={() => setPlaying(!playing)} label="orbits" />
        <button className="btn btn-soft" onClick={resetClock}>Restart</button>
        <Segmented label="Show" options={[{ value: 'inner', label: 'Inner planets' }, { value: 'all', label: 'All eight' }]} value={view} onChange={setView} />
        <Slider label="Speed" value={speed} min={1} max={2000} step={1} onChange={setSpeed} format={(v) => `${v} days / second`} />
      </div>
      <div className="lab-below">
        <StatRow>{list.map((p) => <Stat key={p.id} label={`${p.name} year`} value={p.orbitDays >= 3650 ? (p.orbitDays / 365.25).toFixed(1) : Math.round(p.orbitDays)} unit={p.orbitDays >= 3650 ? 'Earth years' : 'Earth days'} />)}</StatRow>
        <p className="x-space-note">Distances use a square-root scale so you can see all the planets at once; real orbits are far more spread out. Orbits are drawn as circles, though real ones are slightly oval.</p>
      </div>
    </div>
  );
}
