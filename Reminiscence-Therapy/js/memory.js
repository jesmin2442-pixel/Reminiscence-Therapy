import { scenePaths } from './assets.js';
import { GUIDES, MEMORIES, ROOMS } from './game-data.js';
import { activeRoom, finishMemory } from './game-state.js';

export async function playMemory(game) {
  const id = activeRoom(game.state);
  const memory = MEMORIES[ROOMS[id].memoryId];
  game.lockedView();
  await game.require(memory.cuts.flatMap(cut => scenePaths(cut.scene)));
  game.audio.setMode('memory', memory.ambient);
  game.audio.music('memory', { fade: .27, restart: true });
  game.audio.play('memory-transition');
  const blur = game.ui.pictures.animate({ filter: ['blur(0px)', 'blur(5px)'] },
    { duration: 1000, fill: 'forwards' });
  await game.ui.veil(.58, 1000);
  blur.cancel();
  game.ui.curtain.style.opacity = 0;
  for (const cut of memory.cuts) {
    game.setArtwork(cut.scene);
    game.ui.caption(cut.line);
    game.audio.play(cut.sound);
    await game.wait(cut.duration);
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
