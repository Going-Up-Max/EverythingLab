// Zero-dependency-beyond-esbuild static build: bundle + code-split, then prerender per-route HTML for SEO.
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { onlyPlugin } from './only-plugin.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(root, 'dist');
const tmp = path.join(root, '.tmp', path.basename(dist));
const watch = process.argv.includes('--watch');
const serve = process.argv.includes('--serve');
let BASE = process.env.BASE || '/';
if (!BASE.startsWith('/')) BASE = '/' + BASE;
if (!BASE.endsWith('/')) BASE += '/';
const SITE = (process.env.SITE_URL || 'https://everythinglab.example').replace(/\/$/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const common = {
  bundle: true, jsx: 'automatic', target: 'es2020', logLevel: 'warning',
  define: { __BASE__: JSON.stringify(BASE), __SITE__: JSON.stringify(SITE), 'process.env.NODE_ENV': '"production"' },
  loader: { '.svg': 'dataurl' }, plugins: [onlyPlugin()],
};

async function bundleApp() {
  const opts = {
    ...common, entryPoints: [path.join(root, 'src/main.tsx')], outdir: path.join(dist, 'assets'), format: 'esm', splitting: true,
    minify: !watch, sourcemap: false, metafile: true, entryNames: '[name]-[hash]', chunkNames: 'chunks/[name]-[hash]', publicPath: BASE + 'assets',
  };
  if (watch) {
    const ctx = await esbuild.context({ ...opts, plugins: [onlyPlugin(), { name: 'post', setup(b) { b.onEnd(async (r) => { if (r.metafile) await finish(r.metafile); }); } }] });
    await ctx.watch();
    return null;
  }
  return (await esbuild.build(opts)).metafile;
}

async function loadRoutes() {
  fs.mkdirSync(tmp, { recursive: true });
  const out = path.join(tmp, `routes-${Date.now()}.mjs`);
  await esbuild.build({ ...common, entryPoints: [path.join(root, 'scripts/routes.ts')], outfile: out, platform: 'node', format: 'esm', logLevel: 'error' });
  return (await import(pathToFileURL(out).href)).getRoutes();
}

function assetTags(meta) {
  const rel = (f) => BASE + path.relative(dist, path.join(root, f)).split(path.sep).join('/');
  const entry = Object.entries(meta.outputs).find(([, i]) => i.entryPoint && i.entryPoint.endsWith('src/main.tsx'));
  if (!entry) throw new Error('entry output not found');
  const [file, info] = entry;
  const css = entry[1].cssBundle || Object.keys(meta.outputs).find((f) => f.endsWith('.css'));
  const pre = (info.imports || []).filter((x) => x.kind === 'import-statement').map((x) => rel(x.path));
  return `<link rel="stylesheet" href="${rel(css)}">\n  ${pre.map((c) => `<link rel="modulepreload" href="${c}">`).join('\n  ')}\n  <script type="module" src="${rel(file)}"></script>`;
}

function headFor(r) {
  const url = SITE + (r.path === '/' ? BASE : BASE.slice(0, -1) + r.path);
  const ld = r.ld ? `\n  <script type="application/ld+json">${JSON.stringify(r.ld).replace(/</g, '\\u003c')}</script>` : '';
  const siteLd = r.path === '/' ? `\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'EverythingLab', url: SITE + BASE, description: r.description, potentialAction: { '@type': 'SearchAction', target: `${SITE}${BASE}search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } })}</script>` : '';
  return `<title>${esc(r.title)}</title>
  <meta name="description" content="${esc(r.description)}" />
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="EverythingLab" />
  <meta property="og:title" content="${esc(r.title)}" />
  <meta property="og:description" content="${esc(r.description)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${SITE}${BASE}og-image.svg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(r.title)}" />
  <meta name="twitter:description" content="${esc(r.description)}" />${ld}${siteLd}`;
}

function fallbackFor(r) {
  const links = (r.links || []).slice(0, 60).map(([t, p]) => `<li><a href="${BASE.slice(0, -1)}${p}">${esc(t)}</a></li>`).join('');
  return `<div style="padding:2rem;font-family:system-ui;color:#eaeeff;background:#0a1024;min-height:100vh"><h1>${esc(r.title.replace(' | EverythingLab', ''))}</h1><p>${esc(r.description)}</p>${links ? `<ul>${links}</ul>` : ''}</div>`;
}

async function finish(meta) {
  const routes = await loadRoutes();
  const tpl = fs.readFileSync(path.join(root, 'src/index.template.html'), 'utf8').replaceAll('@BASE@', BASE);
  const assets = assetTags(meta);
  const write = (p, html) => { const f = path.join(dist, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
  const render = (r) => tpl.replace('<!--@HEAD@-->', headFor(r)).replace('<!--@ASSETS@-->', assets).replace('<!--@FALLBACK@-->', fallbackFor(r));
  for (const r of routes) write(r.path === '/' ? 'index.html' : `${r.path.slice(1)}/index.html`, render(r));
  write('404.html', render({ path: '/404', title: 'Page not found | EverythingLab', description: 'That page does not exist - but there is plenty more to explore.' }).replace('<meta name="description"', '<meta name="robots" content="noindex" /><meta name="description"'));
  // public assets
  fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
  const urls = routes.filter((r) => r.path !== '/search' && r.path !== '/favorites').map((r) => `  <url><loc>${SITE}${r.path === '/' ? BASE : BASE.slice(0, -1) + r.path}</loc></url>`).join('\n');
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nDisallow: ${BASE}search\n\nSitemap: ${SITE}${BASE}sitemap.xml\n`);
  write('og-image.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><rect width="1200" height="630" fill="#0a1024"/><circle cx="1000" cy="120" r="260" fill="#8b5cf6" opacity=".25"/><text x="80" y="290" font-family="Arial,sans-serif" font-size="110" font-weight="800" fill="url(#g)">EverythingLab</text><text x="84" y="380" font-family="Arial,sans-serif" font-size="48" fill="#eaeeff">Curiosity Has No Limits.</text><text x="84" y="450" font-family="Arial,sans-serif" font-size="32" fill="#a3afd6">Explore. Experiment. Discover.</text></svg>`);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`Built ${routes.length} pages -> dist/ (BASE=${BASE}, SITE=${SITE})`);
}

fs.rmSync(dist, { recursive: true, force: true });
const meta = await bundleApp();
if (meta) await finish(meta);
if (serve) { const { startServer } = await import('./serve.mjs'); startServer(); }
