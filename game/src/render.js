// Bramblewick Garden — every pixel on screen: sky, beds, crops at five
// growth stages, the gardener with her tools, and the whole interface.
// All art is vector shapes drawn on one canvas; there are no image files.
import { CROPS, CROP_BY_ID, SEASONS, TOOLS, UPGRADES, VIEW_W, VIEW_H, seasonOf, seasonDayOf } from './config.js';
import { stageOf, isRipe, marketPrice, festivalScore } from './world.js';

const FONT_UI = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
const FONT_UI_SM = '600 11px system-ui, -apple-system, "Segoe UI", sans-serif';
const FONT_TITLE = '700 44px Georgia, "Times New Roman", serif';
const FONT_BIG = '700 26px Georgia, serif';

// ---- layout: every clickable rect, computed from the game state ----
export function layout(game) {
  const bedCount = game.beds.length;
  const garden = { x: 224, y: 84, w: 832, h: 516 };
  const gap = 16;
  const bedH = (garden.h - gap * (bedCount - 1)) / bedCount;
  const beds = [];
  for (let b = 0; b < bedCount; b += 1) {
    const y = garden.y + b * (bedH + gap);
    const plotW = (garden.w - 5 * 10) / 6;
    const plotH = bedH - 36;
    const plots = [];
    for (let i = 0; i < 6; i += 1) {
      plots.push({ x: garden.x + i * (plotW + 10), y: y + 28, w: plotW, h: plotH });
    }
    beds.push({ x: garden.x, y, w: garden.w, h: bedH, plots });
  }
  const seedRows = CROPS.map((c, i) => ({ x: 12, y: 92 + i * 33, w: 192, h: 31, crop: c.id }));
  const upgradeRows = UPGRADES.map((u, i) => ({ x: 1076, y: 100 + i * 56, w: 192, h: 50, upgrade: u.id }));
  return {
    garden, beds,
    topBar: { x: 0, y: 0, w: VIEW_W, h: 56 },
    calendar: { x: 420, y: 12, w: 28 * 15 + 8, h: 32 },
    endDayBtn: { x: 1160, y: 9, w: 104, h: 38 },
    muteBtn: { x: 1072, y: 12, w: 40, h: 32 },
    pauseBtn: { x: 1116, y: 12, w: 40, h: 32 },
    seedPanel: { x: 8, y: 64, w: 200, h: 300 },
    seedRows,
    buyBtns: seedRows.map((r) => ({ x: r.x + r.w - 42, y: r.y + 5, w: 34, h: 22, crop: r.crop })),
    basketPanel: { x: 8, y: 372, w: 200, h: 150 },
    sellBtn: { x: 16, y: 486, w: 184, h: 30 },
    upgradePanel: { x: 1072, y: 64, w: 200, h: 340 },
    upgradeRows,
    marketPanel: { x: 1072, y: 448, w: 200, h: 160 },
    toast: { x: 224, y: 60, w: 832, h: 20 },
    toolBelt: TOOLS.map((t, i) => ({ x: 336 + i * 149, y: 624, w: 143, h: 76, tool: t.id })),
    gardener: { x: 232, y: 612, w: 96, h: 96 },
    hint: { x: 950, y: 612, w: 320, h: 100 },
  };
}

// ---- particles: water drops, harvest sparkles, petals ----
const particles = [];
export function burst(x, y, kind) {
  const n = kind === 'water' ? 14 : kind === 'harvest' ? 12 : 8;
  for (let i = 0; i < n; i += 1) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * (kind === 'water' ? 60 : 120),
      vy: kind === 'water' ? -40 - Math.random() * 60 : -60 - Math.random() * 80,
      life: 0.7 + Math.random() * 0.4,
      age: 0,
      kind,
      size: 2 + Math.random() * 3,
    });
  }
  if (particles.length > 240) particles.splice(0, particles.length - 240);
}

function drawParticles(ctx, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    const a = 1 - p.age / p.life;
    ctx.globalAlpha = a;
    if (p.kind === 'water') {
      ctx.fillStyle = '#5db8e8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'harvest') {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffb7c9';
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
}

// ---- small drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, color = '#3e7d32') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.quadraticCurveTo(x + 3, (y0 + y1) / 2, x, y1);
  ctx.stroke();
}

