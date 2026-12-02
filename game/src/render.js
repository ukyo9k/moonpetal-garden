// Moonpetal Garden — everything the garden canvas draws.
// Canvas art only: soil beds, crops at four growth stages, weeds, the
// watering can in hand, sun and moon, and night fireflies.

import { CROPS, growthStage } from './crops.js';
import { COLS, ROWS } from './state.js';

export const CANVAS_W = 680;
export const CANVAS_H = 520;
const MARGIN_X = 30;
const TOP_Y = 76;
const PLOT_W = 144;
const PLOT_H = 128;
const GAP_X = 14;
const GAP_Y = 12;

/** Pixel rect of one soil bed in canvas coordinates. */
export function plotRect(col, row) {
  return {
    x: MARGIN_X + col * (PLOT_W + GAP_X),
    y: TOP_Y + row * (PLOT_H + GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Which bed, if any, a canvas point falls on. */
export function plotAtPoint(x, y) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row };
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function skyColors(t) {
  // t: 0 dawn -> 1 dusk. Returns [top, bottom, orbX, orbY, isNight].
  // The orb rides low across the sky strip, just under the header panel.
  if (t < 0.25) return ['#b8d9a8', '#e8f2d8', 70 + t * 540, 64, false];
  if (t < 0.5) return ['#8ecae6', '#d6f0ff', 70 + t * 540, 64, false];
  if (t < 0.75) return ['#f4a261', '#ffe8c2', 70 + t * 540, 64, false];
  return ['#1b2a4a', '#3a4a7a', 70 + t * 540, 64, true];
}

function drawSky(ctx, state, now) {
  const t = state.timeOfDay;
  const [top, bottom, orbX, orbY, night] = skyColors(t);
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (night) {
    // Stars.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 173) % CANVAS_W;
      const sy = ((i * 97) % 90) + 8;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(now / 700 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // The moon.
    ctx.fillStyle = '#f5f0dc';
    ctx.beginPath();
    ctx.arc(orbX, orbY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0d9b8';
    ctx.beginPath();
    ctx.arc(orbX - 7, orbY - 4, 5, 0, Math.PI * 2);
    ctx.arc(orbX + 6, orbY + 7, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // The sun.
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(orbX, orbY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 215, 106, 0.35)';
    ctx.beginPath();
    ctx.arc(orbX, orbY, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass strip the beds sit on.
  ctx.fillStyle = night ? '#1d331f' : '#3f7a44';
  ctx.fillRect(0, TOP_Y - 16, CANVAS_W, CANVAS_H - TOP_Y + 16);
  ctx.fillStyle = night ? '#244026' : '#4c8a50';
  for (let i = 0; i < 60; i++) {
    const gx = (i * 53) % CANVAS_W;
    const gy = TOP_Y - 14 + ((i * 29) % 10);
    ctx.fillRect(gx, gy, 2, 6);
  }
  // Fireflies after dark.
  if (night) {
    for (let i = 0; i < 14; i++) {
      const fx = (i * 131 + Math.sin(now / 900 + i * 2.1) * 26) % CANVAS_W;
      const fy = TOP_Y + 30 + ((i * 71) % 420) + Math.cos(now / 700 + i) * 12;
      ctx.fillStyle = `rgba(255, 240, 150, ${0.35 + 0.45 * Math.abs(Math.sin(now / 500 + i * 3))})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBed(ctx, state, plot, col, row, hovered) {
  const r = plotRect(col, row);
  ctx.fillStyle = plot.watered ? '#4a3220' : '#6b4a2f';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = plot.watered ? '#2e1f12' : '#8a6a45';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  if (plot.watered) {
    ctx.fillStyle = 'rgba(120, 180, 255, 0.5)';
    for (let i = 0; i < 3; i++) {
      const dx = r.x + 24 + i * 48;
      ctx.beginPath();
      ctx.arc(dx, r.y + r.h - 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hovered) {
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
  }
}

function drawLeaf(ctx, x, y, size, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlower(ctx, x, y, size, petal, center) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * size * 0.55, y + Math.sin(a) * size * 0.55, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrop(ctx, plot, season, now) {
  const crop = CROPS[plot.crop];
  const stage = growthStage(plot, season);
  const r = plotRect(plot.col, plot.row);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 18;
  if (stage === 1) {
    // Seeds in a neat row.
    ctx.fillStyle = '#e8dcc0';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx - 28 + i * 28, base - 6, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 2) {
    // Sprouts: two small leaves each.
    for (let i = 0; i < 3; i++) {
      const x = cx - 28 + i * 28;
      drawLeaf(ctx, x - 5, base - 12, 16, '#7fb069', -0.5);
      drawLeaf(ctx, x + 5, base - 12, 16, '#8ec47a', 0.5);
    }
    return;
  }
  // Stages 3 and 4: stems and leaves, then the crop's own fruit.
  for (let i = 0; i < 3; i++) {
    const x = cx - 30 + i * 30;
    const h = stage === 4 ? 62 : 44;
    ctx.strokeStyle = '#4e7a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, base - h);
    ctx.stroke();
    drawLeaf(ctx, x - 7, base - h * 0.55, 18, '#5d9148', -0.7);
    drawLeaf(ctx, x + 7, base - h * 0.7, 18, '#6fae56', 0.7);
    if (stage === 3) {
      ctx.fillStyle = crop.color;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(x, base - h - 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (stage === 4) {
    const ripe = crop.id === 'moonpetal';
    if (ripe) {
      // Moonpetals glow at every hour, brightest at night.
      const pulse = 0.5 + 0.3 * Math.sin(now / 600);
      ctx.fillStyle = `rgba(201, 167, 255, ${0.22 * pulse + 0.12})`;
      for (let i = 0; i < 3; i++) {
        const x = cx - 30 + i * 30;
        ctx.beginPath();
        ctx.arc(x, base - 68, 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = cx - 30 + i * 30;
      const y = base - 68;
      if (crop.id === 'moonpetal') drawFlower(ctx, x, y, 15, crop.ripe, '#ffd76a');
      else if (crop.id === 'sunberry') {
        ctx.fillStyle = crop.ripe;
        ctx.beginPath();
        ctx.arc(x - 6, y, 8, 0, Math.PI * 2);
        ctx.arc(x + 6, y - 6, 8, 0, Math.PI * 2);
        ctx.arc(x, y + 6, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'springpea') {
        ctx.strokeStyle = '#4e7a3a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.quadraticCurveTo(x + 10, y, x, y - 12);
        ctx.stroke();
        ctx.fillStyle = crop.ripe;
        ctx.beginPath();
        ctx.ellipse(x, y - 2, 5, 11, 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'pumpkin') {
        ctx.fillStyle = crop.ripe;
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 16, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b85c14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y - 8);
        ctx.lineTo(x, y + 15);
        ctx.stroke();
      } else {
        // Frostturnip: pale root with frosty leaves.
        ctx.fillStyle = crop.ripe;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        drawLeaf(ctx, x - 6, y - 12, 14, '#bfe8d0', -0.6);
        drawLeaf(ctx, x + 6, y - 12, 14, '#bfe8d0', 0.6);
      }
    }
    // Ripe glow ring on the bed.
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawWeeds(ctx, plot) {
  const r = plotRect(plot.col, plot.row);
  ctx.strokeStyle = '#2f6b2f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const x = r.x + 20 + i * 26;
    ctx.beginPath();
    ctx.moveTo(x, r.y + r.h - 14);
    ctx.quadraticCurveTo(x + (i % 2 === 0 ? -8 : 8), r.y + r.h - 46, x + (i % 2 === 0 ? -12 : 12), r.y + r.h - 58);
    ctx.stroke();
  }
  ctx.fillStyle = '#e07b39';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WEEDS!', r.x + r.w / 2, r.y + 18);
  ctx.textAlign = 'left';
}

function drawWilted(ctx, plot) {
  const r = plotRect(plot.col, plot.row);
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const x = r.x + r.w / 2 - 28 + i * 28;
    ctx.beginPath();
    ctx.moveTo(x, r.y + r.h - 16);
    ctx.quadraticCurveTo(x - 10, r.y + r.h - 40, x - 16, r.y + r.h - 30);
    ctx.stroke();
  }
  ctx.fillStyle = '#d8c49a';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WILTED!', r.x + r.w / 2, r.y + 18);
  ctx.textAlign = 'left';
}

function drawWateringCan(ctx, x, y) {
  // A little green can, tilted as if pouring, with falling drops.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#5da85f';
  roundRect(ctx, -26, -16, 44, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#4a8a4c';
  ctx.fillRect(-26, -16, 44, 8);
  ctx.strokeStyle = '#3d7a3f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -8);
  ctx.lineTo(38, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-26, -10);
  ctx.quadraticCurveTo(-40, -12, -38, 6);
  ctx.stroke();
  ctx.fillStyle = '#7fb069';
  ctx.fillRect(-24, -24, 16, 8);
  ctx.restore();
  // Drops falling from the spout.
  ctx.fillStyle = 'rgba(140, 200, 255, 0.9)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + 30 + i * 5, y + 18 + i * 12, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSeedCursor(ctx, x, y, crop) {
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(crop.name, x, y - 14);
  ctx.textAlign = 'left';
}

function drawShovelCursor(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.6);
  ctx.fillStyle = '#b08954';
  ctx.fillRect(-3, -18, 6, 22);
  ctx.fillStyle = '#c0c8d0';
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(8, 4);
  ctx.lineTo(0, 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Draw one frame of the garden. `view` carries hover, mouse and clock. */
export function drawGarden(ctx, state, view) {
  const now = view.now;
  const season = view.season;
  drawSky(ctx, state, now);
  ctx.fillStyle = 'rgba(16, 26, 19, 0.75)';
  roundRect(ctx, 12, 8, CANVAS_W - 24, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#e8f2e4';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  const t = state.timeOfDay;
  ctx.fillText(`Day ${state.day} — ${season}  ·  ${t < 0.75 ? 'Daylight' : 'Night'}`, 26, 30);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#a9c4ab';
  const seasonCrop = Object.values(CROPS).find((c) => c.best === season);
  ctx.fillText(
    `${season} loves ${seasonCrop ? seasonCrop.name : ''} — grows faster, sells for more.`,
    26,
    50,
  );
  ctx.textAlign = 'left';
  state.plots.forEach((plot, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const hovered = view.hover && view.hover.col === col && view.hover.row === row;
    drawBed(ctx, state, plot, col, row, hovered);
    const withPos = { ...plot, col, row };
    if (plot.wilted) drawWilted(ctx, withPos);
    else if (plot.weed) drawWeeds(ctx, withPos);
    else if (plot.crop) drawCrop(ctx, withPos, season, now);
    else {
      ctx.fillStyle = 'rgba(232, 242, 228, 0.5)';
      ctx.font = '12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', rCenterX(col), plotRect(col, row).y + 22);
      ctx.textAlign = 'left';
    }
  });
  // The tool in hand follows the mouse.
  if (view.mouse) {
    const { x, y } = view.mouse;
    if (state.tool === 'can') drawWateringCan(ctx, x, y);
    else if (state.tool === 'shovel') drawShovelCursor(ctx, x, y);
    else if (state.tool.startsWith('seed:')) {
      drawSeedCursor(ctx, x, y, CROPS[state.tool.slice(5)]);
    }
  }
}

function rCenterX(col) {
  return plotRect(col, 0).x + PLOT_W / 2;
}
