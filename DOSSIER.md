# DOSSIER — Bramblewick Garden

A complete, original gardening game that runs in a desktop browser from
static files, with no network request. Built for make.fun's "Make the best
gardening game" bounty (`best-gardening-game-20261201-2200`, $100, 50 paid
places, entries close 2026-12-02T22:00:00Z).

## The game

Bramblewick Garden gives the player a walled garden and a 28-day year —
seven days in each of four seasons — ending in the Harvest Festival. Eight
crops (radish, lettuce, garden pea, carrot, strawberry, tomato, sweet corn,
pumpkin) grow on different schedules and love different seasons. The player
sows seeds from the pouch, waters with the can, shoos aphids with the trowel,
picks ripe crops into the basket, and sells at a market whose prices shift
daily and pay 50% more for in-season crops. Rain waters every bed for free;
soil moisture carries between days; two dry days wither a crop. The shop
sells an extra bed, a brass can, a scarecrow, a beehive, and a greenhouse
that keeps crops growing through winter. Festival stars at 250 / 600 / 1000
lifetime earned coins.

## What makes it a gardening game

- **Beds with crops at several stages of growth**: 18 plots (24 with the
  extra bed) across three beds, each crop drawn at five visible stages, ripe
  crops ringed in gold and labelled RIPE!
- **A watering can in hand**: the gardener at the tool belt holds the
  selected tool, the cursor carries it over the beds, and watering throws
  droplets and sparkles.
- **A seed and harvest inventory**: the seed pouch lists all eight crops
  with counts and prices; the harvest basket lists what was picked with the
  day's market price; selling pays coins with a chime.
- **The season's calendar on screen**: a 28-cell year strip in the top bar,
  today ringed, seasons coloured and labelled, with the current weather and
  tomorrow's forecast beside it.

## Depth and choices

- Crops pay off on different schedules (2-day radishes vs 7-day pumpkins),
  water and soil moisture carry between days, and every planting is a choice
  between a quick crop now and a slow crop the season rewards.
- Pests, withering, rain, and a shifting market force the player to tend
  the garden every day rather than plant and wait.
- Five upgrades change the strategy: more beds, wider watering, fewer
  pests, faster growth, winter growing.

## Engineering

- Plain ES modules under `game/src/`, one clear job per file, no library,
  no build step, no network request. All art is canvas vector drawing; all
  sound is synthesized WebAudio.
- `world.js` is pure logic with no DOM: 31 Node tests in `test/world.test.mjs`
  cover planting, watering, growth, pests, withering, winter, market,
  upgrades, the festival, and a scripted full-year playthrough (earned 1304
  coins, 153 crops, 3 stars).
- `test/chrome.test.mjs` drives headless Chrome over CDP: 21 checks —
  title screen, click-to-start, seed select, plant, water, harvest, sell,
  end day, pause, frame variety, zero console errors, zero exceptions, zero
  external network requests — plus the four screenshots, each a real render
  of the game's own code at 1280×720, all under 256 KiB.

## Originality

Every name, crop, character, piece of art and sound in the game is original
work made for this entry. No commercial game's characters, art, music or
names are used.
