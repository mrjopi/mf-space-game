// The game itself: state, one simulation step, scanning, docking, winning
// and losing. main.js only wires this to the screen and the HUD; shots.js
// drives it with an autopilot. Nothing here touches the DOM.

import { WORLD, SHIP, STEP, SURVEY_TARGET } from './config.js';
import { buildStarSystem, scannableNear } from './world.js';
import { createShip, stepShip, clampToSystem, damageHull, bankYield } from './ship.js';
import { createLog, logDiscovery, logEvent } from './log.js';
import { blip, discoveryChime, alarmBuzz } from './audio.js';

/** A fresh game on a system built from `seed`. */
export function createGame(seed) {
  const system = buildStarSystem(seed);
  const ship = createShip(system.station);
  const game = {
    seed,
    system,
    ship,
    log: createLog(),
    screen: 'title', // title | playing | victory | defeat
    time: 0,
    particles: [],
    waypoint: null,
    target: null,
    scan: null,
    surveyed: 0,
    defeatReason: '',
    lastScan: null,
    lowFuelWarned: false,
    dockedLogged: false,
  };
  logEvent(game.log, 0, 'Port Meridian', 'Survey launched. Seven worlds on the chart — bring back what you find.');
  return game;
}

/** Start over on a new system from `seed`. */
export function resetGame(game, seed) {
  const fresh = createGame(seed);
  Object.assign(game, fresh);
}

function spawnSparks(game, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 120;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color,
    });
  }
  if (game.particles.length > 220) game.particles.splice(0, game.particles.length - 220);
}

/** Steer toward the waypoint when the pilot is not thrusting by hand. */
function waypointThrust(game) {
  if (!game.waypoint) return { x: 0, y: 0 };
  const dx = game.waypoint.x - game.ship.x;
  const dy = game.waypoint.y - game.ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 130) {
    game.waypoint = null;
    game.target = null;
    return { x: 0, y: 0 };
  }
  const speed = Math.hypot(game.ship.vx, game.ship.vy);
  const want = Math.min(1, dist / 500);
  // Ease off as we arrive so the ship does not overshoot the waypoint.
  const arrive = speed > 60 && dist < 320 ? 0 : want;
  return { x: (dx / dist) * arrive, y: (dy / dist) * arrive };
}

/** Try to start a scan of whatever is in range. Returns true when one starts. */
export function startScan(game) {
  if (game.scan || game.screen !== 'playing') return false;
  const found = scannableNear(game.system, game.ship.x, game.ship.y, SHIP.scanRange);
  if (!found) return false;
  if (game.ship.fuel < SHIP.scanFuelCost) return false;
  game.ship.fuel = Math.max(0, game.ship.fuel - SHIP.scanFuelCost);
  game.scan = {
    kind: found.kind,
    target: found.target,
    x: found.target.x,
    y: found.target.y,
    radius: found.target.radius,
    elapsed: 0,
    duration: SHIP.scanSeconds,
  };
  blip(660, 0.1, 0.05);
  return true;
}

function completeScan(game) {
  const scan = game.scan;
  game.scan = null;
  if (scan.kind === 'site') {
    const site = scan.target;
    site.surveyed = true;
    game.surveyed += 1;
    bankYield(game.ship, site);
    const entry = logDiscovery(game.log, game.time, site.name, site.blurb);
    game.lastScan = {
      title: site.name,
      sub: `${site.kind.toUpperCase()} — SURVEY ${game.surveyed} OF ${SURVEY_TARGET}`,
      text: site.blurb,
      yieldText: `+${site.amount} ${site.resource}  ·  +${site.credits} credits`,
    };
    spawnSparks(game, site.x, site.y, site.glow, 26);
    discoveryChime();
    return entry;
  }
  const anomaly = scan.target;
  anomaly.scanned = true;
  game.ship.credits += anomaly.credits;
  const entry = logDiscovery(game.log, game.time, anomaly.name, anomaly.text);
  game.lastScan = {
    title: anomaly.name,
    sub: 'ANOMALY — SIGNAL RESOLVED',
    text: anomaly.text,
    yieldText: `+${anomaly.credits} credits`,
  };
  spawnSparks(game, anomaly.x, anomaly.y, '#c4a8ff', 22);
  discoveryChime();
  return entry;
}

