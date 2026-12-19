import { useSyncExternalStore } from 'react';

/** Tiny localStorage-backed stores. Every call is wrapped in try/catch (private mode, quota, disabled storage). */
const NS = 'el:';
const mem = new Map<string, string>();

function rawGet(key: string): string | null {
  try { return localStorage.getItem(NS + key); } catch { return mem.get(key) ?? null; }
}
function rawSet(key: string, val: string) {
  try { localStorage.setItem(NS + key, val); } catch { mem.set(key, val); }
}

export interface Store<T> { get(): T; set(v: T | ((p: T) => T)): void; subscribe(cb: () => void): () => void; key: string }

export function createStore<T>(key: string, initial: T): Store<T> {
  const subs = new Set<() => void>();
  let cache: T;
  const load = (): T => {
    const s = rawGet(key);
    if (s == null) return initial;
    try { return JSON.parse(s) as T; } catch { return initial; }
  };
  cache = load();
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === NS + key) { cache = load(); subs.forEach((f) => f()); }
    });
  }
  return {
    key,
    get: () => cache,
    set(v) {
      cache = typeof v === 'function' ? (v as (p: T) => T)(cache) : v;
      rawSet(key, JSON.stringify(cache));
      subs.forEach((f) => f());
    },
    subscribe(cb) { subs.add(cb); return () => subs.delete(cb); },
  };
}

export function useStore<T>(s: Store<T>): T {
  return useSyncExternalStore(s.subscribe, s.get, s.get);
}

export type ThemePref = 'system' | 'dark' | 'light';
export const themeStore = createStore<ThemePref>('theme', 'system');
export const favoritesStore = createStore<string[]>('favorites', []);
export const recentStore = createStore<{ id: string; ts: number }[]>('recent', []);
export interface Progress {
  solved: Record<string, { ok: boolean; ts: number }>;
  daily: Record<string, { score: number; total: number }>;
  best: Record<string, number>;     // game id -> best score
  streak: { last: string; count: number };
}
export const progressStore = createStore<Progress>('progress', { solved: {}, daily: {}, best: {}, streak: { last: '', count: 0 } });

export const isFavorite = (id: string) => favoritesStore.get().includes(id);
export const toggleFavorite = (id: string) =>
  favoritesStore.set((f) => (f.includes(id) ? f.filter((x) => x !== id) : [id, ...f]));
export const pushRecent = (id: string) =>
  recentStore.set((r) => [{ id, ts: Date.now() }, ...r.filter((x) => x.id !== id)].slice(0, 16));
export const recordPuzzle = (id: string, ok: boolean) =>
  progressStore.set((p) => ({ ...p, solved: { ...p.solved, [id]: { ok: ok || p.solved[id]?.ok === true, ts: Date.now() } } }));
export const recordBest = (game: string, score: number, higherIsBetter = true) =>
  progressStore.set((p) => {
    const prev = p.best[game];
    if (prev !== undefined && (higherIsBetter ? prev >= score : prev <= score)) return p;
    return { ...p, best: { ...p.best, [game]: score } };
  });

export function applyTheme(pref: ThemePref) {
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', dark ? '#0a1024' : '#f4f7ff');
}
