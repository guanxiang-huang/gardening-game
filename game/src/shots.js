// Bramblewick Garden — staged scenes for the screenshots: each shot sets
// the garden to a fixed, lively state so the pictures show the game at its
// best: beds at several growth stages, the watering can in hand, the seed
// and harvest inventories, and the season calendar on screen.
import { createGame } from './world.js';

// Plant a deterministic mix across the beds: every stage 0..4 visible.
function mixedBeds(game, plan) {
  const cropCycle = ['radish', 'lettuce', 'pea', 'carrot', 'strawberry', 'tomato', 'corn', 'pumpkin'];
  let k = 0;
  for (const { bed, col, plot } of plan) {
    const cropId = cropCycle[k % cropCycle.length];
    const stage = plan[k].stage;
    plot.crop = cropId;
    plot.progress = stage === 4 ? 1 : stage / 5 + 0.08;
    plot.moisture = 35 + ((k * 17) % 60);
    plot.pest = plan[k].pest === true;
    plot.withered = false;
    k += 1;
  }
}

function fillPlan(game, stages) {
  const plan = [];
  game.beds.forEach((bed, b) => bed.forEach((plot, i) => plan.push({ bed: b, col: i, plot, stage: stages[(b * 6 + i) % stages.length], pest: false })));
  return plan;
}

export function stageShot(name, seed = 1) {
  const game = createGame(seed);
  game.coins = 128;
  game.seeds = { radish: 4, lettuce: 3, pea: 2, carrot: 5, strawberry: 2, tomato: 3, corn: 1, pumpkin: 2 };
  game.tool = 'water';
  game.selectedCrop = 'tomato';

  if (name === 'cover') {
    // Summer, day 9: the richest single frame — every stage, a ripe row,
    // one aphid to shoo, a basket with produce, sun shining.
    game.day = 9;
    game.weather = 'sunny';
    game.tomorrow = 'cloudy';
    game.earned = 214;
    game.harvestedCount = 11;
    game.harvest = { tomato: 3, carrot: 2, strawberry: 2 };
    const plan = fillPlan(game, [0, 1, 2, 3, 4, 2]);
    plan[4].pest = true;
    mixedBeds(game, plan);
  } else if (name === 'spring') {
    // Spring, day 3: young garden in the rain, fresh sprouts and seedlings.
    game.day = 3;
    game.weather = 'rain';
    game.tomorrow = 'sunny';
    game.coins = 52;
    game.earned = 18;
    game.harvestedCount = 0;
    game.harvest = {};
    const plan = fillPlan(game, [0, 1, 0, 1, 2, 1]);
    mixedBeds(game, plan);
    for (const { plot } of plan) plot.moisture = 100;
  } else if (name === 'autumn') {
    // Autumn, day 18: pumpkins and corn ripe, basket full, market paying.
    game.day = 18;
    game.weather = 'cloudy';
    game.tomorrow = 'rain';
    game.earned = 402;
    game.harvestedCount = 26;
    game.harvest = { pumpkin: 4, corn: 3, carrot: 5, radish: 2 };
    game.upgrades.scarecrow = true;
    game.upgrades.beehive = true;
    const plan = fillPlan(game, [4, 3, 4, 2, 4, 3]);
    mixedBeds(game, plan);
  } else if (name === 'festival') {
    // The year is done: the festival screen, three stars, a full record.
    game.day = 28;
    game.weather = 'sunny';
    game.earned = 586;
    game.harvestedCount = 41;
    game.plantedCount = 52;
    game.wateredCount = 63;
    game.pestsShooed = 9;
    game.stars = 3;
    game.over = true;
    const plan = fillPlan(game, [4, 4, 3, 4, 2, 4]);
    mixedBeds(game, plan);
  }
  return game;
}

export function shotScreen(name) {
  return name === 'festival' ? 'festival' : 'play';
}
