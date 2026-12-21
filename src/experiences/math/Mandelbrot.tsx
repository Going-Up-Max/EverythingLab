import { useEffect, useRef, useState } from 'react';
import { Btn, Segmented, Slider } from '../../components/controls';
import type { ExperienceProps } from '../../lib/types';

export default function Mandelbrot(_: ExperienceProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'m' | 'j'>('m');
  const [iter, setIter] = useState(120);
  const [jr, setJr] = useState(-0.8); const [ji, setJi] = useState(0.156);
  const view = useRef({ cx: -0.5, cy: 0, s: 3 });
  const [zoom, setZoom] = useState(1);
  const W = 480, H = 320;

  const render = () => {
    const c = ref.current; if (!c) return; const ctx = c.getContext('2d'); if (!ctx) return;
    const img = ctx.createImageData(W, H); const v = view.current; const jul = mode === 'j';
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const x0 = v.cx + (px / W - 0.5) * v.s, y0 = v.cy + (py / H - 0.5) * v.s * (H / W);
      let x = jul ? x0 : 0, y = jul ? y0 : 0, i = 0; const cr = jul ? jr : x0, ci = jul ? ji : y0;
      while (i < iter && x * x + y * y <= 4) { const t = x * x - y * y + cr; y = 2 * x * y + ci; x = t; i++; }
      const o = (py * W + px) * 4;
      if (i === iter) { img.data[o] = 8; img.data[o + 1] = 10; img.data[o + 2] = 24; }
      else { const s = i + 1 - Math.log2(Math.log2(x * x + y * y) / 2); const h2 = (s * 9) % 360; const [r, g, b] = hsl(h2, 0.8, 0.55); img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; }
      img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  };
  useEffect(() => { const id = requestAnimationFrame(render); return () => cancelAnimationFrame(id); }); // eslint-disable-line

  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; const v = view.current;
    v.cx += (fx - 0.5) * v.s; v.cy += (fy - 0.5) * v.s * (H / W); v.s /= 2; setZoom((z) => z * 2);
  };
  const reset = () => { view.current = mode === 'm' ? { cx: -0.5, cy: 0, s: 3 } : { cx: 0, cy: 0, s: 3 }; setZoom(1); };
  useEffect(() => { view.current = mode === 'm' ? { cx: -0.5, cy: 0, s: 3 } : { cx: 0, cy: 0, s: 3 }; setZoom(1); }, [mode]);
  return (
    <div className="lab">
      <div className="lab-stage"><canvas ref={ref} width={W} height={H} className="x-math-cv" onClick={click} role="img" aria-label="Fractal image. Click to zoom in at that point." style={{ cursor: 'zoom-in' }} /></div>
      <div className="lab-controls panel">
        <Segmented label="Fractal" options={[{ value: 'm', label: 'Mandelbrot' }, { value: 'j', label: 'Julia' }]} value={mode} onChange={setMode} />
        <Slider label="Detail (iterations)" value={iter} min={30} max={500} step={10} onChange={setIter} />
        {mode === 'j' && <><Slider label="Julia c, real part" value={jr} min={-1.2} max={1.2} step={0.01} onChange={setJr} /><Slider label="Julia c, imaginary part" value={ji} min={-1.2} max={1.2} step={0.01} onChange={setJi} /></>}
        <Btn onClick={reset}>Reset view</Btn>
        <p className="x-math-note">Click the picture to zoom in 2× at that spot. Zoom: {zoom}×</p>
      </div>
    </div>
  );
}
function hsl(h: number, s: number, l: number): [number, number, number] { const a = s * Math.min(l, 1 - l); const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
