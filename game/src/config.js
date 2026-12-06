// Every tuning number and colour in one place. The world is a fixed 12000x8000
// star system; the renderer scales the view to the window, so no rule below
// depends on the screen size.

export const WORLD = { width: 12000, height: 8000 };
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  thrustAccel: 300,
  maxSpeed: 430,
  brakeAccel: 420,
  turnRate: 0, // thrust is omnidirectional; the ship points along its velocity
  fuelMax: 100,
  burnPerSecond: 2.4, // full thrust burns this much fuel a second
  scanFuelCost: 3,
  hullMax: 100,
  asteroidHitDamage: 14,
  invulnerableSeconds: 1.2,
  dockRadius: 170, // distance from Port Meridian that counts as docked
  refuelPerSecond: 30,
  scanRange: 330,
  scanSeconds: 2,
};

export const ASTEROID_COUNT = 46;
export const ANOMALY_COUNT = 3;

/** Mission clock runs at real seconds; the survey has no hard time limit. */
export const SURVEY_TARGET = 7;

export const PALETTE = {
  spaceTop: '#0a1030',
  spaceBottom: '#03040a',
  star: '#fff7d6',
  ship: '#ffd479',
  shipFlame: '#ff9a3d',
  waypoint: '#7ef0d4',
  scanRing: '#8fd8ff',
  panel: '#0a0f22',
  text: '#dfe8ff',
  muted: '#8fa8d8',
  danger: '#ff6b5e',
  nebulaA: 'rgba(94, 63, 180, 0.20)',
  nebulaB: 'rgba(24, 120, 140, 0.16)',
  nebulaC: 'rgba(180, 63, 110, 0.12)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
