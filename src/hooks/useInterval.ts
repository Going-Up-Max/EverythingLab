import { useEffect, useRef } from 'react';
/** setInterval that always calls the latest callback. Pass null to pause. */
export function useInterval(cb: () => void, ms: number | null) {
  const ref = useRef(cb); ref.current = cb;
  useEffect(() => { if (ms == null) return; const id = setInterval(() => ref.current(), ms); return () => clearInterval(id); }, [ms]);
}
