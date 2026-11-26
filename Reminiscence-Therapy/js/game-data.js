export const WIDTH = 1920;
export const HEIGHT = 1080;
export const imagePaths = {
  title: 'images/title/title-background.webp',
  home: 'images/opening/home-background.webp',
  'guard-top': 'images/security-room/security-room-top-view.webp',
  guard: 'images/security-room/security-room-main.webp',
  h01: 'images/corridors/corridor-main.webp',
  h02: 'images/corridors/corridor-left.webp',
  h03: 'images/corridors/corridor-right.webp',
  h04: 'images/corridors/corridor-front.webp',
  h05: 'images/corridors/shared-office.webp',
  hospital: 'images/endings/true-ending/hospital-top.webp',
  notebook: 'images/objects/opening/patrol-notebook.png',
  pages: 'images/notebook/open-pages.webp',
  idle: 'images/characters/protagonist/top-idle.png',
  walk: 'images/characters/protagonist/top-walk-sheet.png',
  pickup: 'images/characters/protagonist/top-pickup-sheet.png',
  sit: 'images/characters/protagonist/top-sit-sheet.png',
  restingPatient: 'images/characters/protagonist/hospital-lying-rest.png',
  patient: 'images/characters/protagonist/hospital-lying-awake.png',
  doctor: 'images/characters/doctor/doctor-top.png',
};
export const icon = name => `images/ui/icons/${name}.svg`;
export const monitor = {
  origin: [435, 135], size: [202, 124], gap: [13, 12],
  titleOrigin: [924, 245], titleSize: [147, 86], titleGap: [11, 11],
  clock: [1625, 244, 143, 143],
};
export const hospitalLayout = {
  patient: [666, 335, 215, 490],
  doctor: [1055, 397, 172, 223],
  notebook: [1060, 514, 62, 41],
};
export const backgroundFeeds = Object.fromEntries(
  [1, 2, 3, 5, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 19].map(cam => [
    cam, `images/cctv/background/cam${String(cam).padStart(2, '0')}.webp`,
  ]),
);

export const opening = {
  home: {
    start: [467, 435],
    bounds: [216, 100, 1485, 805],
    blocked: [
      [735, 100, 37, 270], [735, 504, 37, 145],
      [216, 520, 310, 30], [640, 640, 540, 34], [1330, 640, 371, 34],
      [270, 153, 186, 222], [484, 150, 99, 97], [1477, 225, 175, 261],
      [1100, 301, 191, 137], [810, 271, 64, 177], [284, 718, 149, 94],
      [1570, 701, 131, 160], [561, 724, 84, 123],
    ],
    items: [
      { id: 'bed', label: '침대', rect: [270, 153, 186, 222], approach: [490, 322], line: '이제 슬슬 나갈 시간이군.' },
      { id: 'medicine', label: '약통', rect: [514, 173, 42, 41], approach: [535, 283], line: '오늘도 챙겨 먹었던가…' },
      { id: 'photo', label: '가족사진', rect: [1176, 328, 52, 42], approach: [1185, 478], line: '이때는 다들 모여 있었는데.' },
      { id: 'tv', label: 'TV', rect: [810, 274, 64, 165], approach: [911, 355], line: '돌아와서 봐야겠군.' },
      { id: 'clock', label: '시계', rect: [953, 123, 84, 84], approach: [997, 243], line: '늦지 않게 출근해야지.' },
      { id: 'pickup', label: '순찰 수첩', rect: [321, 738, 76, 49], approach: [467, 752] },
      { id: 'door', label: '현관문', rect: [449, 865, 105, 64], approach: [500, 860] },
    ],
  },
  'guard-top': {
    start: [916, 828],
    bounds: [430, 143, 1070, 759],
    blocked: [[533, 194, 855, 218], [457, 483, 166, 211], [1303, 515, 157, 195]],
    items: [{ id: 'sit', label: '경비실 의자', rect: [866, 501, 157, 132], approach: [945, 568] }],
  },
};

