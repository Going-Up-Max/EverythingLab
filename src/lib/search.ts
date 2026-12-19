import { categories } from '../data/categories';
import { experiences, facts, experienceUrl, factUrl, categoryUrl } from './registry';

export interface SearchItem {
  type: 'experience' | 'fact' | 'category' | 'page';
  id: string; title: string; sub: string; url: string; glyph: string; label: string;
  hay: { title: string; tags: string; body: string };
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ');

let index: SearchItem[] | null = null;
function build(): SearchItem[] {
  const items: SearchItem[] = [];
  for (const c of categories) items.push({ type: 'category', id: c.id, title: c.name, sub: c.tagline, url: categoryUrl(c.id), glyph: c.glyph, label: 'Category',
    hay: { title: norm(c.name), tags: norm(c.short), body: norm(c.description) } });
  for (const e of experiences) items.push({ type: 'experience', id: e.id, title: e.title, sub: e.question, url: experienceUrl(e.id), glyph: e.glyph, label: 'Experiment',
    hay: { title: norm(e.title), tags: norm(e.tags.join(' ') + ' ' + e.category), body: norm(e.question + ' ' + e.description + ' ' + e.fact) } });
  for (const f of facts) items.push({ type: 'fact', id: f.id, title: f.title, sub: f.text.slice(0, 110) + (f.text.length > 110 ? '…' : ''), url: factUrl(f.id), glyph: f.kind === 'myth' ? '🕵️' : f.kind === 'strange' ? '🤯' : f.kind === 'explain60' ? '⏱️' : '💡', label: 'Discovery',
    hay: { title: norm(f.title), tags: norm(f.topic + ' ' + f.kind), body: norm(f.text + ' ' + (f.myth ?? '')) } });
  const pages: [string, string, string, string][] = [
    ['brain-games', 'Brain Games & Daily Challenge', '/brain-games', '🧠'],
    ['discoveries', 'Amazing Facts & Daily Discovery', '/discoveries', '✨'],
    ['favorites', 'My Favorites & History', '/favorites', '⭐'],
    ['about', 'About EverythingLab', '/about', 'ℹ️'],
  ];
  for (const [id, title, url, glyph] of pages) items.push({ type: 'page', id, title, sub: 'Page', url, glyph, label: 'Page', hay: { title: norm(title), tags: '', body: '' } });
  return items;
}

function editDistance1(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function scoreToken(tok: string, it: SearchItem): number {
  let s = 0;
  const tw = it.hay.title.split(/\s+/);
  if (it.hay.title.startsWith(tok)) s += 12;
  else if (tw.some((w) => w.startsWith(tok))) s += 8;
  else if (it.hay.title.includes(tok)) s += 5;
  else if (tok.length >= 4 && tw.some((w) => editDistance1(w, tok))) s += 4;
  if (it.hay.tags.includes(tok)) s += 5;
  if (it.hay.body.includes(tok)) s += 2;
  return s;
}

export function search(query: string, limit = 24): SearchItem[] {
  const q = norm(query).trim();
  if (!q) return [];
  index ||= build();
  const toks = q.split(/\s+/).filter((t) => t.length > 0);
  const scored: [number, SearchItem][] = [];
  for (const it of index) {
    let total = 0, matched = 0;
    for (const t of toks) { const s = scoreToken(t, it); if (s > 0) matched++; total += s; }
    if (matched === 0) continue;
    if (matched < toks.length && toks.length > 2 && matched < toks.length - 1) continue;
    total *= matched / toks.length;
    if (it.type === 'experience') total += 0.5;
    scored.push([total, it]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1]);
}
