import { useSyncExternalStore } from 'react';

const q = () => window.matchMedia('(prefers-reduced-motion: reduce)');
export function prefersReducedMotion() { return typeof window !== 'undefined' && q().matches; }
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => { const m = q(); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => q().matches,
    () => false,
  );
}
