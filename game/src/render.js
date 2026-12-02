// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Flat shapes and canvas text; the beds stay
// the hero, with the season calendar on top, the gardener and tools on the
// right, and the seed and harvest inventory along the bottom.
import { FIELD, FONT, PALETTE, TOOL_BASKET, TOOL_CAN, TOOL_HOE, TOOL_SEED, TOOLS } from './config.js';
import { CROPS, SEASONS, dayInSeason, daysToGrow, seasonOf, sellPrice, stageOf } from './crops.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// Geometry, shared with the hit tests at the bottom of this file.
const TOP_BAR = { x: 0, y: 0, width: 1280, height: 56 };
const BED_X = 48;
const BED_WIDTH = 800;
const BED_HEIGHT = 132;
const BED_TOPS = [76, 226, 376];
const PLOT_WIDTH = 186;
const PLOT_HEIGHT = 112;
const PLOT_GAP = 10;
const PANEL_X = 872;
const PANEL_WIDTH = 384;
const SHOP_Y = 540;
const SHOP_HEIGHT = 118;
const SHOP_CARD_WIDTH = 200;
const SHOP_CARD_GAP = 12;
const END_DAY = { x: 1120, y: 556, width: 136, height: 84 };

function plotRect(bed, slot) {
  return {
    x: BED_X + 10 + slot * (PLOT_WIDTH + PLOT_GAP),
    y: BED_TOPS[bed] + 10,
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
  };
}

function plotIndexAt(x, y) {
  for (let bed = 0; bed < BED_TOPS.length; bed += 1) {
    for (let slot = 0; slot < 4; slot += 1) {
      const rect = plotRect(bed, slot);
      if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
        return bed * 4 + slot;
      }
    }
  }
  return -1;
}

function shopCardRect(cropId) {
  return {
    x: BED_X + cropId * (SHOP_CARD_WIDTH + SHOP_CARD_GAP),
    y: SHOP_Y,
    width: SHOP_CARD_WIDTH,
    height: SHOP_HEIGHT,
  };
}

