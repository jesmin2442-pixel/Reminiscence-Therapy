import { memo, memories } from './game-data.js';
import { record } from './game-state.js';
import { button, image, node, notebookBase, wait } from './ui.js';

function card(id, selected = false, action) {
  const element = action ? button('', action, 'record-card') : node('div', 'record-card');
  if (!id) {
    element.append(node('span', 'empty-record', '빈 기록'));
    return element;
  }
  if (action) element.setAttribute('aria-pressed', String(selected));
  const memory = memories[id];
  const copy = node('span', 'record-copy');
  copy.append(node('strong', '', memory.title), node('span', '', memory.note));
  element.append(image(memory.art, 'record-icon'), copy);
  return element;
}

export function notebookPanel(app, selection = null) {
  const { state, audio } = app;
  const view = notebookBase(app.close);
  const left = node('div', 'book-left');
  const right = node('div', 'book-right');
  const full = state.slots.every(Boolean);
  left.append(node('h3', '', '보관된 기록'));
  state.slots.forEach((id, index) => left.append(card(id, index === selection, full && state.pending ? () => {
    audio.play('ui-click', { group: 'ui' });
    app.open('notebook', false, index);
  } : null)));
  right.append(node('h3', '', '새로운 기록'), card(state.pending));
  if (state.pending === 'r05') right.append(node('blockquote', 'record-memo', memo));
  if (state.pending && full) {
    right.append(node('p', '', '어떤 기록을 남기고 싶으신가요?'));
    const keep = button('기존 기록 유지', () => confirm('keep'));
    const replace = button('선택한 기록 교체', () => confirm('replace'));
    replace.disabled = selection === null;
    right.append(keep, replace);
  } else {
    const save = button('기록하기', () => commit('save'));
    save.disabled = !state.pending;
    right.append(save);
  }
  view.append(left, right);
  return view;

  function confirm(action) {
    const text = action === 'keep' ? '새로운 기록을 남기지 않아도 괜찮으신가요?'
      : '선택하신 기록을 새로운 기록으로 바꿔 드릴까요? 지워진 기록은 다시 확인할 수 없습니다.';
    app.confirm(text, () => commit(action), () => app.open('notebook', false, selection));
  }

  async function commit(action) {
    const pending = state.pending;
    const oldSlots = [...state.slots];
    if (!record(state, action, selection)) return;
    app.audio.play('ui-click', { group: 'ui' });
    state.locked = true;
    app.refreshLock();
    app.open('writing', false, { action, pending, oldSlots, selection });
    if (action !== 'save') audio.play('record-fade');
    if (action !== 'keep') audio.play('pencil-write');
    await wait(800);
    state.locked = false;
    app.refreshLock();
    app.renderScene();
    app.open('notebook', false);
  }
}

export function writingPanel(app, { action, pending, oldSlots, selection }) {
  const view = notebookBase();
  const left = node('div', 'book-left');
  const right = node('div', 'book-right');
  left.append(node('h3', '', '보관된 기록'));
  right.append(node('h3', '', '새로운 기록'));
  for (const [index, id] of app.state.slots.entries()) {
    const current = card(id);
    if (id === pending) current.classList.add('written-record');
    if (action === 'replace' && index === selection) {
      const stack = node('div', 'record-stack');
      const previous = card(oldSlots[index]);
      previous.classList.add('fading-record');
      stack.append(current, previous);
      left.append(stack);
    } else {
      left.append(current);
    }
  }
  if (action === 'keep') {
    const discarded = card(pending);
    discarded.classList.add('fading-record');
    right.append(discarded);
  }
  view.append(left, right);
  return view;
}
