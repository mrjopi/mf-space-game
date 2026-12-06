// The survey ship: inertia flight, fuel, hull and cargo. Thrust is
// omnidirectional — the ship points along its velocity — so flying is about
// burns and drift, not turning.

import { SHIP } from './config.js';

/** A fresh ship, docked at Port Meridian with full tanks. */
export function createShip(station) {
  return {
    x: station.x + 120,
    y: station.y + 40,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    ore: 0,
    crystal: 0,
    credits: 0,
    thrusting: false,
    invulnerable: 0,
    docked: true,
  };
}

/**
 * Apply one physics step. `thrust` is {x, y} in -1..1 (zero when coasting);
 * `braking` fires the retro thrusters. Returns the fuel burned this step.
 */
export function stepShip(ship, thrust, braking, dt) {
  let burned = 0;
  ship.thrusting = false;
  const mag = Math.hypot(thrust.x, thrust.y);
  if (mag > 0.01 && ship.fuel > 0) {
    const nx = thrust.x / Math.max(1, mag);
    const ny = thrust.y / Math.max(1, mag);
    const power = Math.min(1, mag);
    ship.vx += nx * SHIP.thrustAccel * power * dt;
    ship.vy += ny * SHIP.thrustAccel * power * dt;
    burned = SHIP.burnPerSecond * power * dt;
    ship.fuel = Math.max(0, ship.fuel - burned);
    ship.thrusting = true;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  if (braking && ship.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const nx = ship.vx / speed;
      const ny = ship.vy / speed;
      const cut = Math.min(speed, SHIP.brakeAccel * dt);
      ship.vx -= nx * cut;
      ship.vy -= ny * cut;
      burned += SHIP.burnPerSecond * 0.5 * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.burnPerSecond * 0.5 * dt);
    }
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
  return burned;
}

/** Keep the ship inside the charted system; the edge pushes back softly. */
export function clampToSystem(ship, width, height) {
  const margin = 60;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > width - margin) { ship.x = width - margin; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > height - margin) { ship.y = height - margin; ship.vy = -Math.abs(ship.vy) * 0.4; }
}

/** Damage the hull unless the ship is still flashing from the last hit. */
export function damageHull(ship, amount) {
  if (ship.invulnerable > 0) return 0;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invulnerable = SHIP.invulnerableSeconds;
  return amount;
}

/** Bank a survey yield: ore, crystals, fuel or plain credits. */
export function bankYield(ship, site) {
  if (site.resourceKey === 'ore') ship.ore += site.amount;
  else if (site.resourceKey === 'crystal') ship.crystal += site.amount;
  else if (site.resourceKey === 'fuel') ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + site.amount);
  ship.credits += site.credits;
}
