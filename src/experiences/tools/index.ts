import type { ExperienceMeta } from '../../lib/types';

const NIST = { name: 'NIST - SI units and CODATA fundamental constants', url: 'https://www.nist.gov' };

export const experiences: ExperienceMeta[] = [
  {
    id: 'scientific-calculator', title: 'Scientific Calculator', category: 'tools',
    question: 'Need to work something out - fast, with real functions?',
    description: 'Type any expression and see the answer live. Trig, logs, powers, factorials, constants and a saved history - all private in your browser.',
    difficulty: 'easy', minutes: 3, qtype: 'calculate', tags: ['calculator', 'maths', 'trig', 'logarithm', 'sin', 'cos', 'sqrt', 'factorial', 'expression'], hue: 20, glyph: '🧮',
    fact: 'Brackets and powers are evaluated before multiplication, so 2 + 3 × 4 is 14, not 20 - and -2² means −(2²) = −4.',
    explanation: [
      'Calculators follow an agreed order of operations: brackets first, then powers, then multiplication and division, then addition and subtraction. This one reads what you type the same way a careful person would.',
      'Switch between radians and degrees for trigonometry. Degrees split a full turn into 360; radians measure the angle by the length of the arc on a unit circle, so a full turn is 2π.',
    ],
    limits: 'Numbers are standard 64-bit floating point, so results are accurate to about 15 digits and tiny rounding effects (like 0.1 + 0.2) can appear. Factorials above 170 overflow to infinity.',
    related: ['graphing-calculator', 'unit-converter'], sources: [{ name: 'IEEE 754 floating-point arithmetic (general reference)' }, { name: 'OpenStax Algebra and Trigonometry', url: 'https://openstax.org' }],
    popular: 2, featured: true, load: () => import('./ScientificCalculator'),
  },
  {
    id: 'graphing-calculator', title: 'Graphing Calculator', category: 'tools',
    question: 'What does your equation actually look like?',
    description: 'Plot up to five functions, drag to explore, zoom anywhere, and use sliders a, b and c to watch a curve morph in real time.',
    difficulty: 'medium', minutes: 8, qtype: 'play', tags: ['graph', 'plot', 'function', 'parabola', 'sine', 'equation', 'desmos'], hue: 190, glyph: '📈',
    fact: 'Adding a to a sine wave scales its height, b squeezes it sideways (more waves per unit), and c slides it left or right.',
    explanation: [
      'A function takes an input x and gives an output y. The graph is every (x, y) pair drawn at once, which makes patterns - repeating waves, turning points, places where the curve breaks - easy to see.',
      'Use a, b and c as adjustable numbers inside your formulas. Dragging a slider re-draws the curve instantly, a quick way to feel what each number does.',
    ],
    limits: 'Curves are drawn by sampling about one point per pixel, so extremely sharp features can be missed and vertical jumps (like tan x) are detected heuristically. It plots y as a function of x only.',
    related: ['scientific-calculator', 'graph-explorer'], sources: [{ name: 'OpenStax Precalculus', url: 'https://openstax.org' }],
    popular: 4, featured: true, load: () => import('./GraphingCalculator'),
  },
  {
    id: 'unit-converter', title: 'Unit Converter', category: 'tools',
    question: 'How many metres is a mile - and how long is a light-year in km?',
    description: 'Convert length, mass, time, speed, area, volume, energy, pressure, data size, angle and temperature, with every unit shown at once.',
    difficulty: 'easy', minutes: 2, qtype: 'calculate', tags: ['convert', 'units', 'metric', 'imperial', 'celsius', 'fahrenheit', 'kilometres', 'miles'], hue: 45, glyph: '📏',
    fact: 'The inch has been defined as exactly 25.4 millimetres since 1959 - so imperial units are now officially defined through metric ones.',
    explanation: [
      'Every unit is a fixed multiple of a base unit, so converting means going through the base: multiply to reach it, then divide to leave it.',
      'Temperature is the odd one out. Celsius and Fahrenheit differ in both size and starting point, so the converter uses Kelvin (the absolute scale) in the middle.',
    ],
    limits: 'Uses exact legal definitions where they exist (inch, foot, mile, pound, kilogram-based units) and standard rounded values otherwise. A year is taken as 365.25 days; "US" and "UK" gallons are shown separately.',
    related: ['scientific-calculator'], sources: [NIST, { name: 'BIPM - The International System of Units (SI)', url: 'https://www.bipm.org' }],
    popular: 6, load: () => import('./UnitConverter'),
  },
];
