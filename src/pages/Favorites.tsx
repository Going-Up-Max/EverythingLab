import { Meta, PageHead } from './common';
import { ExperienceCard, FactCard } from '../components/cards';
import { Btn, EmptyState } from '../components/controls';
import { experienceById, factById } from '../lib/registry';
import { favoritesStore, recentStore, useStore } from '../lib/storage';
import { navigate } from '../lib/router';

export default function Favorites() {
  const favs = useStore(favoritesStore);
  const recent = useStore(recentStore);
  const favExp = favs.map((id) => experienceById.get(id)).filter(Boolean);
  const favFacts = favs.filter((i) => i.startsWith('fact:')).map((i) => factById.get(i.slice(5))).filter(Boolean);
  const recExp = recent.map((r) => experienceById.get(r.id)).filter(Boolean);
  const recFacts = recent.filter((r) => r.id.startsWith('fact:')).map((r) => factById.get(r.id.slice(5))).filter(Boolean);
  return (
    <div className="page">
      <Meta title="My Favorites & History" path="/favorites" description="Your saved experiments and recently explored topics, stored privately in your browser." />
      <PageHead title="My favorites & history" intro="Stored only in this browser. No login, no tracking." crumbs={[['Home', '/'], ['Favorites']]} />
      <div className="container" style={{ display: 'grid', gap: '2.2rem' }}>
        <section aria-labelledby="f1"><h2 id="f1">⭐ Favorites</h2>
          {favExp.length + favFacts.length === 0
            ? <EmptyState glyph="⭐" title="No favorites yet"><p>Tap the star on any experiment or discovery to save it here.</p><Btn variant="primary" onClick={() => navigate('/experiments')}>Find something to love</Btn></EmptyState>
            : <div className="grid grid-3">{favExp.map((e) => <ExperienceCard key={e!.id} e={e!} />)}{favFacts.map((f) => <FactCard key={f!.id} f={f!} />)}</div>}
        </section>
        <section aria-labelledby="f2"><h2 id="f2">🕑 Recently explored</h2>
          {recExp.length + recFacts.length === 0 ? <EmptyState glyph="🕑" title="Nothing explored yet">Open any experiment and it will appear here.</EmptyState>
            : <><div className="grid grid-3">{recExp.map((e) => <ExperienceCard key={e!.id} e={e!} />)}{recFacts.map((f) => <FactCard key={f!.id} f={f!} />)}</div>
              <Btn size="sm" icon="trash" style={{ marginTop: '1rem' }} onClick={() => recentStore.set([])}>Clear history</Btn></>}
        </section>
      </div>
    </div>
  );
}
