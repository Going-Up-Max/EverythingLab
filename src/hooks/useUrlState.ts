import { useCallback, useRef, useState } from 'react';

/**
 * State that mirrors into the URL query string so a setting can be shared (?g=4.9).
 * Values equal to the default are omitted to keep URLs clean. Supports number | string | boolean.
 */
export function useUrlState<T extends number | string | boolean>(key: string, def: T): [T, (v: T) => void] {
  const read = (): T => {
    const raw = new URLSearchParams(location.search).get(key);
    if (raw == null) return def;
    if (typeof def === 'number') { const n = parseFloat(raw); return (Number.isFinite(n) ? n : def) as T; }
    if (typeof def === 'boolean') return (raw === '1' || raw === 'true') as T;
    return raw as T;
  };
  const [val, setVal] = useState<T>(read);
  const defRef = useRef(def);
  const set = useCallback((v: T) => {
    setVal(v);
    const u = new URL(location.href);
    if (v === defRef.current) u.searchParams.delete(key);
    else u.searchParams.set(key, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }, [key]);
  return [val, set];
}
