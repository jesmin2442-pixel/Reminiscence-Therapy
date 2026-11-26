# 오디오 제작 및 교체

음원 경로는 프로젝트 폴더 기준입니다. 세 MP3는 사용자가 제공한 Suno 원본입니다. 아래 OGG 32개는 이 작업에서 직접 합성한 모노 24 kHz Ogg Vorbis 파일입니다. 필터 노이즈, 사인파, 감쇠 곡선으로 제작했습니다. 전 파일의 포맷과 길이를 검사했고 Chromium에서도 32개 모두 디코딩 및 신호를 확인했습니다. 보행·수첩·현관·착석·CCTV·회상·기록·의료 신호와 엔딩의 실제 재생은 게임 내 트리거로 검수했습니다.

## BGM

| 파일 | 재생 및 종료 |
|---|---|
| `audio/bgm/main-theme.mp3` | 첫 입력 후 타이틀에서 저음량 루프. 집으로 이어지며 더 작아지고, 경비실 도착 시 약 0.9초에 걸쳐 꺼집니다. 배드엔딩에서 처음부터 낮게 재생하고 엔딩 카드에서 페이드아웃합니다. |
| `audio/bgm/memory-theme.mp3` | 각 회상마다 원본 0–9초를 사용합니다. 반복 없이 약 0.9초 페이드인하고 8.1초부터 약 0.9초 페이드아웃합니다. |
| `audio/bgm/ending-theme.mp3` | 진엔딩에서 병실로 전환할 때 낮게 시작하고 엔딩 카드 전환에서 종료합니다. |

초기 BGM 45%, 효과음과 환경음 65%입니다. 설정에서 즉시 바뀌고 볼륨만 브라우저에 남습니다. 로컬 MP3 재생과 회상 종료 시점을 브라우저로 검사했습니다. 장시간 타이틀 반복의 이음새와 스피커·헤드폰에서의 최종 청취 밸런스는 추가 검수 대상입니다. Suno 음원의 공개·상업 배포 권한은 사용자 계정의 해당 이용 조건에서 확인이 필요합니다.

## 환경음

| `audio/ambient/` 아래 파일 | 초 | 재생 위치와 역할 | 제작 상태 |
|---|---:|---|---|
| `home.ogg` | 24 | 집과 배드엔딩의 실내 공기 | 합성 임시 |
| `guard.ogg` | 24 | 타이틀, 경비실 탑뷰, CCTV Main/Detail의 장비 팬 | 합성 임시 |
| `hallway.ogg` | 24 | H01–H05 공통 공기·배관음. 복도 간 동일 루프 유지 | 합성 임시 |
| `room-base.ogg` | 24 | 다섯 순찰 방 공통 환기음 | 합성 임시 |
| `rain.ogg` | 20 | 관리실과 회상 04의 먼 빗소리 | 합성 임시 |
| `family-room.ogg` | 7 | 회상 01의 식탁 소리와 낮고 말이 섞인 듯한 배경. 한 번 재생 | 합성 임시 |
| `hospital.ogg` | 24 | 진엔딩 병실 공기와 장비 바탕음 | 합성 임시 |

`family-room.ogg` 이외 환경음은 반복 재생합니다. 회상 진입·복귀, 실내 전환과 엔딩 카드는 환경음을 페이드합니다. 비교 및 수첩 열람은 현재 공간의 환경음을 유지합니다.

## 효과음

| `audio/sfx/` 아래 파일 | 초 | 트리거 |
|---|---:|---|
| `ui-click.ogg` | 0.075 | 수락된 시작·설정·확인·닫기 등 |
| `object-tap.ogg` | 0.125 | 집의 일반 조사, 순찰 방의 일반 1–3번째 클릭과 최초 정답 클릭 |
| `scene-transition.ogg` | 0.20 | 이동 가능한 문·화살표와 순찰 시작 버튼 |
| `footstep-01.ogg` | 0.23 | 탑뷰 캐릭터가 걷는 동안 번갈아 재생 |
| `footstep-02.ogg` | 0.21 | 같은 조건에서 두 번째 보행음 |
| `cloth-rustle.ogg` | 0.35 | 경비실 착석 |
| `notebook-pickup.ogg` | 0.41 | 집과 배드엔딩의 수첩을 집는 순간 |
| `door-handle.ogg` | 0.26 | 집과 배드엔딩에서 출입문을 열기 직전 |
| `door-open.ogg` | 0.66 | 집과 배드엔딩에서 현관 출발 |
| `chair-sit.ogg` | 0.48 | 경비실 의자에 앉는 순간 |
| `clock-tick.ogg` | 0.065 | 집·경비실·직원실·휴게실에서 약 1초 간격, 회상 03·05의 일부 컷 |
| `fluorescent-hum.ogg` | 12 | 복도와 순찰 방에서 끊김 없이 공유하는 저음 루프 |
| `cctv-select.ogg` | 0.125 | 활성 CCTV Detail 또는 방의 Compare 열기 |
| `cctv-noise.ogg` | 0.23 | Detail·Compare가 열린 동안 15–30초 간격 |
| `metal-cart.ogg` | 0.36 | 1번 방의 카트 일반 조사 |
| `can-lift.ogg` | 0.31 | 회상 01의 마지막 컷 |
| `key-jingle.ogg` | 0.28 | 회상 02의 마지막 컷 |
| `water-drop.ogg` | 0.145 | 휴게실에서 낮은 빈도와 볼륨으로, 회상 03의 두 번째 컷 |
| `phone-static.ogg` | 0.18 | 관리실 전화기 일반 조사 |
| `pencil-write.ogg` | 0.71 | 수첩 저장·교체 확정과 회상 05의 마지막 컷 |
| `paper-turn.ogg` | 0.34 | 수첩 열기·닫기와 기록실 서류함 조사 |
| `memory-transition.ogg` | 0.90 | 회상의 양쪽 흐림 구간에서 동일 파일 재생 |
| `record-fade.ogg` | 0.46 | 기존 기록 유지로 새 기억을 포기하거나 기존 기억을 교체하는 확정 순간 |
| `bad-fade.ogg` | 0.89 | 네 번째 일반 클릭으로 배드엔딩이 확정된 직후 |
| `medical-beep.ogg` | 0.15 | 오프닝·경비실에서 감쇠 및 저역 필터, 진엔딩에서 필터 없이 약 1초 간격 |

전자음과 추상 전환음은 기능형 합성음입니다. 현실적인 질감이 필요하면 특히 `home.ogg`, `guard.ogg`, `hallway.ogg`, `room-base.ogg`, `rain.ogg`, `family-room.ogg`, `hospital.ogg`, `footstep-01.ogg`, `footstep-02.ogg`, `cloth-rustle.ogg`, `door-handle.ogg`, `door-open.ogg`, `chair-sit.ogg`, `notebook-pickup.ogg`, `metal-cart.ogg`, `can-lift.ogg`, `key-jingle.ogg`, `water-drop.ogg`, `pencil-write.ogg`, `paper-turn.ogg`를 같은 경로의 녹음본으로 교체할 수 있습니다. 각 파일의 권장 길이 범위는 [사운드 원명세](04-audio-design.md)에 있습니다.

경로와 개별 음량은 [게임 데이터](../js/game-data.js)에 있습니다. `audio/synthesize.py`는 임시 OGG 제작용으로 NumPy, SciPy와 libvorbis 지원 FFmpeg를 사용합니다. 합성 파일을 다시 만들 때만 실행하며 같은 경로의 OGG를 새로 생성합니다. 음성 대사는 자막으로 구현했습니다.
