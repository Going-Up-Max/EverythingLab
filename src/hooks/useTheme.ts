import { useSyncExternalStore } from 'react';

export interface ThemeColors { dark: boolean; ink: string; bg: string; accent: string; accent2: string; warm: string; muted: string; line: string }
const read = (): ThemeColors => {
  const s = getComputedStyle(document.documentElement);
  const g = (n: string) => s.getPropertyValue(n).trim();
  return { dark: document.documentElement.dataset.theme !== 'light', ink: g('--canvas-ink'), bg: g('--canvas-bg'), accent: g('--accent'), accent2: g('--accent2'), warm: g('--warm'), muted: g('--muted'), line: g('--line') };
};
let cache: ThemeColors | null = null; let key = '';
function snapshot() { const k = document.documentElement.dataset.theme || ''; if (!cache || k !== key) { key = k; cache = read(); } return cache; }
function subscribe(cb: () => void) {
  const mo = new MutationObserver(() => { cache = null; cb(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
}
/** Theme-aware colours for canvas/SVG drawing. Re-renders when the user switches light/dark. */
export function useTheme(): ThemeColors { return useSyncExternalStore(subscribe, snapshot, snapshot); }
