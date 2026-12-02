// Keyboard and pointer input. One-shot presses (start, pause, end the day,
// buy, cycle seeds) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. The mouse
// position is kept in field coordinates for plot picking and hover.
import { TOOLS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_NEXT_SEED = 8;
export const ACTION_PREV_SEED = 16;
export const ACTION_MUTE = 32;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const TOOL_KEYS = new Map([
  ['Digit1', 0],
  ['Digit2', 1],
  ['Digit3', 2],
  ['Digit4', 3],
]);

export function createInput(canvas, toField) {
  let actions = 0;
  let mouse = { x: -1, y: -1, down: false };
  let clicked = null;
  let toolKey = -1;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyN') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (event.code === 'KeyQ') {
      if (!event.repeat) actions |= ACTION_PREV_SEED;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_NEXT_SEED;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (TOOL_KEYS.has(event.code)) {
      toolKey = TOOL_KEYS.get(event.code);
    } else {
      return;
    }
    event.preventDefault();
  });

  function track(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = toField(event.clientX - rect.left, event.clientY - rect.top);
  }

  canvas.addEventListener('pointermove', (event) => {
    track(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    track(event);
    mouse.down = true;
    clicked = { x: mouse.x, y: mouse.y };
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });
  window.addEventListener('blur', () => {
    mouse.down = false;
  });

  return {
    /** The mouse position in field coordinates (or -1,-1 when off the canvas). */
    mouse() {
      return mouse;
    },
    /** The click since the last call, in field coordinates, or null. */
    takeClick() {
      const taken = clicked;
      clicked = null;
      return taken;
    },
    /** The tool number key pressed since the last call, or -1. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = -1;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    toolNames() {
      return TOOLS;
    },
  };
}
