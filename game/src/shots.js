// Moonpetal Garden — screenshot presets.
// ?shot=cover (and friends) stages a lively garden so a still image shows
// the whole game at once: beds at several growth stages, the watering can
// in hand, full seed and harvest inventories, and the season calendar.
// These only rearrange the game's own state; they add no new art.

import { COLS, ROWS } from './state.js';

function setPlot(state, col, row, patch) {
  const plot = state.plots[row * COLS + col];
  Object.assign(plot, patch);
  return plot;
}

/** Stage a garden: mixed growth, some watered, a weed or two, ripe gold. */
function mixedGarden(state) {
  // Row 1: seed, sprout, growing, ripe moonpetal.
  setPlot(state, 0, 0, { crop: 'moonpetal', growth: 0 });
  setPlot(state, 1, 0, { crop: 'moonpetal', growth: 1 });
  setPlot(state, 2, 0, { crop: 'sunberry', growth: 1, watered: true });
  setPlot(state, 3, 0, { crop: 'moonpetal', growth: 4, watered: true });
  // Row 2: ripe pumpkin, growing pea, sprout, weed.
  setPlot(state, 0, 1, { crop: 'pumpkin', growth: 3, watered: true });
  setPlot(state, 1, 1, { crop: 'springpea', growth: 0 });
  setPlot(state, 2, 1, { crop: 'frostturnip', growth: 1, watered: true });
  setPlot(state, 3, 1, { weed: true });
  // Row 3: ripe sunberry, seed, growing turnip, empty.
  setPlot(state, 0, 2, { crop: 'sunberry', growth: 2, watered: true });
  setPlot(state, 1, 2, { crop: 'springpea', growth: 0 });
  setPlot(state, 2, 2, { crop: 'frostturnip', growth: 2 });
}

export const SHOTS = {
  /** The cover: a spring morning, can in hand over a thirsty bed. */
  cover(state) {
    state.day = 3;
    state.timeOfDay = 0.2;
    state.coins = 86;
    state.earned = 74;
    state.seeds = { moonpetal: 3, sunberry: 4, springpea: 5, pumpkin: 2, frostturnip: 2 };
    state.harvest = { moonpetal: 2, sunberry: 3, springpea: 1, pumpkin: 0, frostturnip: 1 };
    state.tool = 'can';
    mixedGarden(state);
    return { mouse: { x: 430, y: 300 } };
  },
  /** High summer: sunberries ripe, the basket filling up. */
  summer(state) {
    state.day = 11;
    state.timeOfDay = 0.45;
    state.coins = 142;
    state.earned = 130;
    state.seeds = { moonpetal: 1, sunberry: 6, springpea: 2, pumpkin: 3, frostturnip: 0 };
    state.harvest = { moonpetal: 1, sunberry: 5, springpea: 2, pumpkin: 1, frostturnip: 0 };
    state.tool = 'can';
    mixedGarden(state);
    setPlot(state, 3, 0, { crop: 'sunberry', growth: 2, watered: true });
    setPlot(state, 0, 1, { crop: 'sunberry', growth: 2, watered: true });
    return { mouse: { x: 250, y: 430 } };
  },
  /** Night in autumn: moonpetals glowing, fireflies out, festival near. */
  night(state) {
    state.day = 19;
    state.timeOfDay = 0.85;
    state.coins = 187;
    state.earned = 187;
    state.seeds = { moonpetal: 4, sunberry: 1, springpea: 0, pumpkin: 4, frostturnip: 2 };
    state.harvest = { moonpetal: 3, sunberry: 0, springpea: 0, pumpkin: 2, frostturnip: 1 };
    state.tool = 'can';
    mixedGarden(state);
    setPlot(state, 3, 0, { crop: 'moonpetal', growth: 4, watered: true });
    setPlot(state, 0, 1, { crop: 'moonpetal', growth: 3, watered: true });
    return { mouse: { x: 560, y: 170 } };
  },
  /** Deep winter: frostturnips ripe, a wilted plant to clear, basket full. */
  winter(state) {
    state.day = 25;
    state.timeOfDay = 0.3;
    state.coins = 214;
    state.earned = 214;
    state.won = true;
    state.seeds = { moonpetal: 2, sunberry: 0, springpea: 1, pumpkin: 1, frostturnip: 5 };
    state.harvest = { moonpetal: 2, sunberry: 1, springpea: 0, pumpkin: 2, frostturnip: 4 };
    state.tool = 'shovel';
    mixedGarden(state);
    setPlot(state, 3, 0, { crop: 'frostturnip', growth: 3, watered: true });
    setPlot(state, 0, 1, { crop: 'frostturnip', growth: 3, watered: true });
    setPlot(state, 2, 2, { crop: 'pumpkin', growth: 2, wilted: true });
    return { mouse: { x: 560, y: 430 } };
  },
};

/** Apply a named shot preset, if the URL asked for one. Returns the view it wants. */
export function applyShot(state) {
  const name = new URLSearchParams(window.location.search).get('shot');
  if (!name || !SHOTS[name]) return null;
  return SHOTS[name](state);
}
