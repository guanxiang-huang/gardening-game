// Bramblewick Garden — static game data: crops, seasons, weather, upgrades.
// All tuning lives here so the rules can be read at a glance.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const DAY_LENGTH_SEC = 45;
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 28-day year

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#79c94f', sky: '#bfe6a8', soil: '#8a5a34' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8', soil: '#7d5028' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#f6c98f', soil: '#6e4526' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', sky: '#dfeef7', soil: '#5d4030' },
];

export const WEATHERS = {
  sunny: { name: 'Sunny', growth: 1.0, icon: 'sun' },
  cloudy: { name: 'Cloudy', growth: 0.9, icon: 'cloud' },
  rain: { name: 'Rain', growth: 1.1, icon: 'rain' },
};

// One crop: how long it takes, which seasons love it, what it costs and pays.
// growDays is the number of watered in-season days from seed to harvest.
export const CROPS = [
  { id: 'radish', name: 'Radish', seed: 2, sell: 6, growDays: 2, seasons: ['spring', 'autumn'], leaf: '#3f9e4d', fruit: '#e14b5a', blurb: 'Fast and forgiving.' },
  { id: 'lettuce', name: 'Lettuce', seed: 3, sell: 9, growDays: 3, seasons: ['spring'], leaf: '#69b455', fruit: '#8fd07a', blurb: 'Crisp spring heads.' },
  { id: 'pea', name: 'Garden Pea', seed: 4, sell: 11, growDays: 3, seasons: ['spring', 'summer'], leaf: '#4d9e57', fruit: '#7cc46a', blurb: 'Climbs if you let it.' },
  { id: 'carrot', name: 'Carrot', seed: 4, sell: 12, growDays: 4, seasons: ['spring', 'summer', 'autumn'], leaf: '#4a9e4f', fruit: '#ef7d2e', blurb: 'Patient and steady.' },
  { id: 'strawberry', name: 'Strawberry', seed: 6, sell: 16, growDays: 5, seasons: ['spring', 'summer'], leaf: '#3e8e4a', fruit: '#e8354f', blurb: 'Sweet summer berries.' },
  { id: 'tomato', name: 'Tomato', seed: 6, sell: 17, growDays: 5, seasons: ['summer'], leaf: '#3f8f43', fruit: '#e23b2e', blurb: 'Loves the hot sun.' },
  { id: 'corn', name: 'Sweet Corn', seed: 7, sell: 19, growDays: 6, seasons: ['summer'], leaf: '#5aa844', fruit: '#f2c230', blurb: 'Tall, golden, proud.' },
  { id: 'pumpkin', name: 'Pumpkin', seed: 8, sell: 24, growDays: 7, seasons: ['autumn'], leaf: '#4c8f3e', fruit: '#ef7d1a', blurb: 'The festival prize.' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Tools: 1 plant, 2 water, 3 trowel (clear), 4 harvest by hand.
export const TOOLS = [
  { id: 'plant', name: 'Seeds', key: '1', hint: 'Click a bed to sow the selected seed' },
  { id: 'water', name: 'Watering Can', key: '2', hint: 'Click a bed to water it' },
  { id: 'trowel', name: 'Trowel', key: '3', hint: 'Click to clear a withered crop or shoo pests' },
  { id: 'harvest', name: 'Harvest Hand', key: '4', hint: 'Click a ripe crop to pick it' },
];

export const UPGRADES = [
  { id: 'bed', name: 'Extra Bed', cost: 60, desc: '+6 plots: a fourth bed of fresh soil', once: true },
  { id: 'bigcan', name: 'Brass Can', cost: 45, desc: 'Waters the clicked plot and its neighbours', once: true },
  { id: 'scarecrow', name: 'Scarecrow', cost: 35, desc: 'Aphids visit half as often', once: true },
  { id: 'beehive', name: 'Beehive', cost: 50, desc: 'Bees hurry every crop along (+15% growth)', once: true },
  { id: 'greenhouse', name: 'Greenhouse', cost: 80, desc: 'Crops keep growing through winter', once: true },
];

export const START_COINS = 40;
export const START_SEEDS = { radish: 3, lettuce: 2, carrot: 2 };
export const MOISTURE_DRY_PER_DAY = 35;
export const WATER_AMOUNT = 65;
export const PEST_CHANCE_PER_DAY = 0.14;
export const FESTIVAL_STARS = [250, 600, 1000]; // lifetime earnings thresholds for 1/2/3 stars

export function seasonOf(day) {
  return SEASONS[Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
