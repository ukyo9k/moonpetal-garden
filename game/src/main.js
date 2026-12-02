// Moonpetal Garden — the game loop and the panels around the canvas.
// Owns the clock, the HUD (tools, seeds, harvest, calendar, log) and the
// wiring between input, state and rendering. The canvas draws the garden;
// the DOM panels carry the numbers.

import { CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, SEASON_COLORS, dayInSeason, daysToRipe, growthStage, seasonOf, sellPrice } from './crops.js';
import { drawGarden, plotRect } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { buySeed, endDay as stateEndDay, newGame, season, sellHarvest, tick, timeName, FESTIVAL_TARGET } from './state.js';
import { sfx, setMuted, isMuted } from './audio.js';

const state = newGame();
const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

const view = {
  hover: null,
  mouse: null,
  now: 0,
  season: season(state),
};

let toastTimer = 0;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2200);
}

const api = {
  state,
  isRipe(plot) {
    return plot.crop && growthStage(plot, season(state)) === 4;
  },
  setMouse(point) {
    view.mouse = point;
  },
  setHover(hit) {
    view.hover = hit;
  },
  act(fn) {
    const result = fn();
    if (!result) return;
    if (result.msg) toast(result.msg);
    if (result.sound) sfx[result.sound]();
    renderHud();
  },
  selectSeed(cropId) {
    state.tool = `seed:${cropId}`;
    state.selectedSeed = cropId;
    renderHud();
  },
  selectTool(tool) {
    state.tool = tool;
    renderHud();
  },
  endDay() {
    const result = stateEndDay(state);
    if (result.sound) sfx[result.sound]();
    view.season = season(state);
    renderHud();
  },
  toggleMute() {
    setMuted(!isMuted());
    renderHud();
  },
};

function el(id) {
  return document.getElementById(id);
}

function renderTools() {
  const wrap = el('tools');
  wrap.innerHTML = '';
  const tools = [
    { id: 'can', name: 'Watering Can', key: 'C', desc: 'Water a bed so its crop grows tonight' },
    { id: 'shovel', name: 'Shovel', key: 'X', desc: 'Clear weeds, wilted plants, or uproot a crop' },
  ];
  for (const tool of tools) {
    const row = document.createElement('div');
    row.className = `toolrow${state.tool === tool.id ? ' selected' : ''}`;
    row.innerHTML = `<span class="dot" style="background:${tool.id === 'can' ? '#5da85f' : '#b08954'}"></span><span class="name">${tool.name}</span><span class="key">${tool.key}</span>`;
    row.title = tool.desc;
    row.addEventListener('click', () => api.selectTool(tool.id));
    wrap.appendChild(row);
  }
}

function renderSeeds() {
  const wrap = el('seeds');
  wrap.innerHTML = '';
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const current = season(state);
    const inSeason = crop.best === current;
    const row = document.createElement('div');
    row.className = `seedrow${state.tool === `seed:${id}` ? ' selected' : ''}`;
    row.innerHTML = `<span class="dot" style="background:${crop.color}"></span>` +
      `<span class="name">${crop.name}${inSeason ? ' ★' : ''} ×${state.seeds[id]}</span>` +
      `<span class="price">${crop.cost}c·${daysToRipe(crop, current)}d·${sellPrice(crop, current)}c</span>` +
      `<button type="button" class="buy" title="Buy one ${crop.name} seed for ${crop.cost} coins (key ${i + 1} selects it)" ${state.coins < crop.cost ? 'disabled' : ''}>+</button>`;
    row.title = `${crop.blurb} Loves ${crop.best}.`;
    row.addEventListener('click', (event) => {
      if (event.target.closest('.buy')) return;
      api.selectSeed(id);
    });
    row.querySelector('.buy').addEventListener('click', (event) => {
      event.stopPropagation();
      const result = buySeed(state, id);
      if (result.msg) toast(result.msg);
      if (result.sound) sfx[result.sound]();
      renderHud();
    });
    wrap.appendChild(row);
  });
}

