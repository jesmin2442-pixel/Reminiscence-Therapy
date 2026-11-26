import { HEIGHT, WIDTH, icon, imagePaths } from './game-data.js';

export const viewport = document.querySelector('#viewport');
export const game = document.querySelector('#game');
export const scene = document.querySelector('#scene');
export const hud = document.querySelector('#hud');
export const overlay = document.querySelector('#overlay');
const caption = document.querySelector('#caption');
const curtain = document.querySelector('#curtain');

new ResizeObserver(() => {
  const scale = Math.min(viewport.clientWidth / WIDTH, viewport.clientHeight / HEIGHT);
  game.style.setProperty('--scale', scale);
}).observe(viewport);

export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

export function place(element, [x, y, w, h]) {
  Object.assign(element.style, {
    left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`,
  });
  return element;
}

export function image(src, className, rect) {
  const element = node('img', className);
  element.src = src;
  element.alt = '';
  element.draggable = false;
  element.addEventListener('error', () => { element.hidden = true; }, { once: true });
  return rect ? place(element, rect) : element;
}

export const background = src => image(src, 'background');

export function button(text, action, className = 'button') {
  const element = node('button', className, text);
  element.type = 'button';
  if (action) element.addEventListener('click', action);
  return element;
}

export function iconButton(name, label, action, className = 'icon-button') {
  const element = button('', action, className);
  element.setAttribute('aria-label', label);
  element.title = label;
  element.append(image(icon(name), 'icon'));
  return element;
}

export function hotspot(item, action) {
  const element = place(button('', action, 'hotspot'), item.rect);
  element.setAttribute('aria-label', item.label);
  element.dataset.item = item.id;
  return element;
}

function setCaption(text) {
  if (caption.textContent === text) return;
  caption.textContent = text || '';
  caption.classList.remove('show');
  if (text) {
    void caption.offsetWidth;
    caption.classList.add('show');
  }
}

let goal = '';
let temporary = '';
let timer = null;
let remaining = 0;
let deadline = 0;
let paused = false;

function scheduleCaption() {
  deadline = performance.now() + remaining;
  timer = setTimeout(() => {
    timer = null;
    temporary = '';
    setCaption(goal);
  }, remaining);
}

export function objective(text) {
  clearTimeout(timer);
  timer = null;
  temporary = '';
  goal = text;
  setCaption(text);
}

export function aside(text, duration = 2500) {
  clearTimeout(timer);
  temporary = text;
  remaining = duration;
  setCaption(text);
  if (!paused) scheduleCaption();
}

export function pauseCaption(next) {
  if (next === paused) return;
  paused = next;
  if (!temporary) return;
  if (paused) {
    remaining = Math.max(0, deadline - performance.now());
    clearTimeout(timer);
    timer = null;
  } else {
    scheduleCaption();
  }
}

export function setLocked(locked) {
  scene.inert = locked;
  hud.inert = locked;
  game.classList.toggle('locked', locked);
}

export function showOverlay(content) {
  overlay.replaceChildren(...(content ? [content] : []));
  overlay.classList.toggle('open', Boolean(content));
  scene.inert = Boolean(content) || game.classList.contains('locked');
  hud.inert = scene.inert;
}

export function panel(title, close, style = '') {
  const element = node('section', `panel ${style}`);
  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-modal', 'true');
  element.setAttribute('aria-label', title);
  element.append(node('h2', '', title));
  if (close) element.append(iconButton('close', '닫기', close, 'icon-button close'));
  return element;
}

export function clock(rect, hours, minutes, digital = false) {
  const time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  const element = place(node('div', 'clock'), rect);
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', time);
  element.dataset.time = time;
  const face = node('div', 'clock-face');
  for (let tick = 0; tick < 12; tick++) {
    const mark = node('i', 'tick');
    mark.style.setProperty('--angle', `${tick * 30}deg`);
    face.append(mark);
  }
  for (const [type, angle] of [['hour', hours * 30 + minutes / 2], ['minute', minutes * 6]]) {
    const hand = node('i', `hand ${type}`);
    hand.style.setProperty('--angle', `${angle}deg`);
    face.append(hand);
  }
  face.append(node('i', 'pin'));
  element.append(face);
  if (digital) element.append(node('span', 'clock-label', time));
  return element;
}

export async function transition(midpoint, duration = 1000) {
  const half = duration / 2;
  curtain.style.transition = `opacity ${half}ms ease-in-out`;
  curtain.classList.add('visible');
  await wait(half);
  midpoint();
  curtain.classList.remove('visible');
  await wait(half);
}

export function settingsPanel(app) {
  const { audio } = app;
  const element = panel('설정', app.close);
  const sliders = [
    ['bgm', 'BGM 음량'], ['sfx', '효과음 · 환경음 음량'],
  ];
  for (const [key, text] of sliders) {
    const label = node('label', 'volume');
    const output = node('output', '', `${Math.round(audio.volumes[key] * 100)}%`);
    const input = node('input');
    input.type = 'range';
    input.min = 0;
    input.max = 100;
    input.value = Math.round(audio.volumes[key] * 100);
    input.setAttribute('aria-label', text);
    input.addEventListener('input', () => {
      audio.setVolume(key, Number(input.value) / 100);
      output.textContent = `${input.value}%`;
    });
    label.append(node('span', '', text), output, input);
    element.append(label);
  }
  const fullscreen = button(document.fullscreenElement ? '전체 화면 종료' : '전체 화면', async () => {
    audio.play('ui-click', { group: 'ui' });
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await viewport.requestFullscreen();
      fullscreen.textContent = document.fullscreenElement ? '전체 화면 종료' : '전체 화면';
    } catch {
      fullscreen.textContent = '전체 화면을 사용할 수 없습니다';
    }
  });
  element.append(fullscreen, button('계속하기', app.close));
  if (app.state.scene !== 'title') {
    element.append(button('타이틀로 돌아가기', () => app.confirm(
      '타이틀로 돌아가시겠어요? 현재 진행 중인 순찰은 저장되지 않습니다.',
      app.toTitle, () => app.open('settings', false),
    )));
  }
  return element;
}

export function notebookBase(close) {
  const element = panel('순찰 수첩', close, 'notebook');
  element.prepend(background(imagePaths.pages));
  return element;
}
