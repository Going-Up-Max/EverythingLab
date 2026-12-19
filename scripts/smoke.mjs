// Smoke-test experiences in a real browser.
//   OUT_DIR=/tmp/out-x node scripts/build.mjs && node scripts/smoke.mjs /tmp/out-x lab/pendulum [more routes...]
// For each route: loads at desktop + mobile width, fails on console errors / page errors / horizontal overflow,
// wiggles every slider/toggle/segmented control/select, clicks every non-navigation button (not links),
// checks canvases are not blank, saves screenshots to <outdir>-shots/.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, ...routes] = process.argv.slice(2);
if (!outDir || !routes.length) { console.error('usage: smoke.mjs <outDir> <route>...'); process.exit(2); }
const root = path.resolve(outDir);
const shots = root + '-shots'; fs.mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); let f = path.join(root, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) f = path.join(root, '404.html');
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let failed = 0;
for (const route of routes) {
  for (const [label, vp] of [['desktop', { width: 1280, height: 900 }], ['mobile', { width: 390, height: 800 }]]) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: label === 'mobile' });
    const page = await ctx.newPage();
    const problems = [];
    page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
    page.on('dialog', (d) => d.dismiss());
    await page.goto(`http://localhost:${port}/${route.replace(/^\//, '')}`, { waitUntil: 'networkidle' }).catch((e) => problems.push('nav: ' + e.message));
    await page.waitForTimeout(700);
    const name = route.replace(/[^a-z0-9]+/gi, '_');
    // interact with controls
    if (label === 'desktop') {
      const sliders = await page.$$('.lab-controls input[type=range], .xp-body input[type=range]');
      for (const s of sliders.slice(0, 12)) {
        await s.focus().catch(() => {});
        for (const key of ['End', 'Home', 'ArrowRight', 'ArrowRight', 'PageUp']) { await page.keyboard.press(key).catch(() => {}); await page.waitForTimeout(40); }
      }
      for (const sel of ['.xp-body [role=switch]', '.xp-body .seg-btn', '.xp-body .tab', '.xp-body select']) {
        const els = await page.$$(sel);
        for (const el of els.slice(0, 10)) {
          if (sel.endsWith('select')) { const opts = await el.$$eval('option', (o) => o.map((x) => x.value)); for (const v of opts.slice(0, 5)) await el.selectOption(v).catch(() => {}); }
          else await el.click({ timeout: 800 }).catch(() => {});
          await page.waitForTimeout(40);
        }
      }
      const buttons = await page.$$('.xp-body button.btn, .xp-body button.opt, .xp-body button.chip');
      for (const b of buttons.slice(0, 14)) { await b.click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(50); }
      // canvas interaction
      for (const c of await page.$$('.xp-body canvas')) {
        const box = await c.boundingBox(); if (!box) continue;
        await page.mouse.move(box.x + box.width * .4, box.y + box.height * .4); await page.mouse.down();
        await page.mouse.move(box.x + box.width * .6, box.y + box.height * .5, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(80);
      }
      await page.click('text=Reset').catch(() => {});
      await page.waitForTimeout(300);
    }
    const info = await page.evaluate(() => {
      const de = document.documentElement;
      const canv = [...document.querySelectorAll('.xp-body canvas')].map((c) => {
        try { const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 37) if (d[i] > 0) n++; return n; } catch { return -1; }
      });
      return { overflow: de.scrollWidth - de.clientWidth, h1: document.querySelector('h1')?.textContent, canv, hasStage: !!document.querySelector('.xp-body .lab, .xp-body > div') , skeleton: !!document.querySelector('.skeleton'), notFound: /drifted off into space/.test(document.body.innerText) };
    });
    if (info.overflow > 2) problems.push(`horizontal overflow ${info.overflow}px`);
    if (info.notFound) problems.push('route not found');
    if (info.skeleton) problems.push('still loading');
    info.canv.forEach((n, i) => { if (n === 0) problems.push(`canvas #${i} is blank`); });
    await page.screenshot({ path: path.join(shots, `${name}-${label}.png`), fullPage: false });
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${route} [${label}] ${info.h1 ?? ''}${problems.length ? '\n   - ' + problems.join('\n   - ') : ''}`);
    if (problems.length) failed++;
    await ctx.close();
  }
}
await browser.close(); server.close();
console.log(`screenshots: ${shots}`);
process.exit(failed ? 1 : 0);
