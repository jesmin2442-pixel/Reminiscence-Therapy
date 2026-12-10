# 이미지 자산 실측 및 적용 현황

기준은 `main`의 `d72b7a4`. `images/` 원본 PNG 123개(468,765,693바이트)와 `docs/references/` PNG 2개를 Pillow에서 원본 해상도로 디코딩하고 접촉표로 확인했다. 크기는 원본 픽셀, 알파 경계는 왼쪽·위·오른쪽·아래 좌표이며 오른쪽·아래는 범위에서 제외한다. 4K 전체 장면과 정렬 레이어는 논리 무대 [0, 0, 1920, 1080]에 비율을 유지해 배치한다. 독립 인물·소품·아이콘의 시각적 경계는 `js/sprite-data.js` 또는 `js/game-data.js`의 유효 알파 범위를 적용한다.

- [장면별 배치와 연출 기준](05-implementation-spec.md)
- [씬과 합성 좌표](../js/game-data.js), [오브젝트·문·시계와 이동 메시](../js/hotspots.js), [스프라이트 실측 프레임과 앵커](../js/sprite-data.js)

## 기획과 원본의 차이

| 위치 | 관찰 및 적용 |
|---|---|
| 타이틀 | `start-screen-background.png`는 CCTV 경비실 구상 대신 소파·창문의 실내 원본이다. 남은 좌측 벽에 타이틀과 메뉴를 배치했다. |
| 집 | 물리 수첩 알파 [2092,1462,2236,1572]는 원본 소파 앞 탁자에 맞는다. 6번 참고 이미지에 표시된 오른쪽 벽의 현관문에 출발 판정을 둔다. 약통 대사는 협탁의 작은 통에 연결했다. TV/리모컨과 시계의 실물을 식별하기 어려워 `home_tv`, `home_clock`의 클릭 영역은 비워 두었다. 침실 하단과 집 왼쪽 아래의 지정된 문 두 곳을 편집한 파생 PNG를 오프닝과 Bad에서 사용한다. 원본 현관문은 파생 PNG에서도 픽셀이 동일하다. |
| 경비실 랙 | 원본은 CRT 6×3. 원본을 가까이 잘라낸 `security-room-main-close.png`의 랙 내부 [50.23, 121.40, 1749.77, 690.70]에 5×4 화면을 배치했다. CCTV의 채도와 노이즈 효과는 모니터 안과 확대·비교 화면에 적용한다. CAM18/19는 배경 07/11 재사용. |
| R01 | 실제 B는 참고 이미지 5·6번과 같은 `cctv-room-01.png`를 사용한다. 이 원본에 들어 있는 왼쪽 선반 캔만 핵심이며, 카트 물 자국은 배경 장식이다. 기준 A는 `patrol-room-01-actual.png` 바탕과 카트 위 `beer-can.png` 합성을 사용한다. |
| R02 | 기존 A에 걸린 열쇠, B에는 책상 점검표 아래 반쯤 드러난 고리만 보인다. 원본 금속 부분만 정답으로 지정했다. 기존 달력 대사·확대는 실제 벽 체크리스트에, 서랍장 대사는 우측 서류장 하단 패널에 적용했다. 열쇠를 더 명확히 보여 주려면 사용자의 실제 장면 B 교체가 필요하다. |
| R03 | A/B의 원래 벽시계는 명세의 시각과 다르다. 두 확대와 실제 방 시계 같은 위치에 동일한 11:30 다이얼을 얹고, 출발 전 경비실은 10:00. A′와 실제 PNG는 동일 SHA-256이다. |
| R04 | 원본 A와 공통 배경의 SHA-256이 같다. 실제 B에 그려진 대각선 발자국 한 개를 핵심으로, 나머지 신발 자국 여섯 개를 일반 조사로 지정했다. 둥근 기존 얼룩과 물방울은 배경 장식이다. |
| R05 | 지정 A/B 두 장은 경비실 그림이다. 기록실 기본 배경의 정합 레이어는 명세의 책상이 아닌 벽 게시판에 맞는다. 두 메모 PNG를 각각 원점에 합성한다. 실제 손글씨는 ‘잊어버렸다고 해서 없었던 일은 아니니까.’의 짧은 버전이라 01의 전문은 수첩에서 읽게 했다. |
| 회상 02–05 | R02 제공 컷은 열쇠를 건네는 손 클로즈업이 없이 동일 실내를 사용한다. R03 동료와 기록지 클로즈업은 화면에 없고, R04 비 오는 아파트와 이웃 대신 관리실과 주인공이 나온다. R05 스탠드가 있는 집 책상 대신 경비실의 의자와 수첩이다. 원래 컷 순서와 대사를 적용했으며 화면에 없는 상대의 목소리는 자막으로만 들려준다. |
| 경비실 착석 | 제공된 시트는 정면 구도이며 다른 의자가 함께 그려져 있다. 화면에서는 뒷모습 원본 한 장의 몸통·허벅지·종아리를 공통 관절에 연결해 움직인다. 배경 의자의 가까운 팔걸이·등받이는 배경 PNG에서 마스크해 인물 앞에 합성한다. |
| 수첩 | `notebook-open.png`의 외곽 흰색은 원본 RGB에 포함되어 있다. CSS에서 책 외곽 25점으로 윤곽을 따라 이미지 바깥을 가리고 공간 배경이 비치게 한다. |
| 병실 | 눈감음/눈뜸 두 파일의 알파 경계가 동일하며 병실 침상에 원점 정렬된다. 완성 컷 01/02에는 의사·환자·의자가 함께 있어 그대로 재생한다. 독립 의사와 별도 환자를 겹치지 않는다. 03은 의료기기 인서트다. |

