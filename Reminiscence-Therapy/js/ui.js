import { WIDTH, HEIGHT, png } from './game-data.js';
import { asset } from './assets.js';
import { SPRITES } from './sprite-data.js';

export const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

export const at = (node, [left, top, width, height]) => {
  Object.assign(node.style, { left: `${left}px`, top: `${top}px` });
  if (width !== undefined) Object.assign(node.style, { width: `${width}px`, height: `${height}px` });
  return node;
};

export function image(path, className) {
  const node = el('img', className);
  node.src = asset(path);
  node.alt = '';
  node.draggable = false;
  return node;
}

export function cropped(path, source, crop, factor) {
  const [x0, y0, x1, y1] = crop;
  const box = el('span', 'art-crop');
  box.style.width = `${(x1 - x0) * factor}px`;
  box.style.height = `${(y1 - y0) * factor}px`;
  const art = image(path);
  at(art, [-x0 * factor, -y0 * factor, source[0] * factor, source[1] * factor]);
  box.append(art);
  return box;
}

export function artwork(name, maxW, maxH = maxW) {
  const [source, crop] = SPRITES[name];
  const factor = Math.min(maxW / (crop[2] - crop[0]), maxH / (crop[3] - crop[1]));
  return cropped(png(name), source, crop, factor);
}

export function button(label, onClick, className = 'button') {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

export function icon(name, label, onClick, max = 45) {
  const node = button('', onClick, 'icon-button');
  node.setAttribute('aria-label', label);
  node.title = label;
  node.append(artwork(name, max));
  return node;
}

export function hotspot(poly, label, onClick, id, className = 'hotspot') {
  const xs = poly.map(point => point[0]), ys = poly.map(point => point[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  const node = at(button('', onClick, className), [x, y, w, h]);
  node.style.clipPath = `polygon(${poly.map(([px, py]) => `${(px - x) / w * 100}% ${(py - y) / h * 100}%`).join(',')})`;
  node.setAttribute('aria-label', label);
  node.dataset.action = id;
  return node;
}

export function scenePoint(event, stage) {
  const bounds = stage.getBoundingClientRect();
  return [(event.clientX - bounds.left) * WIDTH / bounds.width, (event.clientY - bounds.top) * HEIGHT / bounds.height];
}

export function sceneArt(scene) {
  return [image(scene.background, 'scene-background'), ...scene.layers.map(layer => {
    const [x, y, w] = layer.rect;
    if (layer.crop) {
      const [x0, , x1] = layer.crop;
      return at(cropped(layer.path, layer.source, layer.crop, w / (x1 - x0)), [x, y]);
    }
    return at(image(layer.path, 'placed aligned-layer'), layer.rect);
  })];
}

export function clockFace({ center, diameter, hours, minutes }) {
  const face = at(el('div', 'clock-face'), [...center, diameter, diameter]);
  face.style.fontSize = `${diameter * .12}px`;
  face.setAttribute('role', 'img');
  face.setAttribute('aria-label', `${hours}시 ${minutes}분`);
  for (let digit = 1; digit <= 12; digit++) {
    const angle = digit * Math.PI / 6;
    face.append(at(el('span', 'clock-digit', String(digit)), [
      diameter * (.49 + Math.sin(angle) * .375), diameter * (.49 - Math.cos(angle) * .375),
    ]));
  }
  for (const [angle, length] of [[(hours + minutes / 60) * 30, 27], [minutes * 6, 39]]) {
    const hand = el('span', 'clock-hand');
    hand.style.height = `${length}%`;
    hand.style.transform = `translateX(-50%) rotate(${angle}deg)`;
    face.append(hand);
  }
  return face;
}

export class UI {
  stage = document.querySelector('#stage');
  world = document.querySelector('#world');
  pictures = document.querySelector('#pictures');
  scene = document.querySelector('#scene');
  hud = document.querySelector('#hud');
  subtitle = document.querySelector('#subtitle');
  modal = document.querySelector('#modal');
  curtain = document.querySelector('#curtain');
  loading = document.querySelector('#loading');
  objective = '';
  #timer = null;
  #until = 0;
  #remaining = 0;
  #returnFocus = null;

  constructor() {
    this.world.tabIndex = -1;
    const resize = () => {
      const viewport = this.stage.parentElement.getBoundingClientRect();
      this.stage.style.setProperty('--stage-scale', Math.min(viewport.width / WIDTH, viewport.height / HEIGHT));
    };
    new ResizeObserver(resize).observe(this.stage.parentElement);
    resize();
  }

  caption(line = '', speaker = '') {
    this.subtitle.replaceChildren();
    if (speaker) this.subtitle.append(el('span', 'speaker', speaker));
    if (line) this.subtitle.append(el('span', '', line));
    this.subtitle.classList.toggle('on', Boolean(line));
  }

  guide(line = '', raised = false) {
    this.objective = line;
    clearTimeout(this.#timer);
    this.#remaining = this.#until = 0;
    this.subtitle.classList.toggle('raised', raised);
    this.caption(line);
  }

  say(line, duration = 2500) {
    clearTimeout(this.#timer);
    this.caption(line);
    this.#countDown(duration);
  }

  #countDown(ms) {
    this.#until = performance.now() + ms;
    this.#timer = setTimeout(() => {
      this.#until = 0;
      this.caption(this.objective);
    }, ms);
  }

  pauseCaption() {
    this.#remaining = this.#until ? Math.max(1, this.#until - performance.now()) : 0;
    clearTimeout(this.#timer);
  }

  resumeCaption() {
    if (this.#remaining) this.#countDown(this.#remaining);
    this.#remaining = 0;
  }

  showModal(panel, { full = false, preserveFocus = false, recovery = false } = {}) {
    if (this.modal.hidden && !preserveFocus) this.#returnFocus = document.activeElement;
    this.modal.replaceChildren(panel);
    this.modal.className = `layer${full ? ' full' : ''}${recovery ? ' recovery' : ''}`;
    this.modal.hidden = false;
    this.world.inert = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    this.focusModal();
  }

  focusModal() {
    const nodes = this.modal.querySelectorAll('button:not([disabled]), input:not([disabled])');
    const first = [...nodes].find(node => !node.closest('[inert]'));
    first?.focus({ preventScroll: true });
  }

  closeModal(locked = false) {
    this.modal.hidden = true;
    this.modal.replaceChildren();
    this.world.inert = locked;
    if (!locked && this.#returnFocus?.isConnected) this.#returnFocus.focus({ preventScroll: true });
    this.#returnFocus = null;
  }

  trapTab(event) {
    const nodes = [...this.modal.querySelectorAll('button:not([disabled]), input:not([disabled])')]
      .filter(node => node.getClientRects().length && !node.closest('[inert]'));
    if (!nodes.length) return;
    if (event.shiftKey && (document.activeElement === nodes[0] || !nodes.includes(document.activeElement))) {
      event.preventDefault();
      nodes.at(-1).focus();
    } else if (!event.shiftKey && (document.activeElement === nodes.at(-1) || !nodes.includes(document.activeElement))) {
      event.preventDefault();
      nodes[0].focus();
    }
  }

  async veil(opacity, ms) {
    const animation = this.curtain.animate([
      { opacity: getComputedStyle(this.curtain).opacity }, { opacity },
    ], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
    await animation.finished;
    this.curtain.style.opacity = opacity;
    animation.cancel();
  }

  async fullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await this.stage.parentElement.requestFullscreen();
  }
}
