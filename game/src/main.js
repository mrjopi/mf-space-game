// Bootstrap: build the game, wire the DOM, run the loop. The simulation lives
// in game.js; this file only shows it, reads input and updates the HUD.

import { VIEW, STEP, SHIP, SURVEY_TARGET } from './config.js';
import { createGame, resetGame, stepGame, startScan, missionScore } from './game.js';
import { createInput, thrustVector, isBraking, bindInput } from './input.js';
import { fitCanvas, renderGame, cameraFor } from './render.js';
import { stageShot } from './shots.js';
import { unlockAudio, blip } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 1000000000);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame(shot ? 7 : seed);
const input = createInput();
let scale = 1;
let frozen = false;
let lastScanShownAt = -100;

const el = (id) => document.getElementById(id);
const hud = {
  fuelFill: el('fuelFill'), fuelNum: el('fuelNum'),
  hullFill: el('hullFill'), hullNum: el('hullNum'),
  oreNum: el('oreNum'), crystalNum: el('crystalNum'),
  creditNum: el('creditNum'), clockNum: el('clockNum'),
  surveyNum: el('surveyNum'), logList: el('logList'),
  scanCard: el('scanCard'), scanTitle: el('scanTitle'),
  scanSub: el('scanSub'), scanText: el('scanText'),
  scanYield: el('scanYield'), scanFill: el('scanFill'),
  titleScreen: el('titleScreen'), endScreen: el('endScreen'),
  endTitle: el('endTitle'), endSub: el('endSub'),
  endText: el('endText'), endScore: el('endScore'),
  status: el('status'),
};

function screenToWorld(clientX, clientY) {
  const camera = cameraFor(game.ship, scale, canvas);
  return { x: clientX / scale + camera.x, y: clientY / scale + camera.y };
}

function pickTarget(worldX, worldY) {
  let best = null;
  let bestD = 110;
  const consider = (thing) => {
    const d = Math.hypot(thing.x - worldX, thing.y - worldY);
    if (d < bestD + thing.radius) { bestD = d; best = thing; }
  };
  for (const site of game.system.sites) if (!site.surveyed) consider(site);
  for (const anomaly of game.system.anomalies) if (!anomaly.scanned) consider(anomaly);
  return best;
}

bindInput(input, canvas, screenToWorld, (worldX, worldY) => {
  const hit = pickTarget(worldX, worldY);
  if (hit) {
    const dist = Math.hypot(hit.x - game.ship.x, hit.y - game.ship.y) - hit.radius;
    if (dist < SHIP.scanRange) input.scanPressed = true;
  }
  return hit;
});

