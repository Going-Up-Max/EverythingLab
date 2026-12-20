import { useMemo, useState, type CSSProperties } from 'react';
import { Link, navigate, useLocation } from '../lib/router';
import { Meta, PageHead } from './common';
import { ExperienceCard } from '../components/cards';
import { EmptyState, Btn } from '../components/controls';
import { categories, categoryById } from '../data/categories';
import { byCategory, categoryUrl, experiences, qtypes } from '../lib/registry';
import type { CategoryId, Difficulty, ExperienceMeta, QType } from '../lib/types';
import NotFound from './NotFound';

const diffs: { id: Difficulty | 'all'; label: string }[] = [{ id: 'all', label: 'Any level' }, { id: 'easy', label: 'Easy' }, { id: 'medium', label: 'Medium' }, { id: 'advanced', label: 'Advanced' }];

function Filters({ list, showCat, cat, setCat, q, setQ, diff, setDiff, text, setText }: {
  list: ExperienceMeta[]; showCat: boolean; cat: string; setCat: (v: string) => void; q: string; setQ: (v: string) => void; diff: string; setDiff: (v: string) => void; text: string; setText: (v: string) => void;
}) {
  return (
    <div className="container">
      <div className="filters">
        <label className="sr-only" htmlFor="flt">Filter experiments</label>
        <input id="flt" className="field" style={{ maxWidth: 260 }} placeholder="Filter by name or topic…" value={text} onChange={(e) => setText(e.target.value)} />
        {diffs.map((d) => <button key={d.id} type="button" className="chip" aria-pressed={diff === d.id} onClick={() => setDiff(d.id)}>{d.label}</button>)}
      </div>
      <div className="filters" role="group" aria-label="Question type">
        <button type="button" className="chip" aria-pressed={q === 'all'} onClick={() => setQ('all')}>Any question</button>
        {qtypes.map((t) => <button key={t.id} type="button" className="chip" aria-pressed={q === t.id} onClick={() => setQ(t.id)}>{t.label}</button>)}
      </div>
      {showCat && (
        <div className="filters" role="group" aria-label="Category">
          <button type="button" className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>All categories</button>
          {categories.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.glyph} {c.short}</button>)}
        </div>
      )}
      <p className="muted" aria-live="polite">{list.length} experiment{list.length === 1 ? '' : 's'}</p>
    </div>
  );
}

function ExperimentGrid({ base, showCat }: { base: ExperienceMeta[]; showCat: boolean }) {
  const { params } = useLocation();
  const [cat, setCat] = useState(params.get('cat') ?? 'all');
  const [q, setQ] = useState(params.get('q') ?? 'all');
  const [diff, setDiff] = useState('all');
  const [text, setText] = useState('');
  const list = useMemo(() => {
    const t = text.trim().toLowerCase();
    return base.filter((e) => (cat === 'all' || e.category === cat) && (q === 'all' || e.qtype === q) && (diff === 'all' || e.difficulty === diff)
      && (!t || (e.title + ' ' + e.question + ' ' + e.tags.join(' ')).toLowerCase().includes(t)));
  }, [base, cat, q, diff, text]);
  return (
    <>
      <Filters {...{ list, showCat, cat, setCat, q, setQ, diff, setDiff, text, setText }} />
      <div className="container">
        {list.length === 0
          ? <EmptyState title="Nothing matches those filters"><Btn onClick={() => { setCat('all'); setQ('all'); setDiff('all'); setText(''); }} icon="reset">Clear filters</Btn></EmptyState>
          : <div className="grid grid-3">{list.map((e) => <ExperienceCard key={e.id} e={e} />)}</div>}
      </div>
    </>
  );
}

export function ExperimentsPage() {
  return (
    <div className="page">
      <Meta title="All Experiments" path="/experiments" description="Browse every interactive experiment on EverythingLab - filter by category, difficulty, or the kind of question you're curious about." />
      <PageHead title="All experiments" intro="Everything you can poke, tweak and test. Filter by how hard it is or the kind of question you want answered." crumbs={[['Home', '/'], ['Experiments']]} />
      <ExperimentGrid base={experiences} showCat />
    </div>
  );
}

export function ExplorePage() {
  return (
    <div className="page">
      <Meta title="Explore" path="/explore" description="Pick a world to explore: science, space, the human body, mathematics, nature, history, puzzles and creative tools." />
      <PageHead title="Choose your adventure" intro={`${categories.length} worlds of interactive discovery. Or start from a question.`} crumbs={[['Home', '/'], ['Explore']]} />
      <div className="container">
        <div className="grid grid-3">
          {categories.map((c) => (
            <Link key={c.id} href={categoryUrl(c.id)} className="cat-card" style={{ ['--h' as string]: c.hue } as CSSProperties}>
              <span className="glyph" aria-hidden="true">{c.glyph}</span><h3>{c.name}</h3><p>{c.description}</p>
              <span className="count">{byCategory(c.id).length} experiments →</span>
            </Link>
          ))}
        </div>
        <h2 style={{ marginTop: '3rem' }}>Explore by question</h2>
        <div className="chips">{qtypes.map((q) => <Link key={q.id} className="chip" href={`/experiments?q=${q.id}`}>{q.label}</Link>)}</div>
      </div>
    </div>
  );
}

export function CategoryPage({ id }: { id: string }) {
  const c = categoryById[id as CategoryId];
  if (!c) return <NotFound />;
  const list = byCategory(c.id);
  return (
    <div className="page">
      <Meta title={c.name} path={categoryUrl(c.id)} description={`${c.description} ${list.length} interactive experiments.`} />
      <PageHead title={<>{c.glyph} {c.name}</>} intro={c.description} crumbs={[['Home', '/'], ['Explore', '/explore'], [c.short]]} />
      {c.id === 'brain' && <div className="container" style={{ marginBottom: '1rem' }}><Btn variant="accent" icon="trophy" onClick={() => navigate('/brain-games')}>Today's daily challenge</Btn></div>}
      <ExperimentGrid base={list} showCat={false} />
    </div>
  );
}
export type { QType };
