import assert from 'node:assert/strict';
import { DOORS, OPENING_ITEMS, ROOM_DOORS, ROOM_ITEMS, WALK_MAPS } from '../js/hotspots.js';
import { MEMORIES, ROOMS } from '../js/game-data.js';
import { activeRoom, arriveGuard, createSession, doctorLines, finishMemory, investigate, recordMemory } from '../js/game-state.js';
import { findRoute, inside, walkable } from '../js/opening.js';

const allRooms = Object.keys(ROOMS);
const state = createSession(true, () => .9999);
assert.deepEqual(state.patrolOrder, allRooms);
assert.notDeepEqual(createSession(true, () => 0).patrolOrder, allRooms);
assert.equal(new Set(createSession(true, () => 0).patrolOrder).size, 5);

for (const [i, id] of allRooms.entries()) {
  state.sceneId = id;
  state.rooms[id].phase = 'searching';
  assert.equal(activeRoom(state), id);
  assert.equal(investigate(state, 'irrelevant', false), 'first');
  assert.equal(investigate(state, 'irrelevant', false), 'repeat');
  assert.equal(investigate(state, 'irrelevant', false), 'repeat');
  assert.equal(investigate(state, 'core', true), 'memory');
  assert.equal(investigate(state, 'core', true), null);
  finishMemory(state);
  assert.equal(state.rooms[id].referenceUpdated, id === 'r03');
  state.transitionLocked = false;
  assert.equal(recordMemory(state, i < 2 ? 'save' : 'keep'), true);
  assert.equal(recordMemory(state, 'keep'), false);
  state.sceneId = 'guard';
  assert.equal(arriveGuard(state), i === 4);
}
assert.deepEqual(state.notebook.slots, ['m01', 'm02']);
assert.deepEqual(state.notebook.discardedIds, ['m03', 'm04', 'm05']);
assert.equal(state.ending, 'true');
assert.equal(arriveGuard(state), false);
const reset = createSession();
assert.deepEqual(reset.notebook.slots, [null, null]);
assert.equal(reset.rooms.r01.generalClicks, 0);
assert.equal(reset.completedRoomIds.size, 0);

const bad = createSession(true, () => .9999);
bad.sceneId = 'r01';
bad.rooms.r01.phase = 'searching';
['first', 'repeat', 'repeat', 'bad', null].forEach(result =>
  assert.equal(investigate(bad, 'r01_cart', false), result));
assert.equal(bad.rooms.r01.generalClicks, 4);
assert.equal(bad.ending, 'bad');
assert.equal(bad.transitionLocked, true);

const memoryIds = Object.keys(MEMORIES);
let pairs = 0;
for (let first = 0; first < memoryIds.length; first++) {
  for (let second = first + 1; second < memoryIds.length; second++) {
    const a = memoryIds[first], b = memoryIds[second];
    pairs++;
    for (const slots of [[a, b], [b, a]]) {
      assert.deepEqual(doctorLines({ slots }), slots.map(id => MEMORIES[id].doctor));
    }
  }
}
assert.equal(pairs, 10);

for (const [room, items] of Object.entries(ROOM_ITEMS)) {
  assert.equal(items.filter(item => item.core).length, 1);
  assert.equal(items.filter(item => item.repeatLine === '아무 문제도 없군.').length, room === 'r04' ? 10 : 4);
  const targets = ROOM_DOORS[room] ? [...items, { id: 'door', polygon: ROOM_DOORS[room] }] : items;
  for (let y = 0; y <= 1080; y += 4) {
    for (let x = 0; x <= 1920; x += 4) {
      const hits = targets.filter(target => inside([x, y], target.polygon));
      assert(hits.length < 2, `${room} (${x}, ${y}): ${hits.map(item => item.id).join(', ')}`);
    }
  }
  assert(DOORS[ROOMS[room].exit].some(exit => exit.target === room));
}

for (const [scene, map] of Object.entries(WALK_MAPS)) {
  const points = [...OPENING_ITEMS[scene].map(item => item.at), map.spawn];
  if (scene === 'guardTop') points.push([290, 800], [240, 555]);
  for (const start of points) {
    for (const end of points) {
      const route = findRoute(map, start, end);
      assert.deepEqual(route.at(-1), end);
      let from = start;
      for (const to of route) {
        const sampleDistance = scene === 'guardTop' ? .5 : 5;
        const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / sampleDistance));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          assert(walkable(map, from.map((value, axis) => value + (to[axis] - value) * t)));
        }
        from = to;
      }
    }
  }
}
console.log('State transitions, ten memory pairs in both slot orders, polygon sampling and opening routes passed.');
