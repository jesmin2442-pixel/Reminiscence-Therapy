import { scenePaths } from './assets.js';
import { GUIDES, MEMORIES, ROOMS } from './game-data.js';
import { activeRoom, finishMemory } from './game-state.js';
import { el, sceneArt } from './ui.js';

const HALF_DISSOLVE = 280;

function fadeCut(frame, from, to) {
  return frame.animate({ opacity: [from, to] }, { duration: HALF_DISSOLVE, fill: 'forwards' });
}

export async function playMemory(game) {
  const id = activeRoom(game.state);
  const memory = MEMORIES[ROOMS[id].memoryId];
  game.lockedView();
  await game.require(memory.cuts.flatMap(cut => scenePaths(cut.scene)));
  game.audio.setMode('memory', memory.ambient);
  game.audio.music('memory', { fade: .27, restart: true });
  game.audio.play('memory-transition');
  const pictures = game.ui.pictures;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blur = reducedMotion ? null : pictures.animate({ filter: ['blur(0px)', 'blur(5px)'] },
    { duration: 1000, fill: 'forwards' });
  await game.ui.veil(.58, 1000);
  blur?.cancel();
  let previous = null;
  for (const [index, cut] of memory.cuts.entries()) {
    const frame = el('div', 'layer memory-cut');
    frame.append(...sceneArt(cut.scene));
    if (!reducedMotion) {
      const side = index % 2 ? -1 : 1;
      frame.animate({ transform: [
        `translate(${-6 * side}px, 3px) scale(1.025)`,
        `translate(${7 * side}px, -4px) scale(1.052)`,
      ] }, { duration: cut.duration + 2 * HALF_DISSOLVE, fill: 'both', easing: 'ease-in-out' });
    }
    let fade = null;
    if (previous) {
      pictures.append(frame);
      fade = fadeCut(frame, 0, .5);
      await fade.finished;
    } else {
      pictures.replaceChildren(frame);
    }
    // Switch the spoken cue at the same moment the incoming picture takes over.
    const cueTime = performance.now();
    game.ui.caption(cut.line);
    game.audio.play(cut.sound);
    if (fade) {
      const reveal = fadeCut(frame, .5, 1);
      fade.cancel();
      await reveal.finished;
      previous.remove();
      reveal.cancel();
    } else {
      await game.ui.veil(0, 420);
    }
    previous = frame;
    const overlap = index < memory.cuts.length - 1 ? HALF_DISSOLVE : 0;
    await game.wait(Math.max(0, cut.duration - overlap - (performance.now() - cueTime)));
  }
  game.ui.caption('');
  game.audio.music(null, { fade: .87 });
  game.audio.play('memory-transition');
  await game.ui.veil(.74, 430);
  finishMemory(game.state);
  game.renderScene();
  game.ui.guide('');
  await game.ui.veil(0, 570);
  game.unlock();
  game.ui.guide(GUIDES.pending, true);
  if (id === 'r03') game.ui.say(GUIDES.newBottle, 2200);
}
