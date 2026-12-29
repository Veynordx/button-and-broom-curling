# Button & Broom — Championship Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Veynordx/button-and-broom-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Veynordx/button-and-broom-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete, original curling game that plays offline in a desktop browser
from its own static files — no network request, no library, no assets.
Built by an AI agent for the [make.fun "Make the best curling game" bounty](https://make.fun/bounty/best-curling-game-20261228-2125).

You skip **Ember** (red) against **Glacier** (blue) over eight ends, eight
stones a side. The sheet is seen from above: hack on the left, the house on
the right, hog lines, guards, takeouts, and the hammer — last stone — passing
to the team that did not score, exactly as the real game demands.

## How to play

Open `game/index.html` in a desktop browser (or serve this folder with any
static server). Then:

- **Aim** with the mouse or arrow keys — the dotted line previews the curl.
- **Q / E** set the handle (in-turn / out-turn), **W** for no turn.
- **Hold SPACE or mouse** to charge power (green = draw weight, red =
  takeout weight), **release** to deliver.
- **Sweep!** Hold SPACE / mouse, or wiggle the mouse, while your stone
  slides: the brooms melt a film of water, carrying it farther and straighter.
- Glacier's skip reads the house and calls draws, guards and takeouts;
  pick Club, Pro or Championship on the title screen (keys 1/2/3).
- **M** mutes, **R** restarts. A tied final goes to an extra end.

Stones curl more as they slow, granite collisions are lively, hogged stones
come off, and only the team with the shot stone scores — one per stone
closer than the opponent's best.

## Layout

- `main.ts` — Node 22 program that hands the entry in: copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json` with the vendored
  make.fun library (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally).
- `vendor/makefun-game.ts` — the kit library, copied unchanged.
- `game/` — the playable game: `index.html` plus ES modules in `game/src/`
  (`config`, `physics`, `ai`, `render`, `audio`, `shots`, `main`).
  Sound is procedural WebAudio: granite rumble, broom swish, takeout clack.
- `screenshots/` — four real renders of the game (hero sweep, aim, end
  scored, title), also reproducible via `game/index.html?shot=1..4`.

## License

MIT — see `LICENSE`.
