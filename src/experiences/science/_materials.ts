/**
 * Approximate densities in kg/m^3 near room temperature (rounded textbook values; real samples vary, e.g. wood and plastics).
 * Typical references: OpenStax University Physics density tables, CRC-style handbook values.
 */
export interface Material { id: string; name: string; rho: number; color: string }

export const SOLIDS: Material[] = [
  { id: 'cork', name: 'Cork', rho: 240, color: '#c8975a' },
  { id: 'pine', name: 'Pine wood', rho: 500, color: '#d9b26f' },
  { id: 'ice', name: 'Ice', rho: 917, color: '#bfe8ff' },
  { id: 'pe', name: 'Polyethylene plastic', rho: 950, color: '#f1f1f1' },
  { id: 'pvc', name: 'PVC plastic', rho: 1400, color: '#9aa7d8' },
  { id: 'glass', name: 'Glass', rho: 2500, color: '#8fd6c9' },
  { id: 'alu', name: 'Aluminium', rho: 2700, color: '#c9d1d9' },
  { id: 'iron', name: 'Iron / steel', rho: 7870, color: '#707a86' },
  { id: 'lead', name: 'Lead', rho: 11340, color: '#59616b' },
  { id: 'gold', name: 'Gold', rho: 19300, color: '#f2c230' },
];

export const LIQUIDS: Material[] = [
  { id: 'ethanol', name: 'Ethanol (alcohol)', rho: 789, color: '#cfe9ff' },
  { id: 'oil', name: 'Olive oil', rho: 915, color: '#d9c640' },
  { id: 'water', name: 'Fresh water', rho: 1000, color: '#3f9bff' },
  { id: 'sea', name: 'Sea water', rho: 1025, color: '#2c7fd6' },
  { id: 'honey', name: 'Honey', rho: 1420, color: '#e09a1c' },
  { id: 'mercury', name: 'Mercury', rho: 13534, color: '#aab3bd' },
];
