import { useRef } from 'react';
import { Lab, Btn, PlayPause, Select, Slider, Stat, StatRow, Callout } from '../../components/controls';
import { useCanvas, pointerPos } from '../../hooks/useCanvas';
import { useUrlState } from '../../hooks/useUrlState';
import { useTheme } from '../../hooks/useTheme';
import { clamp, fmt } from '../../lib/utils';
import type { ExperienceProps } from '../../lib/types';
import { Cap, Note, arrow, text } from './_shared';
import { LIQUIDS, SOLIDS } from './_materials';

const g = 9.81, DEPTH = 32, SURF = 8, TANK = SURF + DEPTH;      // cm: liquid depth, air gap above it, total tank height
const VISC: Record<string, number> = { ethanol: 0.25, oil: 0.4, water: 0.3, sea: 0.3, honey: 1.5, mercury: 0.3 };
const SLOW = 0.4;                                                // slow motion so the splash is watchable

export default function Floating(_: ExperienceProps) {
  const [mat, setMat] = useUrlState('m', 'pine');
  const [liq, setLiq] = useUrlState('l', 'water');
  const [side, setSide] = useUrlState('s', 8);
  const th = useTheme();
  const solid = SOLIDS.find((m) => m.id === mat) ?? SOLIDS[1];
  const fluid = LIQUIDS.find((m) => m.id === liq) ?? LIQUIDS[2];
  const L = side / 100;                                          // cube side, metres
  const sim = useRef({ y: -side - 6, v: 0, x: 0, drag: false, key: '' });
  const key = `${mat}|${liq}|${side}`;
  if (sim.current.key !== key) Object.assign(sim.current, { key, y: -side - 6, v: 0, drag: false });

  const mass = solid.rho * L ** 3, weight = mass * g;
  const fbFull = fluid.rho * g * L ** 3;
  const frac = clamp(solid.rho / fluid.rho, 0, 1);
  const verdict = Math.abs(solid.rho - fluid.rho) / fluid.rho < 0.02 ? 'hovers' : solid.rho < fluid.rho ? 'floats' : 'sinks';

  const { ref, playing, setPlaying } = useCanvas((ctx, w, h, _t, dt) => {
    const s = sim.current, sc = (h - 60) / TANK;                    // px per cm
    const tw = Math.min(w - 20, TANK * sc * 1.25), tx = (w - tw) / 2, ty = 34, surfY = ty + SURF * sc, botY = ty + TANK * sc;
    if (!s.drag && dt > 0) {
      const k = fluid.rho * g * L * L, c = 2 * (VISC[fluid.id] ?? 0.3) * Math.sqrt(k * mass), n = 40, hs = (dt * SLOW) / n;
      for (let i = 0; i < n; i++) {
        const sub = clamp(s.y / side, 0, 1) * L;                    // submerged height (m)
        const fb = fluid.rho * g * L * L * sub;
        const a = (weight - fb - c * s.v) / mass;                   // y points down (metres per second squared)
        s.v += a * hs; s.y += s.v * hs * 100;                       // y in cm
        if (s.y >= DEPTH) { s.y = DEPTH; if (s.v > 0) s.v = 0; }
        if (s.y < -80) { s.y = -80; s.v = 0; }
      }
    }
    s.y = Math.min(s.y, DEPTH);
    const half = Math.min(side * sc, tw * 0.4) / 2, cx = clamp(tx + tw / 2 + s.x, tx + half + 4, tx + tw - half - 4);
    const px = side * sc, top = surfY + (s.y - side) * sc;
    // object, then liquid on top (so the submerged part looks under water)
    ctx.fillStyle = solid.color; ctx.strokeStyle = th.ink; ctx.lineWidth = 2;
    ctx.fillRect(cx - px / 2, top, px, px); ctx.strokeRect(cx - px / 2, top, px, px);
    ctx.globalAlpha = 0.5; ctx.fillStyle = fluid.color; ctx.fillRect(tx, surfY, tw, botY - surfY); ctx.globalAlpha = 1;
    ctx.strokeStyle = th.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, botY); ctx.lineTo(tx + tw, botY); ctx.lineTo(tx + tw, ty); ctx.stroke();
    ctx.strokeStyle = fluid.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, surfY); ctx.lineTo(tx + tw, surfY); ctx.stroke();
    text(ctx, `${fluid.name}: ${fluid.rho.toLocaleString('en-US')} kg/m³`, tx + 8, botY - 8, th.ink, 12, 'left', true);
    text(ctx, `${solid.name} cube: ${solid.rho.toLocaleString('en-US')} kg/m³`, w / 2, 20, th.ink, 13, 'center', true);
    // forces on the cube
    const sub = clamp(s.y / side, 0, 1), fb = fluid.rho * g * L * L * L * sub, scale = 70 / Math.max(weight, fb, 1e-9);
    const cyc = top + px / 2;
    arrow(ctx, cx + px / 2 + 14, cyc, cx + px / 2 + 14, cyc + weight * scale, th.warm);
    text(ctx, `weight ${fmt(weight, 3)} N`, cx + px / 2 + 22, cyc + weight * scale + 12, th.warm, 11.5, 'left', true);
    if (fb > 1e-6) { arrow(ctx, cx - px / 2 - 14, cyc, cx - px / 2 - 14, cyc - fb * scale, th.accent); text(ctx, `buoyancy ${fmt(fb, 3)} N`, cx - px / 2 - 22, cyc - fb * scale - 6, th.accent, 11.5, 'right', true); }
  }, { animate: true, aspect: 0.8 });

  const grab = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!, { x, y } = pointerPos(e, c), sc = (c.clientHeight - 60) / TANK, ty = 34, surfY = ty + SURF * sc;
    sim.current.y = clamp((y - surfY) / sc + side / 2, -SURF - side, DEPTH); sim.current.v = 0;
    sim.current.x = x - (c.clientWidth / 2);
  };
  const surfaceNote = verdict === 'floats' ? `${fmt(frac * 100, 3)}% of the cube sits under the surface.` : verdict === 'sinks' ? 'It sinks to the bottom.' : 'It hangs almost anywhere.';
  return (
    <Lab
      stage={<>
        <canvas ref={ref} role="img" aria-label={`A ${side} centimetre ${solid.name} cube (${solid.rho} kilograms per cubic metre) in ${fluid.name} (${fluid.rho}). It ${verdict}. Drag the cube to move it.`}
          onPointerDown={(e) => { sim.current.drag = true; (e.target as Element).setPointerCapture(e.pointerId); grab(e); }}
          onPointerMove={(e) => { if (sim.current.drag) grab(e); }} onPointerUp={() => { sim.current.drag = false; }} onPointerCancel={() => { sim.current.drag = false; }} />
        <Cap>Drag the cube anywhere in the tank, then let go. Slowed down so you can watch.</Cap>
      </>}
      controls={<>
        <Select label="Object (cube)" value={mat} onChange={setMat} options={SOLIDS.map((m) => ({ value: m.id, label: `${m.name} (${m.rho.toLocaleString('en-US')})` }))} />
        <Select label="Liquid" value={liq} onChange={setLiq} options={LIQUIDS.map((m) => ({ value: m.id, label: `${m.name} (${m.rho.toLocaleString('en-US')})` }))} />
        <Slider label="Cube size (side length)" value={side} min={3} max={12} step={1} unit="cm" onChange={setSide} hint="Try it: size changes the forces, but not whether it floats." />
        <div className="row"><PlayPause playing={playing} onToggle={() => setPlaying(!playing)} /><Btn icon="reset" onClick={() => Object.assign(sim.current, { y: -side - 6, v: 0, drag: false })}>Drop it again</Btn></div>
        <StatRow>
          <Stat tone="a" label="Result" value={verdict} />
          <Stat tone="b" label="Weight of cube" value={fmt(weight, 3)} unit="N" />
          <Stat tone="c" label="Push if fully under" value={fmt(fbFull, 3)} unit="N" />
          <Stat label="Mass of cube" value={fmt(mass * 1000, 3)} unit="g" />
        </StatRow>
        <Callout tone="info">{solid.name} is {solid.rho < fluid.rho ? 'less' : 'more'} dense than {fluid.name.toLowerCase()}, so it {verdict}. {surfaceNote}</Callout>
        <Note>Densities are in kg/m³ and are typical, rounded values.</Note>
      </>}
    />
  );
}
