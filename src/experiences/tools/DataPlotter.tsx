import { useEffect, useMemo, useRef, useState } from 'react';
import { Btn, Callout, Segmented, Stat, StatRow } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import type { ExperienceProps } from '../../lib/types';

const SAMPLE = 'hours_studied,score\n1,52\n2,58\n3,61\n4,70\n5,74\n6,79\n7,85\n8,88';
type Kind = 'line' | 'bar' | 'scatter' | 'hist';

function parse(text: string) {
  const rows = text.trim().split(/\r?\n/).map((r) => r.split(/[,\t;]/).map((c) => c.trim())).filter((r) => r.length && r.some(Boolean));
  if (!rows.length) return { head: [] as string[], cols: [] as number[][] };
  const numeric = (r: string[]) => r.every((c) => c === '' || !isNaN(Number(c)));
  const hasHead = !numeric(rows[0]);
  const head = hasHead ? rows[0] : rows[0].map((_, i) => `col ${i + 1}`);
  const body = hasHead ? rows.slice(1) : rows;
  const cols = head.map((_, i) => body.map((r) => Number(r[i])).filter((n) => isFinite(n)));
  return { head, cols };
}
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN; };
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const nice = (v: number) => (Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0) ? v.toExponential(1) : String(+v.toPrecision(4)));

