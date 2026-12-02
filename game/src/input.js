// Bramblewick Garden — mouse and keyboard: every click and key lands on
// exactly one thing, and the game answers at once.
import { CROPS, TOOLS, DAY_LENGTH_SEC } from './config.js';
import { layout, burst } from './render.js';
import { useTool, buySeed, buyUpgrade, sellAll, endDay } from './world.js';
import { sfx, ensureAudio, toggleMute, isMuted } from './audio.js';

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function createInput(canvas, holder, ui, hooks) {
  const game = () => holder.game;
  const L = () => layout(game());

  function plotAt(x, y) {
    for (let b = 0; b < L().beds.length; b += 1) {
      const bed = L().beds[b];
      for (let i = 0; i < bed.plots.length; i += 1) {
        if (inside(bed.plots[i], x, y)) return { bed: b, col: i, rect: bed.plots[i] };
      }
    }
    return null;
  }

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function endDayNow() {
    if (ui.screen !== 'play' || game().over) return;
    endDay(game());
    sfx.day();
    ui.timeLeft = DAY_LENGTH_SEC;
    if (game().over) {
      ui.screen = 'festival';
      sfx.festival();
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(event);
    ui.mouse = p;
    ui.hover = plotAt(p.x, p.y);
  });

  canvas.addEventListener('click', (event) => {
    ensureAudio();
    const p = canvasPos(event);
    if (ui.screen === 'title') {
      hooks.start();
      return;
    }
    if (ui.screen === 'festival') {
      hooks.restart();
      return;
    }
    if (ui.showHelp) {
      ui.showHelp = false;
      return;
    }
    const l = L();
    if (inside(l.endDayBtn, p.x, p.y)) { endDayNow(); return; }
    if (inside(l.muteBtn, p.x, p.y)) { ui.muted = toggleMute(); return; }
    if (inside(l.pauseBtn, p.x, p.y)) { ui.paused = !ui.paused; return; }
    for (const btn of l.toolBelt) {
      if (inside(btn, p.x, p.y)) {
        game().tool = btn.tool;
        sfx.click();
        return;
      }
    }
    for (const buy of l.buyBtns) {
      if (inside(buy, p.x, p.y)) {
        const res = buySeed(game(), buy.crop, 1);
        if (res.ok) sfx.buy();
        else sfx.error();
        return;
      }
    }
    for (const row of l.seedRows) {
      if (inside(row, p.x, p.y)) {
        game().selectedCrop = row.crop;
        game().tool = 'plant';
        sfx.click();
        return;
      }
    }
    for (const row of l.upgradeRows) {
      if (inside(row, p.x, p.y)) {
        const res = buyUpgrade(game(), row.upgrade);
        if (res.ok) sfx.buy();
        else sfx.error();
        return;
      }
    }
    if (inside(l.sellBtn, p.x, p.y)) {
      const res = sellAll(game());
      if (res.ok) sfx.coin();
      else sfx.error();
      return;
    }
    const hit = plotAt(p.x, p.y);
    if (hit) {
      const before = game().harvestedCount;
      const res = useTool(game(), hit.bed, hit.col);
      if (!res.ok) { sfx.error(); return; }
      const cx = hit.rect.x + hit.rect.w / 2;
      const cy = hit.rect.y + hit.rect.h / 2;
      if (game().tool === 'water') { sfx.water(); burst(cx, cy, 'water'); }
      else if (game().tool === 'plant') { sfx.plant(); burst(cx, cy, 'petal'); }
      else if (res.what === 'pest') { sfx.pest(); }
      else if (game().harvestedCount > before) { sfx.harvest(); burst(cx, cy, 'harvest'); }
      else sfx.click();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (ui.screen === 'title' && (key === 'enter' || key === ' ')) { hooks.start(); return; }
    if (ui.screen === 'festival' && (key === 'enter' || key === ' ')) { hooks.restart(); return; }
    if (key === 'h' || key === 'escape') {
      ui.showHelp = !ui.showHelp;
      return;
    }
    if (ui.showHelp) return;
    if (ui.screen !== 'play') return;
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) { game().tool = tool.id; sfx.click(); return; }
    if (key === '[' || key === ']') {
      const idx = CROPS.findIndex((c) => c.id === game().selectedCrop);
      const next = (idx + (key === ']' ? 1 : CROPS.length - 1)) % CROPS.length;
      game().selectedCrop = CROPS[next].id;
      game().tool = 'plant';
      sfx.click();
      return;
    }
    if (key === 'b') {
      const res = buySeed(game(), game().selectedCrop, 1);
      if (res.ok) sfx.buy(); else sfx.error();
      return;
    }
    if (key === 's') {
      const res = sellAll(game());
      if (res.ok) sfx.coin(); else sfx.error();
      return;
    }
    if (key === 'e') { endDayNow(); return; }
    if (key === 'p') { ui.paused = !ui.paused; return; }
    if (key === 'm') { ui.muted = toggleMute(); return; }
    if (key === ' ' || key === 'enter') {
      // Space / Enter uses the current tool on the hovered plot.
      if (ui.hover) {
        const res = useTool(game(), ui.hover.bed, ui.hover.col);
        if (res.ok && game().tool === 'water') sfx.water();
        else if (res.ok && game().tool === 'plant') sfx.plant();
        else if (res.ok) sfx.harvest();
        else sfx.error();
      }
    }
  });

  return { endDayNow, isMuted };
}