export const corridors = {
  h01: { name: '메인 복도', exits: [
    ['h02', '←', [215, 437, 115, 82]], ['h04', '↑', [902, 538, 115, 82]], ['h03', '→', [1590, 437, 115, 82]],
  ], back: 'guard' },
  h02: { name: '좌측 복도', exits: [
    ['r02', '', [409, 310, 345, 509]], ['h05', '', [1115, 310, 345, 509]],
  ], back: 'h01' },
  h03: { name: '우측 복도', exits: [['r03', '', [786, 310, 345, 509]]], back: 'h01' },
  h04: { name: '정면 복도', exits: [['r04', '', [786, 310, 345, 509]]], back: 'h01' },
  h05: { name: '공용 사무실', exits: [
    ['r01', '', [409, 310, 345, 509]], ['r05', '', [1115, 310, 345, 509]],
  ], back: 'h02' },
};

const object = (id, label, rect, line, extra = {}) => ({ id, label, rect, line, ...extra });
const layer = (room, file, rect) => ({ src: `images/objects/room-${room}/${file}.png`, rect });
const roomImage = file => `images/patrol-rooms/${file}.webp`;
export const memo = '오늘 내가 한 일. 기억이 나지 않으면 잠시 멈추고 확인하기. 잊어버렸다고 해서 없었던 일은 아니니까. 나에게.';
export const rooms = {
  r01: {
    name: '물품 보관실', cam: 4, back: 'h05', image: roomImage('room-01-storage'),
    reference: layer('01', 'beer-can', [1040, 583, 61, 96]),
    actual: layer('01', 'water-ring', [1010, 653, 121, 32]),
    core: object('ring', '원형 물기 자국', [1004, 650, 132, 39]),
    objects: [
      object('box', '서류 상자', [406, 427, 220, 138], '아직 정리하지 않았나 보군.'),
      object('shelf', '철제 선반', [343, 574, 348, 249], '오래된 선반이군. 그래도 튼튼해.'),
      object('cart', '손수레', [901, 695, 302, 175], '무거운 짐을 옮길 때 쓰던 거군.', { sound: 'metal-cart' }),
      object('ladder', '사다리', [720, 472, 145, 329], '제자리에 잘 놓여 있군.'),
      object('cabinet', '캐비닛', [1370, 300, 251, 510], '보관할 물건이 꽤 많군.'),
      object('notice', '벽 안내문', [1148, 335, 155, 173], '오래전부터 붙어 있던 안내문이지.', { closeup: '사용한 운반 도구는 제자리에 놓아 주세요. 통로에는 상자를 쌓아 두지 마세요.' }),
    ],
  },
  r02: {
    name: '직원실', cam: 6, back: 'h02', image: roomImage('room-02-staff-office'),
    reference: { ...layer('02', 'key', [767, 387, 78, 48]), rotation: 90 },
    actual: layer('02', 'key', [1045, 605, 96, 48]),
    core: object('key', '책상 위 열쇠', [1040, 599, 106, 59]),
    objects: [
      object('desk', '책상', [803, 670, 493, 114], '누군가 일하던 자리겠지.'),
      object('chair', '의자', [657, 648, 135, 185], '잠깐 쉬어 가고 싶군.'),
      object('drawer', '서랍장', [307, 587, 244, 222], '업무용 물건들이 들어 있겠지.'),
      object('calendar', '벽 달력', [532, 308, 167, 183], '오늘이 며칠이었더라…', { closeup: '1　2　3　4　5　6　7\n8　9　10　11　12　13　14\n15　16　17　18　19　20　21\n22　23　24　25　26　27　28\n29　30　31' }),
      object('locker', '사물함', [1390, 303, 263, 519], '직원들의 물건인가 보군.'),
      object('mug', '머그컵', [1176, 564, 78, 89], '커피를 마신 지 얼마 안 됐나 보군.'),
      object('clock', '탁상시계', [895, 560, 104, 96], '시간이 꽤 지났군.'),
    ],
  },
  r03: {
    name: '직원 휴게실', cam: 13, back: 'h03', image: roomImage('room-03-break-room'),
    reference: layer('03', 'water-bottle-low', [1250, 483, 119, 156]),
    actual: layer('03', 'water-bottle-full', [1250, 483, 119, 156]),
    core: object('bottle', '정수기 물통', [1246, 479, 127, 160]),
    clock: [977, 314, 141, 141],
    objects: [
      object('table', '테이블', [655, 674, 407, 129], '깨끗하게 정리되어 있군.'),
      object('chair', '의자', [1092, 716, 121, 141], '여기서 잠깐 쉬곤 했지.'),
      object('microwave', '전자레인지', [300, 540, 217, 122], '아직 사용할 만하군.'),
      object('cups', '종이컵 디스펜서', [1419, 465, 65, 143], '컵은 충분히 남아 있군.'),
      object('sink', '싱크대', [536, 568, 111, 102], '물이 새는 곳은 없군.'),
      object('cabinet', '수납장', [310, 691, 282, 122], '별다른 문제는 없어 보이는군.'),
    ],
  },
  r04: {
    name: '건물 관리실', cam: 17, back: 'h04', image: roomImage('room-04-management'),
    actual: layer('04', 'footprints', [1040, 736, 420, 192]),
    core: object('footprints', '젖은 발자국', [1040, 736, 420, 192]),
    objects: [
      object('desk', '책상', [413, 678, 535, 134], '누가 근무하던 자리인가 보군.'),
      object('folder', '서류철', [458, 618, 144, 53], '확인해야 할 서류들이겠지.'),
      object('phone', '전화기', [635, 560, 141, 91], '오늘은 연락이 없었던가.', { sound: 'phone-static' }),
      object('chair', '의자', [283, 575, 124, 227], '평소와 다를 건 없군.'),
      object('storage', '수납함', [1431, 351, 243, 315], '관리용 물건들이군.'),
      object('whiteboard', '화이트보드', [407, 305, 451, 195], '별다른 전달 사항은 없군.'),
      object('stamp', '스탬프 패드', [818, 622, 93, 49], '업무 기록에 쓰던 거군.'),
    ],
  },
  r05: {
    name: '서류 기록실', cam: 20, back: 'h05', image: roomImage('room-05-records'),
    reference: layer('05', 'memo-blank', [1040, 598, 134, 73]),
    actual: layer('05', 'memo-written', [1040, 598, 134, 73]),
    core: object('memo', '손글씨 메모지', [1035, 592, 143, 81]),
    memoText: [1053, 611, 106, 50],
    objects: [
      object('boxes', '기록 파일 상자', [375, 425, 255, 123], '오래된 기록들이겠지.'),
      object('shelf', '문서 선반', [348, 552, 329, 262], '언제 이렇게 많이 쌓였나.'),
      object('cart', '카트', [713, 663, 207, 167], '서류를 옮길 때 쓰는 거군.'),
      object('files', '서류함', [1216, 570, 187, 112], '기록은 잘 보관해야 하지.', { sound: 'paper-turn' }),
      object('board', '벽 게시판', [969, 300, 427, 209], '무언가 적어 두면 잊지 않겠지.', { closeup: '이동한 문서의 번호와 보관 위치를 적어 주세요. 열람이 끝난 문서는 서류함에 반환해 주세요.' }),
      object('stool', '작은 스툴', [1492, 669, 136, 159], '높은 곳에 손이 닿지 않을 때 쓰는 거군.'),
    ],
  },
};

