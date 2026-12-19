import { useMemo, useRef, useState } from 'react';
import { Btn, EmptyState } from './controls';
import { Icon } from './Icon';
import { progressStore, recordBest, recordPuzzle, useStore } from '../lib/storage';
import { cx, shuffle } from '../lib/utils';
import type { Puzzle } from '../lib/types';

/**
 * Reusable multiple-choice puzzle engine: instant feedback, hints, explanations, local score tracking.
 * Used by Brain Playground experiences and the Daily Brain Challenge.
 */
export function PuzzleRunner({ puzzles, gameId, shuffleOptions = true, onFinish, finishLabel = 'Play again', onRestart }: {
  puzzles: Puzzle[]; gameId?: string; shuffleOptions?: boolean; onFinish?: (score: number, total: number) => void; finishLabel?: string; onRestart?: () => void;
}) {
  const [round, setRound] = useState(0);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [done, setDone] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const progress = useStore(progressStore);

  const orders = useMemo(
    () => puzzles.map((p) => (shuffleOptions ? shuffle(p.options.map((_, k) => k)) : p.options.map((_, k) => k))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [puzzles, round, shuffleOptions],
  );

  if (!puzzles.length) return <EmptyState title="No puzzles here yet">Check back soon - more are on the way.</EmptyState>;

  const p = puzzles[i];
  const order = orders[i];
  const answered = picked !== null;

  const choose = (origIdx: number) => {
    if (answered) return;
    setPicked(origIdx);
    const ok = origIdx === p.answer;
    if (ok) setScore((s) => s + 1);
    recordPuzzle(p.id, ok);
    setTimeout(() => nextRef.current?.focus(), 50);
  };
  const next = () => {
    if (i + 1 >= puzzles.length) {
      setDone(true);
      if (gameId) recordBest(gameId, score);
      onFinish?.(score, puzzles.length);
      return;
    }
    setI(i + 1); setPicked(null); setHint(false);
  };
  const restart = () => { setRound((r) => r + 1); setI(0); setPicked(null); setHint(false); setScore(0); setHintsUsed(0); setDone(false); onRestart?.(); };

  if (done) {
    const pct = Math.round((score / puzzles.length) * 100);
    const solvedTotal = Object.values(progress.solved).filter((s) => s.ok).length;
    return (
      <div className="quiz panel" role="status">
        <h3 style={{ textTransform: 'none', fontSize: '1.6rem' }}>{pct === 100 ? 'Perfect score! 🎉' : pct >= 60 ? 'Nice work! 👏' : 'Good try - puzzles get easier with practice 💪'}</h3>
        <p style={{ fontSize: '1.3rem', fontWeight: 800 }}>{score} / {puzzles.length} correct{hintsUsed > 0 && <span className="muted" style={{ fontWeight: 500, fontSize: '1rem' }}> · {hintsUsed} hint{hintsUsed > 1 ? 's' : ''} used</span>}</p>
        <p className="muted">You have solved {solvedTotal} different puzzles in total on this device. Scores are saved only in your browser.</p>
        <Btn variant="primary" icon="reset" onClick={restart}>{finishLabel}</Btn>
      </div>
    );
  }

  return (
    <div className="quiz">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: '.5rem' }}>
        <span className="chip">Question {i + 1} of {puzzles.length}</span>
        <span className="chip" aria-label={`Level ${p.level}`}>Level {p.level} · {p.kind}</span>
        <span className="chip">Score {score}</span>
      </div>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={puzzles.length} aria-valuenow={i + (answered ? 1 : 0)} aria-label="Progress"><i style={{ width: `${((i + (answered ? 1 : 0)) / puzzles.length) * 100}%` }} /></div>
      <h3 style={{ marginTop: '1.2rem', fontSize: '1.35rem' }}>{p.prompt}</h3>
      {p.visual && <div className="quiz-visual" aria-label={p.visual}>{p.visual}</div>}
      <div className="opts" role="group" aria-label="Answer options">
        {order.map((oi) => (
          <button key={oi} type="button" disabled={answered} className={cx('opt', answered && oi === p.answer && 'right', answered && picked === oi && oi !== p.answer && 'wrong')} onClick={() => choose(oi)}>
            {p.options[oi]}{answered && oi === p.answer && ' ✓'}{answered && picked === oi && oi !== p.answer && ' ✗'}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {!answered && hint && <div className="callout callout-fact"><Icon name="bulb" size={18} /><div><strong>Hint:</strong> {p.hint}</div></div>}
        {answered && (
          <div className={cx('callout', picked === p.answer ? 'callout-fact' : 'callout-warn')}>
            <Icon name={picked === p.answer ? 'check' : 'info'} size={18} />
            <div><strong>{picked === p.answer ? 'Correct!' : 'Not quite.'}</strong> {p.explanation}</div>
          </div>
        )}
      </div>
      <div className="row" style={{ marginTop: '.8rem' }}>
        {!answered && <Btn icon="bulb" onClick={() => { if (!hint) setHintsUsed((h) => h + 1); setHint(true); }} disabled={hint}>Show hint</Btn>}
        {answered && <button ref={nextRef} type="button" className="btn btn-primary" onClick={next}>{i + 1 >= puzzles.length ? 'See my score' : 'Next question'}<Icon name="arrowRight" size={17} /></button>}
      </div>
    </div>
  );
}
