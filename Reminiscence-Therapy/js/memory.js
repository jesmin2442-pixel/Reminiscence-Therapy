import { scenePaths } from './assets.js';
import { GUIDES, MEMORIES, MEMORY_DURATION, ROOMS } from './game-data.js';
import { activeRoom, finishMemory } from './game-state.js';
import { el, sceneArt } from './ui.js';

export async function playMemory(game) {
  const id = activeRoom(game.state);
  const memory = MEMORIES[ROOMS[id].memoryId];
  game.lockedView();
  await game.require(memory.cuts.flatMap(cut => scenePaths(cut.scene)));

  const startedAt = performance.now();
  const timeLeft = at => Math.max(0, startedAt + at - performance.now());
  const waitUntil = at => game.wait(timeLeft(at));
  const pictures = game.ui.pictures;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blur = (from, to, duration) => reducedMotion ? null : pictures.animate({
    filter: [`blur(${from}px)`, `blur(${to}px)`],
  }, { duration, fill: 'both', easing: 'ease-in-out' });

  game.audio.setMode('memory', memory.ambient);
  game.audio.music('memory', { fade: .27, restart: true });
  game.audio.play('memory-transition');
  const entryAt = memory.cuts[0].start;
  const entryBlur = blur(0, 5, timeLeft(entryAt));
  await game.ui.veil(.58, timeLeft(entryAt));

  let previous = null;
  for (const [index, cut] of memory.cuts.entries()) {
    const { type, duration } = cut.transition;
    const fadeAt = type === 'dissolve' ? cut.start - duration / 2 : cut.start;
    await waitUntil(fadeAt);
    const frame = el('div', 'layer memory-cut');
    frame.append(...sceneArt(cut.scene));
    if (!reducedMotion && cut.motion) {
      const outgoingHalf = (memory.cuts[index + 1]?.transition.duration ?? 0) / 2;
      const transform = cut.motion.map(([x, y, zoom]) => `translate(${x}px, ${y}px) scale(${zoom})`);
      const motion = frame.animate({ transform }, {
        duration: cut.end + outgoingHalf - fadeAt, fill: 'both', easing: 'ease-in-out',
      });
      motion.startTime = startedAt + fadeAt;
    }

    let dissolve = null;
    if (type === 'dissolve') {
      pictures.append(frame);
      dissolve = frame.animate({ opacity: [0, 1] }, { duration, fill: 'both' });
      dissolve.startTime = startedAt + fadeAt;
      await waitUntil(cut.start);
    } else {
      pictures.replaceChildren(frame);
      entryBlur?.cancel();
    }

    // Both lines share the shot's cue, at the center of an overlapping dissolve.
    game.ui.caption(cut.lines.map(line => line.text).join('\n'));
    game.audio.play(cut.sound);
    if (dissolve) {
      await dissolve.finished;
      previous.remove();
      dissolve.cancel();
    } else {
      await game.ui.veil(0, timeLeft(cut.start + duration));
    }
    previous = frame;
  }

  const returnAt = memory.cuts.at(-1).end;
  const swapAt = returnAt + 430;
  await waitUntil(returnAt);
  game.ui.caption('');
  game.audio.music(null, { fade: .87 });
  game.audio.play('memory-transition');
  const departureBlur = blur(0, 5, timeLeft(swapAt));
  await game.ui.veil(.74, timeLeft(swapAt));
  finishMemory(game.state);
  game.renderScene();
  game.ui.guide('');
  departureBlur?.cancel();
  const arrivalBlur = blur(5, 0, timeLeft(MEMORY_DURATION));
  await game.ui.veil(0, timeLeft(MEMORY_DURATION));
  arrivalBlur?.cancel();
  game.unlock();
  game.ui.guide(GUIDES.pending, true);
  if (id === 'r03') game.ui.say(GUIDES.newBottle, 2200);
}
