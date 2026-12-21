import { useMemo, useState } from 'react';
import { Segmented, Slider, Stat, StatRow } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import type { ExperienceProps } from '../../lib/types';

function sieve(n: number) { const p = new Uint8Array(n + 1).fill(1); p[0] = p[1] = 0; for (let i = 2; i * i <= n; i++) if (p[i]) for (let j = i * i; j <= n; j += i) p[j] = 0; return p; }

export default function UlamSpiral(_: ExperienceProps) {
  const [side, setSide] = useState(101);
  const [mode, setMode] = useState<'spiral' | 'grid'>('spiral');
  const N = side * side;
  const isP = useMemo(() => sieve(N), [N]);
  const { ref } = useCanvas((ctx, w, h) => {
    const css = getComputedStyle(document.documentElement);
    ctx.fillStyle = css.getPropertyValue('--surface').trim() || '#0f172a'; ctx.fillRect(0, 0, w, h);
    const cell = Math.floor(Math.min(w, h) / side) || 1; const ox = (w - cell * side) / 2, oy = (h - cell * side) / 2;
    ctx.fillStyle = css.getPropertyValue('--accent').trim() || '#38bdf8';
    if (mode === 'grid') { for (let n = 1; n <= N; n++) if (isP[n]) ctx.fillRect(ox + ((n - 1) % side) * cell, oy + Math.floor((n - 1) / side) * cell, cell, cell); return; }
    let x = Math.floor(side / 2), y = Math.floor(side / 2), dx = 1, dy = 0, seg = 1, leg = 0, passed = 0;
    for (let n = 1; n <= N; n++) {
      if (isP[n]) ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      x += dx; y += dy; passed++;
      if (passed === seg) { passed = 0; [dx, dy] = [-dy, dx]; leg++; if (leg % 2 === 0) seg++; }
    }
  }, { aspect: 1 });
  const count = useMemo(() => { let c = 0; for (let i = 2; i <= N; i++) c += isP[i]; return c; }, [isP, N]);
  return (
    <div className="lab">
      <div className="lab-stage"><canvas ref={ref} className="x-math-cv x-math-sq" role="img" aria-label="Prime numbers arranged on a square spiral, forming diagonal lines" /></div>
      <div className="lab-controls panel">
        <Segmented label="Arrangement" options={[{ value: 'spiral', label: 'Spiral' }, { value: 'grid', label: 'Plain rows' }]} value={mode} onChange={setMode} />
        <Slider label="Size" value={side} min={21} max={301} step={2} onChange={setSide} format={(v) => `${v}×${v}`} />
      </div>
      <div className="lab-below"><StatRow><Stat label="Numbers shown" value={N.toLocaleString('en-US')} /><Stat label="Primes found" value={count.toLocaleString('en-US')} /><Stat label="Share that are prime" value={((count / N) * 100).toFixed(1)} unit="%" tone="b" /></StatRow>
        <p className="x-math-note">Write the whole numbers in a spiral and mark the primes: they line up along diagonals. Mathematicians still do not fully explain why. In plain rows, the same primes show no such pattern.</p></div>
    </div>
  );
}