export const memoryIds = Object.keys(rooms);
const memory = (number, art, title, note, doctor, lines, sounds = []) => ({
  title, note, doctor,
  art: `images/notebook/record-cards/m${number}-${art}.png`,
  cuts: [2, 2, 2, 1].map((seconds, index) => ({
    seconds, line: lines[index], sound: sounds[index],
    src: `images/memories/memory-${number}/cut0${index + 1}.webp`,
  })),
});
export const memories = {
  r01: memory('01', 'beer', '잊혀진 대화', '함께 있었지만 혼자였던 순간.', '가족들과 이야기를 나누고 싶으셨군요.', ['회사 다닐 만하니?', '회사 다닐 만하니?', '아까 말씀드렸잖아요…', ''], [null, null, null, 'can-lift']),
  r02: memory('02', 'key', '낯선 자리', '분명히 그곳에 두었던 것 같은데.', '기억하던 곳에 물건이 없어서 당황하셨겠어요.', ['분명 여기 뒀는데…', '아까 거실에 두셨어요.', '내가…?', ''], [null, null, null, 'key-jingle']),
  r03: memory('03', 'water', '사라진 시간', '내가 보낸 시간이 기억나지 않는다.', '기억나지 않는 순간들이 많이 답답하셨겠어요.', ['물통을 갈아야겠군.', '', '아까 직접 갈아 놓으셨잖아요.', ''], [null, 'water-drop', null, 'clock-tick']),
  r04: memory('04', 'footprint', '나의 발자국', '낯선 흔적은 내가 남긴 것이었다.', '자신이 남긴 흔적인데도 낯설게 느껴지셨군요.', ['', '누가 다녀갔습니까?', '아까 어르신이 다녀오셨어요.', '']),
  r05: memory('05', 'memo', '잊지 않기 위해', '내일의 나를 위해 오늘을 기록한다.', '기억을 남기기 위해 노력해 오셨군요.', ['', '오늘은… 뭘 했더라.', '조금이라도 남겨 두자.', ''], ['clock-tick', null, null, 'pencil-write']),
};

