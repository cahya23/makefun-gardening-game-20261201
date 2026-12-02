// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh garden — tilling beds, planting a spread of
// crops, watering them and ending days — so the frame is what a real game
// looks like and the same seed always gives the same frame. The play scene
// is staged to show crops at several stages of growth at once, the watering
// can in hand, the seed and harvest inventory, and the season calendar.
import { CROPS } from './crops.js';
import { TOOL_BASKET, TOOL_CAN, TOOL_HOE, TOOL_SEED } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function tillAll(world) {
  world.state.tool = TOOL_HOE;
  for (let index = 0; index < 12; index += 1) world.useTool(index);
}

function plantWave(world, plots, cropIds) {
  // Clear any weed that sprouted on these beds, then plant this wave.
  world.state.tool = TOOL_HOE;
  for (const index of plots) world.useTool(index);
  world.state.tool = TOOL_SEED;
  for (let wave = 0; wave < plots.length; wave += 1) {
    const cropId = cropIds[wave];
    const index = plots[wave];
    world.state.selectedCrop = cropId;
    while (world.state.seeds[cropId] <= 0 && world.state.coins >= CROPS[cropId].seedPrice) {
      world.buySeed(cropId);
    }
    world.useTool(index);
  }
}

function waterAll(world) {
  world.state.tool = TOOL_CAN;
  for (let index = 0; index < 12; index += 1) world.useTool(index);
}

function endDays(world, count) {
  for (let day = 0; day < count; day += 1) {
    waterAll(world);
    const events = world.endDay();
    if (events & 32) break; // EVENT_OVER
    // Rain already watered the beds; otherwise water again after the new day.
    if (world.state.weather !== 'rain') waterAll(world);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  // The staged scenes are a photo shoot, not a played year: give the shoot
  // a full seed purse so every bed can show a crop.
  world.state.coins = 200;
  if (name !== 'play' && name !== 'end') {
    tillAll(world);
    plantWave(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [4, 3, 2, 1, 0, 4, 3, 2, 1, 0, 3, 2]);
    waterAll(world);
    world.state.tool = TOOL_CAN;
    world.state.message = 'Till, plant, water, harvest — the garden is yours!';
    return { screen: SCREEN_TITLE, best: 0 };
  }
  tillAll(world);
  if (name === 'play') {
    // Three planting waves two days apart: the first wave is ripe, the
    // second is mid-growth and the third is still sprouting, so every
    // growth stage shows on screen at once.
    plantWave(world, [0, 1, 2, 3], [4, 3, 2, 1]);
    endDays(world, 2);
    plantWave(world, [4, 5, 6, 7], [0, 4, 3, 2]);
    endDays(world, 2);
    plantWave(world, [8, 9, 10, 11], [1, 0, 3, 2]);
    endDays(world, 2);
    waterAll(world);
    world.state.tool = TOOL_CAN;
    world.state.message = 'Watered. It will grow tonight.';
    return { screen: SCREEN_PLAY, best: 86 };
  }
  // End scene: play a full year through to the harvest festival.
  plantWave(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [4, 3, 2, 1, 0, 4, 3, 2, 1, 0, 3, 2]);
  endDays(world, 14);
  world.state.tool = TOOL_BASKET;
  // Harvest everything ripe, then run out the year.
  for (let index = 0; index < 12; index += 1) world.useTool(index);
  while (!(world.endDay() & 32)) {
    waterAll(world);
    for (let index = 0; index < 12; index += 1) world.useTool(index);
  }
  return { screen: SCREEN_OVER, best: world.state.totalEarned };
}
