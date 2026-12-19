import { useState, type ReactNode } from 'react';
import { useInterval } from '../../hooks/useInterval';

/** Small caption under a stage. */
export function Cap({ children }: { children: ReactNode }) { return <p className="x-science-cap">{children}</p>; }
export function Note({ children }: { children: ReactNode }) { return <p className="x-science-note">{children}</p>; }

/** Re-render the component every `ms` so readouts that come from per-frame simulation refs stay fresh. */
export function useRefresh(ms = 150, active = true) {
  const [, set] = useState(0);
  useInterval(() => set((n) => (n + 1) % 1e9), active ? ms : null);
}

export const FONT = 'system-ui, -apple-system, Segoe UI, sans-serif';

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, size = 12, align: CanvasTextAlign = 'left', bold = false) {
  ctx.font = `${bold ? '600 ' : ''}${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function arrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.5, head = 9) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * head * 0.6, y2 - Math.sin(a) * head * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
  ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
}

/** Snell refraction in vector form. d = unit incident direction, n = unit normal facing the incoming side (d.n < 0). Returns null for total internal reflection. */
export function refractDir(dx: number, dy: number, nx: number, ny: number, n1: number, n2: number): [number, number] | null {
  const eta = n1 / n2; const ci = -(dx * nx + dy * ny); const k = 1 - eta * eta * (1 - ci * ci);
  if (k < 0) return null;
  const f = eta * ci - Math.sqrt(k);
  return [eta * dx + f * nx, eta * dy + f * ny];
}

/** Approximate sRGB colour for a visible wavelength in nm (standard piecewise approximation). */
export function wavelengthRGB(w: number): [number, number, number] {
  let r = 0, g = 0, b = 0;
  if (w >= 380 && w < 440) { r = -(w - 440) / 60; b = 1; }
  else if (w < 490) { g = (w - 440) / 50; b = 1; }
  else if (w < 510) { g = 1; b = -(w - 510) / 20; }
  else if (w < 580) { r = (w - 510) / 70; g = 1; }
  else if (w < 645) { r = 1; g = -(w - 645) / 65; }
  else if (w <= 780) { r = 1; }
  let f = 1;
  if (w < 420) f = 0.3 + (0.7 * (w - 380)) / 40; else if (w > 700) f = 0.3 + (0.7 * (780 - w)) / 80;
  const adj = (c: number) => Math.round(255 * Math.pow(Math.max(0, c) * f, 0.8));
  return [adj(r), adj(g), adj(b)];
}

/** Round-number formatting with a unit that switches by size (metres). */
export function fmtLength(m: number): string {
  const a = Math.abs(m);
  const p = (x: number) => Number(x.toPrecision(3)).toLocaleString('en-US');
  if (a < 1e-3) return `${p(m * 1e6)} µm`;
  if (a < 1) return a < 0.01 ? `${p(m * 1000)} mm` : `${p(m * 100)} cm`;
  if (a < 1000) return `${p(m)} m`;
  if (a < 1.496e10) return `${p(m / 1000)} km`;
  return `${p(m / 1.495978707e11)} AU`;
}
