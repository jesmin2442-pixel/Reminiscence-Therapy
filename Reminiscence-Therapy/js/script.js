import { Images, scenePaths } from './assets.js';
import { GameAudio } from './audio.js';
import { cameraDialog, monitorRack, referenceFor } from './cctv.js';
import { hospitalPaths, playBad, playTrue } from './ending.js';
import { GUIDES, MEMORIES, PHYSICAL_NOTEBOOK, ROOMS, SCENES, png } from './game-data.js';
import { activeRoom, arriveGuard, createSession, recordMemory } from './game-state.js';
import { CLOCKS, HOME_ENTRANCE, OPENING_ITEMS } from './hotspots.js';
import { playMemory } from './memory.js';
import { canEnter, navigationFor } from './navigation.js';
import { confirmation, NOTEBOOK_CONFIRM, notebookPage } from './notebook.js';
import { inside, pickUp, travelFrames, Walker } from './opening.js';
import { roomControls, zoomDialog } from './patrol.js';
import { artwork, at, button, clockFace, el, hotspot, icon, image, sceneArt, scenePoint, UI } from './ui.js';

const HOME_PATHS = [...scenePaths(SCENES.home), PHYSICAL_NOTEBOOK.path, ...travelFrames];
const TITLE_RETURN = '타이틀로 돌아가시겠어요? 현재 진행 중인 순찰은 저장되지 않습니다.';
const HUD_PATHS = ['settings', 'notebook', 'cctv', 'close', 'volume', 'mute', 'check'].map(png);
const PATROL_FADE_OUT = 600;
const PATROL_FADE_IN = 300;

class Game {
  state = createSession();
  ui = new UI();
  images = new Images();
  audio = new GameAudio();
  walker = null;
  selectedSlot = null;
  cancelConfirmation = null;
  #warmId = 0;
  #bootstrap = true;
  #pickup = null;

  constructor() {
    const enableAudio = () => this.audio.unlock();
    window.addEventListener('pointerdown', enableAudio, { capture: true, passive: true });
    window.addEventListener('keydown', enableAudio, { capture: true });
    this.ui.stage.addEventListener('keydown', event => this.onKey(event));
    this.ui.stage.addEventListener('click', event => {
      if (this.#pickup && this.state.hasNotebook &&
          inside(scenePoint(event, this.ui.stage), HOME_ENTRANCE.polygon)) {
        this.#pickup.departureRequested = true;
      }
    });
    this.ui.scene.addEventListener('click', event => {
      if (!this.canAct() || !this.walker || event.target !== this.ui.scene) return;
      this.walker.move(scenePoint(event, this.ui.stage));
    });
  }

  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  canAct() {
    return !this.state.transitionLocked && !this.state.modal && !this.state.ending;
  }

  onKey(event) {
    if (event.key === 'Tab' && !this.ui.modal.hidden) this.ui.trapTab(event);
    if (event.key !== 'Escape' || this.state.transitionLocked || this.ui.modal.hidden) return;
    if (this.state.modal === 'settings' && document.fullscreenElement) return;
    event.preventDefault();
    if (this.cancelConfirmation) this.cancelConfirmation();
    else if (this.state.modal !== 'notebook') this.closeModal();
  }

  async require(paths) {
    const delayed = setTimeout(() => { this.ui.loading.hidden = false; }, 230);
    try {
      for (;;) {
        try {
          await this.images.prepare(paths);
          return;
        } catch {
          this.ui.loading.hidden = true;
          await this.retry();
        }
      }
    } finally {
      clearTimeout(delayed);
      this.ui.loading.hidden = true;
    }
  }

  retry() {
    return new Promise(resolve => {
      const panel = el('section', 'modal-panel');
      panel.setAttribute('aria-label', '이미지 불러오기');
      const again = button('다시 불러오기', () => {
        this.ui.closeModal(true);
        this.ui.loading.hidden = false;
        resolve();
      }, 'button primary');
      const actions = el('div', 'actions');
      actions.append(again);
      panel.append(el('h2', '', '장면을 불러오지 못했습니다.'),
        el('p', '', '연결을 확인하고 다시 시도해 주세요.'), actions);
      this.ui.showModal(panel, { recovery: true });
    });
  }

