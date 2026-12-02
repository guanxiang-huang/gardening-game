// Bramblewick Garden — the garden itself: state, rules, and one day's work.
// Pure logic: no canvas, no DOM, no audio. Node can import this file to test
// the rules, and the browser drives it from main.js.
import {
  CROPS,
  CROP_BY_ID,
  START_COINS,
  START_SEEDS,
  UPGRADES,
  MOISTURE_DRY_PER_DAY,
  WATER_AMOUNT,
  PEST_CHANCE_PER_DAY,
  FESTIVAL_STARS,
  seasonOf,
  TOTAL_DAYS,
} from './config.js';
import { makeRng } from './random.js';

export const PLOT_COLS = 6;
export const BED_ROWS = 3; // a fourth bed arrives with the Extra Bed upgrade

export function emptyPlot() {
  return { crop: null, progress: 0, moisture: 55, pest: false, pestDays: 0, dryDays: 0, withered: false, sparkle: 0 };
}

export function createGame(seed = 20261202) {
  const rng = makeRng(seed);
  const beds = [];
  for (let b = 0; b < BED_ROWS; b += 1) {
    const plots = [];
    for (let i = 0; i < PLOT_COLS; i += 1) plots.push(emptyPlot());
    beds.push(plots);
  }
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},
    selectedCrop: 'radish',
    tool: 'plant',
    weather: 'sunny',
    tomorrow: 'cloudy',
    upgrades: {},
    earned: 0, // lifetime coins earned from selling (festival score)
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    pestsShooed: 0,
    beds,
    log: ['Welcome to Bramblewick! Sow a seed, water it, and watch it grow.'],
    over: false,
    stars: 0,
    market: rollMarket(rng),
  };
}

export function plotCount(game) {
  return game.beds.reduce((n, bed) => n + bed.length, 0);
}

export function allPlots(game) {
  const out = [];
  game.beds.forEach((bed, b) => bed.forEach((plot, i) => out.push({ bed: b, col: i, plot })));
  return out;
}

// Growth stage 0..4: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 ripe.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return -2;
  return Math.min(4, Math.floor(plot.progress * 5));
}

export function isRipe(plot) {
  return plot.crop !== null && !plot.withered && plot.progress >= 1;
}

export function seasonFactor(crop, seasonId, hasGreenhouse) {
  if (seasonId === 'winter' && !hasGreenhouse) return 0;
  return crop.seasons.includes(seasonId) ? 1.25 : 0.6;
}

export function rollMarket(rng) {
  const m = {};
  for (const crop of CROPS) m[crop.id] = 0.9 + rng.next() * 0.3; // 0.90 .. 1.20
  return m;
}

export function marketPrice(game, cropId) {
  const crop = CROP_BY_ID[cropId];
  const season = seasonOf(game.day);
  const inSeason = crop.seasons.includes(season.id) ? 1.5 : 1;
  return Math.max(1, Math.round(crop.sell * game.market[cropId] * inSeason));
}

export function rollWeather(rng, day) {
  // Rain is likelier in spring and autumn; winter leans cloudy.
  const season = seasonOf(day);
  const r = rng.next();
  if (season.id === 'spring') return r < 0.35 ? 'rain' : r < 0.6 ? 'cloudy' : 'sunny';
  if (season.id === 'autumn') return r < 0.3 ? 'rain' : r < 0.55 ? 'cloudy' : 'sunny';
  if (season.id === 'winter') return r < 0.55 ? 'cloudy' : r < 0.85 ? 'sunny' : 'rain';
  return r < 0.18 ? 'rain' : r < 0.4 ? 'cloudy' : 'sunny';
}

function pushLog(game, text) {
  game.log.push(text);
  if (game.log.length > 4) game.log.shift();
}

export function plantAt(game, bed, col, cropId = game.selectedCrop) {
  const plot = game.beds[bed]?.[col];
  if (!plot || plot.crop) return { ok: false, why: plot ? 'already planted' : 'no plot' };
  if ((game.seeds[cropId] ?? 0) <= 0) return { ok: false, why: 'no seeds' };
  game.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.pest = false;
  plot.pestDays = 0;
  plot.dryDays = 0;
  plot.withered = false;
  game.plantedCount += 1;
  pushLog(game, `Sowed ${CROP_BY_ID[cropId].name}.`);
  return { ok: true };
}

export function waterTargets(game, bed, col) {
  const targets = [{ bed, col }];
  if (game.upgrades.bigcan) {
    for (const [db, dc] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const b = bed + db;
      const c = col + dc;
      if (game.beds[b]?.[c]) targets.push({ bed: b, col: c });
    }
  }
  return targets;
}

export function waterAt(game, bed, col) {
  const plot = game.beds[bed]?.[col];
  if (!plot) return { ok: false };
  let watered = 0;
  for (const t of waterTargets(game, bed, col)) {
    const p = game.beds[t.bed][t.col];
    p.moisture = Math.min(100, p.moisture + WATER_AMOUNT);
    p.dryDays = 0;
    p.sparkle = 1;
    watered += 1;
  }
  game.wateredCount += 1;
  return { ok: true, watered };
}

export function clearAt(game, bed, col) {
  const plot = game.beds[bed]?.[col];
  if (!plot) return { ok: false };
  if (plot.pest) {
    plot.pest = false;
    plot.pestDays = 0;
    game.pestsShooed += 1;
    pushLog(game, 'Shooed the aphids away.');
    return { ok: true, what: 'pest' };
  }
  if (plot.withered || plot.crop) {
    const name = plot.crop ? CROP_BY_ID[plot.crop].name : 'crop';
    plot.crop = null;
    plot.progress = 0;
    plot.withered = false;
    plot.pest = false;
    pushLog(game, `Cleared the ${name}.`);
    return { ok: true, what: 'cleared' };
  }
  return { ok: false, why: 'nothing to clear' };
}

