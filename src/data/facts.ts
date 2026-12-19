import type { Fact } from '../lib/types';

/** Curated facts. Owned by the Facts content module. Never add a claim without a source + verification note. */
export const facts: Fact[] = [
  {
    id: 'honey-never-spoils', kind: 'fact', topic: 'science',
    title: 'Honey can last for a very long time',
    text: 'Properly sealed honey is very low in water and slightly acidic, so microbes struggle to grow in it. Jars of edible honey have been reported from ancient sites, though "never spoils" is best read as "keeps for an exceptionally long time".',
    source: { name: 'Smithsonian Magazine and general food-science references' },
    verified: 'Cross-checked against food-science explanations of water activity; phrasing softened to avoid the absolute claim.',
  },
];
