import { Lab, Btn, Segmented, Select, Slider, Stat, StatRow, Note } from '../../components/controls';
import { useCanvas } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { TAU, deg, rad, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, text, refractDir, wavelengthRGB } from './_shared';

const WALLS = { white: [1, 1, 1], red: [1, 0, 0], green: [0, 1, 0], blue: [0, 0, 1], yellow: [1, 1, 0] } as const;
type Wall = keyof typeof WALLS;
/** Pass-bands in nm for idealised filters. */
const FILTERS = { none: [380, 780], red: [600, 700], green: [500, 570], blue: [430, 500] } as const;
type Filt = keyof typeof FILTERS;

/** Plain-language colour name for an RGB triple (0-255). */
function colourName(r: number, g: number, b: number): string {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx < 25) return 'black (no light)';
  const v = mx / 255, s = (mx - mn) / mx;
  if (s < 0.18) return v > 0.8 ? 'white' : v > 0.4 ? 'grey' : 'dim grey';
  let hue = 0; const d = mx - mn;
  if (mx === r) hue = ((g - b) / d + 6) % 6; else if (mx === g) hue = (b - r) / d + 2; else hue = (r - g) / d + 4;
  hue *= 60;
  const names: [number, string][] = [[15, 'red'], [45, 'orange'], [70, 'yellow'], [150, 'green'], [195, 'cyan'], [255, 'blue'], [290, 'purple'], [335, 'magenta'], [360, 'red']];
  const nm = names.find(([h]) => hue < h)![1];
  return `${v < 0.5 ? 'dim ' : ''}${nm}`;
}

