import { corridors, guide, imagePaths, rooms } from './game-data.js';
import { activeRoom } from './game-state.js';
import { aside, background, button, iconButton, node, place } from './ui.js';

export function sceneLabel(text) {
  return node('div', 'scene-label', text);
}

export function backward(action) {
  return iconButton('arrow', '뒤로', action, 'icon-button back');
}

export function corridorView(id, go) {
  const data = corridors[id];
  const view = node('div', 'view');
  view.append(background(imagePaths[id]), sceneLabel(data.name));
  for (const [target, arrow, rect] of data.exits) {
    const name = (corridors[target] || rooms[target]).name;
    const door = place(button(arrow || '', () => go(target), arrow ? 'direction' : 'door'), rect);
    door.setAttribute('aria-label', name);
    if (!arrow) door.append(node('span', 'door-plate', name));
    view.append(door);
  }
  view.append(backward(() => go(data.back)));
  return view;
}

export function attemptExit(app, target) {
  const { state } = app;
  if (!app.control()) return;
  if (state.rooms[state.scene]?.phase === 'recordPending') {
    aside(guide.blocked);
    return;
  }
  if (rooms[target] && activeRoom(state) !== target) {
    aside(guide.wrongDoor);
    return;
  }
  if (rooms[target] && state.rooms[target].phase === 'unvisited') {
    state.rooms[target].phase = 'searching';
  }
  app.audio.play('scene-transition', { group: 'transition' });
  app.go(target, 200);
}
