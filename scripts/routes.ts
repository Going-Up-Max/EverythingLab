// Bundled for Node by build.mjs: exposes route metadata for prerendering, sitemap and structured data.
import { experiences, facts } from '../src/lib/registry';
import { categories } from '../src/data/categories';

export interface RouteInfo { path: string; title: string; description: string; type?: 'experience' | 'fact' | 'category' | 'page'; ld?: object; links?: [string, string][] }

export function getRoutes(): RouteInfo[] {
  const r: RouteInfo[] = [];
  r.push({ path: '/', title: 'EverythingLab - Curiosity Has No Limits', description: 'Explore fascinating experiments, surprising facts, interactive science, and curious ideas. Learn something new every time you visit.',
    links: categories.map((c) => [c.name, `/explore/${c.id}`]) });
  r.push({ path: '/explore', title: 'Explore | EverythingLab', description: 'Pick a world to explore: science, space, the human body, mathematics, nature, history, puzzles and creative tools.', links: categories.map((c) => [c.name, `/explore/${c.id}`]) });
  r.push({ path: '/experiments', title: 'All Experiments | EverythingLab', description: 'Browse every interactive experiment on EverythingLab - filter by category, difficulty, or the kind of question you are curious about.', links: experiments() });
  r.push({ path: '/discoveries', title: 'Amazing Facts & Daily Discovery | EverythingLab', description: 'A daily discovery, myth-vs-reality, strange-but-true facts and 60-second explanations - every one with a source and verification note.' });
  r.push({ path: '/brain-games', title: 'Brain Games & Daily Challenge | EverythingLab', description: 'Logic puzzles, patterns, memory games and riddles with hints and explanations. A new daily brain challenge - no account needed.' });
  r.push({ path: '/favorites', title: 'My Favorites & History | EverythingLab', description: 'Your saved experiments and recently explored topics, stored privately in your browser.' });
  r.push({ path: '/about', title: 'About | EverythingLab', description: 'EverythingLab is a free, ad-free, account-free playground for curiosity. Learn how content is written and checked, and see our sources.' });
  r.push({ path: '/search', title: 'Search | EverythingLab', description: 'Search every experiment, simulation, fact and puzzle on EverythingLab.' });
  for (const c of categories) {
    const list = experiences.filter((e) => e.category === c.id);
    r.push({ path: `/explore/${c.id}`, type: 'category', title: `${c.name} | EverythingLab`, description: `${c.description} ${list.length} interactive experiments.`, links: list.map((e) => [e.title, `/lab/${e.id}`]) });
  }
  for (const e of experiences) {
    r.push({ path: `/lab/${e.id}`, type: 'experience', title: `${e.title} | EverythingLab`, description: `${e.question} ${e.description}`.slice(0, 240),
      links: e.related.map((id) => experiences.find((x) => x.id === id)).filter(Boolean).map((x) => [x!.title, `/lab/${x!.id}`] as [string, string]),
      ld: { '@context': 'https://schema.org', '@type': 'LearningResource', name: e.title, description: e.description, learningResourceType: 'Interactive simulation', educationalLevel: e.difficulty, timeRequired: `PT${e.minutes}M`, isAccessibleForFree: true, inLanguage: 'en' } });
  }
  for (const f of facts) {
    r.push({ path: `/discoveries/${f.id}`, type: 'fact', title: `${f.title} | EverythingLab`, description: (f.kind === 'myth' ? `Myth: ${f.myth} Reality: ${f.text}` : f.text).slice(0, 240),
      ld: { '@context': 'https://schema.org', '@type': 'Article', headline: f.title, description: f.text.slice(0, 240), inLanguage: 'en', isAccessibleForFree: true } });
  }
  return r;
}
function experiments(): [string, string][] { return experiences.map((e) => [e.title, `/lab/${e.id}`]); }
