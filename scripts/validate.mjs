// Content validator: node scripts/validate.mjs  (bundles the registry, then checks every entry)
import esbuild from 'esbuild';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { onlyPlugin } from './only-plugin.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.tmp', `validate-${process.pid}.mjs`);
await esbuild.build({ entryPoints: [path.join(root, 'scripts/validate-entry.ts')], outfile: out, bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', logLevel: 'error', plugins: [onlyPlugin()],
  define: { __BASE__: '"/"', __SITE__: '"https://x.example"' } });
const { experiences, facts, puzzles, categories } = await import(pathToFileURL(out).href);
fs.rmSync(out, { force: true });
const allowed = fs.readFileSync(path.join(root, 'docs/EXPERIENCE_GUIDE.md'), 'utf8').match(/^- `(https?:\/\/[^`]+)`/gm)?.map((l) => l.slice(3, -1)) ?? [];
const err = []; const warn = [];
const ids = new Set(); const cats = new Set(categories.map((c) => c.id));
const qt = new Set(['how', 'why', 'whatif', 'howbig', 'howfast', 'difference', 'calculate', 'play']);
for (const e of experiences) {
  const w = (m) => err.push(`[exp ${e.id}] ${m}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id)) w('bad id'); if (ids.has(e.id)) w('duplicate id'); ids.add(e.id);
  if (!cats.has(e.category)) w('bad category');
  if (!qt.has(e.qtype)) w('bad qtype ' + e.qtype);
  if (!['easy', 'medium', 'advanced'].includes(e.difficulty)) w('bad difficulty');
  for (const k of ['title', 'question', 'description', 'fact', 'glyph']) if (!e[k] || typeof e[k] !== 'string') w('missing ' + k);
  if (!Array.isArray(e.explanation) || e.explanation.length < 2) w('explanation needs >= 2 paragraphs');
  if (!e.sources?.length) w('needs sources');
  if (typeof e.load !== 'function') w('needs load()');
  if (typeof e.hue !== 'number') w('needs hue'); if (!(e.minutes > 0)) w('needs minutes');
  if (e.description?.length > 260) warn.push(`[exp ${e.id}] description long (${e.description.length})`);
  for (const s of e.sources ?? []) if (s.url && !allowed.includes(s.url)) w(`source url not in whitelist: ${s.url}`);
}
for (const e of experiences) for (const r of e.related) if (!ids.has(r)) warn.push(`[exp ${e.id}] related id missing (yet): ${r}`);
const fids = new Set();
for (const f of facts) {
  const w = (m) => err.push(`[fact ${f.id}] ${m}`);
  if (fids.has(f.id)) w('duplicate'); fids.add(f.id);
  if (!f.title || !f.text || !f.source?.name || !f.verified) w('missing field');
  if (f.kind === 'myth' && !f.myth) w('myth needs .myth'); if (f.kind === 'explain60' && !(f.steps?.length >= 3)) w('explain60 needs steps');
  if (f.source?.url && !allowed.includes(f.source.url)) w('source url not in whitelist: ' + f.source.url);
  if (f.experience && !ids.has(f.experience)) warn.push(`[fact ${f.id}] experience id missing: ${f.experience}`);
}
const pids = new Set();
for (const p of puzzles) {
  const w = (m) => err.push(`[puzzle ${p.id}] ${m}`);
  if (pids.has(p.id)) w('duplicate'); pids.add(p.id);
  if (!(p.answer >= 0 && p.answer < p.options.length)) w('bad answer index'); if (new Set(p.options).size !== p.options.length) w('duplicate options');
  if (!p.hint || !p.explanation) w('hint+explanation required');
}
const per = {}; for (const e of experiences) per[e.category] = (per[e.category] ?? 0) + 1;
console.log('experiences per category:', JSON.stringify(per), '| facts:', facts.length, '| puzzles:', puzzles.length);
warn.slice(0, 40).forEach((m) => console.log('WARN', m)); err.forEach((m) => console.log('ERROR', m));
process.exit(err.length ? 1 : 0);
