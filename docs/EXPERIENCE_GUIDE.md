# EverythingLab - Experience Authoring Guide

EverythingLab is a **static, zero-cost** React + TypeScript site (esbuild build, no backend, no API keys, no network calls at runtime).
Every module (science, space, math, ...) is a folder of **experiences**. Read this whole file before writing code.

Audience: ordinary people of all ages. Tone: curious, friendly, simple words. Not a textbook. Not an exam.

## 1. Hard rules

1. **Offline only.** No `fetch`, no external URLs, fonts, images, CDNs, iframes, or npm packages. You may import only: `react`, files in `src/`. (d3 is NOT wired in; do your own maths with Canvas/SVG.) Do **not** run `npm install`.
2. **Never invent facts.** Only state things you are highly confident are true. Prefer well-established values; round them; show units. Label simplified models as such (`limits`). Avoid volatile numbers (record holders, moon counts, populations) unless the date is shown. If unsure, leave it out.
3. **Every control must do something real.** No decorative buttons. Every slider/toggle/button changes visible output immediately.
4. **Reset is provided by the page shell** (the "Reset" button remounts your component and clears URL params). Do not add your own global reset, but components that have a natural "restart" (e.g. Re-release, New puzzle, Shuffle) should offer it.
5. **Mobile first.** Canvases are responsive (`useCanvas`), touch-friendly (`pointer*` events, `touch-action: none` is already set on lab canvases), tap targets >= 40px, no horizontal overflow at 390px width.
6. **Accessible.** Every canvas/SVG gets `role="img"` + a descriptive `aria-label` that includes current key values where practical. Use the provided controls (they have labels). Provide keyboard-operable alternatives to dragging (sliders). Colour is never the only signal. Respect reduced motion (the `useCanvas` hook starts paused for those users; give a `PlayPause` button on animations).
7. **Do not edit files you do not own** (see your task). In particular do not edit `src/styles/global.css`, `src/components/*`, `src/lib/*`, `src/hooks/*`, `scripts/*`. If you need a shared helper, put it in your own module folder (e.g. `src/experiences/<module>/_shared.tsx`). Need extra CSS? Put it in your module file `src/styles/m-<module>.css` (classes prefixed `.x-<module>-`), using theme variables below. Never `import` CSS from components.
8. **No `any` abuse, no console.log**, no `alert`. Keep each component readable. Prefer small, correct physics over fancy-but-wrong.

## 2. File layout

```
src/experiences/<module>/index.ts      <- exports `experiences: ExperienceMeta[]` (metadata + lazy loaders)
src/experiences/<module>/Foo.tsx       <- default-exported component (props: ExperienceProps)
src/experiences/<module>/_shared.tsx   <- optional helpers/templates for your module
src/data/<something>.ts                <- optional datasets you own (cite sources in comments)
```

`index.ts` entry (see `src/experiences/science/index.ts` + `Pendulum.tsx` - the **reference implementation**, copy its patterns):

```ts
{
  id: 'pendulum',                 // kebab-case, globally unique, becomes /lab/pendulum
  title: 'Pendulum Simulator',
  category: 'science',            // must be the module's CategoryId
  question: 'Why does a longer pendulum swing more slowly?',   // curiosity hook shown on cards (a real question)
  description: 'One or two plain sentences (<= 220 chars).',
  difficulty: 'easy',             // 'easy' | 'medium' | 'advanced'
  minutes: 4,
  qtype: 'how',                   // how | why | whatif | howbig | howfast | difference | calculate | play
  tags: ['swing', 'period'],      // synonyms people might search
  hue: 200, glyph: '🕰️',          // card colour (0-360) + one emoji used as artwork
  fact: 'One surprising, verified fact.',
  explanation: ['Paragraph 1 (what is going on)', 'Paragraph 2', 'Optional paragraph 3'],   // 2-4 short paragraphs, simple language
  limits: 'What the model simplifies or ignores (REQUIRED whenever it is a simulation/model).',
  related: ['other-id'],          // ids of related experiences (any module; must exist at the end)
  sources: [{ name: 'OpenStax University Physics', url: 'https://openstax.org' }],
  wait: true,                     // optional: shows in the homepage "Wait... what?" section (use for ~1-2 per module, surprising questions)
  featured: true,                 // optional: eligible for homepage featured slot (1-3 per module: your most visual ones)
  popular: 5,                     // optional rank hint (1 = most popular); use sparingly (<= 2 per module)
  load: () => import('./Pendulum'),
}
```

Keep `index.ts` valid at all times (the whole site build imports it). Add entries as you finish components.

## 3. Component API

```tsx
import type { ExperienceProps } from '../../lib/types';
export default function Foo({ meta }: ExperienceProps) { ... }
```

Layout helper - `Lab` gives a stage (left) + controls panel (right; stacks on mobile):

```tsx
import { Lab, Slider, Segmented, Toggle, Select, NumberField, Btn, PlayPause, Stat, StatRow, Callout, Panel, Tabs, Expandable, Counter, EmptyState } from '../../components/controls';
<Lab stage={<canvas ref={ref} role="img" aria-label="..." />} controls={<>...</>} below={<Panel>...</Panel>} wide={false} />
```

* `Slider({label, value, min, max, step, onChange, unit, format, hint, marks})`
* `Segmented({label, options:[{value,label}], value, onChange})`, `Toggle`, `Select`, `NumberField`
* `Btn({variant:'primary'|'soft'|'ghost'|'accent', icon, size})`, `PlayPause`
* `Stat({label,value,unit,tone:'a'|'b'|'c'})` inside `StatRow`
* `Callout({tone:'info'|'fact'|'warn', title})`, `Panel({title})`, `Expandable`, `Tabs`
* Icons: `Icon` in `components/Icon.tsx` (names: search sun moon star share reset play pause shuffle menu close chevronRight chevronLeft arrowRight sparkles clock flask check x bulb download copy compass brain info trash external home link filter history trophy warning eye).
* Quiz engine: `PuzzleRunner({ puzzles, gameId })` in `components/PuzzleRunner.tsx` (multiple choice with hints, explanations, local scores).

