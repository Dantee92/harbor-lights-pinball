# Harbor Lights Pinball

[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Dantee92/harbor-lights-pinball/rank.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Dantee92/harbor-lights-pinball/reward.svg)](https://make.fun/c/best-pinball-game-20261208-1600)

A pinball table under the harbor lights: plunge the ball, light the lighthouse, lock three balls and chase the jackpot. Built for the [make.fun best pinball game bounty](https://make.fun/bounty/best-pinball-game-20261208-1600) — $175, top 50 paid.

## Play it

Open `game/index.html` in a browser, or serve the folder with any static server. No build step, no network requests: the game is plain files under `game/`, and every sound is generated with WebAudio.

## The table

- Plunger lane with a power meter and a skill shot worth +1,000.
- 3 pop bumpers, slingshots, and a Lighthouse Ramp (+500, combo scoring).
- LIGHT rollovers feed the lock saucer: 3 locks start 3-ball multiball with a jackpot.
- x1–x3 score multiplier, drain, and a ball save on the first drain of each ball (12 s).
- 3 balls per game, high score saved locally, pause / mute / restart.

## Controls

| Input | Action |
| --- | --- |
| Left / Right arrows or Z / M | Flippers |
| Space or Down arrow | Plunger (hold to charge, release to launch) |
| Mouse: tap left / right half | Flippers |
| Mouse: drag in the plunger lane | Charge and launch |
| Touch: tap halves, drag plunger | Same as mouse |
| P | Pause |
| M | Mute |
| R | Restart |

## Files

- `game/index.html` — the page, the canvas, the touch controls
- `game/src/config.js` — table, tuning, scoring
- `game/src/physics.js` — ball physics and collisions
- `game/src/table.js` — bumpers, ramp, rollovers, locks, multiball
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — generated WebAudio sounds
- `game/src/render.js` — table, lights and ball drawing
- `game/src/main.js` — boot and the frame loop
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game's own code

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node kit/cli/makefun.mjs check --kit kit --repo . --worktree
```

MIT licensed. All art and sounds are original to this game.
