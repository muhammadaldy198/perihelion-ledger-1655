# Perihelion Ledger — 36 Systems, 144 Sites, 60 Relics, 90 Days

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/muhammadaldy198/perihelion-ledger-1655/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/muhammadaldy198/perihelion-ledger-1655/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete offline space exploration game for desktop browser, keyboard and mouse.
Entry for the [make.fun bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

You captain the survey ship SS Ledger on a 90-day charter across six regions and
36 star systems. Chart every system or recover all 60 buried relics before the
charter expires — and keep the hull in one piece while you do it.

## How to play

Open `game/index.html` in a desktop browser. No network, no build step.

- **Star Chart (1)** — click a star to plot distance, fuel, transit days and lane
  hazards, then travel. Gas giants refund fuel on a gravity assist; storm lanes
  damage the hull. Scan the system you orbit for science, then land the rover.
- **Rover Surface (2)** — drive with WASD or arrow keys across a 16×10 surface
  grid. Recover relics, survey 4 sites per system (144 total), bag xenobotany
  samples and crystal clusters, and steer clear of red fissures. Battery is
  finite; launch back to orbit when the hold is full.
- **Atlas Codex (3)** — all 36 systems in one ledger grid; click a card to plot
  a course toward it.
- **Refit Yard (4)** — six upgrade lines (engine, plating, scanner, rover
  battery, salvage rig, storm shielding), plus dock refuel, repair and science
  data sales.

Six contracts pay credits automatically as you chart, scan, land and recover.
Resources tracked throughout: day, fuel, hull, credits, science, relics,
charted systems and sites found, with a running discovery log.

Win: chart all 36 systems or recover 60 relics. Lose: hull reaches 0 or Day 90
passes. Pause with `P`, help with `H`, sound with `M` (generated WebAudio).

## Screenshots

![Star chart](screenshots/1-star-chart.jpg)
![Rover surface](screenshots/2-rover-surface.jpg)
![Atlas codex](screenshots/3-atlas-codex.jpg)
![Refit yard](screenshots/4-refit-yard.jpg)

## Layout

- `game/` — the static game (`index.html`, `style.css`, `game.js`), no dependencies.
- `screenshots/` — four real renders of the game at 1280×800.
- `main.ts` — Node 22 hand-in: copies `game/` and `screenshots/` to
  `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` via
  `vendor/makefun-game.ts`.
- `LICENSE` — MIT.
