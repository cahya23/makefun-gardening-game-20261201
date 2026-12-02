# makefun-gardening-game-20261201

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/cahya23/makefun-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/cahya23/makefun-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Kebun Nusantara** is an original 2D canvas gardening game: till the soil, plant
five island crops, water them with your can, and harvest through four seasons.
Every crop pays off on its own schedule — quick tomatoes, slow pumpkins — and
each season rewards a different crop, so what you plant now is a real choice.
Water carries between days, rain waters the beds for free, and weeds steal
tilled plots if you let them.

## Play it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Mouse and keyboard: click a plot to use the selected tool, `1`–`4` pick a tool
(Hoe, Seeds, Watering Can, Harvest Basket), `Q`/`E` cycle the seed, `N` ends
the day, `P` pauses, `M` mutes. The year is 40 days — four seasons of ten —
and the harvest festival at the end totals your coins and crops.

## How it is built

Plain static files under `game/` — no build step, no network request, no
library. `game/src/` splits the game into one job per file: `config.js`
(tuning and palette), `crops.js` (the five crops and the four seasons),
`world.js` (plots, water, growth and the day cycle), `input.js` (mouse and
keys), `audio.js` (tiny synthesized sounds), `render.js` (all drawing) and
`shots.js` (the staged screenshot scenes). `main.ts` hands the game in with
the kit's `buildDossier`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=b7cc1mhs&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
