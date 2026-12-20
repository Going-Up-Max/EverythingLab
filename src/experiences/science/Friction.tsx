import { useRef, useState } from 'react';
import { Lab, Btn, PlayPause, Select, Slider, Stat, StatRow, Callout } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useInterval } from '../../hooks/useInterval';
import { useTheme } from '../../hooks/useTheme';
import { deg, rad, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, arrow, text, useRefresh } from './_shared';

/** Typical textbook friction coefficients (static, kinetic), e.g. OpenStax University Physics. Real surfaces vary a lot. */
const SURF = {
  rubber: { name: 'Rubber on dry concrete', s: 1.0, k: 0.7 },
  wet: { name: 'Rubber on wet concrete', s: 0.7, k: 0.5 },
  shoe: { name: 'Shoes on wood', s: 0.9, k: 0.7 },
  wood: { name: 'Wood on wood', s: 0.5, k: 0.3 },
  steel: { name: 'Steel on steel (dry)', s: 0.6, k: 0.3 },
  snow: { name: 'Waxed wood on wet snow', s: 0.14, k: 0.1 },
  ice: { name: 'Ice on ice', s: 0.1, k: 0.03 },
  oiled: { name: 'Steel on steel (oiled)', s: 0.05, k: 0.03 },
  teflon: { name: 'Teflon on steel', s: 0.04, k: 0.04 },
} as const;
type Surf = keyof typeof SURF;
const g = 9.81, LEN = 2.0;    // slope length shown = 2 m

