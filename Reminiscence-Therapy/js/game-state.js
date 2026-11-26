import { memoryIds } from './game-data.js';

export function newSession(random = Math.random) {
  const order = [...memoryIds];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    scene: 'home', hasNotebook: false, order, index: 0, locked: false, ending: null,
    rooms: Object.fromEntries(order.map(id => [id, { phase: 'unvisited', clicks: 0, seen: new Set() }])),
    completed: new Set(), slots: [null, null], pending: null, discarded: new Set(),
  };
}

export const activeRoom = state => state.order[state.index];
export const referenceUpdated = state =>
  ['recordPending', 'recorded'].includes(state.rooms.r03.phase);

export function inspect(state, item) {
  const room = state.rooms[state.scene];
  if (state.locked || state.ending || state.scene !== activeRoom(state) || room?.phase !== 'searching') return;
  if (item.core) {
    room.phase = 'recalling';
    state.locked = true;
    return 'memory';
  }
  room.clicks++;
  if (room.clicks === 4) {
    state.ending = 'bad';
    state.locked = true;
    return 'bad';
  }
  const result = room.seen.has(item.id) ? 'repeat' : 'first';
  room.seen.add(item.id);
  return result;
}

export function finishMemory(state) {
  const room = state.rooms[state.scene];
  if (room?.phase !== 'recalling') return;
  room.phase = 'recordPending';
  state.pending = state.scene;
  state.locked = false;
}

export function record(state, action, slot) {
  const id = state.pending;
  if (!id || id !== state.scene || state.locked || state.ending || state.rooms[id].phase !== 'recordPending') return false;
  const empty = state.slots.indexOf(null);
  if (action === 'save' && empty !== -1) {
    state.slots[empty] = id;
  } else if (empty === -1 && action === 'keep') {
    state.discarded.add(id);
  } else if (empty === -1 && action === 'replace' && (slot === 0 || slot === 1)) {
    state.discarded.add(state.slots[slot]);
    state.slots[slot] = id;
  } else {
    return false;
  }
  state.rooms[id].phase = 'recorded';
  state.completed.add(id);
  state.pending = null;
  return true;
}

export function arriveAtGuard(state) {
  if (state.rooms[activeRoom(state)]?.phase !== 'recorded') return false;
  state.index++;
  if (state.index === state.order.length) {
    state.ending = 'true';
    state.locked = true;
    return true;
  }
  return false;
}