function dockDistance(game) {
  return Math.hypot(game.ship.x - game.system.station.x, game.ship.y - game.system.station.y);
}

function checkAsteroids(game) {
  const ship = game.ship;
  for (const rock of game.system.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const dist = Math.hypot(dx, dy);
    if (dist < SHIP.radius + rock.radius * 0.8) {
      const dealt = damageHull(ship, SHIP.asteroidHitDamage);
      if (dealt > 0) {
        const push = 260 / Math.max(1, dist);
        ship.vx += dx * push;
        ship.vy += dy * push;
        spawnSparks(game, ship.x, ship.y, '#ff6b5e', 18);
        alarmBuzz();
        logEvent(game.log, game.time, 'Hull strike', `Asteroid impact — hull at ${Math.round(ship.hull)}.`);
      }
    }
  }
}

/**
 * One fixed simulation step. `input` is { thrust: {x, y}, braking, scanPressed }.
 * The title screen does not simulate; victory and defeat freeze the world.
 */
export function stepGame(game, input, dt = STEP) {
  if (game.screen !== 'playing') return;
  game.time += dt;
  const ship = game.ship;

  let thrust = input.thrust;
  if (Math.hypot(thrust.x, thrust.y) < 0.01) thrust = waypointThrust(game);
  stepShip(ship, thrust, input.braking, dt);
  clampToSystem(ship, WORLD.width, WORLD.height);

  // The belt drifts: rocks wander their ring and wrap back inside it.
  for (const rock of game.system.asteroids) {
    rock.x += Math.cos(rock.driftAngle) * rock.drift * dt;
    rock.y += Math.sin(rock.driftAngle) * rock.drift * dt;
    const fromStar = Math.hypot(rock.x - game.system.star.x, rock.y - game.system.star.y);
    if (fromStar < 2200 || fromStar > 2950) rock.driftAngle += Math.PI;
  }
  checkAsteroids(game);

  // Docking: refuel at Port Meridian, and coming home surveyed wins the survey.
  const docked = dockDistance(game) < SHIP.dockRadius;
  if (docked) {
    if (!game.dockedLogged) {
      game.dockedLogged = true;
      if (game.surveyed >= SURVEY_TARGET) {
        endGame(game, 'victory');
        return;
      }
      logEvent(game.log, game.time, 'Docked', 'Tanks refuelling at Port Meridian.');
    }
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.refuelPerSecond * dt);
    ship.docked = true;
  } else {
    ship.docked = false;
    game.dockedLogged = false;
  }

  // Scanning: E (or the autopilot) starts one; drifting away cancels it.
  if (input.scanPressed) startScan(game);
  if (game.scan) {
    const scan = game.scan;
    const dist = Math.hypot(ship.x - scan.x, ship.y - scan.y) - scan.radius;
    if (dist > SHIP.scanRange + 120) {
      game.scan = null;
    } else {
      scan.elapsed += dt;
      if (scan.elapsed >= scan.duration) completeScan(game);
    }
  }

  // Engine trail.
  if (ship.thrusting && game.particles.length < 200) {
    game.particles.push({
      x: ship.x - Math.cos(ship.angle) * 16,
      y: ship.y - Math.sin(ship.angle) * 16,
      vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30,
      life: 0.4, maxLife: 0.4, color: '#ff9a3d',
    });
  }
  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    const p = game.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }

  // Losing: out of fuel away from home, or the hull gives out.
  if (ship.fuel <= 0 && !docked) {
    endGame(game, 'defeat', 'Out of fuel, adrift between the worlds. The Reach keeps what it finds.');
    return;
  }
  if (ship.hull <= 0) {
    endGame(game, 'defeat', 'Hull breach in the belt. The survey ends where the rocks begin.');
    return;
  }
  if (ship.fuel < 20 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    alarmBuzz();
    logEvent(game.log, game.time, 'Low fuel', 'Fuel under 20. Plot a course for Port Meridian or Gale Spire.');
  }
  if (ship.fuel >= 25) game.lowFuelWarned = false;
}

function endGame(game, screen, reason = '') {
  game.screen = screen;
  game.defeatReason = reason;
  game.scan = null;
  game.waypoint = null;
}

/** Mission score: credits plus a bonus per surveyed world. */
export function missionScore(game) {
  return game.ship.credits + game.surveyed * 50;
}
