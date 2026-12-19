import { useMemo, type CSSProperties } from 'react';
import { Link, navigate } from '../lib/router';
import { Meta, SectionHead } from './common';
import { SearchBox } from '../components/SearchBox';
import { HeroVisual } from '../components/HeroVisual';
import { ExperienceCard, FactCard, Thumb, DifficultyDots } from '../components/cards';
import { DailyChallenge } from '../components/DailyChallenge';
import { Icon } from '../components/Icon';
import { Btn, Counter } from '../components/controls';
import { categories, categoryById } from '../data/categories';
import { byCategory, categoryUrl, experiences, experienceById, experienceUrl, facts, qtypes, randomDiscoveryUrl } from '../lib/registry';
import { dailyExperience, dailyFact } from '../lib/daily';
import { hashString, mulberry32, shuffle, todayKey } from '../lib/utils';
import { recentStore, useStore } from '../lib/storage';

export default function Home() {
  const recent = useStore(recentStore);
  const day = todayKey();
  const featured = useMemo(() => dailyExperience(), []);
  const fact = useMemo(() => dailyFact(), []);
  const popular = useMemo(() => {
    const ranked = experiences.filter((e) => e.popular).sort((a, b) => a.popular! - b.popular!);
    return (ranked.length >= 8 ? ranked : [...ranked, ...experiences.filter((e) => !e.popular)]).slice(0, 8);
  }, []);
  const whatifPool = byCategory('whatif');
  const whatif = useMemo(() => {
    const pool = whatifPool.filter((e) => e.featured);
    const list = pool.length ? pool : whatifPool;
    return list.length ? list[Math.floor(mulberry32(hashString('whatif' + day))() * list.length)] : undefined;
  }, [day]);
  const waits = useMemo(() => shuffle(experiences.filter((e) => e.wait), mulberry32(hashString('wait' + day))).slice(0, 6), [day]);
  const recents = recent.map((r) => experienceById.get(r.id)).filter(Boolean).slice(0, 4);

  return (
    <div className="page">
      <Meta title="EverythingLab" path="/" description="Explore fascinating experiments, surprising facts, interactive science, and curious ideas. Learn something new every time you visit." />

      <section className="container hero" aria-labelledby="hero-title">
        <div>
          <span className="eyebrow"><Icon name="sparkles" size={15} /> Explore. Experiment. Discover.</span>
          <h1 id="hero-title">The World Is Full of Things <span className="grad">You Haven't Discovered Yet.</span></h1>
          <p className="lead">Explore fascinating experiments, surprising facts, interactive science, and curious ideas. Learn something new every time you visit.</p>
          <SearchBox />
          <div className="hero-actions">
            <Btn variant="primary" size="lg" icon="compass" onClick={() => navigate('/explore')}>Start Exploring</Btn>
            <Btn variant="accent" size="lg" icon="shuffle" onClick={() => navigate(randomDiscoveryUrl())}>Surprise Me</Btn>
          </div>
          <div className="stats-strip" aria-label="Site at a glance">
            <div><b><Counter to={experiences.length} /></b><span>interactive experiments</span></div>
            <div><b><Counter to={categories.length} /></b><span>worlds to explore</span></div>
            <div><b><Counter to={facts.length} /></b><span>checked discoveries</span></div>
            <div><b>$0</b><span>no accounts, no ads</span></div>
          </div>
        </div>
        <HeroVisual />
      </section>

      {featured && (
        <section className="container section" aria-labelledby="feat-title" style={{ paddingTop: 0 }}>
          <div className="featured" style={{ ['--h' as string]: featured.hue } as CSSProperties}>
            <Thumb hue={featured.hue} glyph={featured.glyph} />
            <div className="featured-body">
              <span className="eyebrow"><Icon name="flask" size={15} /> Featured experience</span>
              <h2 id="feat-title">{featured.question}</h2>
              <p className="muted">{featured.description}</p>
              <div className="meta" style={{ marginTop: 0 }}><span>{categoryById[featured.category].short}</span><span className="dot" /><span>{featured.minutes} min</span><span className="dot" /><DifficultyDots d={featured.difficulty} /></div>
              <div><Btn variant="primary" icon="arrowRight" onClick={() => navigate(experienceUrl(featured.id))}>Try it now</Btn></div>
            </div>
          </div>
        </section>
      )}

      <section className="container section" aria-labelledby="cats-title">
        <SectionHead title={<span id="cats-title">Explore categories</span>} intro="Pick a world. Every one is full of things to touch, tweak and test."
          action={<Link href="/explore" className="btn btn-ghost btn-sm">All categories <Icon name="arrowRight" size={16} /></Link>} />
        <div className="grid grid-3">
          {categories.map((c) => (
            <Link key={c.id} href={categoryUrl(c.id)} className="cat-card" style={{ ['--h' as string]: c.hue } as CSSProperties}>
              <span className="glyph" aria-hidden="true">{c.glyph}</span>
              <h3>{c.name}</h3><p>{c.tagline}</p>
              <span className="count">{byCategory(c.id.valueOf() as never).length} experiments →</span>
            </Link>
          ))}
        </div>
        <div className="chips" style={{ marginTop: '1.2rem' }} aria-label="Explore by question">
          <span className="muted" style={{ alignSelf: 'center' }}>Or explore by question:</span>
          {qtypes.slice(0, 7).map((q) => <Link key={q.id} className="chip" href={`/experiments?q=${q.id}`}>{q.label}</Link>)}
        </div>
      </section>

      {fact && (
        <section className="container section" aria-labelledby="today-title" style={{ paddingTop: 0 }}>
          <SectionHead title={<span id="today-title">Today's discovery</span>} intro="A new one every day - checked against reliable sources."
            action={<Link href="/discoveries" className="btn btn-ghost btn-sm">More discoveries <Icon name="arrowRight" size={16} /></Link>} />
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr)', maxWidth: 780 }}><FactCard f={fact} /></div>
        </section>
      )}

      {recents.length > 0 && (
        <section className="container section" aria-labelledby="recent-title" style={{ paddingTop: 0 }}>
          <SectionHead title={<span id="recent-title">Pick up where you left off</span>} action={<Link href="/favorites" className="btn btn-ghost btn-sm">History &amp; favorites</Link>} />
          <div className="grid grid-4">{recents.map((e) => <ExperienceCard key={e!.id} e={e!} />)}</div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="container section" aria-labelledby="pop-title">
          <SectionHead title={<span id="pop-title">Popular experiments</span>} intro="Great places to start."
            action={<Link href="/experiments" className="btn btn-ghost btn-sm">All experiments <Icon name="arrowRight" size={16} /></Link>} />
          <div className="grid grid-4">{popular.map((e) => <ExperienceCard key={e.id} e={e} />)}</div>
        </section>
      )}

      {whatif && (
        <section className="container section" aria-labelledby="wi-title">
          <div className="featured" style={{ ['--h' as string]: whatif.hue } as CSSProperties}>
            <Thumb hue={whatif.hue} glyph={whatif.glyph} />
            <div className="featured-body">
              <span className="eyebrow">🤔 What If? Lab</span>
              <h2 id="wi-title">{whatif.question}</h2>
              <p className="muted">{whatif.description}</p>
              <p className="muted" style={{ fontSize: '.88rem' }}>An educational scenario - not a guaranteed prediction.</p>
              <div className="row">
                <Btn variant="primary" icon="arrowRight" onClick={() => navigate(experienceUrl(whatif.id))}>Run the scenario</Btn>
                <Link href="/explore/whatif" className="btn btn-ghost">More what-ifs</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="container section" aria-labelledby="brain-title">
        <SectionHead title={<span id="brain-title">Brain challenge of the day</span>} intro="Three quick puzzles, rising in difficulty. Same for everyone today."
          action={<Link href="/brain-games" className="btn btn-ghost btn-sm">All brain games <Icon name="arrowRight" size={16} /></Link>} />
        <DailyChallenge compact />
      </section>

      {waits.length > 0 && (
        <section className="container section" aria-labelledby="wait-title">
          <SectionHead title={<span id="wait-title">Wait… what?</span>} intro="Questions that sound simple until you try to answer them." />
          <div className="grid grid-3">
            {waits.map((e) => (
              <Link key={e.id} href={experienceUrl(e.id)} className="wait-card" style={{ ['--h' as string]: e.hue } as CSSProperties}>
                <span className="big">{e.question}</span><span className="go">Find out <Icon name="arrowRight" size={16} /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container section" aria-labelledby="rand-title">
        <div className="panel" style={{ textAlign: 'center', padding: 'clamp(1.5rem,4vw,3rem)' }}>
          <h2 id="rand-title">Explore something random</h2>
          <p className="muted" style={{ maxWidth: '48ch', margin: '0 auto 1.2rem' }}>Not sure where to start? We'll open an experiment, a fact or a puzzle for you.</p>
          <Btn variant="accent" size="lg" icon="shuffle" onClick={() => navigate(randomDiscoveryUrl())}>Surprise me</Btn>
        </div>
      </section>
    </div>
  );
}
