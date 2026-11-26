import { guide, memories, rooms } from './game-data.js';
import { finishMemory } from './game-state.js';
import { aside, background, node, objective, scene, wait } from './ui.js';

export async function playMemory(app) {
  const { state, audio } = app;
  const memory = memories[state.scene];
  app.refreshLock();
  objective('');
  audio.stopVoices('scene');
  audio.update(state.scene, null, 'memory');
  audio.play('memory-transition');
  const [x, y, width, height] = rooms[state.scene].core.rect;
  scene.style.transformOrigin = `${x + width / 2}px ${y + height / 2}px`;
  scene.classList.add('blur-in');
  await wait(1000);

  const panel = node('div', 'view memory-view');
  scene.classList.remove('blur-in');
  scene.style.removeProperty('transform-origin');
  scene.append(panel);
  for (const cut of memory.cuts) {
    panel.replaceChildren(background(cut.src));
    objective(cut.line);
    if (cut.sound) audio.play(cut.sound);
    await wait(cut.seconds * 1000);
  }

  audio.play('memory-transition');
  objective('');
  scene.classList.add('blur-out');
  panel.classList.add('memory-out');
  await wait(1000);
  scene.classList.remove('blur-out');
  finishMemory(state);
  app.renderScene();
  app.refreshLock();
  audio.update(state.scene);
  if (state.scene === 'r03') aside(guide.updated, 2000);
}
