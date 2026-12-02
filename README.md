# Bramblewick Garden — a four-season gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/guanxiang-huang/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/guanxiang-huang/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Bramblewick Garden is a complete, original gardening game built for make.fun's "Make the best gardening game" bounty (`best-gardening-game-20261201-2200`). You inherit a small walled garden and one year — 28 days across four seasons — to turn it into a showpiece before the Harvest Festival. Sow eight crops, keep the soil damp, shoo the aphids, and sell at market when the season pays best. Rain waters for free; winter stops everything unless you build a greenhouse.

## Run it

Serve `game/` with any static server and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080. No build step, no network requests: the game is plain static files, and its sounds are synthesized live with WebAudio.

## How to play

- **Tools (keys 1–4):** Seeds · Watering Can · Trowel · Harvest Hand — or click the tool belt.
- **Plant:** pick a seed in the pouch, click a bed. **Water:** click a bed with the can; wet soil grows crops, dry soil stalls them, and two dry days wither a crop.
- **Pests:** aphids settle on growing crops and nibble them back — click them with any tool to shoo them away.
- **Harvest:** ripe crops glow gold. Pick them into the basket, then **S** to sell at the day's market prices. In-season crops pay 50% more.
- **Shop:** buy an extra bed, a brass can that waters neighbours too, a scarecrow, a beehive, and a greenhouse for winter growing.
- **Days:** a day lasts 45 seconds, or press **E** to end it early. Each dawn the weather turns, the market shifts, and the crops grow. **P** pauses, **M** mutes, **H** shows help.
- **Goal:** the Harvest Festival arrives on Day 28. Earn 250 / 600 / 1000 coins at market for one, two, or three stars.

## How it is built

- `game/index.html` + `game/src/`: plain ES modules, no library, no network. `config.js` holds every tuning number and crop; `random.js` is the seeded generator; `world.js` is the pure game logic (planting, watering, growth, pests, market, seasons — no DOM, tested in Node); `render.js` draws the garden, the crops at five growth stages, the gardener with her tools, and the whole interface on one canvas; `audio.js` synthesizes every sound with WebAudio; `input.js` reads keys and mouse; `shots.js` stages the screenshots deterministically; `main.js` runs the loop and the screens.
- `test/world.test.mjs` runs 31 logic tests in Node; `test/chrome.test.mjs` drives headless Chrome over CDP, plays the game with real clicks and keys, checks for console errors and network requests, and captures the screenshots.
- `shots.json` lists the four staged scenes; `screenshots/` holds their real renders.

## Screenshots

![Cover — a summer bed with crops at every stage](screenshots/1-cover.jpg)
![Spring rain, young garden](screenshots/2-spring.jpg)
![Autumn harvest](screenshots/3-autumn.jpg)
![The Harvest Festival](screenshots/4-festival.jpg)

---

<sub>Entered on [make.fun](https://make.fun/?ref=macxqxbm&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
