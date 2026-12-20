import { useEffect, useRef, useState } from 'react';
import { Btn, NumberField, Segmented, Stat, StatRow } from '../../components/controls';
import type { ExperienceProps } from '../../lib/types';

const fmt = (ms: number, cs = true) => { const t = Math.max(0, ms); const h = Math.floor(t / 3.6e6), m = Math.floor(t / 6e4) % 60, s = Math.floor(t / 1e3) % 60, c = Math.floor((t % 1e3) / 10); const b = `${h ? h + ':' : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`; return cs ? `${b}.${String(c).padStart(2, '0')}` : b; };

function useTicker(on: boolean) { const [, f] = useState(0); useEffect(() => { if (!on) return; const id = setInterval(() => f((n) => n + 1), 50); return () => clearInterval(id); }, [on]); }
function beep() { try { const C = window.AudioContext || (window as any).webkitAudioContext; const a = new C(); const o = a.createOscillator(); const g = a.createGain(); o.connect(g); g.connect(a.destination); g.gain.value = 0.15; o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.4); } catch { /* no audio */ } }

function Stopwatch() {
  const [run, setRun] = useState(false); const base = useRef(0); const start = useRef(0); const [laps, setLaps] = useState<number[]>([]);
  useTicker(run);
  const now = base.current + (run ? performance.now() - start.current : 0);
  const toggle = () => { if (run) { base.current = now; setRun(false); } else { start.current = performance.now(); setRun(true); } };
  const reset = () => { base.current = 0; setRun(false); setLaps([]); };
  const best = laps.length > 1 ? Math.min(...laps.map((l, i) => l - (laps[i - 1] ?? 0))) : -1;
  return (<div className="x-tools-timer"><div className="x-tools-big" role="timer" aria-live="off">{fmt(now)}</div>
    <div className="x-tools-row"><Btn variant="primary" onClick={toggle}>{run ? 'Pause' : 'Start'}</Btn><Btn onClick={() => run && setLaps([...laps, now])} disabled={!run}>Lap</Btn><Btn onClick={reset}>Reset</Btn></div>
    {laps.length > 0 && <ol className="x-tools-laps">{laps.map((l, i) => { const d = l - (laps[i - 1] ?? 0); return <li key={i} className={d === best ? 'best' : ''}><span>Lap {i + 1}</span><b>{fmt(d)}</b><span>{fmt(l)}</span></li>; }).reverse()}</ol>}</div>);
}

function Countdown({ initial, onDone, label }: { initial: number; onDone?: () => void; label?: string }) {
  const [total, setTotal] = useState(initial); const [left, setLeft] = useState(initial); const [run, setRun] = useState(false); const end = useRef(0);
  useEffect(() => { setTotal(initial); setLeft(initial); setRun(false); }, [initial]);
  useEffect(() => { if (!run) return; const id = setInterval(() => { const l = end.current - performance.now(); if (l <= 0) { setLeft(0); setRun(false); beep(); onDone?.(); } else setLeft(l); }, 100); return () => clearInterval(id); }, [run]); // eslint-disable-line
  const go = () => { if (run) { setRun(false); return; } if (left <= 0) setLeft(total); end.current = performance.now() + (left <= 0 ? total : left); setRun(true); };
  const pct = total ? 1 - left / total : 0;
  return (<div className="x-tools-timer">{label && <div className="x-tools-lbl">{label}</div>}
    <div className="x-tools-ring" style={{ background: `conic-gradient(var(--accent) ${pct * 360}deg, var(--line) 0)` }}><div className="x-tools-big" role="timer">{fmt(left, false)}</div></div>
    <div className="x-tools-row"><Btn variant="primary" onClick={go}>{run ? 'Pause' : 'Start'}</Btn><Btn onClick={() => { setRun(false); setLeft(total); }}>Reset</Btn></div></div>);
}

export default function TimerLab(_: ExperienceProps) {
  const [mode, setMode] = useState<'sw' | 'cd' | 'pomo'>('sw');
  const [min, setMin] = useState(5); const [sec, setSec] = useState(0);
  const [phase, setPhase] = useState<'work' | 'break'>('work'); const [done, setDone] = useState(0); const [w, setW] = useState(25); const [b, setB] = useState(5);
  return (<div className="x-tools-timerlab panel">
    <Segmented label="Mode" options={[{ value: 'sw', label: 'Stopwatch' }, { value: 'cd', label: 'Countdown' }, { value: 'pomo', label: 'Pomodoro' }]} value={mode} onChange={setMode} />
    {mode === 'sw' && <Stopwatch />}
    {mode === 'cd' && <><div className="x-tools-row"><NumberField label="Minutes" value={min} onChange={setMin} min={0} max={999} /><NumberField label="Seconds" value={sec} onChange={setSec} min={0} max={59} /></div><Countdown initial={(min * 60 + sec) * 1000} /></>}
    {mode === 'pomo' && <><div className="x-tools-row"><NumberField label="Focus (min)" value={w} onChange={setW} min={1} max={120} /><NumberField label="Break (min)" value={b} onChange={setB} min={1} max={60} /></div>
      <Countdown label={phase === 'work' ? '🎯 Focus' : '☕ Break'} initial={(phase === 'work' ? w : b) * 60000} onDone={() => { if (phase === 'work') setDone((n) => n + 1); setPhase(phase === 'work' ? 'break' : 'work'); }} />
      <StatRow><Stat label="Focus sessions done" value={done} /></StatRow></>}
  </div>);
}
