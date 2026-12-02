// The five crops and the four seasons. Each crop grows on its own schedule
// (days of watering it needs), costs its own seed price, and pays its own
// harvest price. Each season names one crop its favourite: that crop grows
// one day faster and sells for double while the season lasts, so the best
// planting changes as the calendar turns.
import { DAYS_PER_SEASON } from './config.js';

export const CROP_TOMATO = 0;
export const CROP_CARROT = 1;
export const CROP_CHILI = 2;
export const CROP_CORN = 3;
export const CROP_PUMPKIN = 4;

export const CROPS = [
  {
    id: CROP_TOMATO, name: 'Tomato', short: 'Tom',
    days: 3, seedPrice: 4, sellPrice: 12,
    sprout: '#7bc96f', leaf: '#3e8f3a', fruit: '#e5534b',
    blurb: 'Quick and steady',
  },
  {
    id: CROP_CARROT, name: 'Carrot', short: 'Car',
    days: 4, seedPrice: 5, sellPrice: 18,
    sprout: '#7bc96f', leaf: '#4a9e4d', fruit: '#f28c28',
    blurb: 'Hides underground',
  },
  {
    id: CROP_CHILI, name: 'Chili', short: 'Chi',
    days: 5, seedPrice: 7, sellPrice: 26,
    sprout: '#7bc96f', leaf: '#2f7d32', fruit: '#d42a1e',
    blurb: 'Small but fiery',
  },
  {
    id: CROP_CORN, name: 'Corn', short: 'Cor',
    days: 6, seedPrice: 9, sellPrice: 34,
    sprout: '#8fd07a', leaf: '#57a047', fruit: '#f2c94c',
    blurb: 'Tall summer gold',
  },
  {
    id: CROP_PUMPKIN, name: 'Pumpkin', short: 'Pum',
    days: 8, seedPrice: 12, sellPrice: 55,
    sprout: '#8fd07a', leaf: '#3e8f3a', fruit: '#ef8f2a',
    blurb: 'Slow, heavy, rich',
  },
];

/** Growth stages a crop is drawn in: 0 seed, 1 sprout, 2 growing, 3 almost, 4 ready. */
export const STAGE_COUNT = 5;

export const SEASONS = [
  { name: 'Spring', indonesian: 'Semi', favourite: CROP_TOMATO, colour: '#bfe3c0', rain: 0.25 },
  { name: 'Summer', indonesian: 'Panas', favourite: CROP_CORN, colour: '#ffe9a8', rain: 0.15 },
  { name: 'Autumn', indonesian: 'Gugur', favourite: CROP_PUMPKIN, colour: '#f7c98b', rain: 0.35 },
  { name: 'Winter', indonesian: 'Dingin', favourite: CROP_CARROT, colour: '#c3d5e8', rain: 0.3 },
];

/** Season index (0-3) of a 1-based day number. */
export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Day number inside its season (1-10). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Days of watering a crop needs in this season (favourite grows a day faster). */
export function daysToGrow(crop, day) {
  const favoured = SEASONS[seasonOf(day)].favourite === crop.id;
  return Math.max(1, crop.days - (favoured ? 1 : 0));
}

/** Coins one harvested crop sells for in this season (favourite sells double). */
export function sellPrice(crop, day) {
  const favoured = SEASONS[seasonOf(day)].favourite === crop.id;
  return crop.sellPrice * (favoured ? 2 : 1);
}

/** Which stage (0-4) a crop with `watered` watered days shows, of `needed` total. */
export function stageOf(watered, needed) {
  if (watered <= 0) return 0;
  if (watered >= needed) return 4;
  return 1 + Math.floor(((watered / needed) * 3));
}
