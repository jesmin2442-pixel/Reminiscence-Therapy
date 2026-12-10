import { REPEAT, ROOMS } from './game-data.js';
import { investigate } from './game-state.js';
import { ROOM_ITEMS } from './hotspots.js';
import { cropped, el, hotspot, icon } from './ui.js';

export function roomControls(game, roomId) {
  if (game.state.rooms[roomId].phase !== 'searching') return [];
  return ROOM_ITEMS[roomId].map(item =>
    hotspot(item.polygon, item.label, () => checkItem(game, item), item.id));
}

function checkItem(game, item) {
  const result = investigate(game.state, item.id, Boolean(item.core));
  if (!result) return;
  if (result === 'bad') {
    game.badEnding();
    return;
  }
  game.audio.play('object-tap');
  if (result === 'memory') {
    game.memory();
    return;
  }
  if (item.sound) game.audio.play(item.sound);
  const line = result === 'repeat' ? item.repeatLine ?? REPEAT : item.line;
  game.ui.say(line);
  if (item.closeup) game.closeup(item, line);
}

export function zoomDialog(state, item, line, close) {
  const dialog = el('div', 'full-dialog');
  const caption = el('h2', 'detail-caption', item.label);
  dialog.setAttribute('aria-label', item.label);
  const [x, y, w, h] = item.closeup;
  const frame = el('div', 'zoom-frame');
  frame.append(cropped(ROOMS[state.sceneId].actual.background, [3840, 2160],
    [x * 2, y * 2, (x + w) * 2, (y + h) * 2], Math.min(940 / (w * 2), 754 / (h * 2))));
  const closeButton = icon('close', '닫기', close);
  closeButton.classList.add('close');
  dialog.append(frame, caption, el('p', 'zoom-line', line), closeButton);
  return dialog;
}