  warm(paths) {
    const id = ++this.#warmId;
    void this.images.warm(paths, () => this.#warmId === id);
  }

  lock() {
    this.state.transitionLocked = true;
    this.ui.world.inert = true;
  }

  unlock() {
    this.state.transitionLocked = false;
    this.ui.world.inert = Boolean(this.state.modal);
  }

  lockedView({ keepScene = false } = {}) {
    this.lock();
    this.state.modal = null;
    this.ui.closeModal(true);
    this.ui.guide('');
    this.ui.hud.replaceChildren();
    if (!keepScene) this.ui.scene.replaceChildren();
  }

  setArtwork(scene) {
    this.ui.pictures.replaceChildren(...sceneArt(scene));
  }

  async title(revealMs = 0) {
    this.walker?.cancel();
    this.walker = null;
    this.state = createSession();
    this.cancelConfirmation = null;
    this.selectedSlot = null;
    this.lockedView();
    if (!this.#bootstrap) this.audio.reset();
    this.#bootstrap = false;
    await this.require(scenePaths(SCENES.start));
    this.renderScene();
    if (revealMs) await this.ui.veil(0, revealMs);
    this.unlock();
    this.warm([...HOME_PATHS.slice(0, 3), ...HUD_PATHS, ...HOME_PATHS.slice(3)]);
  }

  async start() {
    if (!this.canAct()) return;
    this.state = createSession(true);
    this.lock();
    this.audio.unlock();
    this.audio.play('ui-click');
    this.audio.warm(['ui-click', 'object-tap', 'footstep-01', 'footstep-02', 'cloth-rustle',
      'notebook-pickup', 'paper-turn', 'door-open', 'door-handle', 'chair-sit',
      'scene-transition', 'cctv-select', 'memory-transition', 'pencil-write', 'record-fade']);
    await this.require(HOME_PATHS);
    await this.ui.veil(.92, 360);
    this.renderScene();
    this.audio.music('main', { level: .78, fade: .45 });
    await this.ui.veil(0, 570);
    this.unlock();
    this.warm([...scenePaths(SCENES.guardTop), png('notebook-open'), ...scenePaths(SCENES.guard)]);
  }

  renderScene() {
    const id = this.state.sceneId;
    const room = ROOMS[id];
    this.walker?.cancel();
    this.walker = null;
    this.ui.stage.dataset.scene = id;
    this.setArtwork(room ? room.actual : SCENES[id]);
    this.ui.scene.replaceChildren();
    if (id === 'start') {
      const menu = el('section', 'title-menu');
      const heading = el('h1', '', 'REMINISCENCE');
      heading.append(el('br'), document.createTextNode('THERAPY'));
      const commands = el('div', 'title-actions');
      commands.append(button('게임 시작', () => this.start(), 'button primary'),
        button('설정', () => this.settings()));
      menu.append(heading, el('p', 'title-ko', '회상 치료'), commands);
      this.ui.scene.append(menu);
    } else if (OPENING_ITEMS[id]) {
      if (id === 'home' && !this.state.hasNotebook) {
        const physical = image(PHYSICAL_NOTEBOOK.path, 'aligned-layer scene-background');
        physical.classList.add('physical-notebook');
        this.ui.pictures.append(physical);
      }
      this.walker = new Walker(id, this.ui.pictures, this.audio);
      this.openingButtons(id);
    } else {
      if (id === 'guard') {
        this.ui.scene.append(monitorRack(this.state, roomId => this.cctv(roomId, true)));
        if (activeRoom(this.state) === 'r03') this.ui.scene.append(clockFace(CLOCKS.guard));
      } else {
        if (id === 'r03') this.ui.scene.append(clockFace(CLOCKS.r03));
        if (room) this.ui.scene.append(...roomControls(this, id));
        this.addNavigation(id);
      }
    }
    this.updateHud();
    this.audio.setMode(id);
    this.audio.cameraOpen(id === 'guard' && !this.state.ending);
    this.objective();
  }

  openingButtons(id) {
    this.ui.scene.replaceChildren(...OPENING_ITEMS[id]
      .filter(item => item.id !== 'home_notebook' || !this.state.hasNotebook)
      .map(item => hotspot(item.polygon, item.label, () => this.interactOpening(item), item.id)));
  }

  updateHud(pickedUp = false) {
    const { sceneId, hasNotebook, phase } = this.state;
    this.ui.hud.replaceChildren();
    if (['start', 'memory', 'ending'].includes(phase)) return;
    if (ROOMS[sceneId]) this.ui.hud.append(icon('cctv', 'CCTV 비교', () => this.cctv(sceneId, false)));
    if (hasNotebook) {
      const notebook = icon('notebook', '순찰 수첩', () => this.openNotebook());
      if (pickedUp) notebook.classList.add('appear');
      this.ui.hud.append(notebook);
    }
    this.ui.hud.append(icon('settings', '설정', () => this.settings()));
  }

  objective() {
    const id = this.state.sceneId;
    const room = this.state.rooms[id];
    let line = '';
    if (id === 'home') line = this.state.hasNotebook ? GUIDES.gotNotebook : GUIDES.home;
    if (id === 'guardTop') line = GUIDES.sit;
    if (id === 'guard') line = this.state.ending ? GUIDES.done : GUIDES.guard;
    if (id.startsWith('h0')) {
      line = this.state.rooms[activeRoom(this.state)]?.phase === 'recorded' ? GUIDES.recorded : GUIDES.route;
    }
    if (room?.phase === 'searching') line = this.state.patrolIndex ? GUIDES.laterRoom : GUIDES.firstRoom;
    if (room?.phase === 'recordPending') line = GUIDES.pending;
    if (room?.phase === 'recorded') line = GUIDES.recorded;
    this.ui.guide(line, Boolean(room) || id.startsWith('h0'));
  }

  async interactOpening(item) {
    if (!this.canAct()) return;
    if (item.id === 'home_door' && !this.state.hasNotebook) {
      this.ui.say(GUIDES.needNotebook);
      return;
    }
    const walker = this.walker;
    if (!await walker.move(item.at, { facing: item.face }) || !this.canAct() || walker !== this.walker) return;
    if (item.id === 'home_notebook') {
      this.lock();
      const pickup = { departureRequested: false };
      this.#pickup = pickup;
      await pickUp(this, walker, () => {
        this.state.hasNotebook = true;
        this.ui.pictures.querySelector('.physical-notebook')?.remove();
        this.openingButtons('home');
        this.updateHud(true);
        this.objective();
      });
      this.#pickup = null;
      this.unlock();
      if (pickup.departureRequested) await this.interactOpening(HOME_ENTRANCE);
      return;
    }
    if (item.id === 'home_door') {
      this.lock();
      await this.require(scenePaths(SCENES.guardTop));
      this.audio.play('door-handle');
      await this.wait(155);
      this.audio.play('door-open');
      this.ui.guide('');
      await this.ui.veil(1, 700);
      await this.wait(140);
      this.state.sceneId = 'guardTop';
      this.audio.music(null, { fade: 1.1 });
      this.renderScene();
      await this.ui.veil(0, 700);
      this.unlock();
      this.warm(scenePaths(SCENES.guard));
      return;
    }
    if (item.id === 'guard_chair') {
      this.lock();
      this.ui.guide('');
      this.audio.play('chair-sit');
      await Promise.all([this.ui.veil(1, 400), this.require(scenePaths(SCENES.guard))]);
      this.state.sceneId = 'guard';
      this.state.phase = 'patrol';
      this.renderScene();
      await this.ui.veil(0, 600);
      this.unlock();
      this.warmPatrol();
      return;
    }
    this.audio.play('object-tap');
    this.ui.say(item.line);
  }

  addNavigation(sceneId) {
    for (const step of navigationFor(sceneId)) {
      if (step.polygon) {
        this.ui.scene.append(hotspot(step.polygon, step.label, () => this.navigate(step.target),
          `door-${step.target}`, 'hotspot nav-hotspot'));
      }
      if (step.plaque) {
        const [x, y, w, h] = step.plaque;
        const plaque = at(el('span', 'door-plaque'), [x - w / 2, y - h / 2, w, h]);
        plaque.setAttribute('aria-hidden', 'true');
        plaque.append(el('span', 'door-label', step.label));
        this.ui.scene.append(plaque);
      }
      if (step.direction) {
        const arrow = button('', () => this.navigate(step.target), 'icon-button direction');
        arrow.setAttribute('aria-label', step.label);
        arrow.title = step.label;
        arrow.dataset.direction = step.direction;
        arrow.dataset.action = `arrow-${step.target}`;
        this.ui.scene.append(arrow);
      }
    }
  }

  async navigate(target, { fromDetail = false } = {}) {
    if (fromDetail ? this.state.modal !== 'detail' || this.state.transitionLocked : !this.canAct()) return;
    const currentRoom = this.state.rooms[this.state.sceneId];
    if (currentRoom?.phase === 'recordPending') {
      this.ui.say(GUIDES.blocked);
      return;
    }
    if (ROOMS[target] && !canEnter(this.state, target)) {
      this.ui.say(GUIDES.wrongDoor);
      return;
    }
    this.lock();
    const detail = fromDetail ? this.ui.modal.firstElementChild : null;
    if (detail) {
      detail.inert = true;
      this.audio.play('ui-click');
    }
    await this.require(scenePaths(ROOMS[target]?.actual ?? SCENES[target]));
    this.audio.play('scene-transition');
    this.ui.guide('');
    if (fromDetail) {
      const blur = detail?.isConnected && !matchMedia('(prefers-reduced-motion: reduce)').matches
        ? detail.animate([{ filter: 'blur(0)' }, { filter: 'blur(6px)' }],
          { duration: PATROL_FADE_OUT, easing: 'ease-in-out', fill: 'forwards' })
        : null;
      this.ui.curtain.style.backgroundColor = '#000';
      await this.ui.veil(1, PATROL_FADE_OUT);
      blur?.cancel();
      this.state.modal = null;
      this.ui.closeModal(true);
      this.state.startedPatrol = true;
    } else {
      await this.ui.veil(.65, 100);
    }
    this.state.sceneId = target;
    if (ROOMS[target] && this.state.rooms[target].phase === 'unvisited') {
      this.state.rooms[target].phase = 'searching';
    }
    const finalReturn = target === 'guard' && arriveGuard(this.state);
    this.renderScene();
    await this.ui.veil(0, fromDetail ? PATROL_FADE_IN : 100);
    if (fromDetail) this.ui.curtain.style.backgroundColor = '';
    if (finalReturn) {
      await playTrue(this);
      return;
    }
    this.unlock();
    this.warmPatrol();
  }

  warmPatrol() {
    const id = activeRoom(this.state);
    if (!id) return;
    const room = ROOMS[id];
    const memory = MEMORIES[room.memoryId];
    const current = this.state.sceneId;
    const exits = navigationFor(current)
      .filter(step => !ROOMS[step.target] || step.target === id)
      .map(step => ROOMS[step.target]?.actual ?? SCENES[step.target]);
    if (this.state.rooms[id].phase === 'recorded') {
      const ending = this.state.completedRoomIds.size === Object.keys(ROOMS).length;
      if (ending) this.audio.warmMusic('ending');
      this.warm([...exits.flatMap(scenePaths), ...(ending ? hospitalPaths() : [])]);
      return;
    }
    if (current === 'guard') {
      this.audio.warmMusic('memory');
      this.audio.warm(memory.cuts.map(cut => cut.sound).filter(Boolean));
    }
    this.warm([
      ...scenePaths(referenceFor(this.state, id)),
      ...exits.flatMap(scenePaths),
      ...(current === 'guard' ? scenePaths(SCENES.h01) : []),
      ...scenePaths(room.actual),
      ...memory.cuts.flatMap(cut => scenePaths(cut.scene)),
      png('notebook-open'), memory.illustration,
    ]);
  }

  async cctv(id, detail) {
    if (!this.canAct() || activeRoom(this.state) !== id) return;
    this.lock();
    if (detail) void this.images.warm(scenePaths(SCENES.h01));
    await this.require(scenePaths(referenceFor(this.state, id)));
    this.audio.play('cctv-select');
    const modal = cameraDialog(this.state, id, detail, () => this.closeModal(),
      () => this.navigate('h01', { fromDetail: true }));
    this.audio.cameraOpen(true);
    this.openModal(detail ? 'detail' : 'compare', modal, { full: true });
  }

  closeup(item, line) {
    this.openModal('zoom', zoomDialog(this.state, item, line, () => this.closeModal()), { full: true });
  }

  openModal(kind, panel, options) {
    this.state.modal = kind;
    this.walker?.pause(true);
    this.ui.showModal(panel, options);
    this.unlock();
  }

  closeModal(sound = true) {
    if (this.state.transitionLocked || this.cancelConfirmation) return;
    const kind = this.state.modal;
    if (!kind) return;
    if (sound) this.audio.play(kind === 'notebook' ? 'paper-turn' : 'ui-click');
    if (kind === 'settings') {
      this.audio.pause(false);
      this.ui.resumeCaption();
    }
    if (kind === 'detail' || kind === 'compare') this.audio.cameraOpen(this.state.sceneId === 'guard');
    this.state.modal = null;
    this.walker?.pause(false);
    this.ui.closeModal();
  }

  settings() {
    if (!this.canAct()) return;
    this.audio.unlock();
    this.audio.play('ui-click');
    this.audio.pause(true);
    this.ui.pauseCaption();
    const panel = el('section', 'modal-panel');
    panel.setAttribute('aria-label', '설정');
    const exit = icon('close', '설정 닫기', () => this.closeModal());
    exit.classList.add('close');
    panel.append(el('h2', '', '설정'), exit);
    for (const [key, name] of [['bgm', 'BGM 음량'], ['sfx', '효과음 음량']]) {
      const row = el('div', 'settings-row');
      const label = el('label', '', name);
      const range = el('input');
      const level = el('output');
      label.htmlFor = range.id = `level-${key}`;
      range.type = 'range';
      range.min = 0;
      range.max = 100;
      range.value = Math.round(this.audio.settings[key] * 100);
      level.value = `${range.value}%`;
      range.addEventListener('input', () => {
        level.value = `${range.value}%`;
        this.audio.setPreference(key, Number(range.value) / 100);
      });
      const mutedKey = `${key}Muted`;
      const mute = icon(this.audio.settings[mutedKey] ? 'mute' : 'volume', `${name} 음소거`, () => {
        this.audio.setPreference(mutedKey, !this.audio.settings[mutedKey]);
        const updated = this.audio.settings[mutedKey];
        mute.replaceChildren(artwork(updated ? 'mute' : 'volume', 39));
        mute.setAttribute('aria-pressed', String(updated));
        this.audio.play('ui-click');
      }, 39);
      mute.setAttribute('aria-pressed', String(this.audio.settings[mutedKey]));
      row.append(label, range, level, mute);
      panel.append(row);
    }
    const commands = el('div', 'settings-commands');
    const message = el('p', 'settings-message');
    message.setAttribute('role', 'status');
    const full = button(document.fullscreenElement ? '전체 화면 해제' : '전체 화면', async () => {
      this.audio.play('ui-click');
      try {
        await this.ui.fullscreen();
        full.textContent = document.fullscreenElement ? '전체 화면 해제' : '전체 화면';
        message.textContent = '';
      } catch {
        message.textContent = '이 창에서 전체 화면으로 전환할 수 없습니다.';
      }
    });
    commands.append(button(this.state.phase === 'start' ? '닫기' : '계속하기',
      () => this.closeModal(), 'button primary'), full);
    if (this.state.phase !== 'start') commands.append(button('타이틀로 돌아가기', () => {
      this.confirm(TITLE_RETURN, () => this.title(), panel);
    }));
    panel.append(commands, message);
    this.openModal('settings', panel);
  }

  async openNotebook() {
    if (!this.canAct() || !this.state.hasNotebook) return;
    this.lock();
    this.walker?.pause(true);
    const { slots, pendingMemoryId } = this.state.notebook;
    await this.require([png('notebook-open'), ...[...slots, pendingMemoryId].filter(Boolean)
      .map(id => MEMORIES[id].illustration)]);
    this.audio.play('paper-turn');
    this.selectedSlot = null;
    this.openModal('notebook', this.book());
  }

  book(animatedSlot = null) {
    return notebookPage(this.state, {
      selection: this.selectedSlot,
      choose: index => {
        this.selectedSlot = index;
        this.audio.play('ui-click');
        this.ui.showModal(this.book(), { preserveFocus: true });
        this.ui.modal.querySelector(`[data-slot="${index}"]`).focus();
      },
      commit: choice => this.commit(choice),
      confirm: choice => {
        this.audio.play('ui-click');
        this.confirm(NOTEBOOK_CONFIRM[choice], () => this.commit(choice), this.ui.modal.firstElementChild);
      },
      close: () => this.closeModal(),
      animatedSlot,
    });
  }

  confirm(line, accept, panel) {
    if (this.cancelConfirmation) return;
    const focus = document.activeElement;
    const original = [...panel.children];
    const cleanup = () => {
      overlay.remove();
      for (const child of original) child.inert = false;
      this.cancelConfirmation = null;
    };
    const cancel = () => {
      cleanup();
      this.audio.play('ui-click');
      focus?.focus({ preventScroll: true });
    };
    const overlay = confirmation(line, () => {
      cleanup();
      accept();
    }, cancel);
    this.cancelConfirmation = cancel;
    for (const child of original) child.inert = true;
    panel.append(overlay);
    overlay.querySelector('button').focus();
  }

  async commit(choice) {
    if (this.state.modal !== 'notebook' || this.state.transitionLocked) return;
    const slot = choice === 'save' ? this.state.notebook.slots.indexOf(null) : this.selectedSlot;
    if (!recordMemory(this.state, choice, slot)) return;
    this.lock();
    this.ui.modal.inert = true;
    if (choice !== 'save') {
      this.audio.play('record-fade');
      const view = choice === 'keep' ? '.new-record' : `[data-slot="${slot}"]`;
      const fade = this.ui.modal.querySelector(view)?.animate(
        [{ opacity: 1 }, { opacity: .08, filter: 'blur(2px)' }],
        { duration: choice === 'keep' ? 800 : 280, fill: 'forwards' });
      if (fade) await fade.finished;
    }
    if (choice !== 'keep') this.audio.play('pencil-write');
    this.selectedSlot = null;
    this.ui.showModal(this.book(choice === 'keep' ? null : slot), { preserveFocus: true });
    if (choice !== 'keep') await this.wait(choice === 'save' ? 800 : 520);
    this.ui.modal.inert = false;
    this.objective();
    this.unlock();
    this.ui.focusModal();
    this.warmPatrol();
  }

  memory() {
    return playMemory(this);
  }

  badEnding() {
    return playBad(this);
  }
}

await new Game().title();
