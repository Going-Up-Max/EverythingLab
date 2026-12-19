import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';
import { navigate, Link } from '../lib/router';
import { search } from '../lib/search';

export function SearchBox({ placeholder = 'What are you curious about today?', autoFocus = false, size = 'lg', initial = '' }: { placeholder?: string; autoFocus?: boolean; size?: 'lg' | 'sm'; initial?: string }) {
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const results = useMemo(() => search(q, 6), [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const go = (url?: string) => { setOpen(false); navigate(url ?? `/search?q=${encodeURIComponent(q.trim())}`); };
  const showList = open && q.trim().length > 0;

  return (
    <div className="search" ref={box} role="search">
      <form className="search-box" onSubmit={(e) => { e.preventDefault(); if (active >= 0 && results[active]) go(results[active].url); else if (q.trim()) go(); }}>
        <Icon name="search" size={size === 'lg' ? 22 : 18} />
        <input
          type="search" value={q} placeholder={placeholder} aria-label="Search EverythingLab" autoFocus={autoFocus} autoComplete="off" spellCheck={false}
          role="combobox" aria-expanded={showList} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
            else if (e.key === 'Escape') { setOpen(false); }
          }}
        />
        <button type="submit" className="btn btn-primary btn-sm" aria-label="Search">Search</button>
      </form>
      {showList && (
        <div className="suggest" id={`${id}-list`} role="listbox" aria-label="Suggestions">
          {results.length === 0 && <div className="suggest-foot">No matches yet - try “planet”, “gravity” or “prime”.</div>}
          {results.map((r, i) => (
            <Link key={r.type + r.id} href={r.url} id={`${id}-${i}`} role="option" aria-selected={i === active} className="suggest-item" onClick={() => setOpen(false)}>
              <span className="g" aria-hidden="true">{r.glyph}</span>
              <span><span className="t">{r.title}</span><span className="s">{r.sub}</span></span>
              <span className="l">{r.label}</span>
            </Link>
          ))}
          {results.length > 0 && <div className="suggest-foot">Press Enter to see all results</div>}
        </div>
      )}
    </div>
  );
}
