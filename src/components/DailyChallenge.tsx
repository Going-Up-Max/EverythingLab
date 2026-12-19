import { useMemo } from 'react';
import { PuzzleRunner } from './PuzzleRunner';
import { dailyChallenge } from '../lib/daily';
import { progressStore, useStore } from '../lib/storage';
import { todayKey } from '../lib/utils';

function yesterday() { const d = new Date(); d.setDate(d.getDate() - 1); return todayKey(d); }

export function DailyChallenge({ compact = false }: { compact?: boolean }) {
  const day = todayKey();
  const puzzles = useMemo(() => dailyChallenge(day), [day]);
  const progress = useStore(progressStore);
  const today = progress.daily[day];

  const onFinish = (score: number, total: number) => {
    progressStore.set((p) => {
      const streak = p.streak.last === day ? p.streak : { last: day, count: p.streak.last === yesterday() ? p.streak.count + 1 : 1 };
      const prev = p.daily[day];
      return { ...p, streak, daily: { ...p.daily, [day]: prev && prev.score >= score ? prev : { score, total } } };
    });
  };

  return (
    <div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <span className="chip">📅 {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        {progress.streak.count > 0 && <span className="chip">🔥 {progress.streak.count}-day streak</span>}
        {today && <span className="chip">✅ Today's best: {today.score}/{today.total}</span>}
      </div>
      <PuzzleRunner puzzles={puzzles} gameId={compact ? undefined : 'daily'} onFinish={onFinish} finishLabel="Try again for fun" />
    </div>
  );
}
