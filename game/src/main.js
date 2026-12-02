// Boot and the one loop: input is read every frame and the renderer paints
// what is there. The game moves between four screens: title, play, paused
// and the harvest festival. Clicks hit plots, tool buttons, seed cards or
// the End Day button; keys do the same work for keyboard players.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { CROPS } from './crops.js';
import { createRandom } from './random.js';
import {
  EVENT_BUY, EVENT_DAY, EVENT_HARVEST, EVENT_INVALID, EVENT_OVER,
  EVENT_PLANT, EVENT_WATER, createWorld,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_NEXT_SEED,
  ACTION_PAUSE, ACTION_PREV_SEED, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toField(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Till a bed, plant a seed, water it every day.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (world.state.totalEarned > best) {
      best = world.state.totalEarned;
      saveBest(best);
    }
    announce(`Harvest festival. You earned ${world.state.totalEarned} coins.`);
  }

  function playSound(events) {
    if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_PLANT) audio.plant();
    else if (events & (EVENT_BUY | EVENT_DAY)) audio.buy();
    else if (events & EVENT_INVALID) audio.invalid();
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const hit = renderer.hitAt(click.x, click.y);
    if (!hit) return;
    if (hit.kind === 'tool') {
      world.state.tool = hit.index;
      announce(`${['Hoe', 'Seeds', 'Watering Can', 'Basket'][hit.index]} selected.`);
      return;
    }
    if (hit.kind === 'shop') {
      const events = world.buySeed(hit.index);
      playSound(events);
      announce(world.state.message);
      return;
    }
    if (hit.kind === 'endday') {
      const events = world.endDay();
      playSound(events);
      if (events & EVENT_OVER) endYear();
      else announce(world.state.message);
      return;
    }
    const events = world.useTool(hit.index);
    playSound(events);
    announce(world.state.message);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) {
      const events = world.endDay();
      playSound(events);
      if (events & EVENT_OVER) endYear();
      else announce(world.state.message);
    }
    if (actions & ACTION_NEXT_SEED) {
      world.state.selectedCrop = (world.state.selectedCrop + 1) % CROPS.length;
      world.state.tool = TOOL_SEED;
      announce(`${CROPS[world.state.selectedCrop].name} seeds selected.`);
    }
    if (actions & ACTION_PREV_SEED) {
      world.state.selectedCrop = (world.state.selectedCrop + CROPS.length - 1) % CROPS.length;
      world.state.tool = TOOL_SEED;
      announce(`${CROPS[world.state.selectedCrop].name} seeds selected.`);
    }
    const toolKey = input.takeToolKey();
    if (toolKey >= 0) {
      world.state.tool = toolKey;
      announce(`${['Hoe', 'Seeds', 'Watering Can', 'Basket'][toolKey]} selected.`);
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    handleClick();
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Kebun Nusantara. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
