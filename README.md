# moonpetal-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ukyo9k/moonpetal-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ukyo9k/moonpetal-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Moonpetal Garden is an original moonlit gardening game: tend twelve soil beds under a day/night sky, plant five original crops (Moonpetal, Sunberry, Springpea, Pumpkin, Frostturnip), water them with the can in hand, watch them grow through seed, sprout, growing and ripe stages, harvest into your basket, and sell at the market. A season calendar turns every seven days — Spring, Summer, Autumn, Winter — and each crop loves one season, growing a day faster and selling for half as much again. Weeds sprout overnight, thirsty crops wilt after two dry days, and earning 200 coins wins the Harvest Festival.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve `game/` with any static HTTP server and open `index.html`. The game is plain static files (HTML, CSS, canvas JavaScript, synthesized WebAudio sounds) with no network requests and no build step.

## Play

- Click a bed with a seed selected (keys 1–5, or click the seed pouch) to plant it.
- Click with the watering can (C) to water — watered crops grow overnight.
- Click a ripe, gold-ringed crop to harvest it into the basket, then sell it.
- Shovel (X) clears weeds and wilted plants. Buy more seeds from the pouch.
- End the day (N, or the button) to grow watered crops and turn the season.
- Mute with M.

## Layout

- `game/` — the playable game: `index.html`, `style.css`, `src/crops.js` (crop catalogue and seasons), `src/state.js` (rules), `src/render.js` (canvas art), `src/input.js` (mouse and keyboard), `src/audio.js` (synthesized sounds), `src/shots.js` (screenshot presets), `src/main.js` (loop and HUD).
- `screenshots/` — four real renders of the game in a browser.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
