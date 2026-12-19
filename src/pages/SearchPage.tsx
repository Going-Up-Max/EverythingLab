import { Link, useLocation } from '../lib/router';
import { Meta, PageHead } from './common';
import { SearchBox } from '../components/SearchBox';
import { EmptyState } from '../components/controls';
import { search } from '../lib/search';
import { qtypes } from '../lib/registry';

export default function SearchPage() {
  const { params } = useLocation();
  const q = params.get('q') ?? '';
  const results = q ? search(q, 60) : [];
  return (
    <div className="page">
      <Meta title={q ? `Search: ${q}` : 'Search'} path="/search" description="Search every experiment, simulation, fact and puzzle on EverythingLab." />
      <PageHead title="Curiosity search" intro="Search experiments, simulations, science topics, facts and puzzles." crumbs={[['Home', '/'], ['Search']]} />
      <div className="container">
        <SearchBox key={q} initial={q} autoFocus />
        <div style={{ marginTop: '1.5rem' }} aria-live="polite">
          {!q && <><p className="muted">Try one of these:</p><div className="chips">{['planet', 'gravity', 'prime numbers', 'heart', 'rainbow', 'volcano', 'pendulum', 'probability'].map((s) => <Link key={s} className="chip" href={`/search?q=${encodeURIComponent(s)}`}>{s}</Link>)}</div>
            <p className="muted" style={{ marginTop: '1.5rem' }}>Or start from a question:</p><div className="chips">{qtypes.map((t) => <Link key={t.id} className="chip" href={`/experiments?q=${t.id}`}>{t.label}</Link>)}</div></>}
          {q && results.length === 0 && <EmptyState title={`No results for “${q}”`}>Try a simpler word, like “moon”, “light” or “fraction”.</EmptyState>}
          {results.length > 0 && <><p className="muted">{results.length} result{results.length > 1 ? 's' : ''} for “{q}”</p>
            <div style={{ display: 'grid', gap: '.6rem' }}>
              {results.map((r) => (
                <Link key={r.type + r.id} href={r.url} className="card" style={{ flexDirection: 'row', alignItems: 'center', height: 'auto', padding: '.8rem 1rem' }}>
                  <span style={{ fontSize: '1.8rem', width: '2.4rem', textAlign: 'center' }} aria-hidden="true">{r.glyph}</span>
                  <span style={{ flex: 1 }}><strong>{r.title}</strong><br /><span className="muted" style={{ fontSize: '.9rem' }}>{r.sub}</span></span>
                  <span className="chip">{r.label}</span>
                </Link>
              ))}
            </div></>}
        </div>
      </div>
    </div>
  );
}
