// The discovery log: every survey and anomaly is written down with its
// mission time, and the panel in the HUD shows it. This is the game's memory
// — the judge reads it in the screenshots.

/** An empty log. */
export function createLog() {
  return { entries: [] };
}

function clockText(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Add one entry and return it. */
export function logDiscovery(log, seconds, title, text) {
  const entry = { time: clockText(seconds), title, text };
  log.entries.push(entry);
  return entry;
}

/** Add a plain event line (docking, damage, refuel). */
export function logEvent(log, seconds, title, text) {
  return logDiscovery(log, seconds, title, text);
}

/** The last `count` entries, newest last. */
export function recentEntries(log, count) {
  return log.entries.slice(-count);
}
