import { ROOMS } from './game-data.js';
import { DOORS, ROOM_DOORS } from './hotspots.js';

export function navigationFor(sceneId) {
  if (ROOMS[sceneId]) {
    const room = ROOMS[sceneId];
    const items = [{ target: room.exit, label: '복도로 돌아가기', direction: 'down', arrow: [960, 1016] }];
    if (ROOM_DOORS[sceneId]) items.push({ target: room.exit, polygon: ROOM_DOORS[sceneId], label: '복도로 돌아가기' });
    return items;
  }
  return DOORS[sceneId] ?? [];
}

export function canEnter(state, roomId) {
  return state.startedPatrol && state.patrolOrder[state.patrolIndex] === roomId;
}
