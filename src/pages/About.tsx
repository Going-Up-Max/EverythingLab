import { Meta, PageHead } from './common';
import { Panel } from '../components/controls';
import { experiences, facts } from '../lib/registry';
import { Icon } from '../components/Icon';

export default function About() {
  const srcMap = new Map<string, string | undefined>();
  for (const e of experiences) for (const s of e.sources) if (!srcMap.has(s.name)) srcMap.set(s.name, s.url);
  for (const f of facts) if (!srcMap.has(f.source.name)) srcMap.set(f.source.name, f.source.url);
  const srcs = [...srcMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <div className="page">
      <Meta title="About" path="/about" description="EverythingLab is a free, ad-free, account-free playground for curiosity. Learn how content is written and checked, and see our sources." />
      <PageHead title="About EverythingLab" intro="Curiosity Has No Limits. Explore. Experiment. Discover." crumbs={[['Home', '/'], ['About']]} />
      <div className="container" style={{ display: 'grid', gap: '1rem', maxWidth: 860 }}>
        <Panel title="What this is"><p>EverythingLab is a digital science museum and playground. You learn by changing things and watching what happens - not by reading a textbook. It is built for curious people of every age.</p></Panel>
        <Panel title="How we keep it trustworthy">
          <ul>
            <li>Explanations are written originally in simple language, from general references such as NASA, NOAA, USGS, NIST and OpenStax. Nothing is copied from articles.</li>
            <li>Every experiment lists its sources and an “About this model” note explaining what the simulation simplifies.</li>
            <li>Simplified animations are <strong>educational models</strong>, not precise simulations. What-if results are <strong>scenarios</strong>, not predictions.</li>
            <li>Facts carry a verification note. Time-sensitive numbers (like the number of known moons) can change as science advances.</li>
            <li>Human-body pages are general, age-appropriate education. They are not medical advice and cannot diagnose anything.</li>
          </ul>
        </Panel>
        <Panel title="Privacy & cost"><p>There are no accounts, ads, trackers, paid services or API keys. Everything runs in your browser. Favorites, history, theme and puzzle scores are saved only in your browser's local storage - clearing your browser data removes them. Sharing links include only the experiment settings in the address.</p></Panel>
        <Panel title="General references used">
          <ul className="sources">{srcs.map(([n, u]) => <li key={n}>{u ? <a href={u} target="_blank" rel="noopener noreferrer">{n} <Icon name="external" size={12} /></a> : n}</li>)}</ul>
        </Panel>
      </div>
    </div>
  );
}
