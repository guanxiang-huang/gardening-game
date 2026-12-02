// Bramblewick Garden — entry point: the loop, the screens, the day timer,
// and the test handle the headless checks drive.
import { VIEW_W, VIEW_H, DAY_LENGTH_SEC } from './config.js';
import { createGame, endDay } from './world.js';
import { draw, layout } from './render.js';
import { createInput } from './input.js';
import { stageShot, shotScreen } from './shots.js';
import { isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '20261202') || 20261202;

let holder = { game: shotName ? stageShot(shotName, seed) : createGame(seed) };
const game = () => holder.game;
const ui = {
  screen: shotName ? shotScreen(shotName) : 'title',
  hover: null,
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2 },
  showHelp: false,
  paused: false,
  timeLeft: DAY_LENGTH_SEC,
  muted: false,
  shotReady: false,
};
let last = performance.now();
let elapsed = 0;

const hooks = {
  start() {
    ui.screen = 'play';
    ui.timeLeft = DAY_LENGTH_SEC;
  },
  restart() {
    holder.game = createGame(Date.now() % 100000);
    ui.screen = 'play';
    ui.timeLeft = DAY_LENGTH_SEC;
    ui.showHelp = false;
  },
};
createInput(canvas, holder, ui, hooks);

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  const g = game();
  if (ui.screen === 'play' && !ui.paused && !g.over) {
    ui.timeLeft -= dt;
    if (ui.timeLeft <= 0) {
      endDay(g);
      ui.timeLeft = DAY_LENGTH_SEC;
      if (g.over) ui.screen = 'festival';
    }
  }
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  draw(ctx, g, ui, dt, elapsed);
  // Staged shots are ready once one frame has painted.
  if (shotName && !ui.shotReady) ui.shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test handle for headless Chrome checks and screenshot staging.
window.__garden = {
  get screen() { return ui.screen; },
  get state() { return game(); },
  get ui() { return ui; },
  get shotReady() { return ui.shotReady; },
  get layout() { return layout(game()); },
  snapshot() {
    const g = game();
    return {
      day: g.day,
      coins: g.coins,
      earned: g.earned,
      harvested: g.harvestedCount,
      planted: g.plantedCount,
      plots: g.beds.flat().filter((p) => p.crop).length,
      ripe: g.beds.flat().filter((p) => p.crop && p.progress >= 1).length,
      over: g.over,
      stars: g.stars,
    };
  },
  start() { hooks.start(); },
  restart() { hooks.restart(); },
  endDay() {
    const g = game();
    endDay(g);
    ui.timeLeft = DAY_LENGTH_SEC;
    if (g.over) ui.screen = 'festival';
  },
  muted() { return isMuted(); },
};
