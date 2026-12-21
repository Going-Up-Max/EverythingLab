import { useState } from 'react';
import { Slider, Stat, StatRow, Toggle } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import type { ExperienceProps } from '../../lib/types';

export default function FibonacciSpiral(_: ExperienceProps) {
  const [n, setN] = useState(10);
  const [squares, setSquares] = useState(true);
  const fib = [1, 1]; for (let i = 2; i < 25; i++) fib.push(fib[i - 1] + fib[i - 2]);
  const { ref } = useCanvas((ctx, w, h) => {
    const css = getComputedStyle(document.documentElement);
    const line = css.getPropertyValue('--line').trim() || '#475569', acc = css.getPropertyValue('--accent').trim() || '#38bdf8', ink = css.getPropertyValue('--text-dim').trim() || '#94a3b8';
    // Squares attach clockwise: right, bottom, left, top. Each new side equals the current rectangle side (Fibonacci property).
    type Box = { x: number; y: number; s: number; k: number };
    const boxes: Box[] = [{ x: 0, y: 0, s: 1, k: 3 }];
    let bx0 = 0, by0 = 0, bx1 = 1, by1 = 1;
    for (let i = 1; i < n; i++) {
      const s = fib[i]; const k = (i - 1) % 4; let x = 0, y = 0;
      if (k === 0) { x = bx1; y = by0; } else if (k === 1) { x = bx0; y = by1; } else if (k === 2) { x = bx0 - s; y = by0; } else { x = bx0; y = by0 - s; }
      boxes.push({ x, y, s, k }); bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + s); by1 = Math.max(by1, y + s);
    }
    const sc = Math.min((w - 20) / (bx1 - bx0), (h - 20) / (by1 - by0));
    const ox = (w - (bx1 - bx0) * sc) / 2 - bx0 * sc, oy = (h - (by1 - by0) * sc) / 2 - by0 * sc;
    ctx.lineWidth = 1; ctx.strokeStyle = line; ctx.fillStyle = ink; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    if (squares) boxes.forEach((b) => { ctx.strokeRect(ox + b.x * sc, oy + b.y * sc, b.s * sc, b.s * sc); if (b.s * sc > 16) ctx.fillText(String(b.s), ox + (b.x + b.s / 2) * sc, oy + (b.y + b.s / 2) * sc + 4); });
    ctx.strokeStyle = acc; ctx.lineWidth = 2.5; ctx.beginPath(); const P = Math.PI;
    boxes.forEach((b) => {
      const r = b.s * sc, X = ox + b.x * sc, Y = oy + b.y * sc;
      const arc = b.k === 0 ? [X, Y + r, 1.5 * P, 2 * P] : b.k === 1 ? [X, Y, 0, 0.5 * P] : b.k === 2 ? [X + r, Y, 0.5 * P, P] : [X + r, Y + r, P, 1.5 * P];
      ctx.arc(arc[0], arc[1], r, arc[2], arc[3]);
    });
    ctx.stroke();
  }, { aspect: 0.62 });
  const ratio = fib[n - 1] / fib[n - 2];
  return (
    <div className="lab">
      <div className="lab-stage"><canvas ref={ref} className="x-math-cv" role="img" aria-label="Fibonacci squares with a golden spiral" /></div>
      <div className="lab-controls panel"><Slider label="Number of squares" value={n} min={3} max={16} onChange={setN} /><Toggle label="Show squares" checked={squares} onChange={setSquares} /></div>
      <div className="lab-below"><StatRow><Stat label="Sequence" value={fib.slice(0, Math.min(n, 12)).join(', ') + (n > 12 ? '…' : '')} /><Stat label={`F${n} ÷ F${n - 1}`} value={ratio.toFixed(6)} tone="b" /><Stat label="Golden ratio φ" value="1.618034" /></StatRow>
        <p className="x-math-note">Each number is the sum of the two before it. The ratio of neighbours settles toward φ ≈ 1.618 - the "golden ratio". Squares of those sizes fit together, and a spiral through them approximates the golden spiral.</p></div>
    </div>
  );
}
