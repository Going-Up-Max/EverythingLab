import { useEffect, useMemo, useRef, useState } from 'react';
import { Btn, Callout, Lab, Slider, Toggle } from '../../components/controls';
import { useCanvas, pointerPos } from '../../hooks/useCanvas';
import { useTheme } from '../../hooks/useTheme';
import { useUrlState } from '../../hooks/useUrlState';
import { evaluate, MathError } from './parser';
import { clamp, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';

const COLORS = ['#22d3ee', '#ffb02e', '#f472b6', '#34d399', '#a78bfa'];
const DEFAULTS = ['a*sin(b*x+c)', 'x^2/4 - 2', '', '', ''];

function niceStep(span: number, target: number) {
  const raw = span / target; const p = Math.pow(10, Math.floor(Math.log10(raw))); const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

export default function GraphingCalculator(_: ExperienceProps) {
  const [packed, setPacked] = useUrlState('f', DEFAULTS.join('|'));
  const exprs = useMemo(() => { const a = packed.split('|'); while (a.length < 5) a.push(''); return a.slice(0, 5); }, [packed]);
  const setExpr = (i: number, v: string) => { const n = exprs.slice(); n[i] = v.replace(/\|/g, ''); setPacked(n.join('|')); };
  const [a, setA] = useUrlState('a', 2); const [b, setB] = useUrlState('b', 1); const [c, setC] = useUrlState('c', 0);
  const [grid, setGrid] = useState(true);
  const [view, setView] = useState({ cx: 0, cy: 0, ppu: 50 }); // centre + pixels per unit
  const [trace, setTrace] = useState<{ x: number } | null>(null);
  const th = useTheme();
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const vars = { a, b, c };

  const errors = exprs.map((e) => { if (!e.trim()) return ''; try { evaluate(e, { x: 0, ...vars }); return ''; } catch (err) { return err instanceof MathError ? err.message : 'Cannot evaluate'; } });
  const f = (i: number, x: number) => { try { return evaluate(exprs[i], { x, ...vars }); } catch { return NaN; } };

  const { ref } = useCanvas((ctx, w, h) => {
    const { cx, cy, ppu } = view;
    const X = (x: number) => w / 2 + (x - cx) * ppu, Y = (y: number) => h / 2 - (y - cy) * ppu;
    const x0 = cx - w / 2 / ppu, x1 = cx + w / 2 / ppu, y0 = cy - h / 2 / ppu, y1 = cy + h / 2 / ppu;
    const sx = niceStep(x1 - x0, 10), sy = niceStep(y1 - y0, 7);
    ctx.font = '11px system-ui'; ctx.textBaseline = 'top';
    if (grid) {
      ctx.strokeStyle = th.line; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = Math.ceil(x0 / sx) * sx; x <= x1; x += sx) { ctx.moveTo(X(x), 0); ctx.lineTo(X(x), h); }
      for (let y = Math.ceil(y0 / sy) * sy; y <= y1; y += sy) { ctx.moveTo(0, Y(y)); ctx.lineTo(w, Y(y)); }
      ctx.stroke();
    }
    ctx.strokeStyle = th.muted; ctx.lineWidth = 1.5; ctx.beginPath();
    if (y0 <= 0 && y1 >= 0) { ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); }
    if (x0 <= 0 && x1 >= 0) { ctx.moveTo(X(0), 0); ctx.lineTo(X(0), h); }
    ctx.stroke();
    ctx.fillStyle = th.muted;
    const ax = clamp(Y(0), 4, h - 16), ay = clamp(X(0), 4, w - 40);
    for (let x = Math.ceil(x0 / sx) * sx; x <= x1; x += sx) if (Math.abs(x) > sx / 2) ctx.fillText(String(+x.toPrecision(6)), X(x) + 2, ax + 3);
    for (let y = Math.ceil(y0 / sy) * sy; y <= y1; y += sy) if (Math.abs(y) > sy / 2) ctx.fillText(String(+y.toPrecision(6)), ay + 4, Y(y) + 2);
    ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    exprs.forEach((e, i) => {
      if (!e.trim() || errors[i]) return;
      ctx.strokeStyle = COLORS[i]; ctx.beginPath(); let pen = false; let prevY = NaN;
      const steps = Math.ceil(w);
      for (let k = 0; k <= steps; k++) {
        const x = x0 + (k / steps) * (x1 - x0); const y = f(i, x);
        if (!isFinite(y) || Math.abs(y - cy) > 1e4 / ppu * 50 || (pen && Math.abs(Y(y) - Y(prevY)) > h * 1.5)) { pen = false; prevY = NaN; continue; }
        pen ? ctx.lineTo(k * (w / steps), Y(y)) : ctx.moveTo(k * (w / steps), Y(y)); pen = true; prevY = y;
      }
      ctx.stroke();
    });
    if (trace) {
      const x = trace.x; const px = X(x);
      ctx.strokeStyle = th.muted; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke(); ctx.setLineDash([]);
      let ly = 6;
      exprs.forEach((e, i) => {
        if (!e.trim() || errors[i]) return; const y = f(i, x); if (!isFinite(y)) return;
        ctx.fillStyle = COLORS[i]; ctx.beginPath(); ctx.arc(px, Y(y), 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = th.ink; ctx.font = '12px ui-monospace, monospace'; ctx.fillText(`f${i + 1}(${fmt(x, 4)}) = ${fmt(y, 5)}`, 8, ly); ly += 16;
      });
    }
  }, { aspect: 0.62 });

  const zoom = (k: number, px?: number, py?: number) => setView((v) => {
    const c = ref.current; const w = c?.clientWidth ?? 600, h = c?.clientHeight ?? 400;
    const ppu = clamp(v.ppu * k, 0.5, 20000);
    const mx = px ?? w / 2, my = py ?? h / 2;
    const wx = v.cx + (mx - w / 2) / v.ppu, wy = v.cy - (my - h / 2) / v.ppu;
    return { ppu, cx: wx - (mx - w / 2) / ppu, cy: wy + (my - h / 2) / ppu };
  });
  const zoomRef = useRef(zoom); zoomRef.current = zoom;
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const h = (e: WheelEvent) => { e.preventDefault(); const r = c.getBoundingClientRect(); zoomRef.current(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); };
    c.addEventListener('wheel', h, { passive: false }); return () => c.removeEventListener('wheel', h);
  }, [ref]);
  const png = () => { const cv = ref.current; if (!cv) return; cv.toBlob((bl) => { if (!bl) return; const u = URL.createObjectURL(bl); const l = document.createElement('a'); l.href = u; l.download = 'graph.png'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }); };

  return (
    <Lab
      stage={
        <canvas ref={ref} style={{ cursor: 'grab' }} tabIndex={0} role="img" aria-label="Graph of your functions. Drag to pan, scroll or pinch to zoom, hover to read values. Use arrow keys to pan and plus or minus to zoom."
          onPointerDown={(e) => { const p = pointerPos(e, e.currentTarget); drag.current = { x: p.x, y: p.y, cx: view.cx, cy: view.cy }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            const p = pointerPos(e, e.currentTarget); const c = e.currentTarget;
            if (drag.current) setView((v) => ({ ...v, cx: drag.current!.cx - (p.x - drag.current!.x) / v.ppu, cy: drag.current!.cy + (p.y - drag.current!.y) / v.ppu }));
            setTrace({ x: view.cx + (p.x - c.clientWidth / 2) / view.ppu });
          }}
          onPointerUp={() => { drag.current = null; }} onPointerLeave={() => setTrace(null)}
          onKeyDown={(e) => {
            const s = 40 / view.ppu;
            if (e.key === 'ArrowLeft') setView((v) => ({ ...v, cx: v.cx - s })); else if (e.key === 'ArrowRight') setView((v) => ({ ...v, cx: v.cx + s }));
            else if (e.key === 'ArrowUp') setView((v) => ({ ...v, cy: v.cy + s })); else if (e.key === 'ArrowDown') setView((v) => ({ ...v, cy: v.cy - s }));
            else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(0.8); else return; e.preventDefault();
          }} />
      }
      controls={<>
        <div style={{ display: 'grid', gap: '.5rem' }}>
          {exprs.map((e, i) => (
            <div key={i} className="x-tools-fn">
              <i style={{ background: COLORS[i] }} aria-hidden="true" />
              <input className="field" aria-label={`Function ${i + 1}: y equals`} placeholder={`y${i + 1} = …  (use x)`} value={e} spellCheck={false} onChange={(ev) => setExpr(i, ev.target.value)} />
              <button type="button" className="icon-btn" style={{ width: 34, height: 34, visibility: e ? 'visible' : 'hidden' }} tabIndex={e ? 0 : -1} aria-label={`Clear function ${i + 1}`} onClick={() => setExpr(i, '')}>×</button>
              {errors[i] && <span className="x-tools-err" role="alert">{errors[i]}</span>}
            </div>
          ))}
        </div>
        <Slider label="a" value={a} min={-10} max={10} step={0.1} onChange={setA} format={(v) => v.toFixed(1)} />
        <Slider label="b" value={b} min={-10} max={10} step={0.1} onChange={setB} format={(v) => v.toFixed(1)} />
        <Slider label="c" value={c} min={-10} max={10} step={0.1} onChange={setC} format={(v) => v.toFixed(1)} hint="Use a, b, c in your functions - drag to see them change." />
        <Toggle label="Grid" checked={grid} onChange={setGrid} />
        <div className="row"><Btn onClick={() => zoom(1.4)} aria-label="Zoom in">＋ Zoom</Btn><Btn onClick={() => zoom(1 / 1.4)} aria-label="Zoom out">－ Zoom</Btn><Btn icon="home" onClick={() => setView({ cx: 0, cy: 0, ppu: 50 })}>Centre</Btn><Btn icon="download" onClick={png}>PNG</Btn></div>
      </>}
      below={<Callout tone="info">Drag to move, scroll or pinch to zoom, hover to trace. Try <code>tan(x)</code>, <code>1/x</code>, <code>sqrt(x)</code>, <code>abs(x)-2</code>, <code>exp(-x^2)</code>, <code>floor(x)</code>. Breaks in curves are real discontinuities, not bugs.</Callout>} />
  );
}
