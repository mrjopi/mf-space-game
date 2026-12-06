// Everything the player sees: the starfield, the star, the planets, the
// ship and its flame, the waypoint, the scan pulse and the minimap. One
// canvas, one logical view of 1280x720 scaled to the window.

import { VIEW, WORLD, PALETTE, SHIP } from './config.js';

const NEBULA_COLORS = {
  a: [94, 63, 180],
  b: [24, 120, 140],
  c: [180, 63, 110],
};

/** Fit the 1280x720 logical view onto the canvas and return the scale. */
export function fitCanvas(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  return { scale, dpr };
}

/** The camera: centred on the ship, clamped so the view never leaves the system. */
export function cameraFor(ship, scale, canvas) {
  const viewW = canvas.width / scale;
  const viewH = canvas.height / scale;
  const x = Math.max(0, Math.min(WORLD.width - viewW, ship.x - viewW / 2));
  const y = Math.max(0, Math.min(WORLD.height - viewH, ship.y - viewH / 2));
  return { x, y, viewW, viewH };
}

function drawBackground(ctx, camera, system, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const nebula of system.nebulas) {
    const [r, g, b] = NEBULA_COLORS[nebula.tint];
    const nx = nebula.x - camera.x;
    const ny = nebula.y - camera.y;
    const rad = ctx.createRadialGradient(nx, ny, 0, nx, ny, nebula.radius);
    rad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.20)`);
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(nx - nebula.radius, ny - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }
  for (const star of system.stars) {
    const sx = star.x - camera.x * star.depth;
    const sy = star.y - camera.y * star.depth;
    if (sx < -10 || sx > VIEW.width + 10 || sy < -10 || sy > VIEW.height + 10) continue;
    const twinkle = 0.6 + 0.4 * Math.sin(time * 1.5 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, camera, star, time) {
  const x = star.x - camera.x;
  const y = star.y - camera.y;
  const pulse = 1 + 0.02 * Math.sin(time * 0.8);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, star.radius * 2.4);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 170, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - star.radius * 2.4, y - star.radius * 2.4, star.radius * 4.8, star.radius * 4.8);
  const body = ctx.createRadialGradient(x - star.radius * 0.3, y - star.radius * 0.3, 0, x, y, star.radius * pulse);
  body.addColorStop(0, '#fff6cf');
  body.addColorStop(0.6, '#ffb347');
  body.addColorStop(1, '#e2603a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, star.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd479';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VELA PRIME', x, y + star.radius + 26);
}

function drawOrbitRings(ctx, camera, system) {
  ctx.strokeStyle = 'rgba(143, 168, 216, 0.16)';
  ctx.lineWidth = 1;
  for (const site of system.sites) {
    ctx.beginPath();
    ctx.ellipse(system.star.x - camera.x, system.star.y - camera.y, site.orbit, site.orbit * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlanets(ctx, camera, system, time) {
  for (const site of system.sites) {
    const x = site.x - camera.x;
    const y = site.y - camera.y;
    if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) continue;
    if (site.ring) {
      ctx.strokeStyle = 'rgba(242, 205, 138, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(x, y, site.radius * 1.7, site.radius * 0.5, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const body = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.4, site.radius * 0.1, x, y, site.radius);
    body.addColorStop(0, site.glow);
    body.addColorStop(0.55, site.color);
    body.addColorStop(1, '#0a0f22');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.fill();
    // terminator shadow: the night side of every world
    ctx.fillStyle = 'rgba(3, 5, 12, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, site.radius, -0.6, Math.PI - 0.6);
    ctx.fill();
    ctx.strokeStyle = site.surveyed ? 'rgba(126, 240, 212, 0.9)' : 'rgba(223, 232, 255, 0.4)';
    ctx.lineWidth = site.surveyed ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(site.name.toUpperCase(), x, y - site.radius - 14);
    ctx.fillStyle = site.surveyed ? '#7ef0d4' : '#8fa8d8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(site.surveyed ? '✓ SURVEYED' : `${site.kind} — ${site.resource}`, x, y + site.radius + 20);
  }
}

function drawStation(ctx, camera, station, time) {
  const x = station.x - camera.x;
  const y = station.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#ffd479';
  ctx.lineWidth = 3;
  ctx.strokeRect(-26, -26, 52, 52);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = 'rgba(255, 212, 121, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-18, -18, 36, 36);
  ctx.restore();
  ctx.fillStyle = '#ffd479';
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PORT MERIDIAN', x, y - 44);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('home station — dock to refuel', x, y + 60);
}

function drawAsteroids(ctx, camera, system, time) {
  ctx.fillStyle = '#6b7280';
  for (const rock of system.asteroids) {
    const x = rock.x - camera.x;
    const y = rock.y - camera.y;
    if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.angle + time * rock.spin * 0.2);
    ctx.beginPath();
    const points = 7;
    for (let i = 0; i < points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const r = rock.radius * (0.75 + 0.25 * Math.sin(rock.seed * 12 + i * 2.4));
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#5d6675';
    ctx.fill();
    ctx.strokeStyle = 'rgba(223, 232, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawAnomalies(ctx, camera, system, time) {
  for (const anomaly of system.anomalies) {
    if (anomaly.scanned) continue;
    const x = anomaly.x - camera.x;
    const y = anomaly.y - camera.y;
    if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
    const pulse = 0.6 + 0.4 * Math.sin(time * 2.2 + anomaly.pulse);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#c4a8ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.fillStyle = '#c4a8ff';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#c4a8ff';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('? SIGNAL', x, y - 26);
  }
}

function drawShip(ctx, camera, ship, time) {
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  const blink = ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting && !blink) {
    const flick = 14 + Math.sin(time * 40) * 5;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flick - 16, 0);
    flame.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 154, 61, 0.8)');
    flame.addColorStop(1, 'rgba(255, 154, 61, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-14 - flick - 16, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a1020';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fd8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawWaypoint(ctx, camera, waypoint, target) {
  if (!waypoint) return;
  const x = waypoint.x - camera.x;
  const y = waypoint.y - camera.y;
  ctx.strokeStyle = 'rgba(126, 240, 212, 0.5)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(camera.shipX, camera.shipY);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = PALETTE.waypoint;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.lineTo(x + 18, y);
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y + 18);
  ctx.stroke();
  if (target) {
    ctx.fillStyle = '#7ef0d4';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`→ ${target.name.toUpperCase()}`, x, y - 26);
  }
}

function drawScanRing(ctx, camera, scan) {
  if (!scan) return;
  const x = scan.x - camera.x;
  const y = scan.y - camera.y;
  const progress = scan.elapsed / scan.duration;
  ctx.strokeStyle = 'rgba(143, 216, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, scan.radius + 14, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(143, 216, 255, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, scan.radius + 14, 0, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, camera, particles) {
  for (const p of particles) {
    const x = p.x - camera.x;
    const y = p.y - camera.y;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawMinimap(ctx, system, ship) {
  const w = 190;
  const h = 126;
  const x0 = VIEW.width - w - 14;
  const y0 = VIEW.height - h - 14;
  ctx.fillStyle = 'rgba(8, 14, 32, 0.78)';
  ctx.strokeStyle = 'rgba(122, 162, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, h, 8);
  ctx.fill();
  ctx.stroke();
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.fillStyle = '#ffd479';
  ctx.beginPath();
  ctx.arc(x0 + system.star.x * sx, y0 + system.star.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const site of system.sites) {
    ctx.fillStyle = site.surveyed ? '#7ef0d4' : site.color;
    ctx.beginPath();
    ctx.arc(x0 + site.x * sx, y0 + site.y * sy, site.surveyed ? 3 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd479';
  ctx.fillRect(x0 + system.station.x * sx - 3, y0 + system.station.y * sy - 3, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + ship.x * sx, y0 + ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.arc(x0 + ship.x * sx, y0 + ship.y * sy, 6.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VELA REACH — CHART', x0 + 8, y0 + 14);
}

/**
 * Draw one frame. `view` is { ship, system, waypoint, target, scan,
 * particles, time, screen } — everything the world needs, nothing it does not.
 */
export function renderGame(ctx, canvas, scale, view) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const camera = cameraFor(view.ship, scale, canvas);
  camera.shipX = view.ship.x - camera.x;
  camera.shipY = view.ship.y - camera.y;
  drawBackground(ctx, camera, view.system, view.time);
  drawOrbitRings(ctx, camera, view.system);
  drawStar(ctx, camera, view.system.star, view.time);
  drawPlanets(ctx, camera, view.system, view.time);
  drawStation(ctx, camera, view.system.station, view.time);
  drawAsteroids(ctx, camera, view.system, view.time);
  drawAnomalies(ctx, camera, view.system, view.time);
  drawWaypoint(ctx, camera, view.waypoint, view.target);
  drawScanRing(ctx, camera, view.scan);
  drawParticles(ctx, camera, view.particles);
  drawShip(ctx, camera, view.ship, view.time);
  drawMinimap(ctx, view.system, view.ship);
}
