import type { ExperienceMeta } from '../../lib/types';

export const experiences: ExperienceMeta[] = [
  {
    id: 'pendulum', title: 'Pendulum Simulator', category: 'science',
    question: 'Why does a longer pendulum swing more slowly?',
    description: 'Release a swinging weight, change its length and gravity, and measure how long each swing takes.',
    difficulty: 'easy', minutes: 4, qtype: 'how', tags: ['swing', 'period', 'clock', 'galileo', 'gravity', 'physics'], hue: 200, glyph: '🕰️',
    fact: 'For small swings, the time of a swing depends on the string length and gravity - not on how heavy the weight is.',
    explanation: [
      'A pendulum swings because gravity keeps pulling the weight back towards the lowest point. It overshoots, gravity pulls it back again, and the swing repeats.',
      'A longer string has farther to travel, so each swing takes longer. Stronger gravity pulls harder, so each swing is quicker. For small angles, the time for one full swing is about 2π × √(length ÷ gravity).',
      'Try the Moon: gravity is about one-sixth of Earth\'s, so the same pendulum swings much more slowly.',
    ],
    limits: 'The simulation uses the full pendulum equation (not just the small-angle formula), so large angles swing slightly slower than the formula says. The string has no mass and the weight is a point; air friction is a simple drag model.',
    related: [], sources: [{ name: 'OpenStax University Physics, simple pendulum', url: 'https://openstax.org' }, { name: 'NASA Planetary Fact Sheet (surface gravity values)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' }],
    popular: 3, featured: true,
    load: () => import('./Pendulum'),
  },
];
