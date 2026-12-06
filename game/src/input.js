// Keyboard and mouse: WASD/arrows thrust, Space brakes, E scans, a click
// sets a nav waypoint (the autopilot burns toward it), a click on a planet
// targets it. All input is read as a plain state object each step.

/** Fresh input state. */
export function createInput() {
  return {
    keys: new Set(),
    waypoint: null, // {x, y} in world coordinates, or null
    target: null, // a site or anomaly object, or null
    scanPressed: false,
    restartPressed: false,
    launchPressed: false,
  };
}

const THRUST_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

/** Thrust vector from the keys held down, each component in -1..1. */
export function thrustVector(input) {
  let x = 0;
  let y = 0;
  for (const key of input.keys) {
    const dir = THRUST_KEYS[key];
    if (dir) { x += dir[0]; y += dir[1]; }
  }
  return { x, y };
}

export function isBraking(input) {
  return input.keys.has('Space');
}

/**
 * Wire the canvas and window to `input`. `toWorld` converts a client pixel to
 * world coordinates; `pickTarget` returns the site/anomaly at a world point.
 * Returns a cleanup function.
 */
export function bindInput(input, canvas, toWorld, pickTarget) {
  const onKeyDown = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.code === 'KeyE' && !event.repeat) input.scanPressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartPressed = true;
    if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat) input.launchPressed = true;
    input.keys.add(event.code);
  };
  const onKeyUp = (event) => input.keys.delete(event.code);
  const onBlur = () => input.keys.clear();
  const onClick = (event) => {
    const rect = canvas.getBoundingClientRect();
    const world = toWorld(event.clientX - rect.left, event.clientY - rect.top);
    const hit = pickTarget(world.x, world.y);
    if (hit) {
      input.target = hit;
      input.waypoint = { x: hit.x, y: hit.y };
    } else {
      input.target = null;
      input.waypoint = world;
    }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('click', onClick);
  };
}
