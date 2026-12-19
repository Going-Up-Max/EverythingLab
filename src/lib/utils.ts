export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const deg = (r: number) => (r * 180) / Math.PI;
export const rad = (d: number) => (d * Math.PI) / 180;

/** Friendly number formatting: 1,234.5 / 1.2e9 for very large or tiny. */
export function fmt(n: number, digits = 2): string {
  if (!isFinite(n)) return '∞';
  if (n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e15 || a < 1e-4) return n.toExponential(Math.max(0, digits - 1)).replace('e+', ' × 10^').replace('e', ' × 10^');
  if (a >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (a >= 100) return n.toFixed(Math.min(digits, 1)).replace(/\.0$/, '');
  return Number(n.toPrecision(Math.max(1, digits + 1))).toString();
}

/** 1.2 million / 3.4 billion style names. */
export function fmtWords(n: number): string {
  const a = Math.abs(n);
  const units: [number, string][] = [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
  for (const [v, name] of units) if (a >= v) return `${fmt(n / v, 2)} ${name}`;
  return fmt(n);
}

/** Human duration from seconds. */
export function fmtDuration(sec: number): string {
  if (!isFinite(sec)) return '∞';
  const units: [number, string][] = [[31557600 * 1e9, 'billion years'], [31557600 * 1e6, 'million years'], [31557600, 'years'], [86400, 'days'], [3600, 'hours'], [60, 'minutes'], [1, 'seconds']];
  for (const [v, name] of units) if (sec >= v) { const x = sec / v; return `${x >= 100 ? Math.round(x).toLocaleString('en-US') : Number(x.toPrecision(3))} ${name}`; }
  if (sec >= 1e-3) return `${Number((sec * 1e3).toPrecision(3))} milliseconds`;
  return `${fmt(sec)} seconds`;
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const pick = <T,>(arr: T[], rnd: () => number = Math.random): T => arr[Math.floor(rnd() * arr.length)];
export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
