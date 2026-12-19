import { Suspense, lazy, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, navigate } from '../lib/router';
import { Meta, PageHead } from './common';
import { experienceById, experienceUrl, relatedTo } from '../lib/registry';
import { categoryById } from '../data/categories';
import { Btn, Callout, Expandable, Panel } from '../components/controls';
import { DifficultyDots, ExperienceCard, FavoriteButton, useToast } from '../components/cards';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Icon } from '../components/Icon';
import { favoritesStore, pushRecent, useStore } from '../lib/storage';
import NotFound from './NotFound';

export default function ExperiencePage({ id }: { id: string }) {
  const meta = experienceById.get(id);
  const [run, setRun] = useState(0);
  const [toast, showToast] = useToast();
  useStore(favoritesStore);
  useEffect(() => { if (meta) pushRecent(meta.id); }, [meta?.id]);
  const Lazy = useMemo(() => (meta ? lazy(meta.load) : null), [meta?.id]);
  if (!meta || !Lazy) return <NotFound />;
  const cat = categoryById[meta.category];
  const related = relatedTo(meta);

  const reset = () => { history.replaceState(null, '', location.pathname); setRun((r) => r + 1); showToast('Experiment reset'); };
  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) { await navigator.share({ title: meta.title, text: meta.question, url }); return; }
      await navigator.clipboard.writeText(url); showToast('Link copied - settings included!');
    } catch {
      try { const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); showToast('Link copied'); }
      catch { showToast('Copy the address bar to share'); }
    }
  };

  return (
    <div className="page container" style={{ ['--h' as string]: meta.hue } as CSSProperties}>
      <Meta title={meta.title} path={experienceUrl(meta.id)} description={`${meta.question} ${meta.description}`} />
      <PageHead title={meta.title} crumbs={[['Home', '/'], [cat.short, `/explore/${cat.id}`], [meta.title]]}>
        <div className="xp-head">
          <div>
            <p className="xp-question">{meta.question}</p>
            <div className="row muted" style={{ fontSize: '.9rem' }}><span>{meta.minutes} min</span><DifficultyDots d={meta.difficulty} /><span style={{ textTransform: 'capitalize' }}>{meta.difficulty}</span></div>
          </div>
          <div className="xp-actions">
            <Btn icon="reset" onClick={reset}>Reset</Btn>
            <Btn icon="share" onClick={share}>Share</Btn>
            <span style={{ position: 'relative', display: 'inline-flex' }}><FavoriteButton id={meta.id} label={meta.title} /></span>
          </div>
        </div>
      </PageHead>

      <div className="xp-body">
        {meta.category === 'whatif' && <Callout tone="warn" title="Educational scenario.">These are simplified what-if explorations, not guaranteed predictions.</Callout>}
        <ErrorBoundary resetKey={meta.id}>
          <Suspense fallback={<div className="skeleton" role="status" aria-label="Loading experiment" />}>
            <Lazy key={run} meta={meta} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <div className="xp-info">
        <div>
          <Panel title="What's going on?">
            <div className="prose">{meta.explanation.map((p, i) => <p key={i}>{p}</p>)}</div>
            <Callout tone="fact" title="Did you know?">{meta.fact}</Callout>
          </Panel>
          {meta.limits && <Expandable title="About this model - what it simplifies" defaultOpen><p>{meta.limits}</p></Expandable>}
        </div>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <Panel title="Sources & references">
            <ul className="sources">
              {meta.sources.map((s) => <li key={s.name}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name} <Icon name="external" size={12} /></a> : s.name}</li>)}
            </ul>
            <p className="ctl-hint">Explanations are written originally for EverythingLab from these general references.</p>
          </Panel>
          <Btn variant="accent" icon="shuffle" onClick={() => navigate('/experiments')}>Browse all experiments</Btn>
        </div>
      </div>

      {related.length > 0 && (
        <section style={{ marginTop: '2.5rem' }} aria-labelledby="rel">
          <h2 id="rel">Keep exploring</h2>
          <div className="grid grid-4">{related.map((e) => <ExperienceCard key={e.id} e={e} />)}</div>
        </section>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
