import { GameAudio } from './audio.js';
import { cameraOverlay, monitorWall } from './cctv.js';
import { playEnding } from './ending.js';
import { corridors, guide, imagePaths, memories, rooms } from './game-data.js';
import { activeRoom, arriveAtGuard, newSession } from './game-state.js';
import { playMemory } from './memory.js';
import { attemptExit, corridorView } from './navigation.js';
import { notebookPanel, writingPanel } from './notebook.js';
import { topView } from './opening.js';
import { patrolView } from './patrol.js';
import {
  aside, button, game, hud, iconButton, node, objective, overlay, panel, pauseCaption, scene,
  setLocked, settingsPanel, showOverlay, transition, wait,
} from './ui.js';

const audio = new GameAudio();
let modal = null;
let walker = null;

const app = {
  audio,
  state: { ...newSession(), scene: 'title' },
  control: () => !app.state.locked && !app.state.ending && !modal,
  runMemory: () => playMemory(app),
  runEnding: type => playEnding(app, type),
  exit: target => attemptExit(app, target),
  refreshLock,
  renderScene,
  open,
  close,
  confirm,
  go,
  toTitle,
};

function refreshLock() {
  setLocked(app.state.locked);
  if (modal) {
    scene.inert = true;
    hud.inert = true;
  }
}

function goalForScene() {
  const { state } = app;
  const room = state.rooms[state.scene];
  if (room) {
    if (room.phase === 'recordPending') return guide.pending;
    if (room.phase === 'recorded') return guide.recorded;
    return state.index === 0 ? guide.firstRoom : guide.room;
  }
  if (state.scene === 'home') return state.hasNotebook ? guide.pickup : guide.home;
  if (state.scene === 'guard-top') return guide.sit;
  if (state.scene === 'guard') return activeRoom(state) ? guide.guard : guide.finish;
  if (corridors[state.scene]) {
    return state.rooms[activeRoom(state)]?.phase === 'recorded' ? guide.recorded : guide.detail;
  }
  return '';
}

function titleView() {
  const view = monitorWall(app, true);
  view.classList.add('title-view');
  const copy = node('section', 'title-copy');
  const heading = node('h1', '', 'Reminiscence');
  heading.append(node('span', '', 'Therapy'));
  const start = button('게임 시작', async () => {
    if (!app.control()) return;
    audio.play('ui-click', { group: 'ui' });
    app.state = { ...newSession(), scene: 'title' };
    await go('home', 850);
  }, 'button title-start');
  copy.append(heading, node('p', 'title-subtitle', '회상 치료'), start, button('설정', () => open('settings')));
  view.append(copy);
  return view;
}

function renderHud() {
  const { state } = app;
  hud.replaceChildren();
  if (state.scene === 'title') return;
  if (rooms[state.scene]) hud.append(iconButton('cctv', 'CCTV 비교', () => open('compare')));
  if (state.hasNotebook) hud.append(iconButton('notebook', '순찰 수첩', () => open('notebook')));
  hud.append(iconButton('settings', '설정', () => open('settings')));
}

function renderScene() {
  const { state } = app;
  walker?.destroy();
  walker = null;
  let view;
  if (state.scene === 'title') view = titleView();
  if (state.scene === 'guard') view = monitorWall(app);
  if (corridors[state.scene]) view = corridorView(state.scene, app.exit);
  if (rooms[state.scene]) view = patrolView(state.scene, app);
  if (['home', 'guard-top'].includes(state.scene)) {
    walker = topView(state.scene, audio);
    const items = state.scene === 'home'
      ? ['bed', 'medicine', 'photo', 'tv', 'clock', 'pickup', 'door']
      : ['sit'];
    walker.bind(items, topInteraction, app.control);
    view = walker.view;
  }
  if (view) scene.replaceChildren(view);
  game.dataset.scene = state.scene;
  renderHud();
  objective(goalForScene());
  refreshLock();
}

