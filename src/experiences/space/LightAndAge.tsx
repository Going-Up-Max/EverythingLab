import { useState } from 'react';
import { NumberField, Slider } from '../../components/controls';
import { planets, AU_KM, LIGHT_SPEED_KMS, MOON } from '../../data/planets';
import type { ExperienceProps } from '../../lib/types';

const fmtT = (s: number) => s < 2 ? `${s.toFixed(2)} s` : s < 120 ? `${s.toFixed(0)} s` : s < 7200 ? `${(s / 60).toFixed(1)} min` : s < 172800 ? `${(s / 3600).toFixed(1)} hours` : `${(s / 86400).toFixed(1)} days`;

export default function LightAndAge(_: ExperienceProps) {
  const [age, setAge] = useState(14);
  const [from, setFrom] = useState(1);
  const earthKm = AU_KM;
  const sun = (au: number) => (au * AU_KM) / LIGHT_SPEED_KMS;
  return (
    <div className="x-space-stack">
      <section className="panel">
        <h3 className="x-space-h">Sunlight travel time</h3>
        <p className="x-space-note">Light covers {LIGHT_SPEED_KMS.toLocaleString('en-US')} km every second - yet the Sun is so far that its light is already old when it reaches you.</p>
        <ul className="x-space-bars">
          {planets.map((p) => <li key={p.id}><span className="x-space-bn">{p.name}</span><span className="x-space-bar"><i style={{ width: `${(Math.log(sun(p.distanceAU)) - Math.log(200)) / (Math.log(sun(30.07)) - Math.log(200)) * 100}%`, background: p.color }} /></span><b>{fmtT(sun(p.distanceAU))}</b><small>{p.distanceAU} AU</small></li>)}
        </ul>
        <p className="x-space-note">Moonlight (reflected sunlight) reaches us in about {(MOON.distanceKm / LIGHT_SPEED_KMS).toFixed(1)} seconds. Bar length uses a log scale.</p>
      </section>
      <section className="panel">
        <h3 className="x-space-h">Message delay between planets</h3>
        <Slider label="Planet you are sending from" value={from} min={0} max={7} onChange={setFrom} format={(v) => planets[v].name} />
        <ul className="x-space-bars">
          {planets.filter((_, i) => i !== from).map((p) => { const d = Math.abs(p.distanceAU - planets[from].distanceAU); return <li key={p.id}><span className="x-space-bn">{p.name}</span><b>{d ? `${fmtT(sun(d))} - ${fmtT(sun(d) * 2)} round trip` : '-'}</b><small>at their closest, in a straight line (planets are usually farther apart)</small></li>; })}
        </ul>
      </section>
      <section className="panel">
        <h3 className="x-space-h">How old would you be?</h3>
        <NumberField label="Your age in Earth years" value={age} onChange={setAge} min={0} max={120} />
        <ul className="x-space-bars">
          {planets.map((p) => <li key={p.id}><span className="x-space-bn">{p.name}</span><b>{((age * 365.25) / p.orbitDays).toFixed(p.orbitDays > 3000 ? 2 : 1)} years</b><small>one year here = {p.orbitDays >= 3650 ? (p.orbitDays / 365.25).toFixed(1) + ' Earth years' : Math.round(p.orbitDays) + ' Earth days'}</small></li>)}
        </ul>
        <p className="x-space-note">A "year" is one trip around the Sun, so far-away planets have long years. Earth to Sun is {earthKm.toLocaleString('en-US', { maximumFractionDigits: 0 })} km (1 AU).</p>
      </section>
    </div>
  );
}
