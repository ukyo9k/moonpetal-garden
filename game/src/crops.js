// Moonpetal Garden — crop catalogue and the season calendar.
// Each crop names the season it loves: in that season it grows one watered
// day faster and sells for half as much again. Everywhere else it still
// grows, so the choice is always "what pays best now" versus "what is ready".

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const SEASON_COLORS = {
  Spring: '#7fb069',
  Summer: '#f7c948',
  Autumn: '#e07b39',
  Winter: '#8ecae6',
};

export const CROPS = {
  moonpetal: {
    id: 'moonpetal',
    name: 'Moonpetal',
    cost: 6,
    days: 4,
    price: 18,
    best: 'Autumn',
    color: '#c9a7ff',
    ripe: '#efe6ff',
    blurb: 'Glows under moonlight. Slow, but the dearest bloom.',
  },
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    cost: 4,
    days: 2,
    price: 10,
    best: 'Summer',
    color: '#ff9f43',
    ripe: '#ff6b35',
    blurb: 'Quick and sunny. A summer bed pays for itself fast.',
  },
  springpea: {
    id: 'springpea',
    name: 'Springpea',
    cost: 3,
    days: 2,
    price: 8,
    best: 'Spring',
    color: '#7fb069',
    ripe: '#a7e08a',
    blurb: 'Cheap, cheerful, first to the table in spring.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    cost: 5,
    days: 3,
    price: 14,
    best: 'Autumn',
    color: '#e07b39',
    ripe: '#f4842c',
    blurb: 'Fat autumn squash. Worth the wait when leaves turn.',
  },
  frostturnip: {
    id: 'frostturnip',
    name: 'Frostturnip',
    cost: 4,
    days: 3,
    price: 12,
    best: 'Winter',
    color: '#8ecae6',
    ripe: '#d6f0ff',
    blurb: 'Sweetens in the frost. The only crop that loves winter.',
  },
};

export const CROP_ORDER = ['moonpetal', 'sunberry', 'springpea', 'pumpkin', 'frostturnip'];

/** Season name for an absolute day number (day 1 is the first day of Spring). */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

/** Day number inside its season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Watered days a crop needs to ripen in the given season. */
export function daysToRipe(crop, season) {
  return crop.best === season ? Math.max(1, crop.days - 1) : crop.days;
}

/** Coins one harvested crop sells for in the given season. */
export function sellPrice(crop, season) {
  return crop.best === season ? Math.round(crop.price * 1.5) : crop.price;
}

/** Growth stage of a plot: 0 empty, 1 seed, 2 sprout, 3 growing, 4 ripe. */
export function growthStage(plot, season) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  const need = daysToRipe(crop, season);
  if (plot.growth >= need) return 4;
  if (plot.growth <= 0) return 1;
  return plot.growth / need < 0.45 ? 2 : 3;
}