export default function DataPlotter(_: ExperienceProps) {
  const [text, setText] = useState(() => { try { return localStorage.getItem('el:plotdata') || SAMPLE; } catch { return SAMPLE; } });
  const [kind, setKind] = useState<Kind>('scatter');
  useEffect(() => { try { localStorage.setItem('el:plotdata', text); } catch { /* ignore */ } }, [text]);
  const { head, cols } = useMemo(() => parse(text), [text]);
  const two = cols.length >= 2;
  const xs = two ? cols[0] : cols[0]?.map((_, i) => i + 1) ?? [];
  const ys = two ? cols[1] : cols[0] ?? [];
  const n = Math.min(xs.length, ys.length);
  const reg = useMemo(() => { if (n < 2) return null; const X = xs.slice(0, n), Y = ys.slice(0, n); const mx = mean(X), my = mean(Y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (X[i] - mx) * (Y[i] - my); sxx += (X[i] - mx) ** 2; syy += (Y[i] - my) ** 2; } if (!sxx || !syy) return null; const m = sxy / sxx; return { m, c: my - m * mx, r: sxy / Math.sqrt(sxx * syy) }; }, [xs, ys, n]);

  const ref = useRef<{ kind: Kind; xs: number[]; ys: number[]; n: number; reg: typeof reg; head: string[] }>();
  ref.current = { kind, xs, ys, n, reg, head };
  const { ref: canvasRef } = useCanvas((ctx, w, h) => {
    const s = ref.current!; const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--text-dim').trim() || '#94a3b8', line = css.getPropertyValue('--line').trim() || '#334155', acc = css.getPropertyValue('--accent').trim() || '#38bdf8';
    const L = 52, R = 16, T = 16, B = 40; const pw = w - L - R, ph = h - T - B;
    if (s.n < 1) { ctx.fillStyle = ink; ctx.font = '14px system-ui'; ctx.fillText('Paste numbers on the left to plot them.', L, h / 2); return; }
    let X = s.xs.slice(0, s.n), Y = s.ys.slice(0, s.n);
    let bars: number[] | null = null; let bins = 0, x0 = 0, x1 = 1;
    if (s.kind === 'hist') { const d = Y; bins = Math.max(3, Math.min(20, Math.round(Math.sqrt(d.length)))); x0 = Math.min(...d); x1 = Math.max(...d); if (x0 === x1) x1 = x0 + 1; bars = Array(bins).fill(0); d.forEach((v) => { bars![Math.min(bins - 1, Math.floor(((v - x0) / (x1 - x0)) * bins))]++; }); }
    const xMin = s.kind === 'hist' ? x0 : s.kind === 'bar' ? 0 : Math.min(...X), xMax = s.kind === 'hist' ? x1 : s.kind === 'bar' ? s.n : Math.max(...X);
    const yVals = bars ?? Y; let yMin = Math.min(0, ...yVals), yMax = Math.max(...yVals); if (s.kind === 'scatter' || s.kind === 'line') yMin = Math.min(...yVals); if (yMax === yMin) yMax = yMin + 1;
    const pad = (yMax - yMin) * 0.06; yMax += pad; if (yMin !== 0) yMin -= pad;
    const px = (x: number) => L + ((x - xMin) / ((xMax - xMin) || 1)) * pw, py = (y: number) => T + ph - ((y - yMin) / (yMax - yMin)) * ph;
    ctx.strokeStyle = line; ctx.fillStyle = ink; ctx.font = '11px system-ui'; ctx.lineWidth = 1; ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) { const v = yMin + ((yMax - yMin) * i) / 5, y = py(v); ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke(); ctx.fillText(nice(v), L - 6, y + 4); }
    ctx.textAlign = 'center'; if (s.kind !== 'bar') for (let i = 0; i <= 5; i++) { const v = xMin + ((xMax - xMin) * i) / 5; ctx.fillText(nice(v), px(v), h - B + 16); }
    ctx.fillText(s.kind === 'hist' ? s.head[1] ?? s.head[0] ?? 'value' : s.head[0] ?? 'x', L + pw / 2, h - 6);
    ctx.fillStyle = acc; ctx.strokeStyle = acc; ctx.lineWidth = 2;
    if (s.kind === 'bar') { const bw = pw / s.n; Y.forEach((v, i) => { ctx.globalAlpha = 0.85; ctx.fillRect(L + i * bw + bw * 0.12, py(Math.max(v, 0)), bw * 0.76, Math.abs(py(v) - py(0))); }); ctx.globalAlpha = 1; }
    else if (s.kind === 'hist' && bars) { const bw = pw / bins, mx = Math.max(...bars); bars.forEach((c, i) => { const y = py(c); ctx.globalAlpha = 0.85; ctx.fillRect(L + i * bw + 1, y, bw - 2, py(0) - y); }); ctx.globalAlpha = 1; void mx; }
    else if (s.kind === 'line') { const o = X.map((x, i) => [x, Y[i]]).sort((a, b) => a[0] - b[0]); ctx.beginPath(); o.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y)))); ctx.stroke(); o.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(px(x), py(y), 3, 0, 7); ctx.fill(); }); }
    else { X.forEach((x, i) => { ctx.beginPath(); ctx.arc(px(x), py(Y[i]), 4, 0, 7); ctx.fill(); }); if (s.reg) { ctx.strokeStyle = '#fb923c'; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(px(xMin), py(s.reg.m * xMin + s.reg.c)); ctx.lineTo(px(xMax), py(s.reg.m * xMax + s.reg.c)); ctx.stroke(); ctx.setLineDash([]); } }
  }, { aspect: 0.55 });

  const exportPng = () => { const c = canvasRef.current; if (!c) return; const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'plot.png'; a.click(); };
  return (<div className="x-tools-plot lab">
    <div className="lab-stage"><canvas ref={canvasRef} className="x-tools-plotcv" role="img" aria-label="Chart of your data" /></div>
    <div className="lab-controls panel">
      <Segmented label="Chart" options={[{ value: 'scatter', label: 'Scatter' }, { value: 'line', label: 'Line' }, { value: 'bar', label: 'Bar' }, { value: 'hist', label: 'Histogram' }]} value={kind} onChange={setKind} />
      <label className="x-tools-lbl" htmlFor="dp-data">Data (CSV: one or two columns)</label>
      <textarea id="dp-data" className="field x-tools-data" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="x-tools-row"><Btn onClick={() => setText(SAMPLE)}>Sample</Btn><Btn onClick={() => setText('')}>Clear</Btn><Btn onClick={exportPng}>⬇ PNG</Btn></div>
    </div>
    <div className="lab-below">
      <StatRow><Stat label="Points" value={n} /><Stat label="Mean (y)" value={n ? nice(mean(ys)) : '–'} /><Stat label="Median (y)" value={n ? nice(median(ys)) : '–'} /><Stat label="Std dev (y)" value={n > 1 ? nice(sd(ys)) : '–'} />{reg && kind === 'scatter' && <Stat label="Correlation r" value={reg.r.toFixed(3)} />}</StatRow>
      {reg && kind === 'scatter' && <Callout tone="fact" title="Best-fit line">y = {nice(reg.m)}·x {reg.c < 0 ? '−' : '+'} {nice(Math.abs(reg.c))}. Correlation is not causation: a strong r shows two things move together, not that one causes the other.</Callout>}
    </div></div>);
}