export default function Friction(_: ExperienceProps) {
  const [ang, setAng] = useUrlState('a', 20);
  const [mass, setMass] = useUrlState('m', 2);
  const [surf, setSurf] = useUrlState<Surf>('s', 'wood');
  const [tilting, setTilting] = useState(false);
  const [slipAt, setSlipAt] = useState<number | null>(null);
  const th = useTheme();
  const { s: mus, k: muk, name } = SURF[surf];
  const sim = useRef({ s: 0.2, v: 0, moving: false, done: false });
  const restart = () => { Object.assign(sim.current, { s: 0.2, v: 0, moving: false, done: false }); };

  useInterval(() => {
    if (sim.current.moving) { setTilting(false); setSlipAt(ang); }
    else if (ang >= 70) { setTilting(false); }
    else setAng(Math.round((ang + 0.2) * 10) / 10);
  }, tilting ? 60 : null);
  useRefresh(150, true);

  const th0 = rad(ang), tanA = Math.tan(th0);
  const W = mass * g, Npar = W * Math.sin(th0), Nn = W * Math.cos(th0);
  const maxStatic = mus * Nn;

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    const st = sim.current;
    if (dt > 0 && !st.done) {
      if (!st.moving && tanA > mus) st.moving = true;
      if (st.moving) {
        const a = g * (Math.sin(th0) - muk * Math.cos(th0));
        st.v += a * dt;
        if (st.v <= 0) { st.v = 0; if (tanA <= mus) st.moving = false; }
        st.s += st.v * dt;
        if (st.s >= LEN - 0.15) { st.s = LEN - 0.15; st.v = 0; st.moving = false; st.done = true; }
      }
    }
    const Lpx = Math.min(w - 52, (h - 80) / 0.94), pm = Lpx / LEN, c = Math.cos(th0), s = Math.sin(th0);
    const Bx = w - 24, By = h - 26, Tx = Bx - Lpx * c, Ty = By - Lpx * s;
    ctx.fillStyle = th.dark ? 'rgba(150,170,210,.2)' : 'rgba(90,110,150,.2)'; ctx.strokeStyle = th.ink; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(Tx, Ty); ctx.lineTo(Bx, By); ctx.lineTo(Tx, By); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, By); ctx.lineTo(w - 6, By); ctx.stroke();
    ctx.strokeStyle = th.muted; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(Bx, By, 34, Math.PI, Math.PI + th0); ctx.stroke();
    text(ctx, `${fmt(ang, 3)}°`, Bx - 46, By - 6, th.ink, 13, 'right', true);
    text(ctx, name, Tx, 18, th.ink, 12.5, 'left', true);
    // block, rotated to sit on the slope
    const bs = 44, along = Math.max(bs / 2 + 2, st.s * pm), px = Tx + c * along + s * (bs / 2), py = Ty + s * along - c * (bs / 2);
    ctx.save(); ctx.translate(px, py); ctx.rotate(th0);
    ctx.fillStyle = '#e0913a'; ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.fillRect(-bs / 2, -bs / 2, bs, bs); ctx.strokeRect(-bs / 2, -bs / 2, bs, bs);
    text(ctx, `${fmt(mass, 3)} kg`, 0, 4, '#1a1206', 11.5, 'center', true);
    ctx.restore();
    // forces, drawn relative to the weight (70 px = weight)
    const k = 70 / W, fr = st.moving ? muk * Nn : Math.min(Npar, maxStatic);
    arrow(ctx, px, py, px, py + 70, th.warm); text(ctx, `weight ${fmt(W, 3)} N`, px + 6, py + 86, th.warm, 11.5, 'left', true);
    arrow(ctx, px, py, px + s * Nn * k, py - c * Nn * k, th.accent); text(ctx, `normal ${fmt(Nn, 3)} N`, px + s * Nn * k + 4, py - c * Nn * k - 6, th.accent, 11.5, 'left', true);
    if (fr * k > 3) { arrow(ctx, px, py, px - c * fr * k, py - s * fr * k, th.accent2); text(ctx, `friction ${fmt(fr, 3)} N`, px - c * fr * k - 4, py - s * fr * k - 8, th.accent2, 11.5, 'right', true); }
    ctx.strokeStyle = th.warm; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);       // weight components along / across the slope
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + c * Npar * k, py + s * Npar * k); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (st.done) text(ctx, 'Reached the bottom - press “Block back to top”', w / 2, h - 6, th.muted, 11.5, 'center');
  }, { animate: true, aspect: 0.72 });

  const crit = deg(Math.atan(mus)), st = sim.current;
  const slides = st.moving || (tanA > mus && !st.done);
  const fNow = slides ? muk * Nn : Npar;
  const acc = slides ? g * (Math.sin(th0) - muk * Math.cos(th0)) : 0;
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`A ${mass} kilogram block on a ${ang} degree ramp, ${name}. Static friction coefficient ${mus}, so it slips above ${fmt(crit, 3)} degrees. It is ${slides ? 'sliding' : 'staying put'}.`} />
        <Cap>Arrows are drawn relative to the weight. The dashed line is the part of the weight that pulls the block down the slope.</Cap>
      </>}
      controls={<>
        <Select label="Surfaces" value={surf} onChange={(v) => { setSurf(v); setSlipAt(null); restart(); }} options={(Object.keys(SURF) as Surf[]).map((k) => ({ value: k, label: SURF[k].name }))} />
        <Slider label="Ramp angle" value={ang} min={0} max={70} step={0.5} unit="°" onChange={(v) => { setAng(v); setTilting(false); }} />
        <Slider label="Block mass" value={mass} min={0.1} max={10} step={0.1} unit="kg" onChange={setMass} hint="Try changing it - does the block slip any sooner?" />
        <div className="row">
          <Btn variant="primary" icon="play" onClick={() => { restart(); setSlipAt(null); setAng(0); setTilting(true); }}>Tilt until it slips</Btn>
          <Btn icon="reset" onClick={() => { restart(); setTilting(false); }}>Block back to top</Btn>
          <PlayPause playing={playing} onToggle={() => setPlaying(!playing)} />
        </div>
        <StatRow>
          <Stat tone="a" label="Slips above (arctan μs)" value={fmt(crit, 3)} unit="°" />
          <Stat tone="b" label={slides ? 'Kinetic friction (μk × N)' : 'Friction holding it'} value={fmt(fNow, 3)} unit="N" />
          <Stat tone="c" label="Acceleration" value={fmt(acc, 3)} unit="m/s²" />
          <Stat label="Max static friction (μs × N)" value={fmt(maxStatic, 3)} unit="N" />
        </StatRow>
        <Callout tone="info">μs = {mus} and μk = {muk}. Pull down the slope = {fmt(Npar, 3)} N; the most friction can hold = {fmt(maxStatic, 3)} N, so the block {tanA > mus ? 'slides' : 'stays put'}.{slipAt != null ? ` It slipped at about ${fmt(slipAt, 3)}°.` : ''}</Callout>
        <Note>Typical textbook values. Real surfaces vary a lot with dirt, wetness and speed.</Note>
      </>}
    />
  );
}