// ---- crops: five visible stages, each crop recognisable when ripe ----
export function drawCrop(ctx, crop, stage, cx, baseY, s, t) {
  const sway = Math.sin(t * 1.4 + cx * 0.05) * 1.5;
  if (stage === 0) {
    // Just sown: a seed and two first leaves.
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath();
    ctx.arc(cx, baseY - 4 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, cx - 3 * s, baseY - 8 * s, 10 * s, -0.7, crop.leaf);
    leaf(ctx, cx + 3 * s, baseY - 8 * s, 10 * s, 0.7, crop.leaf);
    return;
  }
  if (stage === 1) {
    stem(ctx, cx, baseY, baseY - 16 * s);
    leaf(ctx, cx, baseY - 12 * s, 14 * s, -0.9, crop.leaf);
    leaf(ctx, cx, baseY - 14 * s, 14 * s, 0.9, crop.leaf);
    leaf(ctx, cx, baseY - 16 * s, 11 * s, 0.1, crop.leaf);
    return;
  }
  if (stage === 2) {
    stem(ctx, cx, baseY, baseY - 26 * s);
    for (const [dx, a, l] of [[-8, -1.0, 16], [8, 1.0, 16], [-4, -0.4, 18], [4, 0.4, 18], [0, 0, 14]]) {
      leaf(ctx, cx + dx * s + sway, baseY - (20 + Math.abs(dx)) * s, l * s, a, crop.leaf);
    }
    return;
  }
  if (stage === 3) {
    stem(ctx, cx, baseY, baseY - 30 * s);
    for (const [dx, a, l] of [[-10, -1.1, 18], [10, 1.1, 18], [-5, -0.5, 20], [5, 0.5, 20], [0, 0, 16]]) {
      leaf(ctx, cx + dx * s + sway, baseY - (22 + Math.abs(dx) * 0.6) * s, l * s, a, crop.leaf);
    }
    // Buds: the promise of fruit.
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-8, -26], [8, -28], [0, -32]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stage 4 — ripe, drawn per crop so each is recognisable at a glance.
  if (crop.id === 'radish') {
    for (const a of [-0.8, -0.2, 0.4]) leaf(ctx, cx, baseY - 22 * s, 18 * s, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, baseY - 8 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath();
    ctx.moveTo(cx - 4 * s, baseY + 1 * s);
    ctx.lineTo(cx + 4 * s, baseY + 1 * s);
    ctx.lineTo(cx, baseY + 10 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'lettuce') {
    for (let r = 3; r >= 1; r -= 1) {
      ctx.fillStyle = r === 3 ? '#5da24e' : r === 2 ? '#79bd63' : '#a5d68f';
      ctx.beginPath();
      ctx.arc(cx, baseY - 8 * s, r * 7 * s, Math.PI, 0);
      ctx.fill();
    }
  } else if (crop.id === 'pea') {
    stem(ctx, cx, baseY, baseY - 40 * s);
    ctx.strokeStyle = '#4d9e57';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 30 * s);
    ctx.quadraticCurveTo(cx + 12 * s, baseY - 36 * s, cx + 6 * s, baseY - 44 * s);
    ctx.stroke();
    leaf(ctx, cx - 6 * s, baseY - 26 * s, 14 * s, -0.9, crop.leaf);
    leaf(ctx, cx + 6 * s, baseY - 30 * s, 14 * s, 0.9, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-7, -18], [7, -24], [0, -14]]) {
      ctx.save();
      ctx.translate(cx + dx * s, baseY + dy * s);
      ctx.rotate(dx * 0.08);
      rr(ctx, -3 * s, -8 * s, 6 * s, 16 * s, 3 * s);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.id === 'carrot') {
    for (const a of [-0.9, -0.3, 0.3, 0.9]) leaf(ctx, cx, baseY - 18 * s, 20 * s, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, baseY - 12 * s);
    ctx.lineTo(cx + 8 * s, baseY - 12 * s);
    ctx.lineTo(cx, baseY + 8 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'strawberry') {
    for (const [dx, a] of [[-9, -1.0], [9, 1.0], [0, 0]]) leaf(ctx, cx + dx * s, baseY - 14 * s, 16 * s, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-9, -8], [8, -6], [0, -12], [-3, -2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(cx + dx * s - 1, baseY + dy * s - 1, 2, 2);
      ctx.fillStyle = crop.fruit;
    }
  } else if (crop.id === 'tomato') {
    for (const [dx, a, l] of [[-10, -1.0, 18], [10, 1.0, 18], [0, 0, 16]]) leaf(ctx, cx + dx * s, baseY - 22 * s, l * s, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-9, -14], [9, -18], [0, -10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(cx + dx * s - 2 * s, baseY + dy * s - 2 * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  } else if (crop.id === 'corn') {
    stem(ctx, cx, baseY, baseY - 52 * s, '#5a8f3c');
    ctx.lineWidth = 4;
    leaf(ctx, cx - 8 * s, baseY - 30 * s, 26 * s, -1.2, '#6db04e');
    leaf(ctx, cx + 8 * s, baseY - 36 * s, 26 * s, 1.2, '#6db04e');
    ctx.fillStyle = crop.fruit;
    rr(ctx, cx - 6 * s, baseY - 34 * s, 12 * s, 22 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = '#7cc46a';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(cx - 6 * s, baseY - 32 * s + i * 7 * s, 12 * s, 1.5 * s);
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, cx - 12 * s, baseY - 10 * s, 18 * s, -0.8, crop.leaf);
    leaf(ctx, cx + 12 * s, baseY - 10 * s, 18 * s, 0.8, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 10 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85a10';
    ctx.lineWidth = 2;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 10 * s, Math.abs(dx) + 6 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3e7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 24 * s);
    ctx.quadraticCurveTo(cx + 4 * s, baseY - 30 * s, cx + 10 * s, baseY - 28 * s);
    ctx.stroke();
  }
}

function drawWithered(ctx, cx, baseY, s) {
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 3;
  for (const a of [-0.9, -0.3, 0.4, 1.0]) {
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + Math.sin(a) * 14 * s, baseY - 12 * s, cx + Math.sin(a) * 18 * s, baseY - 6 * s);
    ctx.stroke();
  }
}

function drawPest(ctx, cx, baseY, s, t) {
  const bob = Math.sin(t * 5 + cx) * 1.5;
  ctx.fillStyle = '#2e2a26';
  for (const [dx, dy] of [[-8, -20], [4, -26], [10, -16]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * s, baseY + dy * s + bob, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', cx + 14 * s, baseY - 34 * s + bob);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(cx + 14 * s, baseY - 40 * s + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('!', cx + 14 * s, baseY - 35 * s + bob);
}

// ---- tool icons: drawn at the cursor and in the gardener's hand ----
export function drawToolIcon(ctx, tool, x, y, s, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (tool === 'plant') {
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(0, 0, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d8a8';
    ctx.beginPath();
    ctx.arc(-2 * s, -2 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, 0, -8 * s, 12 * s, -0.4, '#4d9e57');
    leaf(ctx, 0, -8 * s, 12 * s, 0.5, '#69b455');
  } else if (tool === 'water') {
    // A watering can, spout left, handle right, droplets falling.
    ctx.fillStyle = '#5b8fd6';
    rr(ctx, -10 * s, -8 * s, 20 * s, 16 * s, 4 * s);
    ctx.fill();
    ctx.strokeStyle = '#3f6fb0';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(-10 * s, -2 * s);
    ctx.lineTo(-20 * s, -10 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12 * s, 0, 7 * s, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = '#7cc4f0';
    for (let i = 0; i < 3; i += 1) {
      const dy = ((t * 30 + i * 9) % 18) * s;
      ctx.beginPath();
      ctx.arc((-22 - i * 2) * s, (-12 + dy) * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'trowel') {
    ctx.fillStyle = '#c0c8d0';
    ctx.beginPath();
    ctx.moveTo(0, -14 * s);
    ctx.quadraticCurveTo(10 * s, -4 * s, 4 * s, 6 * s);
    ctx.quadraticCurveTo(0, 10 * s, -4 * s, 6 * s);
    ctx.quadraticCurveTo(-10 * s, -4 * s, 0, -14 * s);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-2.5 * s, 6 * s, 5 * s, 10 * s);
  } else {
    // Harvest hand: an open palm.
    ctx.fillStyle = '#f2c79b';
    rr(ctx, -8 * s, -6 * s, 16 * s, 14 * s, 6 * s);
    ctx.fill();
    for (let i = -1; i <= 2; i += 1) {
      rr(ctx, (-8 + i * 5.5) * s, -13 * s, 4.5 * s, 9 * s, 2 * s);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- the gardener, standing at the tool belt with the selected tool ----
function drawGardener(ctx, tool, x, y, t) {
  const bob = Math.sin(t * 2) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -52, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -54, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-13, -56, 26, 4);
  // Face and apron.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -42, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.arc(-4.5, -44, 1.6, 0, Math.PI * 2);
  ctx.arc(4.5, -44, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -39, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Body: shirt and apron.
  ctx.fillStyle = '#7ba05b';
  rr(ctx, -14, -30, 28, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#5b7fa6';
  rr(ctx, -10, -22, 20, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(-16, -14, 5, 0, Math.PI * 2);
  ctx.arc(16, -14, 5, 0, Math.PI * 2);
  ctx.fill();
  // The tool in her hand, held out to the right.
  drawToolIcon(ctx, tool, 30, -12, 1.1, t);
  ctx.restore();
}

// ---- weather and sky ----
function drawSky(ctx, game, t) {
  const season = seasonOf(game.day);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, season.sky);
  g.addColorStop(0.55, '#fdf6e3');
  g.addColorStop(1, '#e8dcc0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((t * 6 + i * 430) % 1500) - 100;
    const cy = 30 + i * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy + 6, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sun or rain.
  if (game.weather === 'sunny') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1180, 110, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + t * 0.1;
      ctx.beginPath();
      ctx.moveTo(1180 + Math.cos(a) * 34, 110 + Math.sin(a) * 34);
      ctx.lineTo(1180 + Math.cos(a) * 44, 110 + Math.sin(a) * 44);
      ctx.stroke();
    }
  }
  if (game.weather === 'rain') {
    ctx.strokeStyle = 'rgba(90,140,200,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 97 + t * 220) % 1320 - 20;
      const y = (i * 53 + t * 420) % 760 - 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }
}

function drawWeatherIcon(ctx, weather, x, y) {
  if (weather === 'sunny') {
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (weather === 'rain') {
    ctx.fillStyle = '#8fa8bf';
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5b8fd6';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 6, y + 8);
      ctx.lineTo(x + i * 6 - 2, y + 14);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 8, y + 3, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- HUD pieces ----
function drawTopBar(ctx, game, ui, L) {
  ctx.fillStyle = 'rgba(46,74,42,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('🌻 Bramblewick Garden', 16, 29);
  ctx.font = FONT_UI;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`◉ ${game.coins} coins`, 268, 29);
  // Season calendar: 28 cells, today ringed, season colours.
  const cal = L.calendar;
  ctx.font = FONT_UI_SM;
  ctx.fillStyle = '#fdf6e3';
  ctx.fillText('YEAR', cal.x - 34, cal.y + 16);
  for (let d = 1; d <= 28; d += 1) {
    const s = seasonOf(d);
    const cx = cal.x + (d - 1) * 15;
    ctx.fillStyle = s.color;
    rr(ctx, cx, cal.y, 13, 15, 3);
    ctx.fill();
    if (d === game.day) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      rr(ctx, cx - 1.5, cal.y - 1.5, 16, 18, 4);
      ctx.stroke();
    }
    if (d % 7 === 1) {
      ctx.fillStyle = '#fdf6e3';
      ctx.font = '600 9px system-ui, sans-serif';
      ctx.fillText(s.name.slice(0, 2).toUpperCase(), cx, cal.y + 26);
      ctx.font = FONT_UI_SM;
    }
  }
  const season = seasonOf(game.day);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = FONT_UI;
  ctx.textAlign = 'right';
  ctx.fillText(`${season.name} · Day ${seasonDayOf(game.day)}/7`, 1060, 18);
  const weatherLabel = `${game.weather === 'rain' ? 'Rain' : game.weather === 'cloudy' ? 'Cloudy' : 'Sunny'} · next: ${game.tomorrow}`;
  ctx.font = FONT_UI_SM;
  const wl = ctx.measureText(weatherLabel).width;
  drawWeatherIcon(ctx, game.weather, 1060 - wl - 20, 40);
  ctx.fillText(weatherLabel, 1060, 40);
  ctx.textAlign = 'left';
  // Buttons.
  const btn = (r, label, active) => {
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(253,246,227,0.16)';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#2e4a2a' : '#fdf6e3';
    ctx.font = FONT_UI;
    ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
    ctx.textAlign = 'left';
  };
  btn(L.muteBtn, ui.muted ? '🔇' : '🔊', false);
  btn(L.pauseBtn, ui.paused ? '▶' : '⏸', ui.paused);
  ctx.fillStyle = '#ffd94d';
  rr(ctx, L.endDayBtn.x, L.endDayBtn.y, L.endDayBtn.w, L.endDayBtn.h, 9);
  ctx.fill();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`End Day ▶ ${Math.ceil(ui.timeLeft)}s`, L.endDayBtn.x + L.endDayBtn.w / 2, L.endDayBtn.y + 23);
  ctx.textAlign = 'left';
}

function drawSeedPanel(ctx, game, L, ui) {
  const p = L.seedPanel;
  ctx.fillStyle = 'rgba(253,246,227,0.94)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('🌱 Seed Pouch', p.x + 12, p.y + 22);
  ctx.font = FONT_UI_SM;
  ctx.fillStyle = '#6b5a3a';
  ctx.fillText('click to pick', p.x + 126, p.y + 22);
  for (const row of L.seedRows) {
    const crop = CROP_BY_ID[row.crop];
    const owned = game.seeds[row.crop] ?? 0;
    const selected = game.selectedCrop === row.crop;
    ctx.fillStyle = selected ? '#ffe9a8' : owned > 0 ? '#fff' : '#f0e8d4';
    rr(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e07b39';
      ctx.lineWidth = 2;
      rr(ctx, row.x, row.y, row.w, row.h, 8);
      ctx.stroke();
    }
    drawCrop(ctx, crop, 4, row.x + 20, row.y + 26, 0.42, 0);
    ctx.fillStyle = '#2e4a2a';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(crop.name, row.x + 38, row.y + 13);
    ctx.fillStyle = '#6b5a3a';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillText(`${crop.growDays}d · ${crop.seasons.join('/')}`, row.x + 38, row.y + 26);
    ctx.fillStyle = owned > 0 ? '#2e4a2a' : '#b00';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${owned}`, row.x + row.w - 48, row.y + 20);
    ctx.textAlign = 'left';
    const buy = L.buyBtns.find((b) => b.crop === row.crop);
    ctx.fillStyle = game.coins >= crop.seed ? '#7ba05b' : '#b8b0a0';
    rr(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${crop.seed}¢`, buy.x + buy.w / 2, buy.y + 15);
    ctx.textAlign = 'left';
  }
  // Harvest basket.
  const b = L.basketPanel;
  ctx.fillStyle = 'rgba(253,246,227,0.94)';
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('🧺 Harvest Basket', b.x + 12, b.y + 22);
  const entries = Object.entries(game.harvest).filter(([, n]) => n > 0);
  ctx.font = FONT_UI;
  if (entries.length === 0) {
    ctx.fillStyle = '#8a7a5a';
    ctx.fillText('Nothing picked yet.', b.x + 12, b.y + 52);
    ctx.fillText('Ripe crops glow gold.', b.x + 12, b.y + 72);
  } else {
    let y = b.y + 50;
    for (const [id, n] of entries.slice(0, 3)) {
      const crop = CROP_BY_ID[id];
      drawCrop(ctx, crop, 4, b.x + 24, y + 8, 0.4, 0);
      ctx.fillStyle = '#2e4a2a';
      ctx.fillText(crop.name, b.x + 42, y + 4);
      ctx.fillStyle = '#6b5a3a';
      ctx.textAlign = 'right';
      ctx.fillText(`×${n}`, b.x + b.w - 52, y + 4);
      ctx.fillStyle = '#2e4a2a';
      ctx.fillText(`${marketPrice(game, id)}¢`, b.x + b.w - 12, y + 4);
      ctx.textAlign = 'left';
      y += 26;
    }
  }
  const sell = L.sellBtn;
  ctx.fillStyle = entries.length > 0 ? '#e07b39' : '#b8b0a0';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sell Harvest  (S)', sell.x + sell.w / 2, sell.y + 20);
  ctx.textAlign = 'left';
}

function drawRightPanel(ctx, game, L) {
  const up = L.upgradePanel;
  ctx.fillStyle = 'rgba(253,246,227,0.94)';
  rr(ctx, up.x, up.y, up.w, up.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  rr(ctx, up.x, up.y, up.w, up.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('🛠 Garden Shop', up.x + 12, up.y + 22);
  for (const row of L.upgradeRows) {
    const u = UPGRADES.find((x) => x.id === row.upgrade);
    const owned = !!game.upgrades[u.id];
    const afford = game.coins >= u.cost;
    ctx.fillStyle = owned ? '#e6f0d8' : afford ? '#fff' : '#f0e8d4';
    rr(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.fillStyle = '#2e4a2a';
    ctx.font = FONT_UI;
    ctx.fillText(u.name, row.x + 10, row.y + 17);
    ctx.fillStyle = '#6b5a3a';
    ctx.font = FONT_UI_SM;
    const words = u.desc;
    ctx.fillText(words.length > 30 ? words.slice(0, 30) + '…' : words, row.x + 10, row.y + 35);
    ctx.fillStyle = owned ? '#4d9e57' : afford ? '#e07b39' : '#b8b0a0';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(owned ? '✓ Owned' : `${u.cost}¢`, row.x + row.w - 10, row.y + 17);
    ctx.textAlign = 'left';
  }
  // Festival goal.
  const goalY = up.y + up.h + 6;
  ctx.fillStyle = 'rgba(46,74,42,0.92)';
  rr(ctx, up.x, goalY, up.w, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = FONT_UI;
  const target = 1000;
  const pct = Math.min(1, game.earned / target);
  ctx.fillText(`🎪 Festival goal: ${game.earned}/${target}¢`, up.x + 10, goalY + 19);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(up.x + 10, goalY + 24, up.w - 20, 4);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(up.x + 10, goalY + 24, (up.w - 20) * pct, 4);
  // Market board.
  const m = L.marketPanel;
  ctx.fillStyle = 'rgba(253,246,227,0.94)';
  rr(ctx, m.x, m.y, m.w, m.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  rr(ctx, m.x, m.y, m.w, m.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('📈 Market Today', m.x + 12, m.y + 22);
  ctx.font = FONT_UI_SM;
  let y = m.y + 42;
  for (const crop of CROPS) {
    const inSeason = crop.seasons.includes(seasonOf(game.day).id);
    ctx.fillStyle = inSeason ? '#c85a10' : '#2e4a2a';
    ctx.fillText(`${inSeason ? '★ ' : ''}${crop.name}`, m.x + 12, y);
    ctx.fillStyle = '#2e4a2a';
    ctx.textAlign = 'right';
    ctx.fillText(`${marketPrice(game, crop.id)}¢`, m.x + m.w - 12, y);
    ctx.textAlign = 'left';
    y += 16;
  }
}

function drawBeds(ctx, game, L, ui, t) {
  const season = seasonOf(game.day);
  game.beds.forEach((bed, b) => {
    const B = L.beds[b];
    // Wooden bed frame.
    ctx.fillStyle = '#6e4526';
    rr(ctx, B.x - 6, B.y - 6, B.w + 12, B.h + 12, 10);
    ctx.fill();
    ctx.fillStyle = '#8a5a34';
    rr(ctx, B.x - 3, B.y - 3, B.w + 6, B.h + 6, 8);
    ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText(b === 3 ? 'Bed 4 — new ground' : `Bed ${b + 1}`, B.x + 8, B.y + 16);
    if (game.upgrades.scarecrow && b === 0) {
      ctx.font = FONT_UI_SM;
      ctx.fillText('🎃 scarecrow on guard', B.x + 80, B.y + 16);
    }
    bed.forEach((plot, i) => {
      const R = B.plots[i];
      const hover = ui.hover && ui.hover.bed === b && ui.hover.col === i;
      // Soil: darker when wet, pale and cracked when dry.
      const wet = plot.moisture / 100;
      const base = [122 + wet * -30, 82 + wet * -8, 48 + wet * -6];
      ctx.fillStyle = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`;
      rr(ctx, R.x, R.y, R.w, R.h, 8);
      ctx.fill();
      if (plot.moisture < 20 && plot.crop) {
        ctx.strokeStyle = 'rgba(60,35,15,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(R.x + 14, R.y + 12);
        ctx.lineTo(R.x + 30, R.y + 26);
        ctx.lineTo(R.x + 26, R.y + 44);
        ctx.moveTo(R.x + R.w - 20, R.y + 10);
        ctx.lineTo(R.x + R.w - 34, R.y + 30);
        ctx.stroke();
      }
      // Moisture bar.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(R.x + 6, R.y + R.h - 10, R.w - 12, 4);
      ctx.fillStyle = plot.moisture > 50 ? '#5db8e8' : plot.moisture > 20 ? '#8fc3e0' : '#d8a05a';
      ctx.fillRect(R.x + 6, R.y + R.h - 10, (R.w - 12) * (plot.moisture / 100), 4);
      const cx = R.x + R.w / 2;
      const baseY = R.y + R.h - 16;
      const s = Math.min(R.w / 105, R.h / 95);
      if (plot.withered && plot.crop) {
        drawWithered(ctx, cx, baseY, s);
      } else if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const stage = stageOf(plot);
        drawCrop(ctx, crop, stage, cx, baseY, s, t);
        if (isRipe(plot)) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 3;
          const pulse = 2 + Math.sin(t * 4) * 1.2;
          rr(ctx, R.x + pulse, R.y + pulse, R.w - pulse * 2, R.h - pulse * 2, 10);
          ctx.stroke();
          ctx.fillStyle = '#ffd94d';
          ctx.font = '700 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(46,30,10,0.9)';
          ctx.lineWidth = 3;
          ctx.strokeText('RIPE!', cx, R.y + 16);
          ctx.fillText('RIPE!', cx, R.y + 16);
          ctx.textAlign = 'left';
        }
      }
      if (plot.pest) drawPest(ctx, cx, baseY, s, t);
      if (plot.sparkle > 0) {
        ctx.globalAlpha = plot.sparkle;
        ctx.fillStyle = '#bfe8ff';
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath();
          ctx.arc(R.x + 20 + i * 22, R.y + 18 + ((i * 13) % 20), 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (hover) {
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 2.5;
        rr(ctx, R.x + 1, R.y + 1, R.w - 2, R.h - 2, 9);
        ctx.stroke();
      }
    });
  });
  // Bees, when the hive is owned.
  if (game.upgrades.beehive) {
    for (let i = 0; i < 2; i += 1) {
      const bx = 300 + ((t * 40 + i * 380) % 700);
      const by = 150 + Math.sin(t * 2 + i * 2.4) * 40 + i * 60;
      ctx.fillStyle = '#f2c230';
      ctx.beginPath();
      ctx.ellipse(bx, by, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2e2a26';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx - 2, by - 4);
      ctx.lineTo(bx - 2, by + 4);
      ctx.moveTo(bx + 2, by - 4);
      ctx.lineTo(bx + 2, by + 4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(bx - 3, by - 7, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawToolBelt(ctx, game, L, ui, t) {
  drawGardener(ctx, game.tool, L.gardener.x + 30, L.gardener.y + 88, t);
  ctx.fillStyle = '#2e4a2a';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('You, the gardener', L.gardener.x - 6, L.gardener.y + 8);
  for (const btn of L.toolBelt) {
    const tool = TOOLS.find((x) => x.id === btn.tool);
    const active = game.tool === btn.tool;
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(253,246,227,0.94)';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#e07b39';
      ctx.lineWidth = 2.5;
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
      ctx.stroke();
    }
    drawToolIcon(ctx, btn.tool, btn.x + 24, btn.y + 38, 1.2, t);
    ctx.fillStyle = '#2e4a2a';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(tool.name, btn.x + 50, btn.y + 30);
    ctx.fillStyle = '#6b5a3a';
    ctx.font = FONT_UI_SM;
    ctx.fillText(`key ${tool.key}`, btn.x + 50, btn.y + 50);
  }
  const hint = L.hint;
  ctx.fillStyle = 'rgba(46,74,42,0.85)';
  rr(ctx, hint.x, hint.y, hint.w, hint.h, 12);
  ctx.fill();
  const tool = TOOLS.find((x) => x.id === game.tool);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = FONT_UI;
  ctx.fillText(tool.hint, hint.x + 12, hint.y + 26, hint.w - 24);
  ctx.font = FONT_UI_SM;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('E end day  ·  S sell  ·  [ ] pick seed', hint.x + 12, hint.y + 52);
  ctx.fillText('M sound  ·  P pause  ·  H help', hint.x + 12, hint.y + 74);
}

// ---- screens ----
function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(30,50,28,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(253,246,227,0.97)';
  rr(ctx, 240, 90, 800, 540, 20);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  rr(ctx, 240, 90, 800, 540, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e4a2a';
  ctx.font = FONT_TITLE;
  ctx.fillText('🌻 Bramblewick Garden', 640, 170);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#6b5a3a';
  ctx.fillText('Four seasons. Twenty-eight days. One little garden, all yours.', 640, 205);
  // A painted garden strip: beds with crops at every stage.
  for (let i = 0; i < 6; i += 1) {
    const x = 330 + i * 120;
    ctx.fillStyle = '#8a5a34';
    rr(ctx, x, 300, 100, 90, 8);
    ctx.fill();
    const crop = CROPS[i % CROPS.length];
    drawCrop(ctx, crop, i % 5, x + 50, 380, 0.9, t);
  }
  drawToolIcon(ctx, 'water', 990, 330, 1.6, t);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#2e4a2a';
  ctx.fillText('Sow seeds · water the soil · shoo the aphids · pick what ripens', 640, 440);
  ctx.fillText('Sell at market when the season pays best — and be ready', 640, 466);
  ctx.fillText('for the Harvest Festival on Day 28!', 640, 492);
  ctx.font = FONT_UI;
  ctx.fillStyle = '#6b5a3a';
  ctx.fillText('Mouse to plant, water and pick · Keys 1–4 tools · [ ] choose seed · E end day', 640, 528);
  const pulse = 0.75 + Math.sin(t * 3) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e07b39';
  rr(ctx, 520, 556, 240, 44, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to play', 640, 584);
  ctx.textAlign = 'left';
}

function drawFestival(ctx, game) {
  ctx.fillStyle = 'rgba(30,50,28,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(253,246,227,0.97)';
  rr(ctx, 290, 110, 700, 500, 20);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  rr(ctx, 290, 110, 700, 500, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e4a2a';
  ctx.font = FONT_TITLE;
  ctx.fillText('🎪 Harvest Festival!', 640, 185);
  ctx.font = '700 40px Georgia, serif';
  ctx.fillStyle = '#e07b39';
  const stars = '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars);
  ctx.fillText(stars, 640, 245);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#2e4a2a';
  ctx.fillText(game.stars === 3 ? 'A legendary harvest — the village still talks about it!'
    : game.stars === 2 ? 'A fine harvest — the market stalls were full.'
    : game.stars === 1 ? 'A modest harvest — the garden did its best.'
    : 'The garden survived the year. Next spring, plant bolder!', 640, 285);
  ctx.font = FONT_UI;
  const rows = [
    `Coins earned at market: ${game.earned}`,
    `Crops picked: ${game.harvestedCount}   ·   Seeds sown: ${game.plantedCount}`,
    `Beds watered: ${game.wateredCount}   ·   Aphids shooed: ${game.pestsShooed}`,
    `Festival score: ${festivalScore(game)}`,
  ];
  rows.forEach((r, i) => ctx.fillText(r, 640, 330 + i * 30));
  ctx.fillStyle = '#e07b39';
  rr(ctx, 520, 500, 240, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('Play again  (Enter)', 640, 528);
  ctx.fillStyle = '#6b5a3a';
  ctx.font = FONT_UI;
  ctx.fillText('Tip: plant in-season crops, keep the soil damp, sell when prices spike.', 640, 578);
  ctx.textAlign = 'left';
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,30,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(253,246,227,0.98)';
  rr(ctx, 390, 130, 500, 440, 16);
  ctx.fill();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to garden', 640, 175);
  ctx.font = FONT_UI;
  ctx.textAlign = 'left';
  const lines = [
    ['1 / 2 / 3 / 4', 'Seeds · Watering can · Trowel · Harvest hand'],
    ['[ and ]', 'Choose which seed to sow'],
    ['Click a bed', 'Use the selected tool on that plot'],
    ['B or +', 'Buy one packet of the selected seed'],
    ['S', 'Sell everything in the harvest basket'],
    ['E', 'End the day (crops grow, soil dries, weather turns)'],
    ['P', 'Pause the day timer'],
    ['M', 'Mute / unmute the garden sounds'],
    ['H / Esc', 'Close this help'],
    ['', ''],
    ['Rain waters every bed for free.', ''],
    ['Crops grow fastest in their season —', 'and pay 50% more at market then.'],
    ['Dry soil for two days withers a crop.', 'Clear it with the trowel.'],
  ];
  let y = 210;
  for (const [k, v] of lines) {
    if (k) ctx.fillStyle = '#e07b39';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(k, 420, y);
    ctx.fillStyle = '#2e4a2a';
    ctx.font = FONT_UI;
    ctx.fillText(v, 560, y);
    y += 28;
  }
  ctx.textAlign = 'left';
}

// ---- the frame ----
export function draw(ctx, game, ui, dt, t) {
  drawSky(ctx, game, t);
  if (ui.screen === 'title') {
    drawTitle(ctx, game, t);
    drawParticles(ctx, dt);
    return;
  }
  drawBeds(ctx, game, layout(game), ui, t);
  const L = layout(game);
  // Latest garden message as a slim toast above the beds.
  const toast = L.toast;
  const lastLine = game.log[game.log.length - 1] ?? '';
  ctx.fillStyle = 'rgba(46,74,42,0.85)';
  rr(ctx, toast.x, toast.y, toast.w, toast.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  ctx.font = FONT_UI_SM;
  ctx.textAlign = 'center';
  ctx.fillText(lastLine, toast.x + toast.w / 2, toast.y + 14);
  ctx.textAlign = 'left';
  drawSeedPanel(ctx, game, L, ui);
  drawRightPanel(ctx, game, L);
  drawTopBar(ctx, game, ui, L);
  drawToolBelt(ctx, game, L, ui, t);
  // Cursor tool follows the mouse over the garden.
  if (ui.mouse && ui.screen === 'play' && ui.mouse.y > 64 && ui.mouse.x > 216 && ui.mouse.x < 1064) {
    drawToolIcon(ctx, game.tool, ui.mouse.x, ui.mouse.y - 14, 1.15, t);
  }
  drawParticles(ctx, dt);
  if (ui.paused && ui.screen === 'play') {
    ctx.fillStyle = 'rgba(20,30,20,0.45)';
    ctx.fillRect(0, 56, VIEW_W, 60);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = '700 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — press P to keep gardening', 640, 95);
    ctx.textAlign = 'left';
  }
  if (ui.screen === 'festival') drawFestival(ctx, game);
  if (ui.showHelp) drawHelp(ctx);
}
