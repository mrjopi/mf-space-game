// The Vela Reach: one star, seven survey sites, a home station, an asteroid
// belt and three anomalies. Everything is placed from a seed, so one seed
// always builds the same system.

import { WORLD, ASTEROID_COUNT, ANOMALY_COUNT } from './config.js';
import { makeRandom, range, pick } from './random.js';

/** The seven worlds worth reaching, in survey order around the star. */
export const SITE_DEFS = [
  {
    id: 'cinderfall', name: 'Cinderfall', kind: 'volcanic world',
    color: '#e2603a', glow: '#ff9a5e', radius: 64,
    resource: 'Ferrite ore', resourceKey: 'ore', amount: 14, credits: 90,
    blurb: 'Rivers of glass run between the calderas. The crust is thin, the ore is rich, and the ground never stops moving.',
  },
  {
    id: 'tideglass', name: 'Tideglass', kind: 'ocean world',
    color: '#2f8fd0', glow: '#7cc7ff', radius: 72,
    resource: 'Biomatter', resourceKey: 'crystal', amount: 9, credits: 120,
    blurb: 'One ocean, no land, and something large moving under the ice shelf. The water samples glow faintly in the dark.',
  },
  {
    id: 'hollow-bastion', name: 'Hollow Bastion', kind: 'derelict station',
    color: '#9aa7bd', glow: '#d7e2f2', radius: 46,
    resource: 'Salvage', resourceKey: 'ore', amount: 18, credits: 110,
    blurb: 'A station dead for forty years, its docking lights still blinking in sequence. Somebody left in a hurry — and left the vaults full.',
  },
  {
    id: 'gale-spire', name: 'Gale Spire', kind: 'gas giant',
    color: '#d8a24a', glow: '#f2cd8a', radius: 110,
    resource: 'Helium-3', resourceKey: 'fuel', amount: 45, credits: 80,
    blurb: 'A banded giant that breathes helium-3. Skim its upper clouds and the tanks fill themselves — if the storms let you leave.',
  },
  {
    id: 'frostveil', name: 'Frostveil', kind: 'ice world',
    color: '#a8d8e8', glow: '#dff4ff', radius: 58,
    resource: 'Cryo crystals', resourceKey: 'crystal', amount: 12, credits: 140,
    blurb: 'Crystal forests ring the equator, singing when the wind crosses them. The crystals hold charge like nothing in the catalogues.',
  },
  {
    id: 'threnody', name: 'Threnody', kind: 'dead world',
    color: '#8a6fc0', glow: '#c4a8ff', radius: 60,
    resource: 'Precursor artifact', resourceKey: 'crystal', amount: 6, credits: 220,
    blurb: 'No atmosphere, no life — and one black monolith that predates every chart. It hums at a frequency the ship cannot name.',
  },
  {
    id: 'ember-choir', name: 'Ember Choir', kind: 'ember nebula world',
    color: '#d0507a', glow: '#ff9ab8', radius: 52,
    resource: 'Ember spores', resourceKey: 'ore', amount: 11, credits: 160,
    blurb: 'The whole world glows like banked coals. Spores drift in the upper air and burn cold blue when they touch the hull.',
  },
];

/** The three anomalies: bonus signals that pay extra credits and log entries. */
export const ANOMALY_DEFS = [
  { id: 'choir-signal', name: 'The Choir Signal', credits: 60, text: 'A repeating chord on a dead band. It is not a beacon. It is an answer.' },
  { id: 'derelict-ark', name: 'Derelict Ark', credits: 75, text: 'A colony ark, hull breached, gardens still growing inside the wreck.' },
  { id: 'quantum-flare', name: 'Quantum Flare', credits: 50, text: 'A flare that burns backwards through the sensor logs — gone before it arrives.' },
];

const STAR = { x: WORLD.width / 2, y: WORLD.height / 2, radius: 210 };

/**
 * Build the whole system from a seed. Planets sit on orbits around the star so
 * the map reads as a system, not a scatter; the belt and anomalies are placed
 * in the gaps between orbits.
 */
export function buildStarSystem(seed) {
  const random = makeRandom(seed);
  const sites = SITE_DEFS.map((def, index) => {
    const orbit = 950 + index * 430 + range(random, -60, 60);
    const angle = (index / SITE_DEFS.length) * Math.PI * 2 + range(random, -0.22, 0.22);
    return {
      ...def,
      x: STAR.x + Math.cos(angle) * orbit,
      y: STAR.y + Math.sin(angle) * orbit * 0.82,
      orbit,
      angle,
      surveyed: false,
      spin: range(random, 0.05, 0.3),
      ring: def.id === 'gale-spire',
    };
  });
  const station = {
    id: 'port-meridian', name: 'Port Meridian', kind: 'home station',
    x: STAR.x + 700, y: STAR.y - 560, radius: 40,
  };
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i += 1) {
    const angle = random() * Math.PI * 2;
    const orbit = range(random, 2350, 2750);
    asteroids.push({
      x: STAR.x + Math.cos(angle) * orbit,
      y: STAR.y + Math.sin(angle) * orbit * 0.82,
      radius: range(random, 14, 34),
      spin: range(random, -0.6, 0.6),
      angle: random() * Math.PI * 2,
      drift: range(random, 6, 18),
      driftAngle: angle + Math.PI / 2,
      seed: random(),
    });
  }
  const anomalies = ANOMALY_DEFS.map((def) => ({
    ...def,
    x: range(random, 1400, WORLD.width - 1400),
    y: range(random, 1200, WORLD.height - 1200),
    radius: 26,
    scanned: false,
    pulse: range(random, 0, Math.PI * 2),
  }));
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: random() * WORLD.width, y: random() * WORLD.height,
      size: pick(random, [1, 1, 1, 2, 2, 3]),
      depth: range(random, 0.25, 1),
      twinkle: range(random, 0, Math.PI * 2),
    });
  }
  const nebulas = [];
  for (let i = 0; i < 9; i += 1) {
    nebulas.push({
      x: random() * WORLD.width, y: random() * WORLD.height,
      radius: range(random, 500, 1100),
      tint: pick(random, ['a', 'b', 'c']),
    });
  }
  return { seed, star: STAR, sites, station, asteroids, anomalies, stars, nebulas };
}

/** The nearest site or anomaly to (x, y) that has not been surveyed yet. */
export function nearestUnsurveyed(system, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const site of system.sites) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestD) { bestD = d; best = { target: site, distance: d, kind: 'site' }; }
  }
  for (const anomaly of system.anomalies) {
    if (anomaly.scanned) continue;
    const d = Math.hypot(anomaly.x - x, anomaly.y - y);
    if (d < bestD) { bestD = d; best = { target: anomaly, distance: d, kind: 'anomaly' }; }
  }
  return best;
}

/** The scannable thing within scan range of (x, y), nearest first, or null. */
export function scannableNear(system, x, y, rangeLimit) {
  let best = null;
  let bestD = Infinity;
  for (const site of system.sites) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < rangeLimit && d < bestD) { bestD = d; best = { target: site, distance: d, kind: 'site' }; }
  }
  for (const anomaly of system.anomalies) {
    if (anomaly.scanned) continue;
    const d = Math.hypot(anomaly.x - x, anomaly.y - y) - anomaly.radius;
    if (d < rangeLimit && d < bestD) { bestD = d; best = { target: anomaly, distance: d, kind: 'anomaly' }; }
  }
  return best;
}
