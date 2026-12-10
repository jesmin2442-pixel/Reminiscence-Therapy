import { AMBIENT_CAMERAS, RACK, ROOMS } from './game-data.js';
import { activeRoom } from './game-state.js';
import { CLOCKS } from './hotspots.js';
import { artwork, at, button, clockFace, el, icon, image, sceneArt } from './ui.js';

const camName = cam => `CAM ${String(cam).padStart(2, '0')}`;
const byCamera = new Map(Object.values(ROOMS).map(room => [room.cam, room]));

export function referenceFor(state, id) {
  const room = ROOMS[id];
  return state.rooms[id].referenceUpdated ? room.updated : room.reference;
}

export function monitorRack(state, open) {
  const rack = at(el('section', 'monitor-rack'), RACK.rect);
  rack.setAttribute('aria-label', 'CCTV 모니터');
  const done = new Set(state.patrolOrder.slice(0, state.patrolIndex));
  for (let cam = 1; cam <= RACK.columns * RACK.rows; cam++) {
    const room = byCamera.get(cam);
    const selected = Boolean(room && room.id === activeRoom(state) && !state.ending);
    const returned = room && done.has(room.id);
    const label = [camName(cam), room?.name, returned ? '순찰 완료' : null].filter(Boolean).join(' · ');
    const monitor = selected ? button('', () => open(room.id), 'monitor active') : el('div', 'monitor');
    monitor.dataset.camera = cam;
    monitor.setAttribute('aria-label', label);
    if (!selected) monitor.setAttribute('role', 'img');
    const glass = el('span', 'monitor-glass');
    const src = room
      ? (state.rooms[room.id].referenceUpdated ? room.updatedThumbnail : room.thumbnail)
      : AMBIENT_CAMERAS[cam];
    const feed = el('span', 'monitor-feed');
    feed.append(image(src));
    if (room?.id === 'r03') feed.append(el('span', 'cam-clock'));
    glass.append(feed);
    monitor.append(glass, el('span', 'serial', camName(cam)), el('span', 'led'));
    if (returned) {
      monitor.classList.add('done');
      monitor.append(artwork('check', 32));
    }
    rack.append(monitor);
  }
  return rack;
}

export function cameraDialog(state, id, detail, close, start) {
  const room = ROOMS[id];
  const dialog = el('div', 'full-dialog');
  const header = el('h2', 'cam-label');
  header.append(el('b', '', camName(room.cam)), document.createTextNode(` — ${room.name}`));
  dialog.setAttribute('aria-label', detail ? 'CCTV 상세 화면' : 'CCTV 비교 화면');
  dialog.append(...sceneArt(referenceFor(state, id)));
  if (id === 'r03') dialog.append(clockFace(CLOCKS.r03));
  dialog.append(el('div', 'scanlines'), header);
  const closeButton = icon('close', '닫기', close);
  closeButton.classList.add('close');
  dialog.append(closeButton);
  if (detail) dialog.append(button('순찰 시작', start, 'button primary'));
  return dialog;
}
