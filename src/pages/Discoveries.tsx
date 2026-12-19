import { useMemo, useState } from 'react';
import { Link, navigate } from '../lib/router';
import { Meta, PageHead } from './common';
import { FactCard, FavoriteButton, factLabel, useToast } from '../components/cards';
import { Btn, Callout, EmptyState, Panel, Tabs } from '../components/controls';
import { Icon } from '../components/Icon';
import { dailyFact } from '../lib/daily';
import { experienceById, experienceUrl, factById, factUrl, facts } from '../lib/registry';
import { pushRecent } from '../lib/storage';
import type { Fact, FactKind } from '../lib/types';
import NotFound from './NotFound';
import { useEffect } from 'react';

type Tab = 'daily' | 'all' | FactKind;
const topics = ['all', 'science', 'space', 'nature', 'body', 'math', 'history', 'technology', 'animals', 'everyday'] as const;

export function DiscoveriesPage() {
  const [tab, setTab] = useState<Tab>('daily');
  const [topic, setTopic] = useState<string>('all');
  const today = useMemo(() => dailyFact(), []);
  const [rand, setRand] = useState<Fact | undefined>(() => facts[Math.floor(Math.random() * facts.length)]);
  const list = useMemo(() => facts.filter((f) => (tab === 'all' || tab === 'daily' ? true : f.kind === tab) && (topic === 'all' || f.topic === topic)), [tab, topic]);
  return (
    <div className="page">
      <Meta title="Amazing Facts & Daily Discovery" path="/discoveries" description="A daily discovery, myth-vs-reality, strange-but-true facts and 60-second explanations - every one with a source and verification note." />
      <PageHead title="Amazing facts & daily discovery" intro="Every discovery here has a named source and a note about how it was checked. No invented statistics." crumbs={[['Home', '/'], ['Discoveries']]} />
      <div className="container">
        <Tabs label="Discovery type" value={tab} onChange={setTab} tabs={[
          { id: 'daily', label: '✨ Today' }, { id: 'all', label: 'Did you know?' }, { id: 'myth', label: '🕵️ Myth vs reality' },
          { id: 'strange', label: '🤯 Strange but true' }, { id: 'explain60', label: '⏱️ 60 seconds' },
        ]} />
        {tab === 'daily' ? (
          <div style={{ marginTop: '1.5rem', display: 'grid', gap: '1.5rem' }}>
            {today ? <div><h2>Daily discovery</h2><div style={{ maxWidth: 780 }}><FactCard f={today} /></div></div> : <EmptyState title="No discoveries yet" />}
            {rand && (
              <div><h2>Random fact</h2>
                <div style={{ maxWidth: 780 }}><FactCard f={rand} /></div>
                <Btn icon="shuffle" style={{ marginTop: '.8rem' }} onClick={() => setRand(facts[Math.floor(Math.random() * facts.length)])}>Another one</Btn>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="filters" style={{ marginTop: '1.2rem' }} role="group" aria-label="Topic">
              {topics.map((t) => <button key={t} type="button" className="chip" aria-pressed={topic === t} style={{ textTransform: 'capitalize' }} onClick={() => setTopic(t)}>{t === 'all' ? 'All topics' : t}</button>)}
            </div>
            {list.length === 0 ? <EmptyState title="Nothing here for that filter yet"><Btn icon="reset" onClick={() => setTopic('all')}>Show all topics</Btn></EmptyState>
              : <div className="grid grid-3">{list.map((f) => <FactCard key={f.id} f={f} />)}</div>}
          </>
        )}
      </div>
    </div>
  );
}

export function FactPage({ id }: { id: string }) {
  const f = factById.get(id);
  const [step, setStep] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [toast, showToast] = useToast();
  useEffect(() => { if (f) pushRecent(`fact:${f.id}`); setStep(0); setReveal(false); }, [f?.id]);
  if (!f) return <NotFound />;
  const exp = f.experience ? experienceById.get(f.experience) : undefined;
  const nextRandom = () => { const o = facts.filter((x) => x.id !== f.id); if (o.length) navigate(factUrl(o[Math.floor(Math.random() * o.length)].id)); };
  const share = async () => { try { await navigator.clipboard.writeText(location.href); showToast('Link copied'); } catch { showToast('Copy the address bar to share'); } };
  return (
    <div className="page container">
      <Meta title={f.title} path={factUrl(f.id)} description={f.kind === 'myth' ? `Myth: ${f.myth} Reality: ${f.text}`.slice(0, 200) : f.text.slice(0, 200)} />
      <PageHead title={f.title} crumbs={[['Home', '/'], ['Discoveries', '/discoveries'], [factLabel[f.kind]]]}>
        <div className="row"><span className="chip">{factLabel[f.kind]}</span><span className="chip" style={{ textTransform: 'capitalize' }}>{f.topic}</span>
          <span style={{ position: 'relative', display: 'inline-flex' }}><FavoriteButton id={`fact:${f.id}`} label={f.title} /></span><Btn size="sm" icon="share" onClick={share}>Share</Btn></div>
      </PageHead>
      <div style={{ maxWidth: 760, display: 'grid', gap: '1rem' }}>
        {f.kind === 'myth' && (
          <Panel title="The myth">
            <p style={{ fontSize: '1.2rem', fontWeight: 700 }}>“{f.myth}”</p>
            {!reveal ? <Btn variant="primary" icon="eye" onClick={() => setReveal(true)}>Reveal the reality</Btn>
              : <Callout tone="fact" title="Reality:">{f.text}</Callout>}
          </Panel>
        )}
        {f.kind === 'explain60' && (
          <Panel title="Explained in 60 seconds">
            <p>{f.text}</p>
            <ol style={{ paddingLeft: '1.2rem' }}>{(f.steps ?? []).slice(0, step + 1).map((s, i) => <li key={i} style={{ marginBottom: '.5rem' }}>{s}</li>)}</ol>
            {f.steps && step < f.steps.length - 1 && <Btn variant="primary" icon="arrowRight" onClick={() => setStep(step + 1)}>Next step ({step + 1}/{f.steps.length})</Btn>}
            {f.steps && step >= f.steps.length - 1 && <Btn icon="reset" onClick={() => setStep(0)}>Replay</Btn>}
          </Panel>
        )}
        {(f.kind === 'fact' || f.kind === 'strange') && <Panel><p style={{ fontSize: '1.2rem', margin: 0 }}>{f.text}</p></Panel>}
        <Panel title="Where this comes from">
          <p style={{ margin: 0 }}>{f.source.url ? <a href={f.source.url} target="_blank" rel="noopener noreferrer">{f.source.name} <Icon name="external" size={12} /></a> : f.source.name}</p>
          <p className="muted" style={{ marginBottom: 0, marginTop: '.6rem', fontSize: '.92rem' }}><strong>How it was checked:</strong> {f.verified}</p>
        </Panel>
        <div className="row">
          {exp && <Link href={experienceUrl(exp.id)} className="btn btn-primary">Try it: {exp.title} <Icon name="arrowRight" size={16} /></Link>}
          <Btn variant="accent" icon="shuffle" onClick={nextRandom}>Another discovery</Btn>
        </div>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
