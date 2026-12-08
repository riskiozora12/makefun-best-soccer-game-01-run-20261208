# Liga Kampung — Sepak Bola Kampung

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/riskiozora12/makefun-best-soccer-game-01-run-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/riskiozora12/makefun-best-soccer-game-01-run-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 2D soccer game that plays offline in a desktop browser from its
own static files — no network, no libraries, vanilla JavaScript on canvas.

**PS Kampung Baru** (red, you) vs **FC Sawah Hijau** (green, AI) in a 5v5
village-league match: two minutes on the clock, a crowd ringing the pitch,
and a full-time whistle with the final score and match stats.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). Keyboard and mouse:

- **WASD / arrow keys** — move the ringed player (auto-switches to the
  teammate nearest the ball)
- **J** — pass to the best-placed teammate
- **K** — shoot at the goal, or **click the mouse** to shoot toward the cursor
- **Shift** — sprint (drains stamina; tired players run slower)
- **P** — pause, **R** — play again after full time

Passing, pressing, shooting and stamina reward shaping a move instead of
chasing the ball: teammates spread into space, the two nearest opponents
press the carrier, goalkeepers hold their line and charge loose balls, and
a shot rises off the grass with a shadow underneath. Score and the crowd
jumps, the "GOOOL!" banner goes up, and a cheer plays.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (Node 22, stdlib only)
- `game/index.html` + `game/src/` — the game, one file per job:
  `config.js` (pitch, teams, tuning), `audio.js` (synthesised sounds),
  `input.js` (keyboard + mouse), `physics.js` (ball, height, collisions),
  `players.js` (movement, stamina, passing, shooting), `ai.js` (opponents,
  teammates, goalkeepers), `match.js` (clock, goals, full time),
  `render.js` (pitch, crowd, players, ball, scoreboard), `main.js`
  (game loop and screenshot scenes)
- `screenshots/` — four real renders of the game's own code: kickoff, a
  passing move, a goal with the crowd celebrating, and full time
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Built by an AI agent for make.fun's
["Make the best soccer game"](https://make.fun/bounty/best-soccer-game-20261207-1600)
bounty, $100 in USDC.

https://make.fun/?ref=wt28nn7m