export const guide = {
  home: '출근 준비를 해 주세요.',
  lockedDoor: '아직 챙기실 물건이 남아 있지 않나요?',
  pickup: '순찰 수첩을 챙겼습니다. 이제 출근해 주세요.',
  sit: '의자에 앉아 주세요.',
  guard: '오늘 순찰하실 곳을 CCTV에서 확인해 주세요.',
  detail: '이제 해당 장소로 이동해 주세요.',
  wrongDoor: '순찰하실 장소를 다시 확인해 볼까요?',
  firstRoom: 'CCTV 화면과 지금 보이는 공간을 천천히 비교해 주세요.',
  room: '이번에는 어떤 부분이 달라졌는지 살펴볼까요?',
  updated: '이미 교체해 두셨네요.',
  pending: '순찰을 완료하셨습니다. 수첩에 기록해 주세요.',
  blocked: '아직 순찰 기록이 남아 있습니다. 먼저 기록해 주세요.',
  recorded: '기록을 마치셨습니다. 이제 경비실로 돌아가 주세요.',
  finish: '오늘도 수고하셨습니다. 이제 잠시 쉬어 볼까요?',
};
export const endingText = {
  bad: ['BAD ENDING', '다시, 출근', '오늘도 평소와 같은 하루가 시작된다.'],
  true: ['TRUE ENDING', '남겨진 기억', '기억이 희미해진다고 해서, 그 사람의 삶까지 사라지는 것은 아니다.'],
  opening: [
    '의사　오늘은 어떤 일들이 떠오르셨나요?',
    '주인공　오늘도… 평소처럼 순찰을 돌았습니다.',
    '의사　그랬군요. 오늘도 많은 이야기를 들려주셨네요.',
  ],
  closing: '의사　떠오르는 것부터 천천히 함께 이야기해 봐요.',
  credits: '본 게임은 치매로 인한 기억의 혼란과 사회적 오해를 다룬 창작물입니다. 모든 치매 환자의 경험을 동일하게 나타내지는 않습니다.',
};

const track = (name, gain, loop, start = 0, end = null) => ({
  src: `audio/bgm/${name}.mp3`, gain, loop, start, end,
});
export const music = {
  main: track('main-theme', .43, true),
  memory: track('memory-theme', .30, false, 0, 9),
  ending: track('ending-theme', .24, false),
};
export const ambience = {
  home: .26, guard: .26, hallway: .26, 'room-base': .20, rain: .19, 'family-room': .20, hospital: .22,
};
export const effects = {
  'ui-click': .26, 'object-tap': .32, 'scene-transition': .23, 'footstep-01': .30, 'footstep-02': .30,
  'cloth-rustle': .22, 'notebook-pickup': .32, 'door-handle': .33, 'door-open': .34, 'chair-sit': .31,
  'clock-tick': .11, 'fluorescent-hum': .10, 'cctv-select': .28, 'cctv-noise': .15, 'metal-cart': .24,
  'can-lift': .30, 'key-jingle': .27, 'water-drop': .19, 'phone-static': .18, 'pencil-write': .33,
  'paper-turn': .27, 'memory-transition': .37, 'record-fade': .33, 'bad-fade': .40, 'medical-beep': .31,
};
export const soundPath = (kind, name) => `audio/${kind}/${name}.ogg`;