export default function LightColor(_: ExperienceProps) {
  const [mode, setMode] = useUrlState<'lamps' | 'prism'>('mode', 'lamps');
  const [r, setR] = useUrlState('r', 100);
  const [g, setG] = useUrlState('g', 100);
  const [b, setB] = useUrlState('b', 100);
  const [wall, setWall] = useUrlState<Wall>('wall', 'white');
  const [ang, setAng] = useUrlState('ang', 48);
  const [filt, setFilt] = useUrlState<Filt>('filter', 'none');
  const [wide, setWide] = useUrlState('wide', false);
  const th = useTheme();
  const wl = WALLS[wall];
  const mix = (a: number, bb: number, c: number): [number, number, number] => [Math.round(a * 2.55 * wl[0]), Math.round(bb * 2.55 * wl[1]), Math.round(c * 2.55 * wl[2])];
  const BS = wide ? 3 : 1;

  /** Trace one wavelength through a 60-degree prism. Positions in canvas coordinates. */
  const prism = (w: number, h: number, lam: number) => {
    const s = Math.min(w * 0.42, h * 0.7), cx = w * 0.46, cy = h * 0.5;
    const A: [number, number] = [cx, cy - 0.577 * s], L: [number, number] = [cx - 0.5 * s, cy + 0.2887 * s], R: [number, number] = [cx + 0.5 * s, cy + 0.2887 * s];
    const nOut: [number, number] = [-0.866, -0.5], nR: [number, number] = [0.866, -0.5];
    const a0 = rad(30 - ang), d: [number, number] = [Math.cos(a0), Math.sin(a0)];
    const Pe: [number, number] = [(A[0] + L[0]) / 2, (A[1] + L[1]) / 2];
    const n = 1.5046 + 0.0042 / 0.3025 + (0.0042 * BS) * (1 / (lam * lam) - 1 / 0.3025);   // BK7 Cauchy fit; spread scaled around 550 nm
    const d1 = refractDir(d[0], d[1], nOut[0], nOut[1], 1, n);
    if (!d1) return null;
    // intersection of the inside ray with the right face line (point A, direction R-A)
    const fx = R[0] - A[0], fy = R[1] - A[1];
    const den = d1[0] * fy - d1[1] * fx; const t = ((A[0] - Pe[0]) * fy - (A[1] - Pe[1]) * fx) / den;
    const Px: [number, number] = [Pe[0] + d1[0] * t, Pe[1] + d1[1] * t];
    const d2 = refractDir(d1[0], d1[1], -nR[0], -nR[1], n, 1);
    if (!d2) return null;
    return { A, L, R, d, Pe, Px, d2, n, dev: deg(Math.acos(Math.max(-1, Math.min(1, d[0] * d2[0] + d[1] * d2[1])))) };
  };

  const { ref } = useCanvas((ctx, w, h) => {
    if (mode === 'lamps') {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const rad0 = Math.min(w * 0.3, h * 0.36);
      const pos = [[0.36 * w, 0.4 * h], [0.64 * w, 0.4 * h], [0.5 * w, 0.64 * h]];
      const cols = [r, g, b];
      ctx.globalCompositeOperation = 'lighter';
      pos.forEach(([x, y], i) => {
        const c = [0, 0, 0]; c[i] = 255; const gr = ctx.createRadialGradient(x, y, 0, x, y, rad0);
        gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${cols[i] / 100})`); gr.addColorStop(0.8, `rgba(${c[0]},${c[1]},${c[2]},${cols[i] / 100})`); gr.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, rad0, 0, TAU); ctx.fill();
      });
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${wl[0] * 255},${wl[1] * 255},${wl[2] * 255})`; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      const lab = (x: number, y: number, c: [number, number, number]) => text(ctx, colourName(...c), x, y, c[0] + c[1] + c[2] > 330 ? '#111' : '#fff', 12, 'center', true);
      lab(pos[0][0] - rad0 * 0.45, pos[0][1] - rad0 * 0.2, mix(r, 0, 0));
      lab(pos[1][0] + rad0 * 0.45, pos[1][1] - rad0 * 0.2, mix(0, g, 0));
      lab(pos[2][0], pos[2][1] + rad0 * 0.62, mix(0, 0, b));
      lab(w * 0.5, 0.31 * h, mix(r, g, 0)); lab(w * 0.4, 0.57 * h, mix(r, 0, b)); lab(w * 0.6, 0.57 * h, mix(0, g, b));
      lab(w * 0.5, 0.49 * h, mix(r, g, b));
      text(ctx, 'Three lamps shining on a wall in a dark room', 10, 18, '#ccc', 12);
    } else {
      const [lo, hi] = FILTERS[filt];
      const ref0 = prism(w, h, 0.55);
      if (!ref0) return;
      const { A, L, R, d, Pe } = ref0;
      ctx.fillStyle = th.dark ? 'rgba(120,170,255,0.18)' : 'rgba(80,120,200,0.18)'; ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...L); ctx.lineTo(...R); ctx.closePath(); ctx.fill(); ctx.stroke();
      const st: [number, number] = [Pe[0] - d[0] * w * 0.4, Pe[1] - d[1] * w * 0.4];
      const fcol = filt === 'none' ? '#fff' : `rgb(${wavelengthRGB((lo + hi) / 2).join(',')})`;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...st); ctx.lineTo(...Pe); ctx.stroke();
      if (filt !== 'none') {
        const fx = Pe[0] - d[0] * w * 0.2, fy = Pe[1] - d[1] * w * 0.2;
        ctx.fillStyle = fcol; ctx.globalAlpha = 0.85; ctx.fillRect(fx - 4, fy - 26, 8, 52); ctx.globalAlpha = 1;
        text(ctx, `${filt} filter`, fx, fy - 32, th.muted, 11, 'center');
      } else text(ctx, 'white light', st[0], st[1] - 12, th.muted, 12);
      const xs = w - 22;
      ctx.fillStyle = th.line; ctx.fillRect(xs, 0, 3, h);
      ctx.globalCompositeOperation = th.dark ? 'lighter' : 'source-over';
      for (let nm = 400; nm <= 700; nm += 6) {
        if (nm < lo || nm > hi) continue;
        const p = prism(w, h, nm / 1000); if (!p) continue;
        const [cr, cg, cb] = wavelengthRGB(nm); const col = `rgb(${cr},${cg},${cb})`;
        const k = (xs - p.Px[0]) / p.d2[0]; if (k <= 0) continue;
        const ye = p.Px[1] + p.d2[1] * k;
        ctx.strokeStyle = col; ctx.globalAlpha = th.dark ? 0.55 : 0.8; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p.Pe[0], p.Pe[1]); ctx.lineTo(p.Px[0], p.Px[1]); ctx.lineTo(xs, ye); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillRect(xs - 12, ye - 3, 12, 6);
      }
      ctx.globalCompositeOperation = 'source-over';
      text(ctx, 'screen', xs - 4, 16, th.muted, 11, 'right');
      text(ctx, 'violet bends most, red least', 10, h - 10, th.muted, 12);
    }
  }, { aspect: 0.62 });

  const c3 = mix(r, g, b);
  const pr = mode === 'prism' ? prism(400, 250, 0.656) : null, pv = mode === 'prism' ? prism(400, 250, 0.405) : null;
  const preset = (a: number, bb: number, c: number) => () => { setR(a); setG(bb); setB(c); };
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={mode === 'lamps'
          ? `Red lamp at ${r} percent, green at ${g} percent, blue at ${b} percent on a ${wall} wall. Where all three overlap you see ${colourName(...c3)}.`
          : `White light through a glass prism spreads into a spectrum from red to violet${filt !== 'none' ? `, after a ${filt} filter` : ''}.`} />
        <Cap>{mode === 'lamps' ? 'Light adds: red + green looks yellow, and all three together look white.' : 'The glass slows blue-violet light a little more than red, so it bends more.'}</Cap>
      </>}
      controls={<>
        <Segmented label="Experiment" value={mode} onChange={setMode} options={[{ value: 'lamps', label: 'Three lamps' }, { value: 'prism', label: 'Prism' }]} />
        {mode === 'lamps' ? <>
          <Slider label="Red lamp" value={r} min={0} max={100} step={1} unit="%" onChange={setR} />
          <Slider label="Green lamp" value={g} min={0} max={100} step={1} unit="%" onChange={setG} />
          <Slider label="Blue lamp" value={b} min={0} max={100} step={1} unit="%" onChange={setB} />
          <div className="x-science-chips" role="group" aria-label="Lamp presets">
            <Btn size="sm" onClick={preset(100, 100, 100)}>All on</Btn><Btn size="sm" onClick={preset(100, 100, 0)}>Red + green</Btn>
            <Btn size="sm" onClick={preset(100, 0, 100)}>Red + blue</Btn><Btn size="sm" onClick={preset(0, 100, 100)}>Green + blue</Btn><Btn size="sm" onClick={preset(0, 0, 0)}>Off</Btn>
          </div>
          <Select label="Paint the wall" value={wall} onChange={setWall} options={[{ value: 'white', label: 'White wall' }, { value: 'red', label: 'Pure red wall' }, { value: 'green', label: 'Pure green wall' }, { value: 'blue', label: 'Pure blue wall' }, { value: 'yellow', label: 'Yellow wall' }]} />
          <StatRow>
            <Stat tone="a" label="Where all three overlap" value={colourName(...c3)} />
            <Stat tone="b" label="Red, green, blue values" value={`${c3[0]}, ${c3[1]}, ${c3[2]}`} />
          </StatRow>
        </> : <>
          <Slider label="Angle the light enters" value={ang} min={30} max={65} step={1} unit="°" onChange={setAng} hint="Measured from the glass surface's perpendicular." />
          <Segmented label="Filter before the prism" value={filt} onChange={setFilt} options={[{ value: 'none', label: 'None' }, { value: 'red', label: 'Red' }, { value: 'green', label: 'Green' }, { value: 'blue', label: 'Blue' }]} />
          <Segmented label="Glass colour spread" value={wide ? 1 : 0} onChange={(v) => setWide(v === 1)} options={[{ value: 0, label: 'Real crown glass' }, { value: 1, label: 'Exaggerated ×3' }]} />
          <StatRow>
            <Stat tone="a" label="Red light bent by" value={pr ? fmt(pr.dev, 3) : '-'} unit="°" />
            <Stat tone="b" label="Violet light bent by" value={pv ? fmt(pv.dev, 3) : '-'} unit="°" />
            <Stat tone="c" label="Glass index red / violet" value={pr && pv ? `${pr.n.toFixed(3)} / ${pv.n.toFixed(3)}` : '-'} />
          </StatRow>
          <Note>Idealised filters: a red filter passes roughly 600-700 nm, green 500-570 nm and blue 430-500 nm.</Note>
        </>}
      </>}
    />
  );
}
