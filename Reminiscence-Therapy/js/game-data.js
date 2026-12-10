export const WIDTH = 1920;
export const HEIGHT = 1080;

export const png = name => `images/${name}.png`;
const thumb = name => `images/derived/cctv-thumbnails/${name}.webp`;
const scene = (name, ...layers) => ({ background: png(name), layers });
const aligned = name => ({ path: png(name), rect: [0, 0, WIDTH, HEIGHT] });

// Original 3840 × 2160 pixels [528, 132, 3280, 1680), in logical units.
export const GUARD_FRAME_SCALE = WIDTH / 1376;
export const frameGuardPoint = ([x, y]) => [(x - 264) * GUARD_FRAME_SCALE, (y - 66) * GUARD_FRAME_SCALE];

export const SCENES = {
  start: scene('start-screen-background'),
  home: scene('home-background-open-doors'),
  guardTop: scene('security-room-top-view'),
  guard: scene('security-room-main-close'),
  h01: scene('hallway-01-main'),
  h02: scene('hallway-02-left'),
  h03: scene('hallway-03-right'),
  h04: scene('hallway-04-front'),
  h05: scene('hallway-05-shared-office'),
  h06: scene('hallway-06-security-return'),
};

export const PHYSICAL_NOTEBOOK = aligned('notebook-closed');

export const HOSPITAL = {
  closed: scene('hospital-background', aligned('hospital-patient-eyes-closed')),
  open: scene('hospital-background', aligned('hospital-patient-eyes-open')),
  conversation: scene('ending-true-cut01'),
  notebook: scene('ending-true-cut02'),
  monitor: scene('ending-true-cut03'),
};

const room = (id, name, cam, exit, actual, reference, updated) => ({
  id, name, cam, exit, actual, reference, updated,
  memoryId: `m${id.slice(1)}`,
  thumbnail: thumb(id),
  updatedThumbnail: updated ? thumb(`${id}-updated`) : null,
});

export const CAN_ON_CART = {
  path: png('beer-can'),
  source: [1672, 941],
  crop: [615, 43, 1055, 903],
  rect: [1742, 770, 110, 215],
};

export const ROOMS = {
  r01: room('r01', '물품 보관실', 4, 'h05',
    scene('cctv-room-01'), scene('patrol-room-01-actual', CAN_ON_CART)),
  r02: room('r02', '직원실', 6, 'h02', scene('patrol-room-02-actual'), scene('cctv-room-02')),
  r03: room('r03', '직원 휴게실', 13, 'h03',
    scene('patrol-room-03-actual'), scene('cctv-room-03'), scene('cctv-room-03-updated')),
  r04: room('r04', '건물 관리실', 17, 'h04', scene('patrol-room-04-actual'), scene('cctv-room-04')),
  r05: room('r05', '서류 기록실', 20, 'h05',
    scene('room-05-records', aligned('memo-written')), scene('room-05-records', aligned('memo-blank'))),
};

export const RACK = {
  rect: [...frameGuardPoint([300, 153]), 1254 * GUARD_FRAME_SCALE, 495 * GUARD_FRAME_SCALE],
  columns: 5, rows: 4,
};
const ambientCameras = [1, 2, 3, 5, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 19];
const ambientSources = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 7, 11];
export const AMBIENT_CAMERAS = Object.fromEntries(ambientCameras.map((cam, i) => [
  cam, thumb(`cctv-ambient-${String(ambientSources[i]).padStart(2, '0')}`),
]));

export const GUIDES = {
  home: '출근 준비를 해 주세요.',
  needNotebook: '아직 챙기실 물건이 남아 있지 않나요?',
  gotNotebook: '순찰 수첩을 챙겼습니다. 이제 출근해 주세요.',
  sit: '의자에 앉아 주세요.',
  guard: '오늘 순찰하실 곳을 CCTV에서 확인해 주세요.',
  route: '이제 해당 장소로 이동해 주세요.',
  wrongDoor: '순찰하실 장소를 다시 확인해 볼까요?',
  firstRoom: 'CCTV 화면과 지금 보이는 공간을 천천히 비교해 주세요.',
  laterRoom: '이번에는 어떤 부분이 달라졌는지 살펴볼까요?',
  newBottle: '이미 교체해 두셨네요.',
  pending: '순찰을 완료하셨습니다. 수첩에 기록해 주세요.',
  blocked: '아직 순찰 기록이 남아 있습니다. 먼저 기록해 주세요.',
  recorded: '기록을 마치셨습니다. 이제 경비실로 돌아가 주세요.',
  done: '오늘도 수고하셨습니다. 이제 잠시 쉬어 볼까요?',
};

