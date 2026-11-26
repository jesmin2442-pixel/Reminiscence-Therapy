import { backgroundFeeds, icon, imagePaths, monitor, rooms } from './game-data.js';
import { activeRoom } from './game-state.js';
import { roomArt } from './patrol.js';
import { background, button, clock, iconButton, image, node, place } from './ui.js';

const feedRoom = Object.fromEntries(Object.entries(rooms).map(([id, room]) => [room.cam, id]));
const cameraLabel = (cam) => `CAM ${String(cam).padStart(2, '0')}`;

export function monitorWall(app, decor = false) {
  const view = node('div', 'view guard-view');
  view.append(background(imagePaths[decor ? 'title' : 'guard']));
  const [x, y] = decor ? monitor.titleOrigin : monitor.origin;
  const [w, h] = decor ? monitor.titleSize : monitor.size;
  const [dx, dy] = decor ? monitor.titleGap : monitor.gap;
  for (let cam = 1; cam <= 20; cam++) {
    const id = feedRoom[cam];
    const active = !decor && id && id === activeRoom(app.state);
    const done = !decor && app.state.completed.has(id);
    const cell = active
      ? button('', () => app.open('detail'), 'monitor active')
      : node('div', 'monitor');
    if (done) cell.classList.add('done');
    cell.setAttribute('aria-label', `${cameraLabel(cam)}${id ? ' ' + rooms[id].name : ''}`);
    cell.dataset.camera = String(cam);
    const feed = node('div', 'monitor-feed cctv-filter');
    feed.style.transform = `scale(${w / 1920}, ${h / 1080})`;
    feed.append(id ? roomArt(id, app.state, true) : background(backgroundFeeds[cam]));
    cell.append(feed, node('span', 'camera-index', cameraLabel(cam)));
    if (done) cell.append(image(icon('check'), 'monitor-check'));
    view.append(place(cell, [x + ((cam - 1) % 5) * (w + dx), y + Math.floor((cam - 1) / 5) * (h + dy), w, h]));
  }
  if (!decor) view.append(clock(monitor.clock, 10, 0, activeRoom(app.state) === 'r03'));
  return view;
}

export function cameraOverlay(app, mode) {
  const id = mode === 'detail' ? activeRoom(app.state) : app.state.scene;
  const room = rooms[id];
  const view = node('section', 'camera-overlay');
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-label', 'CCTV ' + room.name);
  const feed = node('div', 'camera-feed cctv-filter');
  feed.append(roomArt(id, app.state, true));
  view.append(feed, node('div', 'camera-name', `${cameraLabel(room.cam)} — ${room.name}`),
    iconButton('close', '닫기', app.close, 'icon-button close'));
  if (mode === 'detail') {
    view.append(button('순찰 시작', () => {
      app.audio.play('scene-transition', { group: 'transition' });
      app.go('h01', 200);
    }, 'button begin-patrol'));
  }
  return view;
}
