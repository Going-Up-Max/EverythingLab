import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => void;

export interface CanvasOptions {
  /** Run a requestAnimationFrame loop. If false the canvas repaints only when React re-renders. */
  animate?: boolean;
  /** height / width ratio (default 0.6). */
  aspect?: number;
  /** Start playing even if the user prefers reduced motion (only for essential simulations). Default false. */
  forcePlay?: boolean;
}

/**
 * Responsive, DPR-aware canvas with an optional animation loop.
 *  - `draw` always uses CSS pixels (w, h). `t` = simulated seconds while playing; `dt` = last frame seconds (<= 0.05).
 *  - The loop pauses when the canvas is off-screen or the tab is hidden.
 *  - With prefers-reduced-motion the loop starts paused (users press Play).
 *  - Always repaints after each React render so slider changes show instantly, even while paused.
 */
export function useCanvas(draw: DrawFn, opts: CanvasOptions = {}) {
  const { animate = false, aspect = 0.6, forcePlay = false } = opts;
  const reduced = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const [playing, setPlaying] = useState(animate && (forcePlay || !reduced));
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const size = useRef({ w: 300, h: 180 });
  const clock = useRef({ t: 0, last: 0 });
  const visible = useRef(true);

  const paint = useCallback((dt = 0) => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const { w, h } = size.current;
    const dpr = c.width / w;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawRef.current(ctx, w, h, clock.current.t, dt);
  }, []);

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const resize = () => {
      const w = Math.max(160, c.clientWidth);
      const h = Math.round(w * aspect);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      size.current = { w, h };
      c.style.height = h + 'px';
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      paint();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; }, { threshold: 0 });
    io.observe(c);
    return () => { ro.disconnect(); io.disconnect(); };
  }, [aspect, paint]);

  useEffect(() => {
    if (!animate) return;
    let raf = 0; let alive = true;
    clock.current.last = performance.now();
    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - clock.current.last) / 1000);
      clock.current.last = now;
      if (playingRef.current && visible.current && !document.hidden) {
        clock.current.t += dt;
        paint(dt);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [animate, paint]);

  // repaint after every render (covers slider changes while paused / non-animated canvases)
  useEffect(() => { if (!animate || !playingRef.current) paint(0); });

  const resetClock = useCallback(() => { clock.current.t = 0; paint(0); }, [paint]);
  return { ref, playing, setPlaying, reduced, resetClock, repaint: paint, size };
}

/** Pointer position in CSS pixels relative to the canvas. */
export function pointerPos(e: { clientX: number; clientY: number }, c: HTMLCanvasElement) {
  const r = c.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