Hooks (`src/hooks`):
* `useCanvas(draw, {animate, aspect, forcePlay})` -> `{ref, playing, setPlaying, reduced, resetClock, repaint, size}`. `draw(ctx, w, h, t, dt)` in CSS pixels; repaints after every React render, so slider changes show instantly. `aspect` = height/width. Use refs for per-frame simulation state (see Pendulum). Pointer helper: `pointerPos(e, canvas)`.
* `useUrlState(key, default)` -> `[value, set]` makes settings shareable via `?key=value` (number|string|boolean). Use for the 2-4 main settings.
* `useTheme()` -> `{dark, ink, bg, accent, accent2, warm, muted, line}` theme-aware colours for canvas drawing (never hard-code black/white text on canvas).
* `useInterval(cb, ms|null)`, `useReducedMotion()`.

Utils (`lib/utils.ts`): `clamp lerp TAU rad deg fmt fmtWords fmtDuration mulberry32 hashString pick shuffle cx todayKey`. Shared planet data: `src/data/planets.ts`.

SVG diagrams: use `<svg className="stage-svg" viewBox="0 0 W H" role="img" aria-label="...">` inside the `stage` slot; use `currentColor`/CSS variables (`var(--text)`, `var(--accent)`, `var(--muted)`, `var(--line)`, `var(--surface2)`, `var(--warm)`) so both themes work.

Theme variables: `--bg --surface --surface2 --line --text --muted --faint --accent --accent2 --warm --canvas-ink --canvas-bg --cyan --violet --orange --pink --green`. Both light and dark themes must look good (the smoke test screenshots use light by default; dark is the product default).

## 4. Quality bar (every experience)

* At least **2 meaningful controls** (or one rich interaction) and **instant visual feedback** + a few live **readouts with units** (`Stat`).
* A first-time visitor understands what to do within 5 seconds: put short helper text (hint / caption) near the stage. Prefer showing over telling: labels drawn on the diagram, before/after comparisons, markers for the current value.
* Pick sensible defaults that already show something interesting.
* Teach the one key idea. 2-4 short explanation paragraphs in the metadata; a "fact" that really is surprising and true.
* Provide `limits` for anything simplified (scales not to scale, ignoring air resistance, conceptual diagrams, etc.). For "What If" scenarios say clearly these are educational scenarios.
* Children-friendly, non-graphic, non-judgemental. Human body = general education only, **never** diagnose or give personal medical advice; add "not medical advice" wording where relevant.
* Performance: one `requestAnimationFrame` loop via `useCanvas`; keep per-frame work small; no per-frame allocations in hot loops where avoidable. Use DPR-aware canvas (already handled).
* Dates for time-sensitive info; mark approximate/disputed historical information clearly.
* Bundle: each experience is lazy-loaded; keep individual files reasonably sized (< ~25 KB source). Share code through `_shared.tsx` in your module.

## 5. Allowed source links (use ONLY these exact URLs, or give the source by name with no url)

Only publisher home pages and the NSSDC fact sheet are allowed as links, because deep links cannot be verified offline.

- `https://nssdc.gsfc.nasa.gov/planetary/factsheet/`
- `https://openstax.org`
- `https://www.nasa.gov`
- `https://science.nasa.gov`
- `https://www.noaa.gov`
- `https://oceanservice.noaa.gov`
- `https://www.weather.gov`
- `https://www.usgs.gov`
- `https://www.nist.gov`
- `https://www.bipm.org`
- `https://www.esa.int`
- `https://home.cern`
- `https://www.iau.org`
- `https://www.nih.gov`
- `https://medlineplus.gov`
- `https://www.cdc.gov`
- `https://www.nhlbi.nih.gov`
- `https://www.loc.gov`
- `https://www.si.edu`
- `https://www.smithsonianmag.com`
- `https://www.britannica.com`
- `https://www.nationalgeographic.com`
- `https://www.nobelprize.org`
- `https://www.britishmuseum.org`
- `https://www.metoffice.gov.uk`
- `https://www.amnh.org`
- `https://www.who.int`

A source entry is `{ name: 'NASA - Moon Facts (general reference)', url?: '...' }`. Name the *kind* of reference honestly (e.g. "OpenStax Astronomy 2e", "USGS educational materials on volcanoes"). Do not fabricate article titles, page numbers or quotes. Write all explanations in your own words.

## 6. Test your work (REQUIRED before you finish)

Use your own output dir so parallel builders do not collide, and `ONLY=<module>` so unfinished modules from others never break your build:

```bash
cd /home/claude/everythinglab
ONLY=<module> OUT_DIR=/tmp/out-<module> node scripts/build.mjs                 # builds + prerenders
ONLY=<module> node scripts/validate.mjs                                         # metadata checks (ids, sources whitelist, related, ...)
node scripts/smoke.mjs /tmp/out-<module> lab/<id1> lab/<id2> ...               # real Chrome: console errors, overflow, blank canvas, clicks every control, mobile + desktop
```

Then **look at screenshots** in `/tmp/out-<module>-shots/` (use the Read tool on the PNGs) for at least your most complex experiences, desktop and mobile; fix layout/visual problems (overlapping labels, unreadable text, tiny canvases, empty stages). The smoke test passing is necessary, not sufficient. Check that sliders visibly change the visual and the numbers are right (sanity-check the physics/maths by hand).

Finish with a short report: what you built (ids), what is simplified, anything not done or doubtful.
