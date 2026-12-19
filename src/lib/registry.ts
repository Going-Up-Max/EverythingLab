import { allExperiences } from '../experiences';
import { categories } from '../data/categories';
import { facts } from '../data/facts';
import type { CategoryId, ExperienceMeta, Fact, QType } from './types';

export const experiences = allExperiences;
export const experienceById = new Map(experiences.map((e) => [e.id, e]));
export const factById = new Map(facts.map((f) => [f.id, f]));
export { facts };

export const byCategory = (c: CategoryId) => experiences.filter((e) => e.category === c);
export const byQType = (q: QType) => experiences.filter((e) => e.qtype === q);

export function relatedTo(e: ExperienceMeta, n = 4): ExperienceMeta[] {
  const out: ExperienceMeta[] = [];
  for (const id of e.related) { const r = experienceById.get(id); if (r && r.id !== e.id) out.push(r); }
  if (out.length < n) {
    for (const r of experiences) {
      if (out.length >= n) break;
      if (r.id !== e.id && r.category === e.category && !out.includes(r)) out.push(r);
    }
  }
  return out.slice(0, n);
}

export const experienceUrl = (id: string) => `/lab/${id}`;
export const factUrl = (id: string) => `/discoveries/${id}`;
export const categoryUrl = (id: string) => `/explore/${id}`;

export const qtypes: { id: QType; label: string; prompt: string }[] = [
  { id: 'how', label: 'How does it work?', prompt: 'How does it work?' },
  { id: 'why', label: 'Why does it happen?', prompt: 'Why does it happen?' },
  { id: 'whatif', label: 'What happens if…?', prompt: 'What happens if…?' },
  { id: 'howbig', label: 'How big is it?', prompt: 'How big is it?' },
  { id: 'howfast', label: 'How fast is it?', prompt: 'How fast is it?' },
  { id: 'difference', label: 'What is the difference?', prompt: 'What is the difference?' },
  { id: 'calculate', label: 'Can you calculate it?', prompt: 'Can you calculate it?' },
  { id: 'play', label: 'Just let me play', prompt: 'Just let me play' },
];

/** Random item from the whole content index (experience, fact or puzzle hub). Returns an app URL. */
export function randomDiscoveryUrl(rnd: () => number = Math.random): string {
  const r = rnd();
  if (r < 0.68 && experiences.length) return experienceUrl(experiences[Math.floor(rnd() * experiences.length)].id);
  if (r < 0.92 && facts.length) return factUrl(facts[Math.floor(rnd() * facts.length)].id);
  return '/brain-games';
}

export type { Fact };
export { categories };
