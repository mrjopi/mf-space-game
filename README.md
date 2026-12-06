# Starfall Prospector — Survey of the Vela Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mrjopi/mf-space-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mrjopi/mf-space-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

An entry for the [make.fun best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200).

## The game

You are the lone survey pilot of the Vela Reach. Seven worlds wait out there, each holding something worth finding. Fuel is finite, the asteroid belt is unkind, and every burn is a decision. Survey all seven worlds — then bring the ship home to Port Meridian.

- **Fly**: WASD / arrow keys thrust (inertia flight — burns are decisions), Space brakes, click anywhere to set a nav waypoint and let the autopilot burn toward it.
- **Scan**: press E (or click a nearby world) to scan it. A scan takes 2 seconds of holding position and costs fuel.
- **Decide**: thrust burns fuel; docking at Port Meridian refuels; the gas giant Gale Spire refills your tanks when surveyed. Asteroids damage the hull. Three anomaly signals pay bonus credits.
- **Win / lose**: survey all 7 sites and dock at Port Meridian to complete the survey. Run out of fuel adrift, or lose the hull in the belt, and the survey is lost.

Everything is original: the system, the worlds, the art, the sounds (synthesized live with WebAudio — no audio files). The game is plain static files under `game/` with no build step and no network request: serve `game/` with any static server and open `index.html` in a desktop browser.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the playable game: `index.html` plus `src/` modules, one job each (`world` builds the system, `ship` flies it, `game` runs the rules, `render` draws it, `input` reads keys and mouse, `log` keeps the discovery log, `audio` synthesizes sound, `shots` stages the screenshot scenes).
- `screenshots/` — 4 real renders of the game's own code: the cover (mid-survey), the title screen, a scan landing, and the completed survey.

## Play it locally

```sh
node serve.ts   # serves game/ on localhost:8080 — or use any static server
```

Or run the hand-in program to build the output yourself:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT. See [LICENSE](LICENSE).
