// Moonpetal Garden — the garden's state and its rules.
// A plot is one soil bed. Crops grow one step per watered day; two dry
// days in a row wilt them. Weeds sprout overnight on empty beds. Days run
// 75 seconds of real time, and the season turns every seven days.

import { CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, daysToRipe, seasonOf } from './crops.js';

export const COLS = 4;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;
export const DAY_SECONDS = 75;
export const FESTIVAL_TARGET = 200;

export function newGame() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    plots.push({ crop: null, growth: 0, watered: false, dryDays: 0, weed: false, wilted: false });
  }
  return {
    day: 1,
    timeOfDay: 0.15, // 0 dawn, 1 dusk; a day starts in the morning
    coins: 30,
    earned: 0,
    seeds: { moonpetal: 2, sunberry: 2, springpea: 3, pumpkin: 1, frostturnip: 1 },
    harvest: { moonpetal: 0, sunberry: 0, springpea: 0, pumpkin: 0, frostturnip: 0 },
    tool: 'can',
    selectedSeed: 'moonpetal',
    plots,
    log: ['Welcome to Moonpetal Garden. Plant a seed, water it, harvest it.'],
    won: false,
    over: false,
  };
}

export function season(state) {
  return seasonOf(state.day);
}

/** The plot at grid position (col, row), or null outside the beds. */
export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

function note(state, text) {
  state.log.unshift(text);
  if (state.log.length > 8) state.log.length = 8;
}

/** Plant the selected seed in an empty, weed-free bed. Returns a message. */
export function plantSeed(state, plot, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, msg: 'Pick a seed first.' };
  if (plot.crop) return { ok: false, msg: 'That bed is already planted.' };
  if (plot.weed) return { ok: false, msg: 'Clear the weeds with the shovel first.' };
  if (plot.wilted) return { ok: false, msg: 'Clear the wilted plant with the shovel first.' };
  if (state.seeds[cropId] <= 0) return { ok: false, msg: `No ${crop.name} seeds left — buy more.` };
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  note(state, `Planted ${crop.name}. Water it today so it grows.`);
  return { ok: true, msg: `${crop.name} planted!`, sound: 'plant' };
}

/** Water a bed. Watered soil stays dark until the day ends. */
export function waterPlot(state, plot) {
  if (plot.watered) return { ok: false, msg: 'Already watered today.' };
  plot.watered = true;
  if (plot.crop && !plot.wilted) plot.dryDays = 0;
  return { ok: true, msg: 'Splish! Bed watered.', sound: 'water' };
}

/** Harvest a ripe crop into the basket. */
export function harvestPlot(state, plot) {
  if (!plot.crop || plot.wilted) return { ok: false, msg: '' };
  const crop = CROPS[plot.crop];
  if (plot.growth < daysToRipe(crop, season(state))) return { ok: false, msg: 'Not ripe yet — give it water and time.' };
  state.harvest[plot.crop] += 1;
  note(state, `Harvested a ${crop.name}. It waits in the basket.`);
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.dryDays = 0;
  return { ok: true, msg: `${crop.name} harvested!`, sound: 'harvest' };
}

/** Shovel a bed clear: weeds, wilted plants, or a crop you no longer want. */
export function clearPlot(state, plot) {
  if (plot.weed) {
    plot.weed = false;
    return { ok: true, msg: 'Weeds cleared.', sound: 'weed' };
  }
  if (plot.wilted) {
    plot.wilted = false;
    plot.crop = null;
    plot.growth = 0;
    return { ok: true, msg: 'Wilted plant cleared.', sound: 'weed' };
  }
  if (plot.crop) {
    const name = CROPS[plot.crop].name;
    plot.crop = null;
    plot.growth = 0;
    plot.watered = false;
    return { ok: true, msg: `${name} uprooted.`, sound: 'weed' };
  }
  return { ok: false, msg: 'Nothing to clear here.' };
}

/** Buy one seed of a crop with coins. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, msg: '' };
  if (state.coins < crop.cost) return { ok: false, msg: `Need ${crop.cost} coins for a ${crop.name} seed.` };
  state.coins -= crop.cost;
  state.seeds[cropId] += 1;
  return { ok: true, msg: `Bought a ${crop.name} seed.`, sound: 'buy' };
}

/** Sell the whole harvest basket at today's prices. */
export function sellHarvest(state) {
  const current = season(state);
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    if (n > 0) {
      total += n * priceOf(id, current);
      count += n;
      state.harvest[id] = 0;
    }
  }
  if (count === 0) return { ok: false, msg: 'The basket is empty — harvest something first.' };
  state.coins += total;
  state.earned += total;
  note(state, `Sold ${count} crops for ${total} coins.`);
  if (!state.won && state.earned >= FESTIVAL_TARGET) {
    state.won = true;
    note(state, 'Harvest Festival won! The garden glows — keep playing!');
    return { ok: true, msg: `Sold for ${total} coins — Festival won!`, sound: 'festival' };
  }
  return { ok: true, msg: `Sold ${count} crops for ${total} coins!`, sound: 'coin' };
}

function priceOf(cropId, currentSeason) {
  const crop = CROPS[cropId];
  return crop.best === currentSeason ? Math.round(crop.price * 1.5) : crop.price;
}

/** Advance one clock tick (dt seconds). Returns true when the day turned. */
export function tick(state, dt) {
  state.timeOfDay += dt / DAY_SECONDS;
  if (state.timeOfDay >= 1) {
    endDay(state);
    return true;
  }
  return false;
}

/** Night falls: watered crops grow, dry ones suffer, weeds sprout. */
export function endDay(state) {
  const current = season(state);
  let grew = 0;
  let wilted = 0;
  for (const plot of state.plots) {
    if (plot.crop && !plot.wilted) {
      if (plot.watered) {
        plot.growth += 1;
        grew += 1;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) {
          plot.wilted = true;
          wilted += 1;
        }
      }
    }
    plot.watered = false;
  }
  // Weeds sprout overnight on one or two empty beds.
  const empty = state.plots.filter((p) => !p.crop && !p.weed && !p.wilted);
  const sprouts = Math.min(empty.length, 1 + (Math.random() < 0.6 ? 1 : 0));
  for (let i = 0; i < sprouts; i++) {
    const pick = empty.splice(Math.floor(Math.random() * empty.length), 1)[0];
    if (pick) pick.weed = true;
  }
  state.day += 1;
  state.timeOfDay = 0;
  const next = season(state);
  let msg = `Day ${state.day} dawns. ${grew} crop${grew === 1 ? '' : 's'} grew overnight.`;
  if (wilted > 0) msg += ` ${wilted} wilted from thirst!`;
  if (sprouts > 0) msg += ` ${sprouts} weed${sprouts === 1 ? '' : 's'} sprouted.`;
  if (next !== current) msg += ` A new season: ${next}!`;
  note(state, msg);
  return { sound: 'dawn' };
}

/** Human name for the time of day, for the header bar. */
export function timeName(t) {
  if (t < 0.25) return 'Morning';
  if (t < 0.5) return 'Midday';
  if (t < 0.75) return 'Afternoon';
  return 'Night';
}
