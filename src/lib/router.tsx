import { useEffect, useMemo, useSyncExternalStore, type AnchorHTMLAttributes, type ReactNode } from 'react';

/** Minimal History-API router. Paths in the app are always base-less ("/lab/pendulum"). */
const BASE = __BASE__;
const listeners = new Set<() => void>();
const stripBase = (p: string) => (BASE !== '/' && p.startsWith(BASE.slice(0, -1)) ? p.slice(BASE.length - 1) || '/' : p);
export const withBase = (p: string) => (BASE === '/' ? p : BASE.slice(0, -1) + p);

const snapshot = () => stripBase(location.pathname) + location.search;
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('popstate', cb);
  return () => { listeners.delete(cb); window.removeEventListener('popstate', cb); };
}

export function navigate(to: string, opts: { replace?: boolean; scroll?: boolean } = {}) {
  const url = withBase(to);
  if (opts.replace) history.replaceState(null, '', url); else history.pushState(null, '', url);
  listeners.forEach((f) => f());
  if (opts.scroll !== false) window.scrollTo(0, 0);
}

export function useLocation() {
  const snap = useSyncExternalStore(subscribe, snapshot, () => '/');
  return useMemo(() => {
    const i = snap.indexOf('?');
    const path = (i < 0 ? snap : snap.slice(0, i)).replace(/\/+$/, '') || '/';
    return { path, search: i < 0 ? '' : snap.slice(i), params: new URLSearchParams(i < 0 ? '' : snap.slice(i)) };
  }, [snap]);
}

export function Link({ href, children, onClick, ...rest }: { href: string; children?: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...rest}
      href={withBase(href)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return;
        e.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
}

/** Focus the main landmark after navigation so keyboard / screen-reader users land at the new content. */
export function useFocusOnNavigate(path: string) {
  useEffect(() => {
    const el = document.getElementById('main');
    if (el) { el.focus({ preventScroll: true }); }
  }, [path]);
}
