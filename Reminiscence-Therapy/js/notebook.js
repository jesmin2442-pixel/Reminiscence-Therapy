import { MEMO_TEXT, MEMORIES, png } from './game-data.js';
import { artwork, button, el, icon, image } from './ui.js';

function addRecord(node, id, emptyText) {
  const memory = MEMORIES[id];
  if (!memory) {
    node.append(el('p', 'empty', emptyText));
    return;
  }
  const art = el('div', 'record-art');
  art.append(artwork(memory.illustration.split('/').at(-1).replace('.png', ''), 98, 84));
  const text = el('div');
  text.append(el('h3', '', memory.title), el('p', '', memory.text));
  node.append(art, text);
}

export function notebookPage(state, { selection, choose, commit, confirm, close, animatedSlot }) {
  const { slots, pendingMemoryId } = state.notebook;
  const full = slots.every(Boolean);
  const panel = el('div', 'book-dialog');
  panel.setAttribute('aria-label', '순찰 수첩');
  const left = el('section', 'book-page book-left');
  left.append(el('h2', '', '보관된 기록'));
  slots.forEach((id, index) => {
    const item = pendingMemoryId && full
      ? button('', () => choose(index), 'book-slot')
      : el('article', 'book-slot');
    item.dataset.slot = index;
    addRecord(item, id, '아직 기록이 없습니다.');
    if (item.tagName === 'BUTTON') {
      item.setAttribute('aria-label', `${index + 1}번 기록 · ${MEMORIES[id].title}`);
      item.setAttribute('aria-pressed', String(selection === index));
    }
    if (animatedSlot === index) item.classList.add('record-flash');
    left.append(item);
  });
  if (slots.includes('m05')) left.append(el('p', 'memo-transcript', MEMO_TEXT));

  const right = el('section', 'book-page book-right');
  right.append(el('h2', '', '새로운 기록'));
  if (pendingMemoryId) {
    const pending = el('div', 'new-record');
    addRecord(pending, pendingMemoryId, '');
    right.append(pending);
    if (pendingMemoryId === 'm05') right.append(el('p', 'memo-transcript', MEMO_TEXT));
    const actions = el('div', 'book-actions');
    if (full) {
      right.append(el('p', 'book-note', '어떤 기록을 남기고 싶으신가요?'));
      const replace = button('기록 교체', () => confirm('replace'), 'button primary');
      replace.disabled = selection === null;
      actions.append(button('기존 기록 유지', () => confirm('keep')), replace);
    } else {
      actions.append(button('기록하기', () => commit('save'), 'button primary'));
    }
    right.append(actions);
  } else {
    right.append(el('p', 'book-note', '새로운 기록이 없습니다.'));
  }

  const cross = icon('close', '수첩 닫기', close);
  cross.classList.add('close');
  panel.append(image(png('notebook-open'), 'book-image'), left, right, cross);
  return panel;
}

export function confirmation(line, accept, cancel) {
  const backdrop = el('div', 'confirm-backdrop');
  const sheet = el('section', 'confirm-sheet');
  sheet.setAttribute('role', 'alertdialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', line);
  const actions = el('div', 'actions');
  actions.append(button('취소', cancel), button('확인', accept, 'button primary'));
  sheet.append(el('p', '', line), actions);
  backdrop.append(sheet);
  return backdrop;
}

export const NOTEBOOK_CONFIRM = {
  keep: '새로운 기록을 남기지 않아도 괜찮으신가요?',
  replace: '선택하신 기록을 새로운 기록으로 바꿔 드릴까요? 지워진 기록은 다시 확인할 수 없습니다.',
};