export const REPEAT = '이런 물건도 있었군.';
export const MEMO_TEXT = '오늘 내가 한 일. 기억이 나지 않으면 잠시 멈추고 확인하기. 잊어버렸다고 해서 없었던 일은 아니니까. 나에게.';

const CUT_BOUNDARIES = [1000, 4000, 7500, 11000, 14000];
export const MEMORY_DURATION = 15000;

// Motion keyframes are [x, y, zoom] in logical stage units.
const shot = (lines, motion = null, sound = null) => ({ lines, motion, sound });
const memory = (id, title, icon, text, doctor, ambient, shots) => ({
  id, title, illustration: png(icon), text, doctor, ambient,
  cuts: shots.map(({ lines, motion, sound }, index) => {
    const cutId = `cut0${index + 1}`;
    return {
      id: cutId, scene: scene(`memory-${id.slice(1)}-${cutId}`),
      start: CUT_BOUNDARIES[index], end: CUT_BOUNDARIES[index + 1],
      lines: lines.map(([speaker, text]) => ({ speaker, text })),
      motion, sound,
      transition: index === 0 ? { type: 'reveal', duration: 420 } : { type: 'dissolve', duration: 560 },
    };
  }),
});

export const MEMORIES = {
  m01: memory('m01', '잊혀진 대화', 'm01-beer', '함께 있었지만 혼자였던 순간.',
    '가족들과 이야기를 나누고 싶으셨군요.', 'family-room', [
      shot([['주인공', '회사 다닐 만하니?'], ['딸', '네, 요즘 잘 지내고 있어요.']]),
      shot([['주인공', '회사 다닐 만하니?'], ['딸', '네, 아버지']]),
      shot([['딸', '하...'], ['딸', '아까 말씀드렸잖아요…']], [[0, 0, 1.012], [0, 1, 1.029]]),
      shot([['주인공', '그러니?...'], ['주인공', '미안하구나']], [[-3, 0, 1.022], [2, -4, 1.041]], 'can-lift'),
    ]),
  m02: memory('m02', '낯선 자리', 'm02-key', '분명히 그곳에 두었던 것 같은데.',
    '기억하던 곳에 물건이 없어서 당황하셨겠어요.', null, [
      shot([['주인공', '혹시 열쇠 못 봤니?'], ['주인공', '분명 여기 뒀는데…']], [[3, 0, 1.018], [-4, 0, 1.031]]),
      shot([['딸', '후...'], ['딸', '아까 거실에 두셨어요.']], [[2, 0, 1.022], [-2, -1, 1.030]]),
      shot([['주인공', '내가…?'], ['주인공', '그래...그렇구나...내가...']], [[1, 2, 1.022], [1, -5, 1.045]]),
      shot([['딸', '아버지..후...'], ['딸', '지긋지긋해요...이제는']], [[-3, 0, 1.035], [0, 0, 1.020]], 'key-jingle'),
    ]),
  m03: memory('m03', '사라진 시간', 'm03-water', '내가 보낸 시간이 기억나지 않는다.',
    '기억나지 않는 순간들이 많이 답답하셨겠어요.', null, [
      shot([['주인공', '물통을 갈아야겠군.'], ['주인공', '읏차...!']], [[0, 0, 1.016], [5, 0, 1.030]]),
      shot([['주인공', '어... 왜? 물이 차 있지?'], ['주인공', '...']], [[0, 0, 1.023], [-8, 0, 1.040]], 'water-drop'),
      shot([['주인공', '아...이미 교체를 했다고 노트에 적혀있네...'], ['주인공', '뭐지..?']], [[0, 0, 1.018], [0, -4, 1.039]]),
      shot([['주인공', '내가...언제?'], ['주인공', '...']], [[-3, 1, 1.024], [1, 2, 1.018]], 'clock-tick'),
    ]),
  m04: memory('m04', '나의 발자국', 'm04-footprint', '낯선 흔적은 내가 남긴 것이었다.',
    '자신이 남긴 흔적인데도 낯설게 느껴지셨군요.', 'rain', [
      shot([['주인공', '오늘도 힘든 하루가 되겠어'], ['주인공', '후...']], [[4, 1, 1.021], [-2, -4, 1.035]]),
      shot([['주인공', '발자국? 누구지?'], ['주인공', '혹시 누가 다녀갔습니까?']], [[3, 0, 1.034], [-3, -4, 1.046]]),
      shot([['이웃', '아까 어르신이 다녀오셨어요.'], ['주인공', '네?']], [[-4, 2, 1.023], [1, -2, 1.040]]),
      shot([['주인공', '또 내가...?'], ['주인공', '언제...?']], [[0, 0, 1.015], [1, 1, 1.025]]),
    ]),
  m05: memory('m05', '잊지 않기 위해', 'm05-memo', '내일의 나를 위해 오늘을 기록한다.',
    '기억을 남기기 위해 노력해 오셨군요.', null, [
      shot([], [[0, 0, 1.030], [0, 0, 1.011]], 'clock-tick'),
      shot([['주인공', '오늘은… 뭘 했더라.'], ['주인공', '요즘 자꾸 기억이 안 나네...']], [[-2, 0, 1.020], [2, 2, 1.032]]),
      shot([['주인공', '생각이 날때'], ['주인공', '조금이라도 남겨 두자.']], [[1, 0, 1.024], [1, -5, 1.042]], 'pencil-write'),
      shot([['주인공', '오늘의...일지......']], null, 'pencil-write'),
    ]),
};

