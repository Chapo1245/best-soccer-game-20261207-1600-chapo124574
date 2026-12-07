[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Chapo1245/best-soccer-game-20261207-1600-chapo124574/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Chapo1245/best-soccer-game-20261207-1600-chapo124574/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Kick-Off Cup — 5v5 Soccer: 4 tactics, 12 pass combos, 3 stamina zones

A complete, original 2D soccer game that plays offline in a desktop browser from its own files. You are BIRU against MERAH across a full 90-minute match: two halves, a running clock, and a full-time result screen with match stats.

## What is in the game

- **5v5 full match** — 1 goalkeeper + 4 outfield players per side, two goals, a marked pitch (penalty boxes, centre circle, corner arcs), a scoreboard and a match clock that runs to full-time.
- **4 tactics** — Balanced, Attacking, Counter, High Press (keys 1–4, switchable mid-match). Each changes the defensive line, how many players press, how many make forward runs, and how fast stamina drains.
- **12 pass combinations** — 3 pass types (X ground, V through ball, C lob) × 4 outfield teammates, with receivers running to meet the ball and interceptions that kill a pass.
- **3 stamina zones** — Fresh, Winded, Spent. Sprinting drains stamina; a Spent player runs visibly slower and shows a red marker.
- **Pressing, tackling and shooting** — defenders press the carrier and poke the ball loose if they stay glued to him; the keeper rushes out, dives at shots and deflects rockets; hold Space to charge a shot.
- **Feel** — ball trail on fast balls, lift on lobs and powerful shots, a crowd that jumps when a goal goes in, a GOAL banner, and synthesized whistle, kick and cheer sounds (WebAudio, no audio files).
- **Stats** — passes completed, shots, shots on target and possession, live in the HUD and summarised at full-time.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` over HTTP). No network needed.

- **WASD / arrows** — move the controlled player (white ring + arrow)
- **X** — ground pass, **V** — through ball, **C** — lob (or click the mouse to pass to the nearest teammate to the click)
- **Space** — hold to charge a shot, release to shoot (aim with the mouse)
- **Shift** — sprint (drains stamina)
- **1–4** — change tactic, **P** — pause, **R** — rematch after full-time

## Structure

One job per file, named for the job:

- `game/src/config.js` — tuning constants (teams, tactics, stamina zones, pass types)
- `game/src/physics.js` — ball and player movement, stamina zones
- `game/src/players.js` — formations, AI steering, pass targeting
- `game/src/pitch.js` — pitch, goals and markings
- `game/src/crowd.js` — the crowd in the stands and its goal reaction
- `game/src/audio.js` — synthesized sounds (WebAudio, no files)
- `game/src/input.js` — keyboard + mouse
- `game/src/match.js` — clock, score, goals, restarts, stats
- `game/src/render.js` — scoreboard, HUD, players, ball, screens
- `game/src/main.js` — game loop, control, AI, passing, shooting

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Entry

Built for the [make.fun bounty “Make the best soccer game”](https://make.fun/bounty/best-soccer-game-20261207-1600) (best-soccer-game-20261207-1600).

<sub>Entered on [make.fun](https://make.fun/?ref=wtacm6ft&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
