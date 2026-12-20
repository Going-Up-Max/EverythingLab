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

**Built and browser-tested:** design system, router, search, homepage, category/experiment/discovery pages, favorites + history, daily challenge, SEO prerendering; 14 categories registered (incl. Chemistry, Tech & Code, Workbench).

| Module | Experiences |
|---|---|
| Science Playground | 13 (pendulum, gravity, black hole, light & colour, sound, magnetism, electricity, floating, density, optics, physics playground, friction, heat) |
| Workbench | 3 (scientific calculator, graphing calculator, unit converter) |
| Facts & discoveries | 73 curated entries (facts, myths, strange-but-true, 60-second explainers) |
| Puzzle bank | 170 puzzles |

**Still to build:** What-If Lab, Human Body, Space, Math, Nature, Everyday Science, History, Visual Knowledge, Brain Playground experiences, Creative Playground, Chemistry, Tech & Code, and the rest of the Workbench. See `docs/EXPERIENCE_GUIDE.md` for the authoring contract and `scripts/validate.mjs` / `scripts/smoke.mjs` for checks.

## Deploy (free)

**GitHub Pages (automatic):** repo *Settings -> Pages -> Source: GitHub Actions*. Every push to `main` then builds and publishes to `https://going-up-max.github.io/everythinglab/` (see `.github/workflows/deploy.yml`).

**Netlify / Cloudflare Pages / Vercel:** import the repo, build command `npm run build`, output directory `dist`, and set env `SITE_URL` to your domain (leave `BASE` unset for a root domain).
