# BGM·환경음·효과음 적용 현황

BGM 3곡은 사용자가 제공한 Suno MP3다. 아래 길이는 ffprobe의 원본 전체 길이다. 제공 음원의 생성 당시 플랜과 배포 권한은 저장소 자료에서 확인할 수 없다. 환경음 7개와 효과음 25개는 [재현 스크립트](../audio/generate.py)가 만든 32 kHz 모노 Ogg Vorbis 원본 합성 파일이다. 소음의 밴드 필터링, 짧은 감쇠, 조용한 배음과 진폭 변조를 적용했다. 다이내믹 음량과 루프는 [사운드 코드](../js/audio.js), 역할별 상대 게인은 [게임 데이터](../js/game-data.js)에 있다. 합성된 발소리·옷감·문·착석·가족 생활음은 실제 현장 녹음으로 교체할 수 있는 임시 생활음이다. 같은 경로에 실제 Vorbis 파일을 두면 된다. 더빙은 사용하지 않는다.

| 파일 | 포맷 | 길이(초) | 출처·상태 | 재생 조건 |
|---|---|---:|---|---|
| `audio/ambient/family-room.ogg` | vorbis | 6.000 | 자체 합성 · 임시 생활음 | m01 생활음 6초 1회. 합성된 소리와 식기 모티프 |
| `audio/ambient/guard.ogg` | vorbis | 24.000 | 자체 합성 | 시작·경비실 및 True 전환 장비 저음 24초 루프 |
| `audio/ambient/hallway.ogg` | vorbis | 24.000 | 자체 합성 | H01–H06 공통 24초 루프. 각 복도에서 다시 시작하지 않음 |
| `audio/ambient/home.ogg` | vorbis | 24.000 | 자체 합성 | 집과 Bad 동일 24초 루프 |
| `audio/ambient/hospital.ogg` | vorbis | 24.000 | 자체 합성 | True의 병실 공기와 기기 저음 24초 루프 |
| `audio/ambient/rain.ogg` | vorbis | 24.000 | 자체 합성 | R04와 m04 빗소리 24초 루프 |
| `audio/ambient/room-base.ogg` | vorbis | 24.000 | 자체 합성 | 순찰 방 기저 환기음 24초 루프 |
| `audio/bgm/ending-theme.mp3` | mp3 | 168.072 | 사용자 제공 | True 병실부터 엔딩 카드까지 낮은 음량, 1.1초 상승 |
| `audio/bgm/main-theme.mp3` | mp3 | 184.392 | 사용자 제공 | 시작과 집 루프, Bad 처음부터 저음량. 경비실 도착 때 1.1초 감쇠 |
| `audio/bgm/memory-theme.mp3` | mp3 | 143.640 | 사용자 제공 | 15초 회상의 시작부터 한 번 재생. 270ms 상승, 14초부터 870ms 감쇠 |
| `audio/sfx/bad-fade.ogg` | vorbis | 0.865 | 자체 합성 | 네 번째 조사 후 입력 잠금 및 암전 |
| `audio/sfx/can-lift.ogg` | vorbis | 0.301 | 자체 합성 | m01 마지막 컷 |
| `audio/sfx/cctv-noise.ogg` | vorbis | 0.202 | 자체 합성 | 경비실 모니터 또는 CCTV 확대에서 15~30초 간격 |
| `audio/sfx/cctv-select.ogg` | vorbis | 0.130 | 자체 합성 | Detail·Compare 열기 |
| `audio/sfx/chair-sit.ogg` | vorbis | 0.430 | 자체 합성 · 임시 생활음 | 의자에 도착한 뒤 400ms 암전과 함께 한 번 |
| `audio/sfx/clock-tick.ogg` | vorbis | 0.072 | 자체 합성 | 집·경비실·R02·R03의 약한 초침, m03·m05 일부 컷 |
| `audio/sfx/cloth-rustle.ogg` | vorbis | 0.340 | 자체 합성 · 임시 생활음 | Bad에서 출발 전 옷 스침 |
| `audio/sfx/door-handle.ogg` | vorbis | 0.250 | 자체 합성 · 임시 생활음 | 현관문 접근 성공 또는 Bad 반복 |
| `audio/sfx/door-open.ogg` | vorbis | 0.610 | 자체 합성 · 임시 생활음 | 현관 래치 뒤, 출근과 Bad 반복에서 동일 소리 |
| `audio/sfx/fluorescent-hum.ogg` | vorbis | 10.000 | 자체 합성 | 복도·순찰 방 공통 반복 |
| `audio/sfx/footstep-01.ogg` | vorbis | 0.228 | 자체 합성 · 임시 생활음 | 탑뷰와 Bad 보행 발걸음 A |
| `audio/sfx/footstep-02.ogg` | vorbis | 0.238 | 자체 합성 · 임시 생활음 | 탑뷰와 Bad 보행 발걸음 B |
| `audio/sfx/key-jingle.ogg` | vorbis | 0.284 | 자체 합성 | m02 마지막 컷 |
| `audio/sfx/medical-beep.ogg` | vorbis | 0.150 | 자체 합성 | 시작·집·경비실 저역과 낮은 Gain, True 같은 원음 명료하게 반복 |
| `audio/sfx/memory-transition.ogg` | vorbis | 0.840 | 자체 합성 | 회상 진입과 복귀 페이드 |
| `audio/sfx/metal-cart.ogg` | vorbis | 0.375 | 자체 합성 | R01 손수레 일반 조사 |
| `audio/sfx/notebook-pickup.ogg` | vorbis | 0.362 | 자체 합성 | 집기 3번째 포즈에 실제 수첩이 없어지는 순간 |
| `audio/sfx/object-tap.ogg` | vorbis | 0.135 | 자체 합성 | 일반 1~3번째 및 핵심 최초 조사 공통 |
| `audio/sfx/paper-turn.ogg` | vorbis | 0.310 | 자체 합성 | 수첩 열기·닫기와 R05 서류함 |
| `audio/sfx/pencil-write.ogg` | vorbis | 0.685 | 자체 합성 | m05 마지막 컷과 수첩 저장·교체 |
| `audio/sfx/phone-static.ogg` | vorbis | 0.177 | 자체 합성 | R04 전화기 일반 조사 |
| `audio/sfx/record-fade.ogg` | vorbis | 0.492 | 자체 합성 | 유지·교체 확정으로 기억 소실 |
| `audio/sfx/scene-transition.ogg` | vorbis | 0.205 | 자체 합성 | 복도·방·경비실 전환 |
| `audio/sfx/ui-click.ogg` | vorbis | 0.075 | 자체 합성 | 게임 시작·설정·확인·기능 버튼 수락 |
| `audio/sfx/water-drop.ogg` | vorbis | 0.165 | 자체 합성 | R03 저빈도 환경 효과와 m03 두 번째 컷 |

## 재생과 교체 검수

세 채널은 첫 사용자 입력 후 Web Audio로 연결한다. BGM 초기값은 45%, 환경·효과음 공용 초기값은 65%. 각각 슬라이더 0 또는 음소거 시 신호를 0으로 줄인다. 같은 복도 루프는 재사용하고, 나가는 공간의 루프는 0.5초 안에 감쇠한다. 모달·회상·엔딩 중에는 이전 환경을 감쇠하거나 정리한다. 재시작은 이전 곡·효과 요청을 끝내고 음량만 보관한다. 파일이 누락되거나 브라우저가 자동 재생을 차단해도 판정과 이동은 계속된다. 브라우저·디코딩 검수 결과는 [구현 보고](implementation-report.md)에 기록한다.
