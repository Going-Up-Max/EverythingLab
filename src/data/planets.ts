/**
 * Planetary data (rounded). Source: NASA NSSDC Planetary Fact Sheet
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/  (values rounded for education).
 * Used by many Space experiences. Gravity = surface gravity at equator (m/s^2).
 */
export interface Planet {
  id: string; name: string; color: string;
  diameterKm: number;         // equatorial
  massEarths: number;         // relative to Earth
  gravity: number;            // m/s^2
  distanceAU: number;         // mean distance from Sun, astronomical units
  distanceMkm: number;        // million km from Sun (mean)
  orbitDays: number;          // orbital period, Earth days
  dayHours: number;           // rotation period (sidereal), hours (retrograde ignored in sign)
  moons: number;              // confirmed moons - changes over time; label "as of NASA fact sheet era"
  meanTempC: number;          // mean temperature (Venus/Earth: surface; gas giants: 1 bar level)
  tiltDeg: number;
  type: 'rocky' | 'gas giant' | 'ice giant';
}

export const planets: Planet[] = [
  { id: 'mercury', name: 'Mercury', color: '#b5b0a8', diameterKm: 4879, massEarths: 0.0553, gravity: 3.7, distanceAU: 0.387, distanceMkm: 57.9, orbitDays: 88, dayHours: 1407.6, moons: 0, meanTempC: 167, tiltDeg: 0.03, type: 'rocky' },
  { id: 'venus', name: 'Venus', color: '#e8c27a', diameterKm: 12104, massEarths: 0.815, gravity: 8.9, distanceAU: 0.723, distanceMkm: 108.2, orbitDays: 224.7, dayHours: 5832.5, moons: 0, meanTempC: 464, tiltDeg: 2.64, type: 'rocky' },
  { id: 'earth', name: 'Earth', color: '#4aa3ff', diameterKm: 12756, massEarths: 1, gravity: 9.8, distanceAU: 1, distanceMkm: 149.6, orbitDays: 365.25, dayHours: 23.93, moons: 1, meanTempC: 15, tiltDeg: 23.4, type: 'rocky' },
  { id: 'mars', name: 'Mars', color: '#e2674a', diameterKm: 6792, massEarths: 0.107, gravity: 3.7, distanceAU: 1.524, distanceMkm: 227.9, orbitDays: 687, dayHours: 24.62, moons: 2, meanTempC: -65, tiltDeg: 25.2, type: 'rocky' },
  { id: 'jupiter', name: 'Jupiter', color: '#d9a066', diameterKm: 142984, massEarths: 317.8, gravity: 23.1, distanceAU: 5.203, distanceMkm: 778.5, orbitDays: 4331, dayHours: 9.93, moons: 95, meanTempC: -110, tiltDeg: 3.1, type: 'gas giant' },
  { id: 'saturn', name: 'Saturn', color: '#e6d08a', diameterKm: 120536, massEarths: 95.2, gravity: 9.0, distanceAU: 9.537, distanceMkm: 1432, orbitDays: 10747, dayHours: 10.66, moons: 146, meanTempC: -140, tiltDeg: 26.7, type: 'gas giant' },
  { id: 'uranus', name: 'Uranus', color: '#8fe0e6', diameterKm: 51118, massEarths: 14.5, gravity: 8.7, distanceAU: 19.19, distanceMkm: 2867, orbitDays: 30589, dayHours: 17.24, moons: 28, meanTempC: -195, tiltDeg: 97.8, type: 'ice giant' },
  { id: 'neptune', name: 'Neptune', color: '#4f6bff', diameterKm: 49528, massEarths: 17.1, gravity: 11.0, distanceAU: 30.07, distanceMkm: 4515, orbitDays: 59800, dayHours: 16.11, moons: 16, meanTempC: -200, tiltDeg: 28.3, type: 'ice giant' },
];

export const SUN = { diameterKm: 1392700, color: '#ffcf4a' };
export const MOON = { diameterKm: 3474, distanceKm: 384400, orbitDays: 27.32, gravity: 1.62 };
export const AU_KM = 149597870.7;
export const LIGHT_SPEED_KMS = 299792.458;
export const LIGHT_YEAR_KM = 9.4607e12;