async function topInteraction(item) {
  if (!app.control() || !walker || (item.id === 'pickup' && app.state.hasNotebook)) return;
  const { state } = app;
  const current = walker;
  if (item.id === 'door' && !state.hasNotebook) {
    aside(guide.lockedDoor);
    return;
  }
  if (!(await current.walk(item.approach)) || !app.control() || current !== walker) return;
  if (item.line) {
    audio.play('object-tap');
    aside(item.line);
    return;
  }
  if (item.id === 'pickup') {
    state.locked = true;
    refreshLock();
    current.draw('pickup');
    await wait(320);
    state.hasNotebook = true;
    current.prop.remove();
    scene.querySelector('[data-item="pickup"]').remove();
    current.draw();
    audio.play('notebook-pickup');
    state.locked = false;
    renderHud();
    hud.querySelector('[aria-label="순찰 수첩"]').classList.add('just-unlocked');
    refreshLock();
    objective(guide.pickup);
  } else if (item.id === 'door') {
    state.locked = true;
    refreshLock();
    audio.play('door-handle', { group: 'transition' });
    await wait(240);
    audio.play('door-open', { group: 'transition' });
    await go('guard-top', 1900);
  } else {
    state.locked = true;
    refreshLock();
    current.draw('sit');
    audio.play('chair-sit', { group: 'transition' });
    audio.play('cloth-rustle', { group: 'transition' });
    await wait(360);
    await go('guard', 1000);
  }
}

async function go(target, duration) {
  const { state } = app;
  state.locked = true;
  modal = null;
  showOverlay();
  refreshLock();
  objective('');
  audio.stopVoices('scene');
  const finalArrival = target === 'guard' && arriveAtGuard(state);
  await transition(() => {
    state.scene = target;
    renderScene();
    audio.update(target);
  }, duration);
  if (finalArrival) {
    app.runEnding('true');
  } else {
    state.locked = false;
    refreshLock();
  }
}

function setSettingsPaused(paused) {
  walker?.setPaused(paused);
  pauseCaption(paused);
  audio.setPaused(paused);
}

function open(type, playSound = true, data) {
  if (app.state.locked && type !== 'writing') return;
  modal = { type, data };
  if (playSound) {
    const cue = { detail: 'cctv-select', compare: 'cctv-select', notebook: 'paper-turn' }[type] || 'ui-click';
    audio.play(cue, { group: 'ui' });
  }
  if (type === 'settings') setSettingsPaused(true);
  if (['detail', 'compare'].includes(type)) {
    audio.update(app.state.scene, type);
    if (type === 'detail') objective(guide.detail);
  }
  const content = {
    settings: () => settingsPanel(app),
    detail: () => cameraOverlay(app, type),
    compare: () => cameraOverlay(app, type),
    notebook: () => notebookPanel(app, data ?? null),
    writing: () => writingPanel(app, data),
    closeup: () => {
      const view = panel(data.label, close, 'closeup-panel');
      view.append(node('p', 'closeup-copy', data.closeup));
      return view;
    },
    confirm: () => {
      const view = panel('확인', data.cancel);
      view.append(node('p', 'confirm-copy', data.message),
        button('취소', data.cancel), button('확인', data.action));
      return view;
    },
  }[type]();
  showOverlay(content);
  if (type !== 'writing') content.querySelector('button, input')?.focus({ preventScroll: true });
}

function close() {
  if (!modal || app.state.locked) return;
  const { type, data } = modal;
  if (type === 'confirm') {
    data.cancel();
    return;
  }
  audio.play(type === 'notebook' ? 'paper-turn' : 'ui-click', { group: 'ui' });
  modal = null;
  showOverlay();
  if (type === 'settings') setSettingsPaused(false);
  if (['detail', 'compare'].includes(type)) {
    audio.update(app.state.scene);
    if (type === 'detail') objective(goalForScene());
  }
}

function confirm(message, action, cancel) {
  open('confirm', true, {
    message,
    action: () => {
      audio.play('ui-click', { group: 'ui' });
      action();
    },
    cancel: () => {
      audio.play('ui-click', { group: 'ui' });
      cancel();
    },
  });
}

function toTitle() {
  modal = null;
  setSettingsPaused(false);
  audio.stopVoices();
  app.state = { ...newSession(), scene: 'title' };
  scene.classList.remove('blur-in', 'blur-out');
  showOverlay();
  renderScene();
  audio.update('title');
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && modal && !document.fullscreenElement) close();
  if (event.key === 'Tab' && modal) {
    const targets = [...overlay.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
    if (!targets.length) return;
    const first = targets[0];
    const last = targets.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

function activateAudio() {
  const first = !audio.context;
  audio.unlock();
  if (first && audio.context && app.state.scene === 'title') audio.update('title');
}

document.addEventListener('pointerdown', activateAudio, { capture: true });
document.addEventListener('keydown', activateAudio, { capture: true });

for (const src of [...Object.values(imagePaths), ...Object.values(memories).flatMap(memory => memory.cuts.map(cut => cut.src))]) {
  const preload = new Image();
  preload.src = src;
}

renderScene();
