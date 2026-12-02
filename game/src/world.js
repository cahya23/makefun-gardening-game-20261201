// The game's rules and state, with no drawing and no browser in it: the
// twelve plots, the seed and harvest inventory, the coins, the day and season
// calendar, the weather, and what each tool does to a plot. Actions return
// what happened as bit flags, so the caller can react (and play sounds)
// without the world knowing about screens or audio. Water carries between
// days only as moist soil: a crop grows overnight only when its soil was
// watered, and moist soil dries by morning unless rain fell.
import {
  BEDS, PLOTS_PER_BED, PLOT_COUNT, START_COINS, TOOL_BASKET, TOOL_CAN,
  TOOL_HOE, TOOL_SEED, YEAR_DAYS,
} from './config.js';
import { CROPS, daysToGrow, seasonOf, sellPrice, stageOf } from './crops.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_BUY = 8;
export const EVENT_DAY = 16;
export const EVENT_OVER = 32;
export const EVENT_INVALID = 64;
export const EVENT_RAIN = 128;
export const EVENT_WEED = 256;

export const WEATHER_SUN = 'sun';
export const WEATHER_RAIN = 'rain';

function emptyPlot() {
  return { tilled: false, moist: false, crop: -1, watered: 0, weed: false };
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    seeds: [3, 2, 1, 1, 0],
    harvested: [0, 0, 0, 0, 0],
    totalHarvested: 0,
    totalEarned: 0,
    weather: WEATHER_SUN,
    tool: TOOL_SEED,
    selectedCrop: 0,
    plots: [],
    message: 'Welcome to Kebun Nusantara!',
    rainedToday: false,
  };
  for (let index = 0; index < PLOT_COUNT; index += 1) state.plots.push(emptyPlot());

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.seeds = [3, 2, 1, 1, 0];
    state.harvested = [0, 0, 0, 0, 0];
    state.totalHarvested = 0;
    state.totalEarned = 0;
    state.weather = WEATHER_SUN;
    state.tool = TOOL_SEED;
    state.selectedCrop = 0;
    state.rainedToday = false;
    state.message = 'Welcome to Kebun Nusantara!';
    for (const plot of state.plots) {
      plot.tilled = false;
      plot.moist = false;
      plot.crop = -1;
      plot.watered = 0;
      plot.weed = false;
    }
  }

  /** Growth stage (0-4) of a plot's crop, or -1 when the plot holds no crop. */
  function plotStage(plot) {
    if (plot.crop < 0) return -1;
    return stageOf(plot.watered, daysToGrow(CROPS[plot.crop], state.day));
  }

  function isReady(plot) {
    return plot.crop >= 0 && plotStage(plot) === 4;
  }

  /** Use the currently selected tool on plot `index`; returns event flags. */
  function useTool(index) {
    const plot = state.plots[index];
    if (!plot) return EVENT_INVALID;
    if (state.tool === TOOL_HOE) {
      if (plot.weed) {
        plot.weed = false;
        state.message = 'Weed cleared. The bed is ready again.';
        return EVENT_PLANT;
      }
      if (plot.crop >= 0) return EVENT_INVALID;
      if (plot.tilled) return EVENT_INVALID;
      plot.tilled = true;
      state.message = 'Soil tilled. Plant a seed here.';
      return EVENT_PLANT;
    }
    if (state.tool === TOOL_SEED) {
      if (!plot.tilled || plot.crop >= 0 || plot.weed) return EVENT_INVALID;
      const crop = CROPS[state.selectedCrop];
      if (state.seeds[crop.id] <= 0) {
        state.message = `No ${crop.name} seeds left — buy more below.`;
        return EVENT_INVALID;
      }
      state.seeds[crop.id] -= 1;
      plot.crop = crop.id;
      plot.watered = 0;
      state.message = `${crop.name} planted. Water it every day.`;
      return EVENT_PLANT;
    }
    if (state.tool === TOOL_CAN) {
      if (!plot.tilled || plot.crop < 0 || plot.moist) return EVENT_INVALID;
      plot.moist = true;
      state.message = 'Watered. It will grow tonight.';
      return EVENT_WATER;
    }
    if (state.tool === TOOL_BASKET) {
      if (!isReady(plot)) return EVENT_INVALID;
      const crop = CROPS[plot.crop];
      const price = sellPrice(crop, state.day);
      state.coins += price;
      state.totalEarned += price;
      state.totalHarvested += 1;
      state.harvested[crop.id] += 1;
      plot.crop = -1;
      plot.watered = 0;
      plot.moist = false;
      state.message = `Harvested ${crop.name} for ${price} coins!`;
      return EVENT_HARVEST;
    }
    return EVENT_INVALID;
  }

  /** Buy one seed of `cropId` with coins; returns event flags. */
  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (!crop) return EVENT_INVALID;
    if (state.coins < crop.seedPrice) {
      state.message = `Not enough coins for ${crop.name} seeds.`;
      return EVENT_INVALID;
    }
    state.coins -= crop.seedPrice;
    state.seeds[cropId] += 1;
    state.selectedCrop = cropId;
    state.message = `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`;
    return EVENT_BUY;
  }

  /** Roll tomorrow's weather from the season's rain chance. */
  function rollWeather(day) {
    const chance = [0.25, 0.15, 0.35, 0.3][seasonOf(day)];
    return random() < chance ? WEATHER_RAIN : WEATHER_SUN;
  }

  /** End the day: watered crops grow, soil dries, weeds may sprout, and the
   * calendar turns. Rain waters every tilled bed for free. */
  function endDay() {
    let events = EVENT_DAY;
    for (const plot of state.plots) {
      if (plot.crop >= 0 && plot.moist) plot.watered += 1;
      plot.moist = false;
    }
    state.day += 1;
    if (state.day > YEAR_DAYS) {
      state.message = 'The harvest festival is here!';
      return events | EVENT_OVER;
    }
    state.weather = rollWeather(state.day);
    if (state.weather === WEATHER_RAIN) {
      events |= EVENT_RAIN;
      for (const plot of state.plots) if (plot.tilled) plot.moist = true;
      state.message = 'Rain! Every bed is watered for free.';
    } else {
      state.message = 'A new day. Water what you planted.';
    }
    for (const plot of state.plots) {
      if (plot.tilled && plot.crop < 0 && !plot.weed && random() < 0.12) {
        plot.weed = true;
        events |= EVENT_WEED;
      }
    }
    return events;
  }

  return {
    state,
    reset,
    plotStage,
    isReady,
    useTool,
    buySeed,
    endDay,
  };
}
