import { useMemo } from 'react';
import { Lab, Btn, Slider, Stat, StatRow, Callout } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, deg, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text, fmtLength } from './_shared';

const G = 6.6743e-11, C = 299792458, MSUN = 1.98847e30;
const rs = (massKg: number) => (2 * G * massKg) / (C * C);   // Schwarzschild radius, metres
const PRESETS = [
  { label: 'Moon', kg: 7.342e22, real: 1.737e6 },
  { label: 'Earth', kg: 5.972e24, real: 6.371e6 },
  { label: 'Sun', kg: MSUN, real: 6.957e8 },
  { label: '10 Suns', kg: 10 * MSUN },
  { label: 'Milky Way centre (≈4 million Suns)', kg: 4.3e6 * MSUN },
  { label: 'M87 centre (≈6.5 billion Suns)', kg: 6.5e9 * MSUN },
];
const B_CRIT = (3 * Math.sqrt(3)) / 2;   // capture impact parameter for light, in units of Rs

/** Light path in the equatorial plane of a Schwarzschild black hole, lengths in units of Rs: u'' + u = 1.5 u^2 (u = 1/r, derivative w.r.t. angle). */
function trace(b: number): { pts: number[]; captured: boolean } {
  const u0 = 0.05; let th = Math.asin(Math.min(1, b * u0)); let u = u0, w = Math.cos(th) / b;
  const pts: number[] = []; const dth = 0.02; let captured = false;
  const f = (uu: number) => 1.5 * uu * uu - uu;
  for (let i = 0; i < 900; i++) {
    const r = 1 / u; pts.push(-r * Math.cos(th), r * Math.sin(th));
    if (u >= 1) { captured = true; break; }
    if (i > 5 && u < u0 && th > 1.2) break;
    const k1u = w, k1w = f(u);
    const k2u = w + 0.5 * dth * k1w, k2w = f(u + 0.5 * dth * k1u);
    const k3u = w + 0.5 * dth * k2w, k3w = f(u + 0.5 * dth * k2u);
    const k4u = w + dth * k3w, k4w = f(u + dth * k3u);
    u += (dth / 6) * (k1u + 2 * k2u + 2 * k3u + k4u); w += (dth / 6) * (k1w + 2 * k2w + 2 * k3w + k4w); th += dth;
  }
  return { pts, captured };
}