function clockText(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateHud() {
  const ship = game.ship;
  hud.fuelFill.style.width = `${ship.fuel}%`;
  hud.fuelNum.textContent = String(Math.round(ship.fuel));
  hud.hullFill.style.width = `${ship.hull}%`;
  hud.hullNum.textContent = String(Math.round(ship.hull));
  hud.oreNum.textContent = String(ship.ore);
  hud.crystalNum.textContent = String(ship.crystal);
  hud.creditNum.textContent = String(ship.credits);
  hud.clockNum.textContent = clockText(game.time);
  hud.surveyNum.textContent = `${game.surveyed} / ${SURVEY_TARGET}`;
  const entries = game.log.entries.slice(-5);
  hud.logList.innerHTML = entries.map((e) =>
    `<li><span class="t">${e.time}</span><br><span class="h">${e.title}</span> — ${e.text}</li>`).join('');
  // The scan card: live progress while scanning, the result for a while after.
  if (game.scan) {
    const scan = game.scan;
    hud.scanCard.style.display = 'block';
    hud.scanTitle.textContent = `SCANNING ${scan.target.name.toUpperCase()}`;
    hud.scanSub.textContent = `${scan.kind === 'site' ? scan.target.kind.toUpperCase() : 'ANOMALY'} — HOLD POSITION`;
    hud.scanText.textContent = 'Resolving spectra…';
    hud.scanYield.textContent = '';
    hud.scanFill.style.width = `${Math.round((scan.elapsed / scan.duration) * 100)}%`;
    lastScanShownAt = game.time;
  } else if (game.lastScan && game.time - lastScanShownAt < 6) {
    const result = game.lastScan;
    hud.scanCard.style.display = 'block';
    hud.scanTitle.textContent = result.title.toUpperCase();
    hud.scanSub.textContent = result.sub;
    hud.scanText.textContent = result.text;
    hud.scanYield.textContent = result.yieldText;
    hud.scanFill.style.width = '100%';
  } else {
    hud.scanCard.style.display = 'none';
  }
  hud.status.textContent =
    `Fuel ${Math.round(ship.fuel)}, hull ${Math.round(ship.hull)}, ${game.surveyed} of ${SURVEY_TARGET} sites surveyed, ${ship.credits} credits.`;
}

function showEnd() {
  const score = missionScore(game);
  if (game.screen === 'victory') {
    hud.endTitle.textContent = 'SURVEY COMPLETE';
    hud.endSub.textContent = 'THE VELA REACH IS MAPPED';
    hud.endText.textContent =
      `All seven worlds surveyed and the ship is home at Port Meridian. The log holds ${game.log.entries.length} entries — ferrite, biomatter, salvage, helium-3, cryo crystals, a precursor artifact and ember spores. The Reach is open for business.`;
  } else {
    hud.endTitle.textContent = 'SURVEY LOST';
    hud.endSub.textContent = 'THE REACH KEEPS WHAT IT FINDS';
    hud.endText.textContent = game.defeatReason;
  }
  hud.endScore.textContent = `SCORE ${score}  ·  ${game.surveyed}/7 SURVEYED  ·  ${game.ship.credits} CREDITS`;
  hud.endScreen.classList.remove('hidden');
}

function launch() {
  if (game.screen !== 'title') return;
  unlockAudio();
  game.screen = 'playing';
  hud.titleScreen.classList.add('hidden');
  blip(440, 0.12, 0.05);
}

function restart() {
  resetGame(game, Math.floor(Math.random() * 1000000000));
  hud.endScreen.classList.add('hidden');
  hud.titleScreen.classList.add('hidden');
  game.screen = 'playing';
  lastScanShownAt = -100;
}

el('launchBtn').addEventListener('click', launch);
el('againBtn').addEventListener('click', restart);

function resize() {
  const fit = fitCanvas(canvas);
  scale = fit.scale;
}
window.addEventListener('resize', resize);
resize();

// Screenshot scenes: stage the real simulation, then freeze the frame.
if (shot) {
  const staged = stageShot(shot, game);
  frozen = true;
  if (staged.screen === 'title') {
    hud.titleScreen.classList.remove('hidden');
  } else {
    hud.titleScreen.classList.add('hidden');
    if (staged.screen === 'victory' || staged.screen === 'defeat') showEnd();
    if (staged.freezeCard && game.lastScan) lastScanShownAt = game.time;
    // The cover shot is mid-survey: keep the scan card closed so the ship,
    // the waypoint and the world it is flying through stay visible.
    if (shot === 'survey') lastScanShownAt = -100;
  }
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!frozen) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (input.launchPressed) {
        input.launchPressed = false;
        launch();
      }
      if (input.restartPressed) {
        input.restartPressed = false;
        if (game.screen === 'victory' || game.screen === 'defeat') restart();
      }
      const stepInput = {
        thrust: game.screen === 'playing' ? thrustVector(input) : { x: 0, y: 0 },
        braking: isBraking(input),
        scanPressed: input.scanPressed,
      };
      input.scanPressed = false;
      const before = game.screen;
      stepGame(game, stepInput, STEP);
      if (game.screen !== before && (game.screen === 'victory' || game.screen === 'defeat')) showEnd();
    }
  }
  updateHud();
  renderGame(ctx, canvas, scale, {
    ship: game.ship,
    system: game.system,
    waypoint: game.waypoint,
    target: game.target,
    scan: game.scan,
    particles: game.particles,
    time: game.time,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for automated playtests: state, and the real scan action.
window.__prospector = { game, input, startScan: () => startScan(game), version: '1.0.0' };
