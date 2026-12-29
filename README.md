# best-curling-game-20261228-2125

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/shangenb666/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/shangenb666/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**The Broom Decides Who Sleeps in the House** — a complete top-down curling
game in the browser. You throw the RED stones; a Yellow skip with a plan
(draw, guard, freeze, take-out, hammer-aware) throws the rest. Four ends,
six stones each, last stone — the hammer — to the team that did not score.

## How it plays

- **Aim** with the mouse or ←/→; the dotted line simulates the real friction
  and curl, so the bend you see is the bend you get.
- **Handle** with Q/E: in-turn curls down, out-turn curls up, and the curl
  bites harder as the stone slows, the way granite actually behaves.
- **Weight**: hold SPACE or the mouse to charge from hog-line weight through
  draw-to-the-button to take-out weight; release to deliver from the hack.
- **Sweep**: while your stone runs, hold SPACE or the mouse and your two
  sweepers scrub the ice in front of it — it travels farther and holds its
  line, leaving a glossy brush trail on the sheet.
- Stones collide near-elastically (take-outs and raises both work), and are
  removed past the back line, off the sheet, or short of the hog line.
- Only the team with the closest stone to the button scores, one point per
  counting stone (gold-ringed). Blank ends keep the hammer. The scoreboard
  always shows the end, the score, who holds the hammer, stones left, and
  who currently sits shot stone.
- Synthesized rink audio, no files: stone rumble, granite click, broom
  swish, scoring chime (one rising note per point).
- Screenshot scenes are built into the game: `?shot=1..4` freezes four
  real match states (sweeping in, aiming the draw, the take-out, end
  scored) exactly as the screenshots in `screenshots/` show them.

## Run it

```sh
node serve.ts            # then open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome — static files only,
no network request, keyboard and mouse.

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`, copied from the kit unchanged.

## Layout

- `game/index.html` — the page; canvas, no external requests
- `game/src/config.js` — sheet geometry, house rings, match rules, physics constants
- `game/src/physics.js` — friction, curl, sweeping, collisions, hog/back-line rules, scoring
- `game/src/ai.js` — the Yellow skip: shot choice and delivery error
- `game/src/render.js` — arena, pebbled ice, stones, sweepers, brush trail, HUD
- `game/src/audio.js` — synthesized rumble, click, swish and chime
- `game/src/main.js` — match flow, input, end/hammer bookkeeping, screenshot scenes
- `screenshots/` — four real renders of the game's own code (`?shot=1..4`)
- `vendor/makefun-game.ts` — the kit library, unchanged
