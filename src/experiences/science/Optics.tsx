import { useRef } from 'react';
import { Lab, Segmented, Select, Slider, Stat, StatRow, Callout } from '../../components/controls';
import { useCanvas, pointerPos } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { clamp, deg, rad, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, text } from './_shared';

/** Refractive indices for yellow light (about 589 nm), rounded. */
const MEDIA = { water: { name: 'Water', n: 1.333, color: '#3f9bff' }, acrylic: { name: 'Acrylic (Perspex)', n: 1.49, color: '#8fd6e6' }, glass: { name: 'Crown glass', n: 1.52, color: '#8fd6b9' }, diamond: { name: 'Diamond', n: 2.42, color: '#c8b6ff' } } as const;
type Med = keyof typeof MEDIA;

export default function Optics(_: ExperienceProps) {
  const [mode, setMode] = useUrlState<'mirror' | 'refract'>('mode', 'mirror');
  const [ang, setAng] = useUrlState('a', 40);
  const [med, setMed] = useUrlState<Med>('med', 'glass');
  const [from, setFrom] = useUrlState<'air' | 'inside'>('from', 'air');
  const th = useTheme();
  const drag = useRef(false);
  const m = MEDIA[med];
  const inside = mode === 'refract' && from === 'inside';
  const n1 = mode === 'mirror' ? 1 : inside ? m.n : 1, n2 = mode === 'mirror' ? 1 : inside ? 1 : m.n;
  const s1 = Math.sin(rad(ang)), sinT = (n1 * s1) / n2;
  const tir = mode === 'refract' && sinT > 1;
  const thT = tir ? NaN : deg(Math.asin(sinT));
  const crit = n1 > n2 ? deg(Math.asin(n2 / n1)) : NaN;
  const c1 = Math.cos(rad(ang)), c2 = tir ? 0 : Math.sqrt(1 - sinT * sinT);
  // Fresnel reflectance for unpolarised light: average of the two polarisations
  const rs = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2), rp = (n2 * c1 - n1 * c2) / (n2 * c1 + n1 * c2);
  const refl = mode === 'mirror' ? 0.95 : tir ? 1 : 0.5 * (rs * rs + rp * rp);

  const { ref } = useCanvas((ctx, w, h) => {
    const cx = w / 2, cy = h / 2, R = Math.min(w * 0.46, h * 0.44), sgn = inside ? 1 : -1;   // sgn: -1 = source above the surface
    // media
    if (mode === 'refract') { ctx.globalAlpha = 0.3; ctx.fillStyle = m.color; ctx.fillRect(0, cy, w, h - cy); ctx.globalAlpha = 1; text(ctx, `${m.name}  n = ${m.n}`, 10, h - 10, th.ink, 12, 'left', true); text(ctx, 'Air  n ≈ 1.000', 10, 20, th.ink, 12, 'left', true); }
    else {
      ctx.fillStyle = th.dark ? '#cdd6e4' : '#6b7a90'; ctx.fillRect(0, cy - 2, w, 5);
      ctx.strokeStyle = th.muted; ctx.lineWidth = 1.5; for (let x = -h; x < w; x += 14) { ctx.beginPath(); ctx.moveTo(x + 14, cy + 3); ctx.lineTo(x, cy + 17); ctx.stroke(); }
      text(ctx, 'Flat mirror', 10, h - 10, th.ink, 12, 'left', true);
    }
    ctx.strokeStyle = th.muted; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(cx, cy - R - 8); ctx.lineTo(cx, cy + R + 8); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, 'normal', cx + 6, cy - R - 2, th.muted, 11);
    const a = rad(ang);
    const ray = (dx: number, dy: number, color: string, alpha: number, len: number, toward: boolean) => {
      ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath();
      if (toward) { ctx.moveTo(cx + dx * len, cy + dy * len); ctx.lineTo(cx, cy); } else { ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * len, cy + dy * len); }
      ctx.stroke(); ctx.globalAlpha = 1;
      const mx = cx + dx * len * 0.55, my = cy + dy * len * 0.55, sd = toward ? -1 : 1;   // arrow head
      ctx.fillStyle = color; ctx.globalAlpha = Math.max(alpha, 0.5); ctx.beginPath(); ctx.moveTo(mx + dx * 8 * sd, my + dy * 8 * sd); ctx.lineTo(mx - dx * 4 * sd - dy * 6, my - dy * 4 * sd + dx * 6); ctx.lineTo(mx - dx * 4 * sd + dy * 6, my - dy * 4 * sd - dx * 6); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    };
    const arc = (a0: number, a1: number, r: number, label: string, color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
      const mid = (a0 + a1) / 2; text(ctx, label, cx + Math.cos(mid) * (r + 20), cy + Math.sin(mid) * (r + 20) + 4, color, 12, 'center', true);
    };
    const up = -Math.PI / 2, down = Math.PI / 2, nAxis = inside ? down : up;       // axis of the incoming side
    // incident: comes from the source (left) towards the centre
    const ix = -Math.sin(a), iy = sgn * Math.cos(a);                                  // unit vector from centre towards the source
    ray(ix, iy, th.warm, 1, R, true);
    const incAng = Math.atan2(iy, ix);
    arc(nAxis, incAng, 38, `${fmt(ang, 3)}°`, th.warm);
    text(ctx, 'incident', cx + ix * R * 0.8 - 6, cy + iy * R * 0.8 + (inside ? 14 : -10), th.warm, 11.5, 'right');
    // reflected: same side, mirrored to the right
    const rx = Math.sin(a), ry = sgn * Math.cos(a);
    ray(rx, ry, th.accent, mode === 'mirror' ? 1 : clamp(refl * 1.3 + 0.12, 0.2, 1), R, false);
    arc(nAxis, Math.atan2(ry, rx), 54, `${fmt(ang, 3)}°`, th.accent);
    text(ctx, 'reflected', cx + rx * R * 0.8 + 6, cy + ry * R * 0.8 + (inside ? 14 : -10), th.accent, 11.5, 'left');
    if (mode === 'refract' && !tir) {
      const t = rad(thT), tx = Math.sin(t), ty = -sgn * Math.cos(t);
      ray(tx, ty, th.accent2, clamp(1 - refl + 0.1, 0.25, 1), R, false);
      const farAxis = inside ? up : down; arc(farAxis, Math.atan2(ty, tx), 70, `${fmt(thT, 3)}°`, th.accent2);
      text(ctx, 'refracted', cx + tx * R * 0.8 + 6, cy + ty * R * 0.8 + (inside ? -8 : 14), th.accent2, 11.5, 'left');
    }
    // source marker
    ctx.fillStyle = th.warm; ctx.beginPath(); ctx.arc(cx + ix * R, cy + iy * R, 10, 0, 6.3); ctx.fill(); ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'drag me', cx + ix * R, cy + iy * R + (inside ? 26 : -16), th.muted, 11, 'center');
    if (tir) text(ctx, 'Total internal reflection: no light escapes', w - 10, inside ? 20 : h - 10, th.ink, 12.5, 'right', true);
  }, { aspect: 0.66 });

  const set = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!, { x, y } = pointerPos(e, c);
    setAng(clamp(Math.round(deg(Math.atan2(c.clientWidth / 2 - x, Math.abs(y - c.clientHeight / 2) + 1))), 0, 85));
  };
  const critLine = Number.isFinite(crit) ? `Critical angle ${fmt(crit, 3)}°` : '';
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={mode === 'mirror' ? `A light ray hits a flat mirror at ${ang} degrees from the normal and reflects at ${ang} degrees.` : `A light ray in ${inside ? m.name : 'air'} hits the ${m.name} surface at ${ang} degrees. ${tir ? 'It is totally internally reflected.' : `It bends to ${fmt(thT, 3)} degrees on the other side.`} About ${fmt(refl * 100, 2)} percent reflects.`}
          onPointerDown={(e) => { drag.current = true; (e.target as Element).setPointerCapture(e.pointerId); set(e); }} onPointerMove={(e) => { if (drag.current) set(e); }}
          onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} />
        <Cap>Drag the yellow light source, or use the angle slider. Angles are measured from the dashed normal line, not from the surface.</Cap>
      </>}
      controls={<>
        <Segmented label="Experiment" value={mode} onChange={setMode} options={[{ value: 'mirror', label: 'Mirror' }, { value: 'refract', label: 'Glass / water' }]} />
        <Slider label="Angle of incidence" value={ang} min={0} max={85} step={1} unit="°" onChange={setAng} />
        {mode === 'refract' && <>
          <Select label="Material" value={med} onChange={setMed} options={(Object.keys(MEDIA) as Med[]).map((k) => ({ value: k, label: `${MEDIA[k].name} (n = ${MEDIA[k].n})` }))} />
          <Segmented label="Light starts in" value={from} onChange={setFrom} options={[{ value: 'air', label: 'Air' }, { value: 'inside', label: 'The material' }]} />
        </>}
        <StatRow>
          <Stat tone="a" label="Angle in" value={`${fmt(ang, 3)}°`} />
          <Stat tone="b" label="Reflected" value={`${fmt(ang, 3)}°`} />
          {mode === 'refract' && <Stat tone="c" label="Refracted" value={tir ? 'none (TIR)' : `${fmt(thT, 3)}°`} />}
          <Stat label="Light reflected" value={mode === 'mirror' ? '≈ all' : `${fmt(refl * 100, 3)}%`} />
          {mode === 'refract' && <Stat label="Light speed in material" value={fmt(299792458 / m.n / 1e8, 3)} unit="×10⁸ m/s" />}
        </StatRow>
        {mode === 'mirror' ? <Note>Law of reflection: the angle out equals the angle in.</Note> : <Callout tone="info">Snell’s law: n₁ sin θ₁ = n₂ sin θ₂. {inside ? `Going from ${m.name.toLowerCase()} into air the ray bends away from the normal. ${critLine}: beyond it, the light cannot leave.` : `Going into ${m.name.toLowerCase()} the ray bends towards the normal.`}</Callout>}
      </>}
    />
  );
}
