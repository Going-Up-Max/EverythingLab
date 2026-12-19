import { useEffect, useRef, useState } from 'react';
import { Lab, Btn, PlayPause, Slider, Stat, StatRow } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text } from './_shared';

const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
function noteName(f: number): string {
  const n = Math.round(12 * Math.log2(f / 440)) + 69;
  return `${NOTES[((n % 12) + 12) % 12]}${Math.floor(n / 12) - 1}`;
}
const WINDOW = 3;          // metres of air shown
const SLOW = 250;          // slow-motion factor so the eye can follow the vibration
type AC = typeof AudioContext;

export default function SoundWave(_: ExperienceProps) {
  const [f, setF] = useUrlState('f', 440);
  const [amp, setAmp] = useUrlState('amp', 60);
  const [temp, setTemp] = useUrlState('temp', 20);
  const [on, setOn] = useState(false);
  const th = useTheme();
  const v = 331.3 + 0.606 * temp;              // speed of sound in dry air (m/s), standard linear approximation
  const lam = v / f;

  // Web Audio: created only after the user presses "Play sound"; gain is capped well below full scale.
  const audio = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode } | null>(null);
  const stop = () => {
    const a = audio.current; if (!a) return;
    try { a.gain.gain.setTargetAtTime(0, a.ctx.currentTime, 0.02); a.osc.stop(a.ctx.currentTime + 0.1); window.setTimeout(() => { void a.ctx.close(); }, 200); } catch { /* already stopped */ }
    audio.current = null;
  };
  const toggleSound = () => {
    if (audio.current) { stop(); setOn(false); return; }
    const Ctor: AC | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = f; gain.gain.value = 0; osc.connect(gain); gain.connect(ctx.destination); osc.start();
    gain.gain.setTargetAtTime(0.12 * (amp / 100), ctx.currentTime, 0.03);
    audio.current = { ctx, osc, gain }; setOn(true);
  };
  useEffect(() => {
    const a = audio.current; if (!a) return;
    a.osc.frequency.setTargetAtTime(f, a.ctx.currentTime, 0.02);
    a.gain.gain.setTargetAtTime(0.12 * (amp / 100), a.ctx.currentTime, 0.03);
  }, [f, amp]);
  useEffect(() => () => stop(), []);

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, t) => {
    const phase0 = TAU * (f / SLOW) * t;                   // slowed-down time
    const k = TAU / lam, a = amp / 100;
    const L = 14, R = w - 14, W = R - L, px = W / WINDOW;  // px per metre
    // --- air particles (sound is a back-and-forth push of air)
    const cycles = WINDOW / lam, cols = Math.round(Math.min(170, Math.max(60, cycles * 10)));
    const sp = W / cols, rows = 4, top = 40, rowGap = 20;
    text(ctx, 'Air particles, pushed back and forth along the wave', L, 16, th.muted, 12);
    for (let rI = 0; rI < rows; rI++) {
      for (let c = 0; c < cols; c++) {
        const x0 = (c + 0.5) * sp / px;                    // metres
        const dx = a * sp * 0.42 * Math.sin(k * x0 - phase0);
        ctx.fillStyle = th.accent; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.arc(L + (c + 0.5) * sp + dx, top + rI * rowGap, Math.max(1.6, Math.min(3.2, sp * 0.3)), 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // --- pressure graph
    const gy = top + rows * rowGap + 70, gh = 52;
    ctx.strokeStyle = th.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, gy); ctx.lineTo(R, gy); ctx.stroke();
    text(ctx, 'Pressure (high = squeezed air, low = stretched air)', L, gy - gh - 14, th.muted, 12);
    ctx.strokeStyle = th.warm; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let x = 0; x <= W; x += 2) { const y = gy - a * gh * Math.cos(k * (x / px) - phase0); x ? ctx.lineTo(L + x, y) : ctx.moveTo(L + x, y); }
    ctx.stroke();
    // --- wavelength marker (crest to crest) when one fits
    if (lam < WINDOW * 0.95) {
      const xc = (phase0 / k) % lam;                       // a crest position (metres)
      let x1 = xc; while (x1 < 0.03) x1 += lam; if (x1 + lam > WINDOW) x1 -= lam;
      if (x1 >= 0) {
        const xa = L + x1 * px, xb = xa + lam * px, yy = gy + gh + 22;
        ctx.strokeStyle = th.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xa, yy - 5); ctx.lineTo(xa, yy + 5); ctx.moveTo(xa, yy); ctx.lineTo(xb, yy); ctx.moveTo(xb, yy - 5); ctx.lineTo(xb, yy + 5); ctx.stroke();
        text(ctx, `one wavelength = ${fmt(lam, 3)} m`, (xa + xb) / 2, yy + 18, th.ink, 12, 'center', true);
      }
    } else text(ctx, `wavelength ${fmt(lam, 3)} m is longer than this ${WINDOW} m window`, w / 2, gy + gh + 30, th.ink, 12, 'center', true);
    text(ctx, `Slowed down ${SLOW}×. Window width: ${WINDOW} m of air`, L, h - 6, th.muted, 11);
  }, { animate: true, aspect: 0.7 });

  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`Sound wave of ${f} hertz, about the note ${noteName(f)}, at ${amp} percent loudness. In air at ${temp} degrees Celsius sound travels ${fmt(v, 4)} metres per second so one wavelength is ${fmt(lam, 3)} metres.`} />
        <Cap>Higher pitch = waves closer together. Louder = bigger swings. The picture is slowed down so you can see it.</Cap>
      </>}
      controls={<>
        <Slider label="Frequency (pitch)" value={f} min={100} max={1500} step={5} unit="Hz" onChange={setF} marks={[{ value: 262, label: 'C4' }, { value: 440, label: 'A4' }, { value: 880, label: 'A5' }]} />
        <Slider label="Amplitude (loudness)" value={amp} min={0} max={100} step={1} unit="%" onChange={setAmp} />
        <Slider label="Air temperature" value={temp} min={-20} max={40} step={1} unit="°C" onChange={setTemp} hint="Sound is a little faster in warmer air." />
        <div className="row">
          <PlayPause playing={playing} onToggle={() => setPlaying(!playing)} label="wave animation" />
          <Btn icon={on ? 'pause' : 'play'} variant={on ? 'primary' : 'soft'} aria-pressed={on} onClick={toggleSound}>{on ? 'Stop sound' : 'Play sound'}</Btn>
        </div>
        <Note>Sound is off until you press Play sound. It is kept quiet, but turn your device volume down first.</Note>
        <StatRow>
          <Stat tone="a" label="Wavelength" value={fmt(lam, 3)} unit="m" />
          <Stat tone="b" label="Speed of sound" value={fmt(v, 4)} unit="m/s" />
          <Stat tone="c" label="One vibration takes" value={fmt(1000 / f, 3)} unit="ms" />
          <Stat label="Nearest note" value={noteName(f)} />
        </StatRow>
      </>}
    />
  );
}