export const ENDINGS = {
  bad: {
    title: 'BAD ENDING', label: '다시, 출근',
    message: '오늘도 평소와 같은 하루가 시작된다.',
  },
  true: {
    title: 'TRUE ENDING', label: '남겨진 기억',
    message: '기억이 희미해진다고 해서, 그 사람의 삶까지 사라지는 것은 아니다.',
  },
  disclaimer: [
    '본 게임은 치매로 인한 기억의 혼란과 사회적 오해를 다룬 창작물입니다.',
    '모든 치매 환자의 경험을 동일하게 나타내지는 않습니다.',
  ],
};

export const BGM = {
  main: { path: 'audio/bgm/main-theme.mp3', loop: true, gain: 0.75, cue: 0 },
  memory: { path: 'audio/bgm/memory-theme.mp3', loop: false, gain: 0.64, cue: 0 },
  ending: { path: 'audio/bgm/ending-theme.mp3', loop: false, gain: 0.53, cue: 0 },
};

export const AMBIENT = {
  home: 0.24, guard: 0.23, hallway: 0.20, 'room-base': 0.18, rain: 0.27,
  'family-room': 0.48, hospital: 0.25,
};

export const SOUND_GAINS = {
  'ui-click': 0.28, 'object-tap': 0.42, 'scene-transition': 0.28,
  'footstep-01': 0.41, 'footstep-02': 0.41, 'cloth-rustle': 0.37,
  'notebook-pickup': 0.48, 'door-handle': 0.50, 'door-open': 0.54, 'chair-sit': 0.49,
  'clock-tick': 0.19, 'fluorescent-hum': 0.13, 'cctv-select': 0.45, 'cctv-noise': 0.2,
  'metal-cart': 0.29, 'can-lift': 0.44, 'key-jingle': 0.51, 'water-drop': 0.34,
  'phone-static': 0.24, 'pencil-write': 0.55, 'paper-turn': 0.48,
  'memory-transition': 0.5, 'record-fade': 0.43, 'bad-fade': 0.36, 'medical-beep': 0.45,
};