function toolButtonRect(tool) {
  return { x: PANEL_X + 12 + tool * 94, y: 330, width: 86, height: 52 };
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    const key = `${size}`;
    if (!fonts.has(key)) fonts.set(key, `bold ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }
  function plainText(value, x, y, size, color, align) {
    const key = `p${size}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, colour) {
    context.fillStyle = colour;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function leaf(x, y, size, colour, tilt) {
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  /** One crop plant at its growth stage, rooted at (x, y) on the soil. */
  function drawCrop(crop, stage, x, y) {
    const stemTop = y - 8 - stage * 12;
    if (stage === 0) {
      circle(x - 8, y - 4, 3, '#e8dcc0');
      circle(x + 6, y - 6, 3, '#e8dcc0');
      circle(x + 14, y - 3, 3, '#e8dcc0');
      return;
    }
    // Stem.
    context.strokeStyle = '#2f7d32';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x, stemTop);
    context.stroke();
    if (stage === 1) {
      leaf(x - 8, stemTop + 4, 8, crop.sprout, -0.5);
      leaf(x + 8, stemTop + 4, 8, crop.sprout, 0.5);
      return;
    }
    leaf(x - 12, stemTop + 10, 12, crop.leaf, -0.6);
    leaf(x + 12, stemTop + 10, 12, crop.leaf, 0.6);
    leaf(x, stemTop + 2, 10, crop.leaf, 0);
    if (stage === 2) return;
    // Small fruits appear at stage 3, full ones at stage 4.
    const fruitR = stage === 4 ? 9 : 5;
    const fruitY = stemTop + 16;
    if (crop.id === 1) {
      // Carrot: orange shoulders poke out of the soil.
      circle(x - 10, y - 4, 8, crop.fruit);
      circle(x + 10, y - 4, 8, crop.fruit);
      circle(x, y - 2, 9, crop.fruit);
    } else if (crop.id === 3) {
      // Corn: tall stalk with two yellow cobs.
      context.strokeStyle = '#2f7d32';
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x, y - 66);
      context.stroke();
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.ellipse(x - 12, y - 44, 8, 14, -0.3, 0, Math.PI * 2);
      context.ellipse(x + 12, y - 52, 8, 14, 0.3, 0, Math.PI * 2);
      context.fill();
    } else if (crop.id === 4) {
      // Pumpkin: one heavy fruit resting on the soil.
      circle(x, y - 12, stage === 4 ? 20 : 13, crop.fruit);
      context.strokeStyle = '#b25e12';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x, y - 12);
      context.lineTo(x, y - 26);
      context.stroke();
    } else {
      // Tomato and chili: round fruit hanging on the bush.
      circle(x - 13, fruitY, fruitR, crop.fruit);
      circle(x + 13, fruitY + 4, fruitR, crop.fruit);
      circle(x, fruitY - 8, fruitR, crop.fruit);
      if (stage === 4) circle(x + 2, fruitY + 14, fruitR, crop.fruit);
    }
    if (stage === 4) {
      // Ready sparkle.
      context.fillStyle = '#fff7ae';
      context.font = '20px sans-serif';
      context.textAlign = 'center';
      context.fillText('✦', x - 26, stemTop - 2);
      context.fillText('✦', x + 28, stemTop + 8);
    }
  }

  function drawWeed(x, y) {
    context.strokeStyle = PALETTE.weed;
    context.lineWidth = 3;
    for (const [dx, h] of [[-12, 26], [-4, 34], [5, 28], [13, 22]]) {
      context.beginPath();
      context.moveTo(x + dx, y);
      context.lineTo(x + dx + 4, y - h);
      context.stroke();
    }
    plainText('weed!', x, y - 40, 13, '#d7e8c0', 'center');
  }

  function drawPlot(plot, rect, day) {
    // Wooden bed frame is drawn by the caller; here is the soil itself.
    context.fillStyle = !plot.tilled ? PALETTE.soilUntilled : plot.moist ? PALETTE.soilMoist : PALETTE.soilDry;
    context.fillRect(rect.x, rect.y, rect.width, rect.height);
    if (plot.tilled) {
      // Furrow lines.
      context.strokeStyle = 'rgba(0,0,0,0.18)';
      context.lineWidth = 2;
      for (let line = 1; line <= 3; line += 1) {
        const fy = rect.y + (line * rect.height) / 4;
        context.beginPath();
        context.moveTo(rect.x + 6, fy);
        context.lineTo(rect.x + rect.width - 6, fy);
        context.stroke();
      }
    }
    const centreX = rect.x + rect.width / 2;
    const baseY = rect.y + rect.height - 16;
    if (plot.weed) {
      drawWeed(centreX, baseY + 6);
      return;
    }
    if (plot.crop >= 0) {
      const crop = CROPS[plot.crop];
      const stage = stageOf(plot.watered, daysToGrow(crop, day));
      drawCrop(crop, stage, centreX, baseY);
      if (stage === 4) {
        context.fillStyle = '#fff7ae';
        context.fillRect(rect.x + rect.width - 58, rect.y + 6, 52, 20);
        plainText('READY', rect.x + rect.width - 32, rect.y + 21, 13, '#7a5b00', 'center');
      }
    } else if (plot.tilled) {
      plainText('empty', centreX, rect.y + rect.height / 2 + 5, 15, 'rgba(244,241,228,0.55)', 'center');
    }
    if (plot.moist && plot.crop >= 0) {
      // Water drops on moist soil.
      context.fillStyle = PALETTE.water;
      circle(rect.x + 16, rect.y + rect.height - 10, 3, PALETTE.water);
      circle(rect.x + 30, rect.y + rect.height - 16, 2, PALETTE.water);
    }
  }

  function drawCalendar(state) {
    // The season calendar: four seasons, ten day-dots each, the current day
    // ringed in gold and finished days filled.
    const season = seasonOf(state.day);
    let x = 470;
    for (let s = 0; s < SEASONS.length; s += 1) {
      const info = SEASONS[s];
      const active = s === season;
      text(info.name, x, 22, 13, active ? '#ffffff' : 'rgba(244,241,228,0.6)', 'left');
      for (let d = 0; d < 10; d += 1) {
        const dayNumber = s * 10 + d + 1;
        const dotX = x + 6 + d * 15;
        const dotY = 40;
        const isCurrent = dayNumber === state.day;
        const isPast = dayNumber < state.day;
        circle(dotX, dotY, isCurrent ? 7 : 5, isPast ? PALETTE.gold : active ? info.colour : 'rgba(244,241,228,0.25)');
        if (isCurrent) {
          context.strokeStyle = PALETTE.gold;
          context.lineWidth = 2;
          context.beginPath();
          context.arc(dotX, dotY, 10, 0, Math.PI * 2);
          context.stroke();
        }
      }
      x += 168;
    }
  }

  function drawTopBar(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.width, TOP_BAR.height);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, TOP_BAR.height - 3, TOP_BAR.width, 3);
    text('🌱 KEBUN NUSANTARA', 24, 34, 22, PALETTE.text, 'left');
    circle(322, 26, 11, PALETTE.gold);
    text('¢', 322, 31, 16, '#7a5b00', 'center');
    text(`${state.coins}`, 340, 34, 24, PALETTE.gold, 'left');
    drawCalendar(state);
    // Weather at the far right.
    if (state.weather === 'rain') {
      text('🌧 Rain', 1215, 34, 18, '#9fc7e8', 'right');
    } else {
      text('☀ Sunny', 1215, 34, 18, '#ffd76a', 'right');
    }
  }

  function drawGardener(state) {
    // The gardener stands in the right panel holding the selected tool — the
    // watering can in hand when the can is selected, with falling drops.
    const cx = PANEL_X + PANEL_WIDTH / 2;
    const groundY = 300;
    context.fillStyle = '#4a6741';
    context.fillRect(PANEL_X + 12, groundY, PANEL_WIDTH - 24, 6);
    // Body.
    context.fillStyle = '#3f7a52';
    context.beginPath();
    context.roundRect(cx - 34, 210, 68, 92, 12);
    context.fill();
    // Head and straw hat.
    circle(cx, 182, 26, '#f2c9a0');
    context.fillStyle = '#e8c95a';
    context.beginPath();
    context.ellipse(cx, 164, 40, 10, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9b73f';
    context.beginPath();
    context.arc(cx, 162, 20, Math.PI, 0);
    context.fill();
    circle(cx - 9, 180, 3, '#2c2417');
    circle(cx + 9, 180, 3, '#2c2417');
    context.strokeStyle = '#2c2417';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(cx, 190, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    context.stroke();
    // Arm + tool in hand.
    const handX = cx + 44;
    const handY = 236;
    context.strokeStyle = '#f2c9a0';
    context.lineWidth = 10;
    context.beginPath();
    context.moveTo(cx + 26, 226);
    context.lineTo(handX, handY);
    context.stroke();
    if (state.tool === TOOL_CAN) {
      // Watering can, tilted, with drops falling from the spout.
      context.fillStyle = '#4fc3f7';
      context.beginPath();
      context.roundRect(handX - 6, handY - 14, 44, 34, 8);
      context.fill();
      context.strokeStyle = '#2f8fc4';
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(handX + 38, handY - 2);
      context.lineTo(handX + 58, handY + 8);
      context.stroke();
      context.beginPath();
      context.arc(handX - 6, handY + 2, 12, Math.PI * 0.5, Math.PI * 1.5);
      context.stroke();
      context.fillStyle = '#7dd4f7';
      circle(handX + 66, handY + 26, 3, '#7dd4f7');
      circle(handX + 72, handY + 38, 3, '#7dd4f7');
      circle(handX + 60, handY + 48, 2, '#7dd4f7');
    } else if (state.tool === TOOL_HOE) {
      context.strokeStyle = '#8a5a33';
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(handX, handY - 34);
      context.lineTo(handX, handY + 30);
      context.stroke();
      context.fillStyle = '#b9c4cc';
      context.beginPath();
      context.moveTo(handX, handY + 30);
      context.lineTo(handX + 18, handY + 38);
      context.lineTo(handX + 14, handY + 26);
      context.closePath();
      context.fill();
    } else if (state.tool === TOOL_BASKET) {
      context.fillStyle = '#a9804f';
      context.beginPath();
      context.roundRect(handX - 4, handY - 4, 48, 30, 6);
      context.fill();
      circle(handX + 8, handY - 6, 8, '#e5534b');
      circle(handX + 26, handY - 8, 8, '#f2c94c');
    } else {
      // Seed pouch.
      context.fillStyle = '#d9c08a';
      context.beginPath();
      context.roundRect(handX - 4, handY - 10, 40, 34, 8);
      context.fill();
      plainText('seeds', handX + 16, handY + 10, 12, '#7a5b00', 'center');
    }
    const season = SEASONS[seasonOf(Math.min(state.day, 40))];
    plainText(`Tool: ${TOOLS[state.tool]}  ·  ${season.name} ★ ${CROPS[season.favourite].name}`, PANEL_X + PANEL_WIDTH / 2, 316, 13, PALETTE.muted, 'center');
  }

  function drawToolButtons(state) {
    for (let tool = 0; tool < TOOLS.length; tool += 1) {
      const rect = toolButtonRect(tool);
      const selected = state.tool === tool;
      context.fillStyle = selected ? PALETTE.gold : PALETTE.panel;
      context.beginPath();
      context.roundRect(rect.x, rect.y, rect.width, rect.height, 8);
      context.fill();
      context.strokeStyle = selected ? '#7a5b00' : PALETTE.panelEdge;
      context.lineWidth = 2;
      context.stroke();
      const icon = tool === TOOL_HOE ? '⛏' : tool === TOOL_SEED ? '🌰' : tool === TOOL_CAN ? '🚿' : '🧺';
      text(icon, rect.x + rect.width / 2, rect.y + 24, 20, selected ? '#7a5b00' : PALETTE.text, 'center');
      plainText(`${tool + 1} ${TOOLS[tool]}`, rect.x + rect.width / 2, rect.y + 44, 11, selected ? '#7a5b00' : PALETTE.muted, 'center');
    }
  }

  function drawMessage(state) {
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.roundRect(PANEL_X + 12, 396, PANEL_WIDTH - 24, 96, 10);
    context.fill();
    plainText('Gardener says:', PANEL_X + 26, 420, 13, PALETTE.muted, 'left');
    // Wrap the message over two lines.
    const words = state.message.split(' ');
    let line = '';
    let y = 444;
    for (const word of words) {
      if ((line + ' ' + word).trim().length > 42) {
        plainText(line.trim(), PANEL_X + 26, y, 15, PALETTE.text, 'left');
        line = word;
        y += 22;
      } else {
        line += ' ' + word;
      }
    }
    if (line.trim()) plainText(line.trim(), PANEL_X + 26, y, 15, PALETTE.text, 'left');
  }

  function drawShop(state) {
    // Seed and harvest inventory: one card per crop — seed count, seed price,
    // harvest count and sale price. Click a card to buy a seed.
    text('SEED SHOP & HARVEST — click a card to buy 1 seed', BED_X, SHOP_Y - 12, 15, PALETTE.muted, 'left');
    const season = SEASONS[seasonOf(Math.min(state.day, 40))];
    for (let cropId = 0; cropId < CROPS.length; cropId += 1) {
      const crop = CROPS[cropId];
      const rect = shopCardRect(cropId);
      const selected = state.selectedCrop === cropId;
      const favoured = season.favourite === cropId;
      context.fillStyle = selected ? '#3a5232' : PALETTE.panel;
      context.beginPath();
      context.roundRect(rect.x, rect.y, rect.width, rect.height, 10);
      context.fill();
      context.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
      context.lineWidth = selected ? 3 : 2;
      context.stroke();
      circle(rect.x + 26, rect.y + 28, 13, crop.fruit);
      text(`${crop.name}${favoured ? ' ★' : ''}`, rect.x + 48, rect.y + 26, 17, favoured ? PALETTE.gold : PALETTE.text, 'left');
      plainText(crop.blurb, rect.x + 48, rect.y + 46, 12, PALETTE.muted, 'left');
      plainText(`Seeds ✦ ${state.seeds[cropId]}   ·   Harvest 🧺 ${state.harvested[cropId]}`, rect.x + 16, rect.y + 72, 14, PALETTE.text, 'left');
      const price = sellPrice(crop, state.day);
      plainText(`Seed ${crop.seedPrice}¢  ·  Sells ${price}¢  ·  ${daysToGrow(crop, state.day)} days`, rect.x + 16, rect.y + 96, 13, PALETTE.muted, 'left');
    }
    // End Day button.
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.roundRect(END_DAY.x, END_DAY.y, END_DAY.width, END_DAY.height, 10);
    context.fill();
    text('🌙 END DAY', END_DAY.x + END_DAY.width / 2, END_DAY.y + 34, 18, '#7a5b00', 'center');
    plainText('key: N', END_DAY.x + END_DAY.width / 2, END_DAY.y + 58, 13, '#7a5b00', 'center');
    plainText('1-4 tools · Q/E seed · P pause · M mute', BED_X, 692, 13, PALETTE.muted, 'left');
    plainText(`Total harvest: ${state.totalHarvested}  ·  Earned: ${state.totalEarned}¢`, 880, 692, 13, PALETTE.muted, 'left');
  }

  function drawGarden(state) {
    // Grass, fence, and the three raised beds.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, TOP_BAR.height, FIELD.width, FIELD.height - TOP_BAR.height);
    // Fence along the top of the garden.
    context.fillStyle = PALETTE.fence;
    for (let x = 24; x < FIELD.width - 24; x += 48) {
      context.fillRect(x, 60, 8, 14);
    }
    context.fillRect(16, 62, FIELD.width - 32, 5);
    for (let bed = 0; bed < BED_TOPS.length; bed += 1) {
      context.fillStyle = PALETTE.bedWoodDark;
      context.beginPath();
      context.roundRect(BED_X - 6, BED_TOPS[bed] - 6, BED_WIDTH + 12, BED_HEIGHT + 12, 10);
      context.fill();
      context.fillStyle = PALETTE.bedWood;
      context.beginPath();
      context.roundRect(BED_X, BED_TOPS[bed], BED_WIDTH, BED_HEIGHT, 8);
      context.fill();
      for (let slot = 0; slot < 4; slot += 1) {
        drawPlot(state.plots[bed * 4 + slot], plotRect(bed, slot), state.day);
      }
    }
    // Right panel behind the gardener.
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.roundRect(PANEL_X, BED_TOPS[0], PANEL_WIDTH, BED_TOPS[2] + BED_HEIGHT - BED_TOPS[0], 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    drawGardener(state);
    drawToolButtons(state);
    drawMessage(state);
    drawShop(state);
    if (state.weather === 'rain') {
      // Light rain streaks over the garden.
      context.strokeStyle = 'rgba(159,199,232,0.5)';
      context.lineWidth = 2;
      for (let x = 60; x < 860; x += 36) {
        context.beginPath();
        context.moveTo(x, 80 + ((x * 7) % 40));
        context.lineTo(x - 8, 110 + ((x * 7) % 40));
        context.stroke();
      }
    }
  }

  function drawPanelBox(title, lines, prompt) {
    const width = 640;
    const height = 190 + lines.length * 32;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20,26,18,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.roundRect(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 66, 44, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      plainText(lines[index], FIELD.width / 2, y + 118 + index * 32, 19, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 20, PALETTE.gold, 'center');
  }

  /** Paint one frame: the garden, then the HUD or a panel for the screen. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const season = SEASONS[seasonOf(Math.min(state.day, 40))];
    context.fillStyle = season.colour;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawGarden(state);
    drawTopBar(state);
    if (screen === SCREEN_TITLE) {
      drawPanelBox('🌱 KEBUN NUSANTARA', [
        'Till the beds, plant five island crops, water them daily,',
        'and harvest before the season turns. Each season favours',
        'one crop — plant what the calendar rewards.',
        `Best harvest yet: ${best} coins`,
      ], 'Press Space or click to start');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanelBox('Paused', ['The garden waits for you.'], 'Press P to keep gardening');
      return;
    }
    if (screen === SCREEN_OVER) {
      const lines = [
        `You harvested ${state.totalHarvested} crops and earned ${state.totalEarned} coins.`,
        `Best harvest yet: ${Math.max(best, state.totalEarned)} coins.`,
        'Tomato ' + state.harvested[0] + '  ·  Carrot ' + state.harvested[1] + '  ·  Chili ' + state.harvested[2] + '  ·  Corn ' + state.harvested[3] + '  ·  Pumpkin ' + state.harvested[4],
      ];
      drawPanelBox('🎉 Harvest Festival!', lines, 'Press Space to plant a new year');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** Field coordinates of a client pixel offset on the canvas. */
    toField(clientX, clientY) {
      const ratio = window.devicePixelRatio || 1;
      return {
        x: (clientX * ratio - view.x) / view.scale,
        y: (clientY * ratio - view.y) / view.scale,
      };
    },
    /** What a click at field coordinates hits: plot, tool, shop card, end day. */
    hitAt(x, y) {
      const plot = plotIndexAt(x, y);
      if (plot >= 0) return { kind: 'plot', index: plot };
      for (let tool = 0; tool < TOOLS.length; tool += 1) {
        if (inside(toolButtonRect(tool), x, y)) return { kind: 'tool', index: tool };
      }
      for (let cropId = 0; cropId < CROPS.length; cropId += 1) {
        if (inside(shopCardRect(cropId), x, y)) return { kind: 'shop', index: cropId };
      }
      if (inside(END_DAY, x, y)) return { kind: 'endday' };
      return null;
    },
  };
}
