import type { ExperienceMeta } from '../../lib/types';

const OS = { name: 'OpenStax mathematics textbooks', url: 'https://openstax.org' };

export const experiences: ExperienceMeta[] = [
  {
    id: 'fractal-explorer', title: 'Mandelbrot & Julia Fractal Explorer', category: 'math',
    question: 'What happens if you zoom into a simple equation forever?',
    description: 'Zoom into the Mandelbrot set or morph a Julia set with sliders. One tiny formula, repeated, draws endless detail.',
    difficulty: 'medium', minutes: 8, qtype: 'play', tags: ['fractal', 'mandelbrot', 'julia', 'complex numbers', 'zoom', 'chaos'], hue: 285, glyph: '🌀',
    fact: 'The Mandelbrot set comes from repeating just z → z² + c, yet its boundary has infinite detail at every zoom level.',
    explanation: [
      'For each point c, start from 0 and repeat z → z² + c. If the value stays bounded forever the point is in the set (dark); if it escapes, the colour shows how fast.',
      'A Julia set uses the same rule, but c is fixed and the starting point varies. Each value of c gives a different shape.',
    ],
    limits: 'Rendered at modest resolution on your device, so very deep zooms lose precision once the numbers get smaller than double-precision floats can hold.',
    related: ['fibonacci-spiral', 'ulam-prime-spiral'], sources: [OS], popular: 3, featured: true, load: () => import('./Mandelbrot'),
  },
  {
    id: 'ulam-prime-spiral', title: 'Prime Number Spiral', category: 'math',
    question: 'Do prime numbers hide a pattern?',
    description: 'Arrange the whole numbers in a square spiral and mark the primes. Diagonal lines appear that nobody fully explains.',
    difficulty: 'easy', minutes: 4, qtype: 'play', tags: ['prime', 'ulam', 'spiral', 'sieve', 'number theory', 'pattern'], hue: 190, glyph: '🔢',
    fact: 'Stanislaw Ulam noticed this pattern in 1963 while doodling during a boring meeting.',
    explanation: [
      'A prime has exactly two divisors: 1 and itself. The sieve of Eratosthenes finds them by crossing out multiples of each prime in turn.',
      'In the spiral, some diagonals hold many primes because certain quadratic formulas happen to produce primes unusually often.',
    ],
    limits: 'Shows up to about 90,000 numbers. The diagonal streaks are well known, but a complete explanation is an open research topic.',
    related: ['fractal-explorer'], sources: [OS], popular: 6, load: () => import('./UlamSpiral'),
  },
  {
    id: 'monty-hall', title: 'The Monty Hall Problem', category: 'math',
    question: 'Should you switch doors - or does it not matter?',
    description: 'Play the famous three-door puzzle, track your results, then simulate 10,000 games to see the counter-intuitive answer.',
    difficulty: 'medium', minutes: 5, qtype: 'whatif', tags: ['probability', 'monty hall', 'puzzle', 'chance', 'paradox', 'game show'], hue: 15, glyph: '🚪',
    fact: 'Switching doors wins the car 2 times out of 3, even though most people feel it should be 50-50.',
    explanation: [
      'Your first pick is right only 1 time in 3. The host knows where the car is and always opens a goat door, so the information he gives you all points at the one remaining door.',
      'Imagine 100 doors: you pick one, the host opens 98 goats. Few people would think the last closed door is a coin flip.',
    ],
    limits: 'The answer assumes the host always opens a goat door that you did not pick, and always offers the switch. Change those rules and the maths changes.',
    related: ['ulam-prime-spiral'], sources: [OS], popular: 5, featured: true, load: () => import('./MontyHall'),
  },
  {
    id: 'fibonacci-spiral', title: 'Fibonacci & the Golden Ratio', category: 'math',
    question: 'Where does the golden ratio come from?',
    description: 'Build the Fibonacci squares and spiral step by step, and watch the ratio of neighbouring numbers close in on 1.618.',
    difficulty: 'easy', minutes: 4, qtype: 'how', tags: ['fibonacci', 'golden ratio', 'spiral', 'sequence', 'phi', 'pattern'], hue: 45, glyph: '🐚',
    fact: 'Divide any Fibonacci number by the one before it and the answer approaches 1.6180339… - the golden ratio.',
    explanation: [
      'Start with 1, 1 and keep adding the last two numbers. A square with each number as its side fits snugly next to the previous ones.',
      'The ratio of neighbouring numbers settles on φ = (1 + √5) / 2. Many natural spirals are only loosely like this; the exact golden spiral is a mathematical ideal.',
    ],
    limits: 'The spiral drawn here is an approximation made of quarter circles. Claims that the golden ratio is everywhere in nature and art are often exaggerated.',
    related: ['fractal-explorer'], sources: [OS], popular: 8, load: () => import('./FibonacciSpiral'),
  },
];