function renderHarvest() {
  const wrap = el('harvest');
  wrap.innerHTML = '';
  let total = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    total += n;
    if (n === 0) continue;
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'harvestrow';
    row.innerHTML = `<span class="dot" style="background:${crop.ripe}"></span><span class="name">${crop.name}</span><span class="count">×${n} · ${n * sellPrice(crop, season(state))}c</span>`;
    wrap.appendChild(row);
  }
  if (total === 0) {
    wrap.innerHTML = '<p class="hint">Nothing yet — harvest a ripe crop and it lands here.</p>';
  }
  el('sellBtn').disabled = total === 0;
}

function renderCalendar() {
  const wrap = el('calendar');
  wrap.innerHTML = '';
  const current = season(state);
  const dayNum = dayInSeason(state.day);
  for (const name of SEASONS) {
    const row = document.createElement('div');
    row.className = `seasonrow${name === current ? ' current' : ''}`;
    const best = Object.values(CROPS).find((c) => c.best === name);
    let dots = '';
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const cls = name === current && d < dayNum ? 'done' : name === current && d === dayNum ? 'today' : '';
      dots += `<span class="dotday ${cls}" style="${name === current ? '' : `border-color:${SEASON_COLORS[name]}`}"></span>`;
    }
    row.innerHTML = `<span class="sname" style="color:${SEASON_COLORS[name]}">${name}</span><span class="dots">${dots}</span><span class="best">★ ${best ? best.name : ''}</span>`;
    wrap.appendChild(row);
  }
  const best = Object.values(CROPS).find((c) => c.best === current);
  el('seasonHint').textContent = `It is ${current}, day ${dayNum} of ${DAYS_PER_SEASON}. ` +
    `${best ? `${best.name} grows one day faster and sells for ${sellPrice(best, current)}c now.` : ''} ` +
    `Each season lasts ${DAYS_PER_SEASON} days, then the year turns.`;
}

function renderLog() {
  const list = el('log');
  list.innerHTML = '';
  for (const line of state.log) {
    const li = document.createElement('li');
    li.textContent = line;
    list.appendChild(li);
  }
}

function renderHud() {
  el('dayLabel').textContent = `Day ${state.day} · ${season(state)}`;
  el('coinsLabel').textContent = `${state.coins} coins`;
  el('earnedLabel').textContent = `Earned ${state.earned}`;
  el('timeLabel').textContent = timeName(state.timeOfDay);
  el('dayFill').style.width = `${Math.round(state.timeOfDay * 100)}%`;
  el('goalText').textContent = state.won
    ? 'Harvest Festival won! The garden glows — keep playing!'
    : `Earn ${FESTIVAL_TARGET} coins to win the Harvest Festival! (${state.earned}/${FESTIVAL_TARGET})`;
  el('goalText').classList.toggle('won', state.won);
  el('goalFill').style.width = `${Math.min(100, Math.round((state.earned / FESTIVAL_TARGET) * 100))}%`;
  el('muteBtn').textContent = isMuted() ? 'Muted' : 'Sound on';
  renderTools();
  renderSeeds();
  renderHarvest();
  renderCalendar();
  renderLog();
}

el('endDayBtn').addEventListener('click', () => api.endDay());
el('muteBtn').addEventListener('click', () => api.toggleMute());
el('sellBtn').addEventListener('click', () => {
  const result = sellHarvest(state);
  if (result.msg) toast(result.msg);
  if (result.sound) sfx[result.sound]();
  renderHud();
});

attachInput(canvas, api);

// A screenshot preset stages the garden; a normal visit starts fresh.
// While a preset is staged the clock is frozen, so a still image always
// shows the staged moment instead of drifting into the next hour.
const shotView = applyShot(state);
const shotStaged = shotView !== null;
if (shotView && shotView.mouse) {
  view.mouse = shotView.mouse;
  const hit = (() => {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const r = plotRect(col, row);
        if (shotView.mouse.x >= r.x && shotView.mouse.x < r.x + r.w && shotView.mouse.y >= r.y && shotView.mouse.y < r.y + r.h) {
          return { col, row };
        }
      }
    }
    return null;
  })();
  view.hover = hit;
}
view.season = season(state);
renderHud();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  view.now = now;
  if (!shotStaged && tick(state, dt)) {
    view.season = season(state);
    renderHud();
  }
  // The day bar moves every frame; the rest of the HUD only on change.
  el('dayFill').style.width = `${Math.round(state.timeOfDay * 100)}%`;
  el('timeLabel').textContent = timeName(state.timeOfDay);
  drawGarden(ctx, state, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
