import { useState } from 'react';
import { Btn, Callout, NumberField, Panel, Segmented, Slider, Toggle } from '../../components/controls';
import type { ExperienceProps } from '../../lib/types';

/** Cryptographically strong random integer in [0, n). Uses rejection sampling to avoid modulo bias. */
function rnd(n: number): number { const a = new Uint32Array(1); const lim = Math.floor(0x100000000 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; }
const PIPS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export default function RandomTools(_: ExperienceProps) {
  const [tool, setTool] = useState<'dice' | 'coin' | 'num' | 'pick' | 'pass'>('dice');
  const [dice, setDice] = useState<number[]>([3, 5]); const [nd, setNd] = useState(2); const [sides, setSides] = useState(6);
  const [coin, setCoin] = useState<string[]>([]);
  const [lo, setLo] = useState(1); const [hi, setHi] = useState(100); const [num, setNum] = useState<number | null>(null);
  const [list, setList] = useState('Pizza\nBiryani\nPasta\nSushi'); const [pick, setPick] = useState('');
  const [len, setLen] = useState(16); const [sym, setSym] = useState(true); const [pw, setPw] = useState(''); const [copied, setCopied] = useState(false);
  const roll = () => setDice(Array.from({ length: nd }, () => 1 + rnd(sides)));
  const gen = () => { const set = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' + (sym ? '!@#$%^&*-_=+?' : ''); setPw(Array.from({ length: len }, () => set[rnd(set.length)]).join('')); setCopied(false); };
  const items = list.split('\n').map((s) => s.trim()).filter(Boolean);
  const heads = coin.filter((c) => c === 'H').length;
  return (<Panel>
    <Segmented label="Tool" options={[{ value: 'dice', label: '🎲 Dice' }, { value: 'coin', label: '🪙 Coin' }, { value: 'num', label: '🔢 Number' }, { value: 'pick', label: '🎯 Picker' }, { value: 'pass', label: '🔐 Password' }]} value={tool} onChange={setTool} />
    {tool === 'dice' && <div className="x-tools-rand"><div className="x-tools-row"><NumberField label="Dice" value={nd} onChange={setNd} min={1} max={10} /><NumberField label="Sides" value={sides} onChange={setSides} min={2} max={100} /></div>
      <Btn variant="primary" onClick={roll}>Roll</Btn><div className="x-tools-dice" aria-live="polite">{dice.map((d, i) => <span key={i} className="x-tools-die">{sides === 6 && nd === dice.length ? PIPS[d] : d}</span>)}</div><p>Total: <b>{dice.reduce((a, b) => a + b, 0)}</b></p></div>}
    {tool === 'coin' && <div className="x-tools-rand"><div className="x-tools-row"><Btn variant="primary" onClick={() => setCoin([...coin, rnd(2) ? 'H' : 'T'])}>Flip</Btn><Btn onClick={() => setCoin([...coin, ...Array.from({ length: 100 }, () => (rnd(2) ? 'H' : 'T'))])}>Flip 100</Btn><Btn onClick={() => setCoin([])}>Reset</Btn></div>
      <div className="x-tools-die" aria-live="polite">{coin.length ? (coin[coin.length - 1] === 'H' ? 'Heads' : 'Tails') : '–'}</div>
      <p>{coin.length} flips · Heads {heads} · Tails {coin.length - heads}{coin.length > 0 && ` · ${(heads / coin.length * 100).toFixed(1)}% heads`}</p>
      <Callout tone="fact">The law of large numbers: with more flips the share of heads drifts toward 50%, though the raw difference between heads and tails usually keeps growing.</Callout></div>}
    {tool === 'num' && <div className="x-tools-rand"><div className="x-tools-row"><NumberField label="From" value={lo} onChange={setLo} /><NumberField label="To" value={hi} onChange={setHi} /></div><Btn variant="primary" onClick={() => { const a = Math.min(lo, hi), b = Math.max(lo, hi); setNum(a + rnd(b - a + 1)); }}>Generate</Btn><div className="x-tools-die" aria-live="polite">{num ?? '–'}</div></div>}
    {tool === 'pick' && <div className="x-tools-rand"><label className="x-tools-lbl" htmlFor="rp">One option per line</label><textarea id="rp" className="field x-tools-data" value={list} onChange={(e) => setList(e.target.value)} />
      <div className="x-tools-row"><Btn variant="primary" disabled={!items.length} onClick={() => setPick(items[rnd(items.length)])}>Pick one</Btn><Btn disabled={items.length < 2} onClick={() => { const a = [...items]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } setList(a.join('\n')); }}>Shuffle</Btn></div><div className="x-tools-die" aria-live="polite">{pick || '–'}</div></div>}
    {tool === 'pass' && <div className="x-tools-rand"><Slider label="Length" value={len} min={8} max={64} onChange={setLen} /><Toggle label="Include symbols" checked={sym} onChange={setSym} />
      <div className="x-tools-row"><Btn variant="primary" onClick={gen}>Generate</Btn><Btn disabled={!pw} onClick={() => { navigator.clipboard?.writeText(pw).then(() => setCopied(true)); }}>{copied ? 'Copied ✓' : 'Copy'}</Btn></div><code className="x-tools-pw">{pw || '–'}</code>
      <Callout>Generated locally with your browser's secure random generator. It is never sent anywhere or saved.</Callout></div>}
  </Panel>);
}
