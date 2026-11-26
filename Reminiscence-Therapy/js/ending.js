import { endingText, guide, hospitalLayout, imagePaths, memories, opening } from './game-data.js';
import { topView } from './opening.js';
import { background, image, node, objective, scene, transition, wait } from './ui.js';

export function closingDialogue(slots) {
  return [
    ...endingText.opening,
    ...slots.map(id => '의사　' + memories[id].doctor),
    endingText.closing,
  ];
}

function endingCard(type) {
  const [label, title, message] = endingText[type];
  const card = node('div', 'view ending-card');
  card.append(node('p', 'ending-label', label), node('h2', '', title), node('p', 'ending-message', message));
  scene.replaceChildren(card);
  return card;
}

export async function playEnding(app, type) {
  const { state, audio } = app;
  app.refreshLock();
  audio.stopVoices();
  objective(type === 'true' ? guide.finish : '');

  if (type === 'bad') {
    audio.update(state.scene, null, 'bad');
    audio.play('bad-fade');
    let home;
    await transition(() => {
      home = topView('home', audio);
      scene.replaceChildren(home.view);
      objective('슬슬 출근할 시간이군.');
    }, 1600);
    const layout = opening.home;
    await home.walk(layout.items.find(item => item.id === 'pickup').approach);
    home.draw('pickup');
    await wait(260);
    home.prop.remove();
    audio.play('notebook-pickup');
    await wait(240);
    await home.walk(layout.items.find(item => item.id === 'door').approach);
    audio.play('door-handle');
    await wait(240);
    audio.play('door-open');
    home.destroy();
    objective('');
    await transition(() => {
      audio.update(state.scene, null, 'card');
      endingCard(type);
    }, 1640);
    await wait(4700);
  } else {
    audio.update('guard', null);
    await wait(2900);
    await transition(() => {
      objective('');
      const hospital = node('div', 'view hospital');
      const bed = hospitalLayout.patient;
      hospital.append(background(imagePaths.hospital), image(imagePaths.restingPatient, 'object-layer', bed),
        image(imagePaths.patient, 'object-layer patient', bed),
        image(imagePaths.doctor, 'object-layer doctor', hospitalLayout.doctor),
        image(imagePaths.notebook, 'object-layer', hospitalLayout.notebook));
      scene.replaceChildren(hospital);
      audio.update(state.scene, null, 'reveal');
      audio.play('medical-beep', { group: 'signal' });
    }, 2000);
    for (const line of closingDialogue(state.slots)) {
      objective(line);
      await wait(3700);
    }
    objective('');
    await transition(() => {
      audio.update(state.scene, null, 'card');
      endingCard(type);
    }, 1800);
    await wait(3800);
    const credits = node('div', 'view ending-card credits');
    credits.append(node('p', '', endingText.credits), node('p', 'source-credit', '음악 · 사용자 제공 Suno 음원'));
    scene.replaceChildren(credits);
    await wait(4500);
  }
  await transition(app.toTitle, 1200);
}
