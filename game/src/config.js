// Every tuning number and colour in one place. The garden is a fixed 1280x720
// logical field; the renderer scales it to the window, so no rule below
// depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// One year is four seasons of ten days; the harvest festival ends day 40.
export const DAYS_PER_SEASON = 10;
export const SEASON_COUNT = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

// The garden: three raised beds, four plots each.
export const BEDS = 3;
export const PLOTS_PER_BED = 4;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

// A crop that is not watered simply does not grow that night; nothing withers.
export const START_COINS = 30;

export const TOOL_HOE = 0;
export const TOOL_SEED = 1;
export const TOOL_CAN = 2;
export const TOOL_BASKET = 3;
export const TOOLS = ['Hoe', 'Seeds', 'Watering Can', 'Basket'];

export const PALETTE = {
  backdrop: '#1d2b1f',
  skySpring: '#bfe3c0',
  skySummer: '#ffe9a8',
  skyAutumn: '#f7c98b',
  skyWinter: '#c3d5e8',
  grass: '#5da24a',
  grassDry: '#8aa653',
  bedWood: '#8a5a33',
  bedWoodDark: '#6f4525',
  soilUntilled: '#7d8a4a',
  soilDry: '#8a6a42',
  soilMoist: '#5e4126',
  fence: '#a9804f',
  text: '#f4f1e4',
  darkText: '#2c2417',
  muted: '#c9c2a8',
  panel: '#2e3d2a',
  panelEdge: '#4a6741',
  gold: '#f2c94c',
  water: '#4fc3f7',
  weed: '#3f7a2e',
  heart: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'kebun-nusantara.best';
