# meridian-hollow-reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/hadivarp/meridian-hollow-reach/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/hadivarp/meridian-hollow-reach/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**MERIDIAN** — a survey of the Hollow Reach, drawn on vellum.

You are Ines Calder, surveyor to the Cartographers' Hall, sailing the cutter *Meridian* out
from Candle Quay across six arcs of unmapped space. Every leg spends **air** and **days**.
Every world you reach can be scanned from orbit or walked with the rover. Everything you find
goes in the hold — and the hold is worth nothing until it is back at the quay.

**One rule: the deeper the finding, the more it pays — and only a chart brought home pays at all.**

A finding on arc 5 is worth five times the same finding on arc 1, doubled again if it comes up
intact, multiplied again by the chain of consecutive scans that answered. So the whole game is
one question, asked once a leg: *one more arc out, or turn for home while the air still allows
it?* Go too far and the air runs out short of Candle Quay, and the whole hold is lost.

46 worlds on 6 arcs · 14 world kinds, each drawn differently · 128 named findings in 8 classes ·
8 hazards, each with its counter · 12 refits · a 140-day commission.

Plain ES modules on a 2D canvas. No library, no build step, no network request, no asset files:
every planet, surface, rover and letterform is drawn from arithmetic at run time.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

`1`–`9` sail a leg · `S` scan from orbit · `L` land the rover · `H` set course home ·
`SPACE` leave the quay or bring the rover up · `R` a new commission.

## What is where

| file | its one job |
|---|---|
| `game/src/state.js` | the run: phases, sailing, banking, what ends a commission |
| `game/src/chart.js` | the Hollow Reach: arcs, worlds, legs, the way home |
| `game/src/worlds.js` | the 14 world kinds and what each answers to a scan |
| `game/src/findings.js` | the 128 findings in 8 classes, and how deep reaches lean rare |
| `game/src/survey.js` | scanning and landing, and what the Reach does back |
| `game/src/ledger.js` | what a finding is worth, with every term kept for the chart to show |
| `game/src/voyage.js` | air and days, and whether a leg still leaves the way home |
| `game/src/hazards.js` | the 8 hazards and their counters |
| `game/src/refit.js` | the 12 refits Candle Quay sells |
| `game/src/render.js` | composing the four screens |
| `game/src/draw/` | the chart, the worlds, the surface, the ship, the panels, the type |
| `game/src/shots.js` | the staged scenes the screenshots are cut from |

---

<sub>Entered on [make.fun](https://make.fun/?ref=retbc8yy&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
