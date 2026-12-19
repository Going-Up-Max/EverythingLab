import { Meta, PageHead, SectionHead } from './common';
import { DailyChallenge } from '../components/DailyChallenge';
import { ExperienceCard } from '../components/cards';
import { Stat, StatRow, Btn } from '../components/controls';
import { byCategory } from '../lib/registry';
import { progressStore, useStore } from '../lib/storage';
import { puzzles } from '../data/puzzles';

export default function BrainGames() {
  const p = useStore(progressStore);
  const solved = Object.values(p.solved).filter((s) => s.ok).length;
  const bests = Object.entries(p.best);
  const list = byCategory('brain');
  return (
    <div className="page">
      <Meta title="Brain Games & Daily Challenge" path="/brain-games" description="Logic puzzles, patterns, memory games and riddles with hints and explanations. A new daily brain challenge - no account needed." />
      <PageHead title="Brain games" intro="Puzzles with hints and explanations. Your scores stay in this browser - no accounts, no leaderboards." crumbs={[['Home', '/'], ['Brain Games']]} />
      <div className="container" style={{ display: 'grid', gap: '2rem' }}>
        <section aria-labelledby="dc"><SectionHead title={<span id="dc">Daily brain challenge</span>} intro="Three puzzles, rising in difficulty. Everyone gets the same set today." />
          <DailyChallenge /></section>
        <section aria-labelledby="st"><h2 id="st">Your progress</h2>
          <StatRow>
            <Stat tone="a" label="Puzzles solved" value={solved} /><Stat tone="b" label="Day streak" value={p.streak.count} />
            <Stat tone="c" label="Puzzles in the bank" value={puzzles.length} /><Stat label="Daily challenges done" value={Object.keys(p.daily).length} />
          </StatRow>
          {bests.length > 0 && <p className="muted" style={{ marginTop: '.8rem' }}>Best scores: {bests.map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>}
          {(solved > 0 || bests.length > 0) && <Btn size="sm" icon="trash" style={{ marginTop: '.6rem' }} onClick={() => { if (confirm('Reset all puzzle progress on this device?')) progressStore.set({ solved: {}, daily: {}, best: {}, streak: { last: '', count: 0 } }); }}>Reset progress</Btn>}
        </section>
        <section aria-labelledby="pg"><SectionHead title={<span id="pg">Puzzle playground</span>} />
          <div className="grid grid-3">{list.map((e) => <ExperienceCard key={e.id} e={e} />)}</div></section>
      </div>
    </div>
  );
}