export default function BlackHole(_: ExperienceProps) {
  const [m, setM] = useUrlState('m', 1);          // mass in solar masses
  const [b, setB] = useUrlState('b', 3.2);        // aim of highlighted ray, in horizon radii
  const th = useTheme();
  const kg = m * MSUN, R = rs(kg);
  const bundle = useMemo(() => Array.from({ length: 14 }, (_, i) => trace((i - 6.5) * 0.65)), []);
  const mine = trace(b);
  const lastDx = mine.pts.length >= 4 ? mine.pts[mine.pts.length - 2] - mine.pts[mine.pts.length - 4] : 1;
  const lastDy = mine.pts.length >= 4 ? mine.pts[mine.pts.length - 1] - mine.pts[mine.pts.length - 3] : 0;
  const bend = mine.captured ? NaN : Math.abs(deg(Math.atan2(lastDy, lastDx)));
  const preset = PRESETS.find((p) => Math.abs(p.kg / MSUN - m) / m < 1e-9);

  const { ref, playing } = useCanvas((ctx, w, h, t) => {
    const px = h / 11, cx0 = w / 2, cy0 = h / 2;
    const P = (x: number, y: number): [number, number] => [cx0 + x * px, cy0 - y * px];
    const path = (pts: number[], color: string, lw: number, alpha: number) => {
      ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = lw; ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) { const [x, y] = P(pts[i], pts[i + 1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.globalAlpha = 1;
    };
    bundle.forEach((r) => path(r.pts, th.muted, 1.2, 0.55));
    // moving photons
    bundle.forEach((r, k) => {
      const n = r.pts.length / 2; const i = Math.floor((t * 45 + k * 13) % n);
      const [x, y] = P(r.pts[i * 2], r.pts[i * 2 + 1]); ctx.fillStyle = th.warm; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
    });
    path(mine.pts, th.accent, 3, 1);
    // photon sphere and capture circle (dashed)
    ctx.setLineDash([4, 5]); ctx.lineWidth = 1.2;
    ctx.strokeStyle = th.warm; ctx.beginPath(); ctx.arc(cx0, cy0, 1.5 * px, 0, TAU); ctx.stroke();
    ctx.strokeStyle = th.accent2; ctx.beginPath(); ctx.arc(cx0, cy0, B_CRIT * px, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    // horizon
    const g = ctx.createRadialGradient(cx0, cy0, px * 0.6, cx0, cy0, px * 1.5);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx0, cy0, px * 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx0, cy0, px, 0, TAU); ctx.fill();
    ctx.strokeStyle = th.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx0, cy0, px, 0, TAU); ctx.stroke();
    text(ctx, `event horizon, radius ${fmtLength(R)}`, cx0, cy0 + 4, '#fff', Math.min(12, px * 0.42), 'center', true);
    const small = w < 520;
    text(ctx, small ? 'photon sphere' : 'photon sphere: 1.5 × radius', cx0 + 1.5 * px * 0.72, cy0 - 1.5 * px * 0.72 - 4, th.warm, 11);
    text(ctx, small ? 'captured if inside' : `light aimed inside ${fmt(B_CRIT, 3)} × radius is captured`, cx0 - B_CRIT * px * 0.72, cy0 + B_CRIT * px * 0.72 + 14, th.accent2, 11, 'right');
    text(ctx, 'CONCEPTUAL MODEL - a 2D slice, not a picture of real spacetime', 10, 16, th.muted, 11);
    text(ctx, 'light travelling left to right', 10, h - 8, th.muted, 11);
  }, { animate: true, aspect: 0.62 });

  const ratio = preset?.real ? preset.real / R : null;
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`Conceptual black hole of ${fmt(m, 3)} solar masses with event horizon radius ${fmtLength(R)}. Light rays bend around it; the highlighted ray aimed at ${fmt(b, 3)} horizon radii is ${mine.captured ? 'captured' : 'bent but escapes'}.`} />
        <Cap>Grey lines: light rays passing a black hole. The coloured ray is the one you aim. Distances in the picture are in horizon radii; the real size changes with mass.</Cap>
      </>}
      controls={<>
        <Slider label="Mass (log scale)" value={Math.log10(m)} min={-8} max={10} step={0.01} onChange={(v) => setM(Math.pow(10, v))}
          format={(v) => `${fmt(Math.pow(10, v), 3)} Suns`} hint="Slide from a Moon-size mass to billions of Suns." />
        <div className="x-science-chips" role="group" aria-label="Example masses">
          {PRESETS.map((p) => <Btn key={p.label} size="sm" variant={preset === p ? 'primary' : 'soft'} onClick={() => setM(p.kg / MSUN)}>{p.label}</Btn>)}
        </div>
        <Slider label="Aim the coloured light ray" value={b} min={0.3} max={5} step={0.05} onChange={setB} unit="× radius" hint="How far from the centre line the ray passes." />
        <StatRow>
          <Stat tone="a" label="Event horizon radius" value={fmtLength(R)} />
          <Stat tone="b" label="Horizon width" value={fmtLength(2 * R)} />
          <Stat tone="c" label="Photon sphere radius" value={fmtLength(1.5 * R)} />
          <Stat label="Your ray" value={mine.captured ? 'captured' : `bent ${fmt(bend, 2)}°`} />
        </StatRow>
        {ratio && <Callout tone="fact">Real radius {fmtLength(preset!.real!)} would have to shrink about {fmt(ratio, 3)} times to reach its horizon.</Callout>}
        <Note>Formula: r = 2GM ÷ c². About {fmtLength(rs(MSUN))} per Sun of mass; it grows in direct proportion to the mass.</Note>
      </>}
    />
  );
}