게임의 일반 조사 대상은 기존 31개, 방별로 추가한 사물 20개, 일반 발자국 6개를 합해 57개다. [방별 사물과 발자국](05-implementation-spec.md#순찰-방-추가-조사-대상)

## 파생 CCTV 썸네일

`images/derived/cctv-thumbnails/`의 WebP 19개는 640×360이다. `cctv-ambient-01.webp`부터 `13.webp`는 동명의 배경 PNG, `r01.webp`–`r05.webp`, `r03-updated.webp`는 위에서 설명한 A/A′ 레시피를 [생성 스크립트](../tests/build-thumbnails.py)가 읽어 만들어 낸다. R03의 시각 UI는 작은 CAM과 전체 화면에서 런타임 적용한다. 이 디렉터리의 파일은 작은 CCTV Main에만 사용한다.

## 원본별 인벤토리

| 경로 | 원본 크기 | 모드 | 알파 경계 | 적용 | 장면/역할 |
|---|---:|---|---|---|---|
| `images/arrow-down.png` | 3840×2160 | RGBA | 1336,526,2504,1664 | reference | 이전 아래 화살표 원본 |
| `images/arrow-left.png` | 3840×2160 | RGBA | 1336,496,2474,1664 | reference | 이전 왼쪽 화살표 원본 |
| `images/arrow-right.png` | 3840×2160 | RGBA | 1366,496,2504,1664 | reference | 이전 오른쪽 화살표 원본 |
| `images/arrow-up.png` | 3840×2160 | RGBA | 1336,496,2504,1634 | reference | 이전 위 화살표 원본 |
| `images/beer-can-trace.png` | 3840×2160 | RGBA | 144,1287,299,1353 | alternative | 선반 쪽 좌표. 실제 화면에는 별도 카트 상판 물기 원이 그려져 있음 |
| `images/beer-can.png` | 1672×941 | RGBA | 0,0,1584,907 | used | R01 CCTV 카트 상판 [1742, 770, 110, 215] 독립 PNG 표시 |
| `images/cctv-ambient-01.png` | 3840×2160 | RGB | — | used | CAM01의 피드 파생 원본 |
| `images/cctv-ambient-02.png` | 3840×2160 | RGB | — | used | CAM02의 피드 파생 원본 |
| `images/cctv-ambient-03.png` | 3840×2160 | RGB | — | used | CAM03의 피드 파생 원본 |
| `images/cctv-ambient-04.png` | 3840×2160 | RGB | — | used | CAM05의 피드 파생 원본 |
| `images/cctv-ambient-05.png` | 3840×2160 | RGB | — | used | CAM07의 피드 파생 원본 |
| `images/cctv-ambient-06.png` | 3840×2160 | RGB | — | used | CAM08의 피드 파생 원본 |
| `images/cctv-ambient-07.png` | 3840×2160 | RGB | — | used | CAM09의 피드 파생 원본, CAM18 재사용 |
| `images/cctv-ambient-08.png` | 3840×2160 | RGB | — | used | CAM10의 피드 파생 원본 |
| `images/cctv-ambient-09.png` | 3840×2160 | RGB | — | used | CAM11의 피드 파생 원본 |
| `images/cctv-ambient-10.png` | 3840×2160 | RGB | — | used | CAM12의 피드 파생 원본 |
| `images/cctv-ambient-11.png` | 3840×2160 | RGB | — | used | CAM14의 피드 파생 원본, CAM19 재사용 |
| `images/cctv-ambient-12.png` | 3840×2160 | RGB | — | used | CAM15의 피드 파생 원본 |
| `images/cctv-ambient-13.png` | 3840×2160 | RGB | — | used | CAM16의 피드 파생 원본 |
| `images/cctv-room-01.png` | 3840×2160 | RGB | — | used | 선반 맥주캔이 있는 실제 R01 B |
| `images/cctv-room-02.png` | 3840×2160 | RGB | — | used | R02 A 전체 |
| `images/cctv-room-03-updated.png` | 3840×2160 | RGB | — | used | R03 A′ 전체, 벽시계 11:30 UI |
| `images/cctv-room-03.png` | 3840×2160 | RGB | — | used | R03 A 전체, 벽시계 11:30 UI |
| `images/cctv-room-04.png` | 3840×2160 | RGB | — | used | R04 A 전체 |
| `images/cctv-room-05.png` | 3840×2160 | RGB | — | alternative | 그림이 경비실 구도여서 R05 A는 기록실·빈 메모 조합 |
| `images/cctv.png` | 3840×2160 | RGBA | 1276,539,2564,1617 | used | 방 우상단 Compare 아이콘 |
| `images/character-model-sheet.png` | 1672×941 | RGBA | 21,0,1654,941 | reference | 주인공 5방향 외형 참고 |
| `images/check.png` | 3840×2160 | RGBA | 1372,636,2468,1510 | used | 귀환 후 CCTV 완료 표시 |
| `images/close.png` | 3840×2160 | RGBA | 1498,658,2342,1502 | used | 모달 닫기 버튼 |
| `images/doctor-notebook-pose.png` | 1672×941 | RGBA | 89,7,1560,929 | reference | 이름과 달리 수첩을 든 경비복 주인공 참고 |
| `images/doctor-top.png` | 1672×941 | RGBA | 0,32,1650,910 | alternative | 독립 1672×941 의사 포즈. 대화는 의사가 합성된 컷 사용 |
| `images/ending-true-cut01.png` | 3840×2160 | RGB | — | used | 병실 대화 완성 컷 |
| `images/ending-true-cut02.png` | 3840×2160 | RGB | — | used | 마지막 대사와 수첩을 바라보는 완성 컷 |
| `images/ending-true-cut03.png` | 3840×2160 | RGB | — | used | 눈뜸 직후 의료기기 인서트 |
| `images/guard-character-base.png` | 2160×3240 | RGB | — | reference | 주인공 정면 외형 참고 |
| `images/guard-idle-back.png` | 1024×1024 | RGBA | 317,127,705,896 | used | 집·경비실 탑뷰·Bad의 back 정지 포즈 |
| `images/guard-idle-front.png` | 1024×1024 | RGBA | 320,140,711,896 | used | 집·경비실 탑뷰·Bad의 front 정지 포즈 |
| `images/guard-idle-left.png` | 1024×1024 | RGBA | 397,118,651,896 | used | 집·경비실 탑뷰·Bad의 left 정지 포즈 |
| `images/guard-idle-right.png` | 1024×1024 | RGBA | 379,115,627,896 | used | 집·경비실 탑뷰·Bad의 right 정지 포즈 |
| `images/guard-walk-back-01.png` | 1024×1024 | RGBA | 301,118,716,896 | used | 집·경비실 탑뷰·Bad의 back 보행 01 프레임 |
| `images/guard-walk-back-02.png` | 1024×1024 | RGBA | 307,130,707,896 | used | 집·경비실 탑뷰·Bad의 back 보행 02 프레임 |
| `images/guard-walk-back-03.png` | 1024×1024 | RGBA | 298,118,716,896 | used | 집·경비실 탑뷰·Bad의 back 보행 03 프레임 |
| `images/guard-walk-back-04.png` | 1024×1024 | RGBA | 310,127,713,896 | used | 집·경비실 탑뷰·Bad의 back 보행 04 프레임 |
| `images/guard-walk-front-01.png` | 1024×1024 | RGBA | 307,124,710,896 | used | 집·경비실 탑뷰·Bad의 front 보행 01 프레임 |
| `images/guard-walk-front-02.png` | 1024×1024 | RGBA | 314,149,714,896 | used | 집·경비실 탑뷰·Bad의 front 보행 02 프레임 |
| `images/guard-walk-front-03.png` | 1024×1024 | RGBA | 310,127,701,896 | used | 집·경비실 탑뷰·Bad의 front 보행 03 프레임 |
| `images/guard-walk-front-04.png` | 1024×1024 | RGBA | 314,152,720,896 | used | 집·경비실 탑뷰·Bad의 front 보행 04 프레임 |
| `images/guard-walk-left-01.png` | 1024×1024 | RGBA | 376,136,729,896 | used | 집·경비실 탑뷰·Bad의 left 보행 01 프레임 |
| `images/guard-walk-left-02.png` | 1024×1024 | RGBA | 388,133,679,896 | used | 집·경비실 탑뷰·Bad의 left 보행 02 프레임 |
| `images/guard-walk-left-03.png` | 1024×1024 | RGBA | 366,143,754,896 | used | 집·경비실 탑뷰·Bad의 left 보행 03 프레임 |
| `images/guard-walk-left-04.png` | 1024×1024 | RGBA | 388,130,679,896 | used | 집·경비실 탑뷰·Bad의 left 보행 04 프레임 |
| `images/guard-walk-right-01.png` | 1024×1024 | RGBA | 317,133,667,896 | used | 집·경비실 탑뷰·Bad의 right 보행 01 프레임 |
| `images/guard-walk-right-02.png` | 1024×1024 | RGBA | 351,133,624,896 | used | 집·경비실 탑뷰·Bad의 right 보행 02 프레임 |
| `images/guard-walk-right-03.png` | 1024×1024 | RGBA | 276,140,682,896 | used | 집·경비실 탑뷰·Bad의 right 보행 03 프레임 |
| `images/guard-walk-right-04.png` | 1024×1024 | RGBA | 366,130,626,896 | used | 집·경비실 탑뷰·Bad의 right 보행 04 프레임 |
| `images/hallway-01-main.png` | 3840×2160 | RGB | — | used | H01 전체 |
| `images/hallway-02-left.png` | 3840×2160 | RGB | — | used | H02 전체 |
| `images/hallway-03-right.png` | 3840×2160 | RGB | — | used | H03 전체 |
| `images/hallway-04-front.png` | 3840×2160 | RGB | — | used | H04 전체 |
| `images/hallway-05-shared-office.png` | 3840×2160 | RGB | — | used | H05 전체 |
| `images/hallway-06-security-return.png` | 3840×2160 | RGB | — | used | H06 전체 |
| `images/home-background.png` | 3840×2160 | RGB | — | original | 기존 집 배경 원본 보존 |
| `images/home-background-open-doors.png` | 3840×2160 | RGB | — | derived | 오프닝 집과 Bad 전체. 내부 문 두 곳만 개방 |
| `images/hospital-background.png` | 3840×2160 | RGB | — | used | True 첫 병실 전체 |
| `images/hospital-lying-awake.png` | 1672×941 | RGBA | 0,0,1660,941 | alternative | 독립 환자 포즈. 원점 정렬 환자 PNG 두 장을 사용 |
| `images/hospital-patient-eyes-closed.png` | 3840×2160 | RGBA | 497,412,1730,1688 | used | True 눈감음 원점 정렬 |
| `images/hospital-patient-eyes-open.png` | 3840×2160 | RGBA | 497,412,1730,1688 | used | True 눈뜸 원점 정렬 |
| `images/key-on-desk.png` | 3840×2160 | RGBA | 1302,1425,1416,1596 | alternative | R02 B에 이미 그려진 문서 옆 열쇠 노출 부분 |
| `images/key-on-hook.png` | 3840×2160 | RGBA | 946,486,1011,646 | alternative | R02 A에 벽걸이 열쇠가 이미 그려져 있음 |
| `images/m01-beer.png` | 3840×2160 | RGBA | 1512,285,2327,1875 | used | m01 수첩 기록 삽화 |
| `images/m02-key.png` | 3840×2160 | RGBA | 980,650,2860,1509 | used | m02 수첩 기록 삽화 |
| `images/m03-water.png` | 3840×2160 | RGBA | 1307,290,2533,1870 | used | m03 수첩 기록 삽화 |
| `images/m04-footprint.png` | 3840×2160 | RGBA | 1000,377,2840,1783 | used | m04 수첩 기록 삽화 |
| `images/m05-memo.png` | 3840×2160 | RGBA | 1455,859,2385,1300 | used | m05 수첩 기록 삽화 |
| `images/memo-blank.png` | 3840×2160 | RGBA | 2272,630,2521,910 | used | R05 A의 원점 정렬 레이어 |
| `images/memo-written.png` | 3840×2160 | RGBA | 2272,630,2521,910 | used | R05 B의 원점 정렬 레이어 |
| `images/memory-01-cut01.png` | 1672×941 | RGB | — | used | m01 회상 01번 원본 컷 |
| `images/memory-01-cut02.png` | 1672×941 | RGB | — | used | m01 회상 02번 원본 컷 |
| `images/memory-01-cut03.png` | 1672×941 | RGB | — | used | m01 회상 03번 원본 컷 |
| `images/memory-01-cut04.png` | 1672×941 | RGB | — | used | m01 회상 04번 원본 컷 |
| `images/memory-02-cut01.png` | 1672×941 | RGB | — | used | m02 회상 01번 원본 컷 |
| `images/memory-02-cut02.png` | 1672×941 | RGB | — | used | m02 회상 02번 원본 컷 |
| `images/memory-02-cut03.png` | 1672×941 | RGB | — | used | m02 회상 03번 원본 컷 |
| `images/memory-02-cut04.png` | 1672×941 | RGB | — | used | m02 회상 04번 원본 컷 |
| `images/memory-03-cut01.png` | 3840×2160 | RGB | — | used | m03 회상 01번 원본 컷 |
| `images/memory-03-cut02.png` | 3840×2160 | RGB | — | used | m03 회상 02번 원본 컷 |
| `images/memory-03-cut03.png` | 3840×2160 | RGB | — | used | m03 회상 03번 원본 컷 |
| `images/memory-03-cut04.png` | 3840×2160 | RGB | — | used | m03 회상 04번 원본 컷 |
| `images/memory-04-cut01.png` | 3840×2160 | RGB | — | used | m04 회상 01번 원본 컷 |
| `images/memory-04-cut02.png` | 3840×2160 | RGB | — | used | m04 회상 02번 원본 컷 |
| `images/memory-04-cut03.png` | 3840×2160 | RGB | — | used | m04 회상 03번 원본 컷 |
| `images/memory-04-cut04.png` | 3840×2160 | RGB | — | used | m04 회상 04번 원본 컷 |
| `images/memory-05-cut01.png` | 3840×2160 | RGB | — | used | m05 회상 01번 원본 컷 |
| `images/memory-05-cut02.png` | 3840×2160 | RGB | — | used | m05 회상 02번 원본 컷 |
| `images/memory-05-cut03.png` | 3840×2160 | RGB | — | used | m05 회상 03번 원본 컷 |
| `images/memory-05-cut04.png` | 3840×2160 | RGB | — | used | m05 회상 04번 원본 컷 |
| `images/memory-civilian-poses.png` | 1672×941 | RGBA | 0,17,1658,941 | reference | 회상 일상 포즈 참고 |
| `images/memory-guard-poses.png` | 1672×941 | RGBA | 0,9,1650,941 | reference | 회상 근무 포즈 참고 |
| `images/mute.png` | 3840×2160 | RGBA | 1336,615,2538,1545 | used | 설정의 채널 음소거 표시 |
| `images/notebook-closed.png` | 3840×2160 | RGBA | 2092,1462,2236,1572 | used | 집과 Bad 탁자에 원점 정렬, 집을 때 제거 |
| `images/notebook-open.png` | 3840×2160 | RGB | — | used | 수첩 모달 [260, 146.25, 1400, 787.5]. CSS 책 윤곽으로 흰 여백 가림 |
| `images/notebook.png` | 3840×2160 | RGBA | 1501,452,2385,1706 | used | 물리 수첩 획득 뒤 HUD 아이콘 |
| `images/patrol-room-01-actual.png` | 3840×2160 | RGB | — | used | 카트 위 분리 캔을 더하는 R01 A의 바탕 |
| `images/patrol-room-02-actual.png` | 3840×2160 | RGB | — | used | R02 B 전체 |
| `images/patrol-room-03-actual.png` | 3840×2160 | RGB | — | used | R03 B 전체 |
| `images/patrol-room-04-actual.png` | 3840×2160 | RGB | — | used | R04 B 전체 |
| `images/patrol-room-05-actual.png` | 3840×2160 | RGB | — | alternative | 그림이 경비실 구도여서 R05 B는 기록실·적힌 메모 조합 |
| `images/personal-notebook-on-cabinet.png` | 3840×2160 | RGBA | 3185,1313,3576,1506 | needs-review | 캐비닛 위 개인 수첩의 장면·상태는 미확정 |
| `images/personal-notebook-on-desk.png` | 3840×2160 | RGBA | 2523,1784,2833,1902 | needs-review | 책상 위 개인 수첩의 장면·상태는 미확정 |
| `images/room-01-storage.png` | 3840×2160 | RGB | — | alternative | R01 공통 배경 후보 |
| `images/room-02-staff-office.png` | 3840×2160 | RGB | — | alternative | R02 공통 배경 후보 |
| `images/room-03-break-room.png` | 3840×2160 | RGB | — | alternative | R03 공통 배경 후보 |
| `images/room-04-management.png` | 3840×2160 | RGB | — | alternative | R04 공통 배경 후보, cctv-room-04.png와 동일 |
| `images/room-05-records.png` | 3840×2160 | RGB | — | used | R05 A와 B 전체의 바탕 |
| `images/security-room-main.png` | 3840×2160 | RGB | — | source | CCTV Main 클로즈업을 만드는 고해상도 원본 |
| `images/security-room-main-close.png` | 2752×1548 | RGB | — | derived | CCTV Main 16:9 정면. 원본 픽셀 [528, 132, 3280, 1680) |
| `images/security-room-top-view.png` | 3840×2160 | RGB | — | used | 착석 전 경비실 배경과 착석 중 의자 앞쪽 레이어 |
| `images/settings.png` | 3840×2160 | RGBA | 1258,418,2582,1742 | used | 우상단 설정 아이콘 |
| `images/start-screen-background.png` | 3840×2160 | RGB | — | used | 시작 화면 전체 |
| `images/top-pickup-sheet.png` | 1672×941 | RGBA | 0,17,1662,941 | used | 집/Bad의 네 집기 포즈, 시트 부분 표시 |
| `images/top-sit-sheet.png` | 1672×941 | RGBA | 0,19,1656,941 | reference | 다른 의자로 정면에서 앉는 동작 참고. 초기 구현은 네 번째 포즈의 다리만 합성했다 |
| `images/volume.png` | 3840×2160 | RGBA | 1336,602,2553,1558 | used | 설정의 채널 음량 표시 |
| `images/water-bottle-full.png` | 3840×2160 | RGBA | 1022,591,1336,995 | alternative | R03 B/A′ 완성본에 이미 포함된 상태 |
| `images/water-bottle-low.png` | 3840×2160 | RGBA | 1022,591,1336,995 | alternative | R03 A 완성본에 이미 포함된 상태 |
| `images/wet-footprints.png` | 3840×2160 | RGBA | 595,1256,2179,2160 | alternative | R04 B 완성본에 이미 포함된 발자국. 대안 레이어의 자국 배치는 완성본과 조금 다름 |
| `docs/references/building-route-reference.png` | 1502×1672 | RGBA | 0,0,1502,1672 | reference | 건물 동선 참고, H06은 v2.0 실제 원본에 따른 귀환 배경 |
| `docs/references/home-layout-reference.png` | 1388×1180 | RGBA | 0,0,1388,1180 | reference | 집 구상 참고, 원본 배경을 이동 좌표의 기준으로 사용 |


## 1차 수정의 집 배경

`images/home-background-open-doors.png`는 `images/home-background.png`의 내부 문 두 곳을 원래 타일과 벽 끝에 맞춰 국소 편집한 3840×2160 RGB PNG다. 원본에서 달라진 98,460픽셀의 경계는 원본 좌표 [1022,1059]–[1562,1205]와 [495,1679]–[898,1777]이다. 이미지 전체에서 8,195,940픽셀이 원본과 동일하며 위 경계 밖은 모두 원본과 일치한다. 두 문을 제거한 뒤 바닥 이동 영역을 연결했으며 오른쪽 벽 현관문 자체에는 이미지 변경이 없다.

## 2차 수정의 경비실과 이동 아이콘

- `images/security-room-main-close.png`는 기존 Main의 모니터 랙·시계·책상 일부를 포함한다. 왼쪽 아래 의자는 잘라낸 범위 밖에 있다. 파생 PNG는 원본과 픽셀 단위로 일치한다.
- 전용 착석 시트를 추가 제작할 때는 경비실 탑뷰 각도의 오른쪽 위를 향하는 뒷모습, 투명 RGBA, 인물 전신, 의자·그림자가 없는 4개 이상의 프레임이 필요하다. 정지·무릎 굽힘·좌석 접촉·착석 정지에서 발 또는 골반 앵커를 제공한다. 예를 들어 프레임당 1024×1024 캔버스에서 기존 332px 논리 인물 높이와 [445, 603] 골반 좌표에 맞출 수 있다.
- 2차 수정 당시에는 RGBA 방향 화살표 원본을 45% 크기로 표시했다. 현재는 네 PNG를 원본으로 보관하고 검은 도형과 흰색 윤곽선을 CSS로 그린다. [현재 이동 화살표 규격](05-implementation-spec.md)