export function harvestAt(game, bed, col) {
  const plot = game.beds[bed]?.[col];
  if (!plot) return { ok: false };
  if (plot.pest) {
    plot.pest = false;
    plot.pestDays = 0;
    game.pestsShooed += 1;
    pushLog(game, 'Shooed the aphids away.');
    return { ok: true, what: 'pest' };
  }
  if (!isRipe(plot)) return { ok: false, why: 'not ripe' };
  const cropId = plot.crop;
  game.harvest[cropId] = (game.harvest[cropId] ?? 0) + 1;
  game.harvestedCount += 1;
  plot.crop = null;
  plot.progress = 0;
  plot.moisture = Math.max(30, plot.moisture - 10);
  pushLog(game, `Picked a ${CROP_BY_ID[cropId].name}!`);
  return { ok: true, crop: cropId };
}

export function buySeed(game, cropId, n = 1) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false };
  const cost = crop.seed * n;
  if (game.coins < cost) return { ok: false, why: 'not enough coins' };
  game.coins -= cost;
  game.seeds[cropId] = (game.seeds[cropId] ?? 0) + n;
  return { ok: true };
}

export function sellAll(game) {
  let total = 0;
  let count = 0;
  for (const [cropId, n] of Object.entries(game.harvest)) {
    if (n <= 0) continue;
    const price = marketPrice(game, cropId);
    total += price * n;
    count += n;
  }
  if (count === 0) return { ok: false, why: 'basket is empty' };
  game.harvest = {};
  game.coins += total;
  game.earned += total;
  pushLog(game, `Sold ${count} crops at market for ${total} coins.`);
  return { ok: true, total, count };
}

export function buyUpgrade(game, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return { ok: false };
  if (game.upgrades[upgradeId]) return { ok: false, why: 'already owned' };
  if (game.coins < up.cost) return { ok: false, why: 'not enough coins' };
  game.coins -= up.cost;
  game.upgrades[upgradeId] = true;
  if (upgradeId === 'bed') {
    const plots = [];
    for (let i = 0; i < PLOT_COLS; i += 1) plots.push(emptyPlot());
    game.beds.push(plots);
  }
  pushLog(game, `Bought ${up.name}!`);
  return { ok: true };
}

function endOfYear(game) {
  game.over = true;
  game.stars = FESTIVAL_STARS.filter((t) => game.earned >= t).length;
  pushLog(game, `The Harvest Festival is here — ${game.stars} star${game.stars === 1 ? '' : 's'}!`);
}

export function endDay(game) {
  if (game.over) return;
  const season = seasonOf(game.day);
  const weather = game.weather;
  const greenhouse = !!game.upgrades.greenhouse;
  const beeBoost = game.upgrades.beehive ? 1.15 : 1;
  const weatherGrowth = weather === 'rain' ? 1.1 : weather === 'cloudy' ? 0.9 : 1.0;

  for (const { plot } of allPlots(game)) {
    if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - 0.34);
    if (!plot.crop || plot.withered) {
      plot.moisture = weather === 'rain' ? 100 : Math.max(0, plot.moisture - MOISTURE_DRY_PER_DAY);
      continue;
    }
    // Water first: rain soaks every bed, dry soil stalls growth.
    if (weather === 'rain') plot.moisture = 100;
    else plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRY_PER_DAY);
    if (plot.moisture <= 0) {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        pushLog(game, `A ${CROP_BY_ID[plot.crop].name} withered from thirst.`);
        continue;
      }
    } else {
      plot.dryDays = 0;
    }
    // Pests nibble and stall growth until shooed.
    if (plot.pest) {
      plot.pestDays += 1;
      plot.progress = Math.max(0, plot.progress - 0.15);
      continue;
    }
    const crop = CROP_BY_ID[plot.crop];
    const rate = (1 / crop.growDays) * seasonFactor(crop, season.id, greenhouse) * weatherGrowth * beeBoost;
    const wet = plot.moisture > 25 ? 1 : 0.25;
    plot.progress = Math.min(1, plot.progress + rate * wet);
    // New aphids settle on growing crops.
    const pestChance = PEST_CHANCE_PER_DAY * (game.upgrades.scarecrow ? 0.5 : 1);
    if (plot.progress > 0.15 && plot.progress < 1 && game.rng.chance(pestChance)) {
      plot.pest = true;
      plot.pestDays = 0;
      pushLog(game, `Aphids on the ${crop.name}!`);
    }
  }

  game.day += 1;
  game.weather = game.tomorrow;
  game.tomorrow = rollWeather(game.rng, game.day);
  game.market = rollMarket(game.rng);
  if (game.day > TOTAL_DAYS) endOfYear(game);
}

export function useTool(game, bed, col) {
  if (game.over) return { ok: false, why: 'festival over' };
  if (game.tool === 'plant') return plantAt(game, bed, col);
  if (game.tool === 'water') return waterAt(game, bed, col);
  if (game.tool === 'trowel') return clearAt(game, bed, col);
  if (game.tool === 'harvest') return harvestAt(game, bed, col);
  return { ok: false };
}

export function festivalScore(game) {
  return game.earned + game.harvestedCount * 5;
}
