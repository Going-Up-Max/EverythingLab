# EverythingLab - Curiosity Has No Limits.

An interactive, zero-cost curiosity and discovery platform: experiments, simulations, facts and puzzles that run entirely in the browser. No accounts, no ads, no API keys, no backend.

## Develop

```bash
npm install
npm run dev        # build + watch + local preview at http://localhost:4173
npm run build      # static site in dist/ (prerendered per-route HTML, sitemap, robots.txt)
```

Build options (environment variables): `SITE_URL` (canonical origin, default `https://everythinglab.example`), `BASE` (sub-path, e.g. `/everythinglab/` for GitHub Pages), `OUT_DIR`, `ONLY=<module>` (build one module only).

## Status

Foundation complete: design system, router, search, homepage, category/experiment/discovery pages, favorites and history, daily challenge, SEO prerendering, and the `Pendulum Simulator` reference experiment. The puzzle bank (170 puzzles) is written.
Still to build: the remaining module experiences and the curated facts dataset. See `docs/EXPERIENCE_GUIDE.md` for the authoring contract, and `scripts/validate.mjs` / `scripts/smoke.mjs` for content validation and browser smoke tests.
