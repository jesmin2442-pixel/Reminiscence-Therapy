import { scenePaths } from './assets.js';
import { ENDINGS, GUIDES, HOSPITAL, PHYSICAL_NOTEBOOK, SCENES } from './game-data.js';
import { doctorLines } from './game-state.js';
import { OPENING_ITEMS } from './hotspots.js';
import { pickUp, travelFrames, Walker } from './opening.js';
import { el, image } from './ui.js';

const BAD_EXTRA = 500;

function card(game, kind) {
  const ending = ENDINGS[kind];
  const panel = el('section', 'ending-card');
  panel.setAttribute('aria-label', ending.label);
  panel.append(el('p', 'ending-type', ending.title), el('h2', '', ending.label), el('p', '', ending.message));
  game.ui.scene.replaceChildren(panel);
  return panel;
}

export async function playBad(game) {
  game.lockedView();
  game.audio.cameraOpen(false);
  game.audio.setMode('silence');
  game.audio.play('bad-fade');
  await game.ui.veil(1, 840 + BAD_EXTRA);
  await game.require([...scenePaths(SCENES.home), PHYSICAL_NOTEBOOK.path, ...travelFrames]);
  game.setArtwork(SCENES.home);
  const notebook = image(PHYSICAL_NOTEBOOK.path, 'aligned-layer scene-background');
  game.ui.pictures.append(notebook);
  const walker = new Walker('home', game.ui.pictures, game.audio);
  game.walker = walker;
  game.audio.setMode('bad');
  game.audio.music('main', { level: .66, fade: 1.3, restart: true });
  await game.ui.veil(0, 780 + BAD_EXTRA);
  game.ui.caption('슬슬 출근할 시간이군.');
  game.audio.play('cloth-rustle');
  const items = OPENING_ITEMS.home;
  // Retain the slower Bad Ending walking speeds with the shared gait.
  await walker.move(items.find(item => item.id === 'home_notebook').at, { speed: 258, facing: 'front' });
  await pickUp(game, walker, () => notebook.remove(), BAD_EXTRA);
  game.ui.caption('');
  await walker.move(items.find(item => item.id === 'home_door').at, { speed: 272, facing: 'right' });
  game.audio.play('door-handle');
  await game.wait(180 + BAD_EXTRA);
  game.audio.play('door-open');
  await game.ui.veil(1, 760 + BAD_EXTRA);
  card(game, 'bad');
  await game.ui.veil(0, 420 + BAD_EXTRA);
  await game.wait(6800);
  game.audio.music(null, { fade: 1.05 });
  await game.ui.veil(1, 580 + BAD_EXTRA);
  await game.title(640 + BAD_EXTRA);
}

export const hospitalPaths = () => Object.values(HOSPITAL).flatMap(scenePaths);

export async function playTrue(game) {
  game.lockedView({ keepScene: true });
  game.audio.cameraOpen(false);
  game.ui.guide(GUIDES.done);
  const dialogue = doctorLines(game.state.notebook);
  const preparation = game.images.prepare(hospitalPaths()).catch(() => {});
  await game.wait(2050);
  await preparation;
  await game.require(hospitalPaths());
  game.ui.guide('');
  game.audio.setMode('bridge');
  game.audio.play('medical-beep', { dull: true, level: .48 });
  await game.ui.veil(1, 1200);
  game.ui.scene.replaceChildren();
  game.setArtwork(HOSPITAL.closed);
  game.audio.setMode('hospital');
  game.audio.play('medical-beep', { level: .74 });
  game.audio.music('ending', { fade: 1.1 });
  await game.ui.veil(0, 980);
  await game.wait(1750);
  game.setArtwork(HOSPITAL.open);
  await game.wait(1750);
  game.setArtwork(HOSPITAL.monitor);
  await game.wait(1600);
  game.setArtwork(HOSPITAL.conversation);
  const speak = async (person, line, time) => {
    game.ui.caption(line, person);
    await game.wait(time);
  };
  await speak('의사', '오늘은 어떤 일들이 떠오르셨나요?', 3350);
  await speak('주인공', '오늘도… 평소처럼 순찰을 돌았습니다.', 3350);
  await speak('의사', '그랬군요. 오늘도 많은 이야기를 들려주셨네요.', 3400);
  for (const line of dialogue) await speak('의사', line, 3600);
  game.setArtwork(HOSPITAL.notebook);
  await speak('의사', '떠오르는 것부터 천천히 함께 이야기해 봐요.', 4350);
  game.ui.caption('');
  await game.ui.veil(1, 1450);
  game.audio.setMode('silence');
  const panel = card(game, 'true');
  await game.ui.veil(0, 550);
  await game.wait(6360);
  const credits = el('div', 'credits');
  credits.append(
    el('span', '', '기획 • 이미지 • C346176_황민지_jesmin2442-pixel'),
    el('span', '', 'BGM 제공 • C346176_황민지_jesmin2442-pixel (Suno)'),
  );
  panel.append(...ENDINGS.disclaimer.map(text => el('p', '', text)), credits);
  await game.wait(8100);
  game.audio.music(null, { fade: .65 });
  await game.ui.veil(1, 680);
  await game.title(640);
}
