import { useEffect, useMemo, useRef, useState } from 'react';
import { Btn, Callout, Lab, Panel, Segmented } from '../../components/controls';
import { evaluate, formatResult, MathError } from './parser';
import { useUrlState } from '../../hooks/useUrlState';
import type { ExperienceProps } from '../../lib/types';

const KEY = 'el:tools:calc-history';
const load = (): { e: string; r: string }[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (h: { e: string; r: string }[]) => { try { localStorage.setItem(KEY, JSON.stringify(h.slice(0, 50))); } catch { /* storage unavailable */ } };

const PAD: [string, string][][] = [
  [['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'], ['ln(', 'ln'], ['log(', 'log'], ['sqrt(', '√']],
  [['asin(', 'sin⁻¹'], ['acos(', 'cos⁻¹'], ['atan(', 'tan⁻¹'], ['exp(', 'eˣ'], ['^', 'xʸ'], ['!', 'n!']],
  [['(', '('], [')', ')'], ['pi', 'π'], ['e', 'e'], ['%', 'mod'], ['ans', 'Ans']],
  [['7', '7'], ['8', '8'], ['9', '9'], ['/', '÷'], ['abs(', '|x|'], ['cbrt(', '∛']],
  [['4', '4'], ['5', '5'], ['6', '6'], ['*', '×'], ['min(', 'min'], ['max(', 'max']],
  [['1', '1'], ['2', '2'], ['3', '3'], ['-', '−'], ['floor(', '⌊x⌋'], ['round(', 'rnd']],
  [['0', '0'], ['.', '.'], [',', ','], ['+', '+'], ['1e', 'EE'], ['10^', '10ˣ']],
];

export default function ScientificCalculator(_: ExperienceProps) {
  const [expr, setExpr] = useUrlState('q', '');
  const [deg, setDeg] = useState<'rad' | 'deg'>('rad');
  const [hist, setHist] = useState(load);
  const [ans, setAns] = useState(0);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const live = useMemo(() => {
    if (!expr.trim()) return { ok: true as const, text: '', value: NaN };
    try { const v = evaluate(expr, { ans }, deg === 'deg'); return { ok: true as const, text: formatResult(v), value: v }; }
    catch (e) { return { ok: false as const, text: e instanceof MathError ? e.message : 'Cannot evaluate', value: NaN }; }
  }, [expr, deg, ans]);

  useEffect(() => { ref.current?.focus(); }, []);
  const commit = () => {
    if (!expr.trim() || !live.ok) return;
    const h = [{ e: expr, r: live.text }, ...hist.filter((x) => x.e !== expr)];
    setHist(h); save(h); setAns(live.value);
  };
  const insert = (t: string) => {
    const el = ref.current; const a = el?.selectionStart ?? expr.length; const b = el?.selectionEnd ?? expr.length;
    setExpr(expr.slice(0, a) + t + expr.slice(b));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(a + t.length, a + t.length); });
  };
  const copy = async () => { try { await navigator.clipboard.writeText(String(live.value)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } };

  return (
    <Lab wide
      stage={
        <div style={{ padding: '1rem', display: 'grid', gap: '.8rem' }}>
          <label htmlFor="calc-in" className="sr-only">Expression</label>
          <input id="calc-in" ref={ref} className="field" style={{ fontSize: '1.4rem', fontFamily: 'var(--mono)', minHeight: 56 }} value={expr} placeholder="Try: 2^10 + sqrt(144) / 3!" spellCheck={false} autoComplete="off"
            onChange={(e) => setExpr(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} aria-describedby="calc-out" />
          <div id="calc-out" role="status" aria-live="polite" style={{ minHeight: 52 }}>
            {live.ok
              ? (live.text
                ? <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent)', wordBreak: 'break-all', lineHeight: 1.2 }}>= {live.text}</div>
                : <p className="muted" style={{ margin: 0 }}>Type an expression - the answer appears as you type. Press Enter to save it to history.</p>)
              : <p style={{ margin: 0, color: 'var(--orange)', fontWeight: 600 }}>{live.text}</p>}
          </div>
          <div className="row">
            <Btn variant="primary" icon="check" onClick={commit} disabled={!live.ok || !expr.trim()}>Save to history</Btn>
            <Btn icon="copy" onClick={copy} disabled={!live.ok || !expr.trim()}>{copied ? 'Copied!' : 'Copy result'}</Btn>
            <Btn icon="x" onClick={() => { setExpr(''); ref.current?.focus(); }}>Clear</Btn>
            <Btn onClick={() => insert('ans')}>Ans = {formatResult(ans)}</Btn>
          </div>
        </div>
      }
      controls={<>
        <Segmented label="Angles" value={deg} onChange={setDeg} options={[{ value: 'rad', label: 'Radians' }, { value: 'deg', label: 'Degrees' }]} />
        <div className="x-tools-pad" role="group" aria-label="Calculator keypad">
          {PAD.flat().map(([ins, label], i) => <button key={i} type="button" className="btn btn-soft btn-sm" style={{ minWidth: 0 }} onClick={() => insert(ins)}>{label}</button>)}
        </div>
      </>}
      below={
        <Panel title="History (saved only in this browser)">
          {hist.length === 0 ? <p className="muted">Nothing yet. Press Enter after an expression to keep it here.</p> : (
            <>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '.3rem' }}>
                {hist.slice(0, 12).map((h) => (
                  <li key={h.e}><button type="button" className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'space-between', fontFamily: 'var(--mono)' }} onClick={() => setExpr(h.e)}><span>{h.e}</span><span style={{ color: 'var(--accent)' }}>= {h.r}</span></button></li>
                ))}
              </ul>
              <Btn size="sm" icon="trash" style={{ marginTop: '.6rem' }} onClick={() => { setHist([]); save([]); }}>Clear history</Btn>
            </>
          )}
          <Callout tone="info">Supports + − × ÷ ^ % ! brackets, constants π e, and functions like sin, ln, log, sqrt, abs, min, max. Implicit multiplication works: 2π, 3(4+5).</Callout>
        </Panel>
      } />
  );
}
