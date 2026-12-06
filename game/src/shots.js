// The screenshot scenes behind ?shot=launch|survey|discovery|victory. Each
// one plays the real rules forward from a fresh world for as long as it takes,
// steered by a velocity autopilot (aim for the nearest unsurveyed world, slow
// down as it arrives, scan in range, then fly home), so the frame is what a
// real game looks like and the same seed always gives the same frame.

import { STEP, SHIP } from './config.js';
import { nearestUnsurveyed } from './world.js';
import { stepGame } from './game.js';

const MAX_SECONDS = 900;

/**
 * The autopilot's input for one step: steer the velocity toward the nearest
 * unsurveyed world (or home, once the survey is done), and scan when close.
 */
function pilotInput(game) {
  const ship = game.ship;
  if (game.scan) return { thrust: { x: 0, y: 0 }, braking: false, scanPressed: false };
  const next = nearestUnsurveyed(game.system, ship.x, ship.y);
  const dest = next ? next.target : game.system.station;
  const dx = dest.x - ship.x;
  const dy = dest.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const edge = dist - (dest.radius || 0);
  if (next && edge < SHIP.scanRange * 0.8) {
    return { thrust: { x: 0, y: 0 }, braking: true, scanPressed: true };
  }
  if (!next && dist < SHIP.dockRadius * 0.85) {
    return { thrust: { x: 0, y: 0 }, braking: true, scanPressed: false };
  }
  const desiredSpeed = Math.min(SHIP.maxSpeed * 0.9, Math.max(50, dist * 0.5));
  const wantVx = (dx / dist) * desiredSpeed;
  const wantVy = (dy / dist) * desiredSpeed;
  const ax = (wantVx - ship.vx) / (SHIP.thrustAccel * STEP);
  const ay = (wantVy - ship.vy) / (SHIP.thrustAccel * STEP);
  const mag = Math.hypot(ax, ay);
  const power = Math.min(1, mag);
  if (mag < 0.01) return { thrust: { x: 0, y: 0 }, braking: false, scanPressed: false };
  return { thrust: { x: (ax / mag) * power, y: (ay / mag) * power }, braking: false, scanPressed: false };
}

/**
 * Set `game` to the named scene and return the screen to show over it.
 * launch: the title screen on a fresh world. survey: mid-survey, three worlds
 * logged. discovery: a scan just landed, its card open. victory: all seven
 * surveyed and the ship home.
 */
export function stageShot(name, game) {
  if (name !== 'survey' && name !== 'discovery' && name !== 'victory') {
    game.screen = 'title';
    return { screen: 'title' };
  }
  game.screen = 'playing';
  const stopAt = (game) => {
    if (name === 'survey') {
      // Three worlds logged — then let the ship pull away from the last one,
      // so the cover shows it under way, flame lit, waypoint set, instead of
      // parked on the planet it just scanned.
      if (game.surveyed < 3) return false;
      let nearest = Infinity;
      for (const site of game.system.sites) {
        if (!site.surveyed) continue;
        nearest = Math.min(nearest, Math.hypot(site.x - game.ship.x, site.y - game.ship.y) - site.radius);
      }
      return nearest > 220;
    }
    if (name === 'discovery') return game.surveyed >= 2 && game.lastScan !== null;
    return game.screen === 'victory';
  };
  for (let step = 0; step < MAX_SECONDS / STEP; step += 1) {
    if (stopAt(game)) break;
    stepGame(game, pilotInput(game), STEP);
    if (game.screen === 'defeat') break;
  }
  return { screen: game.screen, freezeCard: name === 'discovery' };
}
