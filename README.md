# makefun-stellar-drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jis987/makefun-stellar-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jis987/makefun-stellar-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Stellar Drift — Surveyor of the Outer Reach.** A complete 2D space exploration game in static files: pilot a survey ship across a procedurally generated star system, chart six worlds, mine Aetherium, chase down anomalies, and dock home before the mission clock runs out. Thrust burns fuel, so every route is a decision.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## Play

- **WASD / arrows** — thrust (inertia + drift; fuel burns while thrusting)
- **E** — scan a nearby planet (2 s) / dock at a station (refuel + sell ore)
- **SPACE** — mine a charted planet's ore seam
- **P** — pause · **M** — mute

Mission: chart all 6 worlds, mine 120 Aetherium, dock at Home Station before the 10-minute clock ends. Anomalies (derelict freighter, comet, nebula, precursor artifact) hide around the system — each discovery changes the next move. Sounds are synthesized live with WebAudio; all art is drawn on canvas. No network requests, no build step.

## Layout

- `game/index.html` — the page (canvas + module script)
- `game/src/config.js` — every balance number in one place
- `game/src/random.js` — seeded RNG (mulberry32) and helpers
- `game/src/world.js` — star-system generation: star, planets, stations, anomalies, belts
- `game/src/ship.js` — ship physics, fuel, cargo
- `game/src/input.js` — keyboard + mouse input
- `game/src/audio.js` — synthesized sounds (pad, thrust, scan, discovery, dock)
- `game/src/render.js` — all drawing: system, ship, HUD, log, screens
- `game/src/main.js` — game loop, scanning/mining/docking, win/lose
- `screenshots/` — four real renders of the game (title, flight, discovery, victory)
- `main.ts` — the make.fun hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=coral-badger-64-9878&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
