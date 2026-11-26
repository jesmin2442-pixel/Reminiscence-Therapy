# Reminiscence Therapy · 회상 치료

CCTV의 기준 화면과 실제 공간을 비교하고, 발견한 기억을 두 칸의 순찰 수첩에 기록하는 PC용 2D 웹 게임입니다. v1.2의 다섯 방과 두 엔딩을 임시 그림과 합성 소리로 플레이할 수 있습니다.

## 실행

`index.html`이 있는 **안쪽 `Reminiscence-Therapy` 폴더**에서 실행합니다. 저장소를 막 내려받았다면 저장소 최상위에서 `cd Reminiscence-Therapy`를 한 번 실행하면 됩니다.

```sh
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000/`을 열고 **게임 시작**을 누릅니다. Windows에서는 `py -m http.server 8000`을 사용할 수 있습니다. 게임에는 패키지 설치, 외부 네트워크, CDN이 필요 없습니다.

- 집에서는 바닥 또는 물건을 클릭해 이동합니다. 순찰 수첩을 챙기면 현관으로 출근할 수 있습니다.
- 경비실에서는 활성 CCTV를 확인한 뒤 순찰을 시작합니다. 문과 방향 화살표로 이동합니다.
- 실제 방에 도착하면 우상단 CCTV 아이콘으로 기준 화면을 열 수 있습니다. 수첩과 설정도 우상단에 있습니다.
- 설정에서 전체 화면과 두 음량을 조절합니다. 첫 입력부터 소리가 나며 볼륨은 다음 게임에도 유지됩니다.

## 폴더와 기능

```text
Reminiscence-Therapy/
├── index.html
├── README.md
├── css/style.css
├── js/
│   ├── script.js, game-state.js, game-data.js
│   ├── opening.js, navigation.js, cctv.js, patrol.js
│   ├── memory.js, notebook.js, ending.js
│   └── audio.js, ui.js
├── images/
│   ├── title/, opening/, security-room/, corridors/, patrol-rooms/
│   ├── cctv/{background,playable}/
│   ├── objects/{opening,common,room-01,room-02,room-03,room-04,room-05}/
│   ├── characters/{protagonist,family,colleague,neighbor,doctor}/
│   ├── memories/{memory-01,memory-02,memory-03,memory-04,memory-05}/
│   ├── notebook/record-cards/, ui/icons/, effects/
│   └── endings/{bad-ending,true-ending}/
├── audio/
│   ├── bgm/, ambient/, sfx/, voice/
│   └── synthesize.py
├── fonts/{noto-sans-kr.woff,ofl.txt}
├── tests/acceptance.py
└── docs/{00-start-here.md,01-game-design.md,02-codex-prompt.md,
          03-asset-manifest.md,04-audio-design.md,audio-status.md,references/}
```

- 탑뷰 집과 경비실의 클릭 이동, 벽·가구 우회, 물건에 접근한 뒤 상호작용, 수첩 획득 조건과 착석 전환을 구현했습니다.
- 고정된 20개 모니터와 5개 순찰 방, 방문 순서 셔플, CCTV Detail과 Compare, 왕복 복도 연결을 구현했습니다.
- 32개 일반 조사 대사와 5개 핵심 단서를 넣었습니다. 네 번째 조사 실패, 재입장 누적 유지, 4컷 기억 회상, 기록 대기 중 이탈 차단을 적용했습니다.
- 수첩 두 슬롯은 저장·유지·교체와 취소를 지원합니다. 마지막 두 기억이 진엔딩의 개별 대사를 결정합니다.
- 오프닝, 순찰, 회상과 두 엔딩에서 지정 BGM·환경음·효과음을 연결했습니다. [파일별 사운드 상태와 교체 경로](docs/audio-status.md)

## 최종 에셋 교체

현재 게임의 이미지 파일은 교체 가능한 임시 2D 도형 그림입니다. 텍스트와 클릭 좌표는 자바스크립트와 CSS에서 렌더링합니다. 기존 PNG 두 장은 기획 참고로 보존했습니다. 최종 이미지의 파일명·크기·장면은 [에셋 목록](docs/03-asset-manifest.md)에서 확인할 수 있습니다.

