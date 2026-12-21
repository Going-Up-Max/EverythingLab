import { useState } from 'react';
import { Btn, Callout, Stat, StatRow } from '../../components/controls';
import type { ExperienceProps } from '../../lib/types';

const r = (n: number) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
type Stage = 'pick' | 'switch' | 'done';

export default function MontyHall(_: ExperienceProps) {
  const [car, setCar] = useState(() => r(3));
  const [pick, setPick] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>('pick');
  const [stats, setStats] = useState({ stayW: 0, stayN: 0, swW: 0, swN: 0 });
  const [sim, setSim] = useState<{ stay: number; sw: number; n: number } | null>(null);

  const choose = (i: number) => { if (stage !== 'pick') return; const opts = [0, 1, 2].filter((d) => d !== i && d !== car); setPick(i); setOpen(opts[r(opts.length)]); setStage('switch'); };
  const decide = (doSwitch: boolean) => {
    if (pick === null || open === null) return; const final = doSwitch ? [0, 1, 2].find((d) => d !== pick && d !== open)! : pick; const won = final === car;
    setPick(final); setStage('done');
    setStats((s) => doSwitch ? { ...s, swN: s.swN + 1, swW: s.swW + (won ? 1 : 0) } : { ...s, stayN: s.stayN + 1, stayW: s.stayW + (won ? 1 : 0) });
  };
  const again = () => { setCar(r(3)); setPick(null); setOpen(null); setStage('pick'); };
  const simulate = () => { let stay = 0, sw = 0; const n = 10000; for (let i = 0; i < n; i++) { const c = r(3), p = r(3); if (p === c) stay++; else sw++; } setSim({ stay, sw, n }); };
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + '%' : '–');
  return (
    <div className="x-math-stack">
      <section className="panel x-math-monty">
        <p aria-live="polite" className="x-math-note">{stage === 'pick' ? 'One door hides a car, two hide goats. Pick a door.' : stage === 'switch' ? `You picked door ${pick! + 1}. I opened door ${open! + 1}: a goat! Stick or switch?` : (pick === car ? '🎉 You won the car!' : '🐐 A goat. Better luck next round.')}</p>
        <div className="x-math-doors">
          {[0, 1, 2].map((i) => { const shown = stage === 'done' || open === i; return (
            <button key={i} className={'x-math-door' + (pick === i ? ' picked' : '')} onClick={() => choose(i)} disabled={stage !== 'pick'} aria-label={`Door ${i + 1}${shown ? (car === i ? ', car' : ', goat') : ''}`}>
              <span>{shown ? (car === i ? '🚗' : '🐐') : i + 1}</span></button>); })}
        </div>
        <div className="x-math-row">{stage === 'switch' && <><Btn variant="primary" onClick={() => decide(false)}>Stick</Btn><Btn variant="primary" onClick={() => decide(true)}>Switch</Btn></>}{stage === 'done' && <Btn variant="primary" onClick={again}>Play again</Btn>}</div>
        <StatRow><Stat label="Won when sticking" value={pct(stats.stayW, stats.stayN)} unit={`of ${stats.stayN}`} /><Stat label="Won when switching" value={pct(stats.swW, stats.swN)} unit={`of ${stats.swN}`} tone="b" /></StatRow>
      </section>
      <section className="panel">
        <Btn onClick={simulate}>Simulate 10,000 games</Btn>
        {sim && <p className="x-math-note">Sticking won {sim.stay.toLocaleString('en-US')} times ({(sim.stay / sim.n * 100).toFixed(1)}%). Switching wins whenever the first pick was wrong - {sim.sw.toLocaleString('en-US')} times ({(sim.sw / sim.n * 100).toFixed(1)}%).</p>}
        <Callout tone="fact" title="Why switching wins">Your first pick is right only 1 time in 3. The host, who knows where the car is, always reveals a goat from the other two doors, so the remaining door carries the other 2-in-3 chance.</Callout>
      </section>
    </div>
  );
}
