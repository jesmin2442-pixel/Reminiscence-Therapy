import { MEMORIES, ROOMS } from './game-data.js';

export function createSession(start = false, random = Math.random) {
  const patrolOrder = start ? Object.keys(ROOMS) : [];
  for (let last = patrolOrder.length - 1; last > 0; last--) {
    const index = Math.floor(random() * (last + 1));
    [patrolOrder[last], patrolOrder[index]] = [patrolOrder[index], patrolOrder[last]];
  }
  return {
    phase: start ? 'opening' : 'start',
    sceneId: start ? 'home' : 'start',
    modal: null,
    transitionLocked: false,
    hasNotebook: false,
    patrolOrder,
    patrolIndex: 0,
    startedPatrol: false,
    rooms: Object.fromEntries(Object.keys(ROOMS).map(id => [id, {
      phase: 'unvisited', generalClicks: 0, seenIds: new Set(), referenceUpdated: false,
    }])),
    completedRoomIds: new Set(),
    notebook: { slots: [null, null], pendingMemoryId: null, discardedIds: [] },
    ending: null,
  };
}

export const activeRoom = state => state.patrolOrder[state.patrolIndex] ?? null;

export function investigate(state, id, core) {
  const roomId = activeRoom(state);
  const room = state.rooms[roomId];
  if (state.transitionLocked || state.modal || state.ending ||
      state.sceneId !== roomId || room?.phase !== 'searching') return null;
  if (core) {
    room.phase = 'recalling';
    state.phase = 'memory';
    state.transitionLocked = true;
    return 'memory';
  }
  room.generalClicks++;
  if (room.generalClicks === 4) {
    state.ending = 'bad';
    state.phase = 'ending';
    state.transitionLocked = true;
    return 'bad';
  }
  const seen = room.seenIds.has(id);
  room.seenIds.add(id);
  return seen ? 'repeat' : 'first';
}

export function finishMemory(state) {
  const roomId = activeRoom(state);
  const room = state.rooms[roomId];
  room.phase = 'recordPending';
  room.referenceUpdated = roomId === 'r03';
  state.notebook.pendingMemoryId = ROOMS[roomId].memoryId;
  state.phase = 'patrol';
}

export function recordMemory(state, choice, slot) {
  const roomId = activeRoom(state);
  const room = state.rooms[roomId];
  const book = state.notebook;
  const pending = book.pendingMemoryId;
  if (state.sceneId !== roomId || room?.phase !== 'recordPending' || !pending) return false;

  const empty = book.slots.indexOf(null);
  if (empty !== -1 && choice === 'save') {
    book.slots[empty] = pending;
  } else if (empty === -1 && choice === 'keep') {
    book.discardedIds.push(pending);
  } else if (empty === -1 && choice === 'replace' && (slot === 0 || slot === 1)) {
    book.discardedIds.push(book.slots[slot]);
    book.slots[slot] = pending;
  } else {
    return false;
  }
  book.pendingMemoryId = null;
  room.phase = 'recorded';
  state.completedRoomIds.add(roomId);
  return true;
}

export function arriveGuard(state) {
  const roomId = activeRoom(state);
  if (state.rooms[roomId]?.phase !== 'recorded') return false;
  state.patrolIndex++;
  state.startedPatrol = false;
  if (state.completedRoomIds.size !== Object.keys(ROOMS).length) return false;
  state.ending = 'true';
  state.phase = 'ending';
  state.transitionLocked = true;
  return true;
}

export const doctorLines = ({ slots }) => slots.filter(Boolean).map(id => MEMORIES[id].doctor);
