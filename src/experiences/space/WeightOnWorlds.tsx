import { useState } from 'react';
import { NumberField, Segmented } from '../../components/controls';
import { planets, MOON } from '../../data/planets';
import type { ExperienceProps } from '../../lib/types';

export default function WeightOnWorlds(_: ExperienceProps) {
  const [mass, setMass] = useState(50);
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const E = 9.80665;
  const worlds = [
    ...planets.map((p) => ({ name: p.name, g: p.gravity, color: p.color, note: p.type === 'rocky' ? 'surface' : 'cloud tops (no solid surface)' })),
    { name: 'Moon', g: MOON.gravity, color: '#cfd2d6', note: 'surface' },
  ];
  const kg = unit === 'kg' ? mass : mass / 2.20462;
  const max = Math.max(...worlds.map((w) => w.g));
  return (
    <div className="panel x-space-weight">
      <div className="x-space-row">
        <NumberField label={`Your mass (${unit})`} value={mass} onChange={setMass} min={1} max={500} />
        <Segmented label="Unit" options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={unit} onChange={setUnit} />
      </div>
      <p className="x-space-note">Mass stays the same everywhere. What changes is the pull of gravity, so a scale would show a different "weight". Shown as the force a scale would read, in {unit}.</p>
      <ul className="x-space-bars">
        {worlds.map((w) => { const shown = (kg * w.g) / E * (unit === 'kg' ? 1 : 2.20462); return (
          <li key={w.name}><span className="x-space-bn">{w.name}</span>
            <span className="x-space-bar"><i style={{ width: `${(w.g / max) * 100}%`, background: w.color }} /></span>
            <b>{shown.toFixed(1)} {unit}</b><small>{(w.g / E).toFixed(2)}× Earth · {w.note}</small></li>); })}
      </ul>
    </div>
  );
}