| 제작 대상 | 교체 경로 및 동작 |
|---|---|
| 타이틀·집·경비실·복도·순찰 방·병실 | `images/title/title-background.webp`, `images/opening/home-background.webp`, `images/security-room/security-room-{top-view,main}.webp`, `images/corridors/{corridor-main,corridor-left,corridor-right,corridor-front,shared-office}.webp`, `images/patrol-rooms/room-0{1-storage,2-staff-office,3-break-room,4-management,5-records}.webp`, `images/endings/true-ending/hospital-top.webp` |
| CCTV | `images/cctv/background/cam01.webp` 등 배경용 15개 파일. 순찰용 5개와 휴게실의 갱신 상태는 방 배경과 동일한 레이어로 합성합니다. |
| 핵심 물건과 수첩 | `images/objects/opening/patrol-notebook.png`, `images/objects/room-01/{beer-can,water-ring}.png`, `images/objects/room-02/key.png`, `images/objects/room-03/water-bottle-{low,full}.png`, `images/objects/room-04/footprints.png`, `images/objects/room-05/memo-{blank,written}.png` |
| 인물 | `images/characters/protagonist/top-{idle,walk-sheet,pickup-sheet,sit-sheet}.png`, `images/characters/protagonist/hospital-lying-{rest,awake}.png`, `images/characters/doctor/doctor-top.png`. 가족·동료·이웃은 현재 회상 컷에 포함됩니다. |
| 회상 총 20컷 | `images/memories/memory-01`부터 `memory-05`까지 각각 `cut01.webp`~`cut04.webp` |
| 수첩과 UI | `images/notebook/open-pages.webp`, `images/notebook/record-cards/m01-beer.png`, `m02-key.png`, `m03-water.png`, `m04-footprint.png`, `m05-memo.png`, `images/ui/icons/`의 기능별 SVG |
| 글꼴 | 본문은 배포판 Noto Sans CJK KR에서 한글과 게임 기호를 뽑은 로컬 WOFF(OFL). 영문 타이틀은 시스템 Georgia를 사용합니다. 최종 타이틀·손글씨의 글꼴 변경은 `css/style.css`에서 가능합니다. |

기준 그림은 1920×1080입니다. 방 베이스를 교체할 때는 일반 소품 위치, 투명 정답 레이어와 핫스폿을 [게임 데이터](js/game-data.js)의 `rooms`에서 함께 조정하세요. 같은 파일명과 위치를 유지하면 코드 수정 없이 교체할 수 있습니다. 집의 이동 범위·벽·가구는 `opening`, 문과 화살표는 `corridors`, CCTV 화면 사각형은 `monitor`에 있습니다. 임시 보행 시트는 100×100의 4프레임을 한 행에 두고 위·오른쪽·아래·왼쪽 순서로 배열했습니다. 회상 컷과 엔딩 대사는 `memories`와 `endingText`에서 관리합니다.

임시 그림에 맞춰 집의 통로와 각 방 클릭 좌표를 설정했습니다. 휴게실은 출발 전 경비실 10:00, 기준 CCTV와 실제 휴게실 11:30을 사용합니다. 최종 에셋에는 같은 화면과 좌표를 사용하거나 그림에 맞춰 데이터만 조정하면 됩니다. 확대 조사 3곳은 정적인 읽기용 텍스트 UI로 구현했습니다.

## 검수

별도 Python 환경에 Playwright와 Chromium이 있으면 서버를 실행한 상태에서 아래 명령으로 검수할 수 있습니다. 시스템 Chromium을 쓰는 경우 `CHROMIUM_BIN`에 실행 파일을 지정합니다. `GAME_URL`을 지정하면 정적 호스팅 하위 경로도 검수할 수 있습니다.

```sh
CHROMIUM_BIN=/usr/bin/chromium python3 tests/acceptance.py
```

Chromium에서 실제 브라우저 입력으로 다음 경로를 확인했습니다.

| 검수 항목 | 결과 |
|---|---|
| 오프닝·화면 | 수첩 전 출근 차단, 선택 조사, 가구 우회, 걸을 때 설정 일시정지·재개, 자막 복원, 착석, 창 크기 변경과 전체 화면 입력 통과 |
| 순찰 및 기록 | 20개 CCTV, 지정 문만 진입, 5방 왕복, Detail/Compare, 일반 3회 후 정답, 4번째 즉시 실패, 재입장 누적, 확대·닫기, 기록 전 이탈 차단, 저장·취소·유지·교체 통과 |
| 휴게실 | 경비실 10:00, 실제/기준 11:30, 회상 뒤 CCTV가 가득 찬 물통으로 바뀌는 동작 통과 |
| 회상과 엔딩 | 모든 회상 4컷, 약 9초. 진엔딩 약 38초, 배드엔딩 약 10초 후 타이틀 복귀. 실제 플레이에서 남긴 두 기억의 진엔딩 자막을 확인하고, 가능한 10개 조합은 양쪽 슬롯 순서의 데이터 검사로 확인 |
| 오디오 | 세 MP3의 장면별 실제 재생 시작과 회상 구간 종료, 열려 있는 CCTV의 잡음, OGG 32개의 포맷·길이·브라우저 디코딩, 두 볼륨 기본값과 재시작 후 음소거 유지 검증. 오디오 파일 요청을 모두 막고도 첫 방과 수첩 기록·귀환 진행 |
| 로컬 경로 | 외부 네트워크를 차단한 브라우저에서 정적 서버 및 하위 경로 검증 |

기준 화면과 실제 화면을 나란히 검토한 뒤 관리실 발자국에 밑창과 얕은 물기 명암을 더했습니다. 최종 배경을 받으면 해당 배경에 맞춰 발자국의 톤과 위치도 다시 확인할 수 있습니다.

최종 그림 배치가 적용된 뒤에는 새 그림을 기준으로 단서의 가독성, 처음 접하는 플레이어의 난이도 및 10–15분 목표 체감 시간을 확인해야 합니다. 브라우저 오디오 재생 검사와 별도로 장시간 반복 이음새 및 출력 기기별 청취 믹스는 최종 검수 항목입니다.
