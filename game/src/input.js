// Moonpetal Garden — mouse and keyboard input.
// Clicks land on beds; keys pick tools and seeds. Every action goes
// through the state module, which decides what the click actually does.

import { CROP_ORDER } from './crops.js';
import { plotAtPoint } from './render.js';
import { clearPlot, harvestPlot, plantSeed, plotAt, waterPlot } from './state.js';
import { sfx } from './audio.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

/** Attach input handlers. `api` is the small surface main.js exposes. */
export function attachInput(canvas, api) {
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(canvas, event);
    api.setMouse(point);
    api.setHover(plotAtPoint(point.x, point.y));
  });
  canvas.addEventListener('mouseleave', () => {
    api.setMouse(null);
    api.setHover(null);
  });
  canvas.addEventListener('click', (event) => {
    const point = canvasPoint(canvas, event);
    const hit = plotAtPoint(point.x, point.y);
    if (!hit) return;
    const plot = plotAt(api.state, hit.col, hit.row);
    if (!plot) return;
    api.act(() => {
      // A ripe crop is always harvested first (except with the shovel,
      // which uproots instead).
      if (plot.crop && !plot.wilted && api.isRipe(plot)) {
        if (api.state.tool === 'shovel') return clearPlot(api.state, plot);
        return harvestPlot(api.state, plot);
      }
      if (api.state.tool === 'can') return waterPlot(api.state, plot);
      if (api.state.tool === 'shovel') return clearPlot(api.state, plot);
      if (api.state.tool.startsWith('seed:')) {
        return plantSeed(api.state, plot, api.state.tool.slice(5));
      }
      return { ok: false, msg: '' };
    });
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '5') {
      const cropId = CROP_ORDER[Number(key) - 1];
      if (cropId) api.selectSeed(cropId);
    } else if (key === 'c') {
      api.selectTool('can');
    } else if (key === 'x') {
      api.selectTool('shovel');
    } else if (key === 'n' || key === ' ') {
      event.preventDefault();
      api.endDay();
    } else if (key === 'm') {
      api.toggleMute();
    }
  });
}
