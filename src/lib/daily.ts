import { experiences, facts } from './registry';
import { puzzles } from '../data/puzzles';
import { hashString, mulberry32, todayKey, shuffle } from './utils';
import type { Puzzle } from './types';

const rngFor = (salt: string, day = todayKey()) => mulberry32(hashString(`${salt}:${day}`));

export function dailyFact() {
  const pool = facts.filter((f) => f.kind === 'fact');
  const list = pool.length ? pool : facts;
  return list.length ? list[Math.floor(rngFor('fact')() * list.length)] : undefined;
}
export function dailyExperience() {
  const pool = experiences.filter((e) => e.featured);
  const list = pool.length ? pool : experiences;
  return list.length ? list[Math.floor(rngFor('feature')() * list.length)] : undefined;
}
/** Three puzzles of rising difficulty, identical for everyone on a given day. */
export function dailyChallenge(day = todayKey()): Puzzle[] {
  const rnd = rngFor('challenge', day);
  const out: Puzzle[] = [];
  for (const level of [1, 2, 3] as const) {
    const pool = puzzles.filter((p) => p.level === level && p.kind !== 'memory');
    if (pool.length) out.push(shuffle(pool, rnd)[0]);
  }
  return out.length ? out : puzzles.slice(0, 3);
}
