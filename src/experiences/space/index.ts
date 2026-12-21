import type { ExperienceMeta } from '../../lib/types';

const NSSDC = { name: 'NASA NSSDC Planetary Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' };

export const experiences: ExperienceMeta[] = [
  {
    id: 'planet-size-comparison', title: 'Planet Size Comparison', category: 'space',
    question: 'How big is Earth really - next to Jupiter and the Sun?',
    description: 'Every planet, the Moon and the Sun drawn to one scale. Pick a world to see how many Earths would fit inside it.',
    difficulty: 'easy', minutes: 4, qtype: 'howbig', tags: ['planets', 'size', 'jupiter', 'earth', 'sun', 'diameter', 'compare'], hue: 215, glyph: '🪐',
    fact: 'More than 1,300 Earths would fit inside Jupiter, and over a million inside the Sun.',
    explanation: [
      'Sizes are shown by equatorial diameter. Volume grows with the cube of the diameter, so a planet twice as wide holds eight times as much.',
      'Adding the Sun to the picture shows how small even the giant planets are next to it.',
    ],
    limits: 'Diameters are rounded NASA values. Gas giants have no solid surface, so their size is measured where the pressure equals 1 bar.',
    related: ['weight-on-worlds', 'solar-system-orbits'], sources: [NSSDC], popular: 3, featured: true, load: () => import('./PlanetSizes'),
  },
  {
    id: 'weight-on-worlds', title: 'Your Weight on Other Worlds', category: 'space',
    question: 'How much would you weigh on Mars - or on Jupiter?',
    description: 'Enter your mass and see what a bathroom scale would read on every planet and the Moon, with gravity compared to Earth.',
    difficulty: 'easy', minutes: 2, qtype: 'calculate', tags: ['gravity', 'weight', 'mass', 'mars', 'moon', 'jupiter', 'planets'], hue: 25, glyph: '⚖️',
    fact: 'On the Moon you would weigh about one-sixth of your Earth weight, but your mass - the amount of you - would not change at all.',
    explanation: [
      'Mass is how much matter you are made of. Weight is the pull of gravity on that mass, so it changes from world to world.',
      'Surface gravity depends on a planet\'s mass and radius together, which is why huge Jupiter pulls only about 2.5 times harder than Earth.',
    ],
    limits: 'For gas and ice giants the value is gravity at the cloud tops, since there is no surface to stand on. Values are rounded.',
    related: ['planet-size-comparison'], sources: [NSSDC], popular: 5, load: () => import('./WeightOnWorlds'),
  },
  {
    id: 'solar-system-orbits', title: 'Solar System Orbit Simulator', category: 'space',
    question: 'How fast do the planets really go around the Sun?',
    description: 'Watch the planets circle the Sun at any speed from a few days to years per second, and compare how long each one\'s year lasts.',
    difficulty: 'easy', minutes: 5, qtype: 'howfast', tags: ['orbit', 'solar system', 'year', 'planets', 'kepler', 'sun'], hue: 45, glyph: '☀️',
    fact: 'Mercury circles the Sun in 88 days, while Neptune takes about 165 Earth years - it has completed less than one orbit since its discovery in 1846.',
    explanation: [
      'Planets nearer the Sun move faster and have a shorter path, so their years are much shorter. This pattern is Kepler\'s third law.',
      'Speed it up and the inner planets blur around while the outer ones barely move - the same planets, very different tempos.',
    ],
    limits: 'Orbits are drawn as circles using a square-root distance scale so every planet is visible. Real orbits are slightly elliptical and far more spread out.',
    related: ['planet-size-comparison', 'light-and-age'], sources: [NSSDC], popular: 4, featured: true, load: () => import('./OrbitSimulator'),
  },
  {
    id: 'light-and-age', title: 'Light Delay & Age on Other Planets', category: 'space',
    question: 'How old is the sunlight you feel - and how old would you be on Mars?',
    description: 'See how long sunlight takes to reach each planet, how long a message to Mars would take, and your age counted in other planets\' years.',
    difficulty: 'medium', minutes: 5, qtype: 'calculate', tags: ['light', 'speed of light', 'age', 'year', 'distance', 'communication', 'mars'], hue: 280, glyph: '💡',
    fact: 'Sunlight takes about 8 minutes 20 seconds to reach Earth - so you always see the Sun as it was a few minutes ago.',
    explanation: [
      'Nothing travels faster than light, yet space is so large that even light needs minutes to cross the inner Solar System. This delay is why spacecraft on Mars must act on their own.',
      'A planet\'s year is one orbit of the Sun. Counting your age in Mars years or Neptune years is just a division by its orbital period.',
    ],
    limits: 'Delays use average orbital distances and straight-line light travel; real planet-to-planet distances change constantly, so actual delays vary.',
    related: ['solar-system-orbits'], sources: [NSSDC], popular: 6, load: () => import('./LightAndAge'),
  },
];
