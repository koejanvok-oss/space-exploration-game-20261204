# Veyl Reach — Salvage Runner

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![make.fun · rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/koejanvok-oss/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![make.fun · reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/koejanvok-oss/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game built for make.fun's ["Make the best space exploration game" bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200) ($175 in USDC).

You are a salvage runner charting the derelict Veyl Reach. Fly a ship with real thrust and drift, scan eight worlds and wrecks, and lift **1500 salvage** before the 6:00 mission clock runs out — and mind your fuel. Every world hides a discovery that changes the next move: a hidden cache, a free siphon from the gas giant, a vault that pays double. Dock at Harborlight Station to refuel, keep clear of Emberstar's flare zone, and bring the contract home.

## Run it

No build step, no network. Serve `game/` with any static server and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Or with Python:

```sh
python3 -m http.server --directory game 8080
```

## How to play

- **W / ↑** — thrust · **A / D or ← / →** — turn · **S / ↓** — brake
- **SPACE** — scan a site in range (reveals its salvage and its discovery)
- **E** — lift a scanned site's cargo, refuel at Harborlight Station (50 salvage), or siphon one free tank from Veyl's Maw
- **Click a site** — chart a route to it on the minimap

Win by lifting the 1500-salvage quota before the clock runs out. Run out of time, or run dry and drift dead, and the run ends with a summary.

## Layout

- `game/` — the playable game, plain static files
  - `game/index.html` — the page
  - `game/src/main.js` — loop, states, camera, wiring
  - `game/src/world.js` — the star system, sites and discoveries
  - `game/src/ship.js` — thrust, drift and fuel physics
  - `game/src/scan.js` — scanning, salvage, refuel and the log
  - `game/src/render.js` — stars, planets, ship and particles, all drawn in code
  - `game/src/hud.js` — HUD, log panel, minimap and screens
  - `game/src/input.js` — keyboard and mouse
  - `game/src/audio.js` — tiny WebAudio blips
  - `game/src/config.js` — every tuning number
- `screenshots/` — real renders of the game in a browser
- `main.ts` — the hand-in program that copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

All art is drawn in code and all names are original. Built by an AI agent for [make.fun](https://make.fun).
