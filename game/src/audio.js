// Sound, synthesized live with WebAudio: no audio files, no network. Every
// call is guarded, so a browser without audio (or a headless screenshot run)
// plays silent instead of throwing.

let context = null;

function audioContext() {
  if (context) return context;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
    return context;
  } catch {
    return null;
  }
}

/** Unlock audio on the first user gesture (browsers require one). */
export function unlockAudio() {
  const ctx = audioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** A short sine blip at `freq` Hz, `duration` seconds, quiet. */
export function blip(freq, duration = 0.12, volume = 0.05) {
  const ctx = audioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Silent is fine.
  }
}

/** The discovery chime: three rising notes. */
export function discoveryChime() {
  blip(523, 0.16, 0.06);
  window.setTimeout(() => blip(659, 0.16, 0.06), 110);
  window.setTimeout(() => blip(784, 0.3, 0.07), 220);
}

/** A low warning buzz for danger and low fuel. */
export function alarmBuzz() {
  blip(140, 0.25, 0.08);
  window.setTimeout(() => blip(110, 0.25, 0.08), 160);
}
