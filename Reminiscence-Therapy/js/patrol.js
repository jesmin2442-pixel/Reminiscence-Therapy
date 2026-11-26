import { memo, rooms } from './game-data.js';
import { inspect, referenceUpdated } from './game-state.js';
import { aside, background, clock, hotspot, image, node, place } from './ui.js';
import { backward, sceneLabel } from './navigation.js';

export function roomArt(id, state, reference = false) {
  const room = rooms[id];
  const view = node('div', 'room-art');
  view.append(background(room.image));
  const layer = reference && !(id === 'r03' && referenceUpdated(state)) ? room.reference : room.actual;
  if (layer) {
    view.dataset.layer = layer.src;
    const art = image(layer.src, 'object-layer', layer.rect);
    if (layer.rotation) art.style.rotate = layer.rotation + 'deg';
    view.append(art);
  }
  if (room.clock) view.append(clock(room.clock, 11, 30, true));
  if (room.memoText && !reference) {
    const text = place(node('div', 'memo-print', memo), room.memoText);
    view.append(text);
  }
  return view;
}

export function patrolView(id, app) {
  const room = rooms[id];
  const view = node('div', 'view room-view');
  view.append(roomArt(id, app.state), sceneLabel(room.name), backward(() => app.exit(room.back)));

  function interact(item) {
    if (!app.control()) return;
    const result = inspect(app.state, item);
    if (result === 'bad') {
      app.runEnding('bad');
      return;
    }
    if (!result) return;
    app.audio.play('object-tap', { group: result === 'memory' ? 'transition' : 'scene' });
    if (result === 'memory') {
      app.runMemory();
      return;
    }
    if (item.sound) app.audio.play(item.sound);
    aside(result === 'repeat' ? '이런 물건도 있었군.' : item.line);
    if (item.closeup) app.open('closeup', false, item);
  }

  if (app.state.rooms[id].phase === 'searching') {
    for (const item of [...room.objects, { ...room.core, core: true }]) {
      view.append(hotspot(item, () => interact(item)));
    }
  }
  return view;
}
