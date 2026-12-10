# Reminiscence Therapy (회상 치료) — 실제 에셋 매핑 및 검수 명세 v2.0 FINAL

**기준:** 2026-12-11 GitHub `jesmin2442-pixel/Reminiscence-Therapy`, `main` 브랜치의 트리 SHA `d72b7a4e3b870b040c44ca54854d7d154bcc88b8`(recursive tree, truncated=false). 실제 앱 루트는 Git 저장소 안쪽의 `Reminiscence-Therapy/`. 당시 `images/` 폴더는 flat 구조, PNG 123개, 합계 468,765,693바이트(약 469 MB / 447 MiB), BGM 3개. 기존 v1.2의 예시 WebP/하위 폴더 이름은 실제 경로가 아니다. 파일을 옮기거나 변환할 필요 없이 아래 경로를 사용한다.

**확인 범위:** 이전 검토의 실제 파일명/경로/크기/동일 blob SHA 및 일부 PNG 직접 확인 결과를 유지한다. 일부 파일의 해상도·PNG color type 및 그림을 직접 확인한 기록이 있으나 전체 123장의 픽셀 내용, 정확한 좌표·알파 bbox, 시트 분할, 배경 일치/최종 승인 여부는 전수 검증하지 못했다. 아래 `실측/확인`은 앞선 검토의 확인값, `권장/후보/검수 필요`는 이름·기존 기획에 따른 역할이며 최종 합성 전에 최신 로컬 이미지로 재확인한다. 최신 main에 파일이 추가/변경되었다면 차이를 기록하고 실제 현행 트리를 반영한다. 확정 규칙(01의 스토리, 정답, 대사, 방문 순서, 기록·엔딩)은 임의 변경하지 않는다.

**이번 FINAL 추가 지시:** 현재 main에 직접 접근하여 실제 구현한다. `docs/05-implementation-spec.md`에 승인된 장면별 이미지 역할, 좌표, 크기, 레이어·상태·전환, 에셋 데이터 위치와 렌더링 조건을 기록하고, `docs/asset-status.md`에 실제 실측·검수·누락/대체 결과를 구분해 관리한다. `docs/06-development-log.md`에는 변경 사유·파일·테스트·커밋을 기록한다. 코드와 문서는 검수 후 함께 정상 커밋하고 main에 반영한다(직접 반영 제한 시 PR). 기존 원본 보존, 강제 푸시·기록 삭제·공개 범위 변경 금지. 00과 02의 최신 지침을 따른다.

## 0. 렌더링 타입 및 공통 규격

- **BG/COMPOSITE:** 전체 완성 배경/기준/실제/회상/컷신. 자체에 들어 있는 인물 또는 사물을 중복 레이어로 추가하지 않는다.
- **ALIGNED:** 투명 여백을 포함한 16:9 전체 캔버스 오버레이. 배경 좌표에 정렬된 경우 원점 `(0,0)` 및 동일 전체 크기 적용. 투명 픽셀 포함 캔버스를 잘라 위치 이동하지 않는다.
- **SPRITE:** 독립 인물/아이콘. 알파 bbox 및 앵커 확인, 실제 스케일·위치 데이터 사용. 전체 화면으로 확대하지 않는다.
- **SHEET/REFERENCE:** 실제 프레임 분리 또는 디자인 검수용. 모델 시트를 플레이 화면에 그대로 붙이지 않는다.
- **STATE/ALT:** 공통 배경·상태별 합성본 대안. 이미 합성된 이미지와 오브젝트 레이어를 이중 사용하지 않는다.

PNG 원본을 유지한다. 3840×2160 이미지는 1920×1080 논리 좌표로 표시하되 파일 자체는 변환하지 않는다. 다른 해상도도 원본 유지, 비율 변형 금지. `images/...`는 앱 루트 기준이며 HTML `./images/...`, CSS `../images/...`, JS `new URL('images/...', new URL('../', import.meta.url))`(js 폴더 바로 아래 기준). GitHub Pages 하위 경로에서 `/images/...` 금지. 원본 화질·알파·구도 보존, 실제 16:9 무대 및 동일한 핫스폿 좌표계, 장면별 decode/캐싱. 작은 CCTV 모니터용 파생 썸네일만 별도 경로에서 허용하며 확대에서는 원본을 사용한다. 전체 469 MB를 동시에 로드하지 않는다. 02의 코드·기술 기준을 참조한다.

## 1. Start·집·경비실 및 복도 (10개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/start-screen-background.png` | BG. 타이틀 배경, 실제 어두운 여백에 HTML 제목·버튼. CCTV 클릭 불가, 병원 노출 없음. |
| `images/home-background.png` | BG. 집 탑뷰 및 Bad 재사용. 실제 벽·가구·통로·현관 기준 collision, walkable, interaction anchor. |
| `images/security-room-top-view.png` | BG. 오프닝 경비실 도착/의자 접근·착석, 탑뷰 인물 합성. |
| `images/security-room-main.png` | BG. 1인칭 경비실 CCTV Main. 실제 20개 모니터 내부 마스크 및 클릭 폴리곤 검사. |
| `images/hallway-01-main.png` | BG H01 메인 복도, H02/H03/H04 및 경비실 귀환 방향. |
| `images/hallway-02-left.png` | BG H02 좌측 복도, R02 직원실 및 H05 공용 사무실. |
| `images/hallway-03-right.png` | BG H03 우측 복도, R03 직원 휴게실. |
| `images/hallway-04-front.png` | BG H04 정면 복도, R04 관리실. |
| `images/hallway-05-shared-office.png` | BG H05 공용 사무실, R01 물품 보관실/R05 서류 기록실. 순찰 방 아님. |
| `images/hallway-06-security-return.png` | BG H06 경비실 복귀용. 이전 제작에서 3840×2160·16:9로 확정된 파일명. 실제 images/ 바로 아래. 그림의 문·동선을 검사하여 H01→G 귀환 연결에 사용(제안 기본값). |

## 2. 순찰 방 5개 — 베이스, CCTV 기준 A, 실제 화면 B, 갱신 A′ (16개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/room-01-storage.png` | BG/STATE. 물품 보관실 공통/기본 배경 후보. 이미 오브젝트가 들어 있는지 확인, 필요한 파생 합성에만 사용. |
| `images/cctv-room-01.png` | A 기준 화면. 물품 보관실, 카트 상판 맥주캔. Main 썸네일·Detail·Compare 동일 기준 상태. 원본의 CCTV 처리 여부 확인. |
| `images/patrol-room-01-actual.png` | B 실제 탐색 화면. 물품 보관실, 동일 위치의 물기 자국. 실제 자국과 카트 몸체 핫스폿 분리, 실제 단서에 맞춘 핫스폿. |
| `images/room-02-staff-office.png` | BG/STATE. 직원실 공통/기본 배경 후보. 이미 오브젝트가 들어 있는지 확인, 필요한 파생 합성에만 사용. |
| `images/cctv-room-02.png` | A 기준 화면. 직원실, 벽면 열쇠 걸이의 열쇠. Main 썸네일·Detail·Compare 동일 기준 상태. 원본의 CCTV 처리 여부 확인. |
| `images/patrol-room-02-actual.png` | B 실제 탐색 화면. 직원실, 책상 위 열쇠·빈 걸이. 책상 위 열쇠 자체가 정답, 실제 단서에 맞춘 핫스폿. |
| `images/room-03-break-room.png` | BG/STATE. 직원 휴게실 공통/기본 배경 후보. 이미 오브젝트가 들어 있는지 확인, 필요한 파생 합성에만 사용. |
| `images/cctv-room-03.png` | A 기준 화면. 직원 휴게실, 거의 빈 정수기 물통. Main 썸네일·Detail·Compare 동일 기준 상태. 원본의 CCTV 처리 여부 확인. |
| `images/patrol-room-03-actual.png` | B 실제 탐색 화면. 직원 휴게실, 가득 찬 정수기 물통. 물통 자체가 정답, 실제 단서에 맞춘 핫스폿. |
| `images/cctv-room-03-updated.png` | R03 회상 후 A′ 갱신 기준. 실제 방과 동일한 가득 찬 물통. 이전 확인에서 patrol-room-03-actual.png와 동일 blob SHA. Main/Detail/Compare 갱신. |
| `images/room-04-management.png` | BG/STATE. 건물 관리실 공통/기본 배경 후보. 이미 오브젝트가 들어 있는지 확인, 필요한 파생 합성에만 사용. |
| `images/cctv-room-04.png` | A 기준 화면. 건물 관리실, 깨끗한 타일 바닥. Main 썸네일·Detail·Compare 동일 기준 상태. 원본의 CCTV 처리 여부 확인. |
| `images/patrol-room-04-actual.png` | B 실제 탐색 화면. 건물 관리실, 젖은 발자국 묶음. 발자국 묶음 전체 1개 정답, 실제 단서에 맞춘 핫스폿. |
| `images/room-05-records.png` | BG/STATE. 서류 기록실 공통/기본 배경 후보. 이미 오브젝트가 들어 있는지 확인, 필요한 파생 합성에만 사용. |
| `images/cctv-room-05.png` | A 기준 화면. 서류 기록실, 빈 메모지. Main 썸네일·Detail·Compare 동일 기준 상태. 원본의 CCTV 처리 여부 확인. |
| `images/patrol-room-05-actual.png` | B 실제 탐색 화면. 서류 기록실, 손글씨와 동그라미가 있는 메모지. 적힌 메모지가 정답, 실제 단서에 맞춘 핫스폿. |

**고정 대응 및 우선순위:** 완성 A/B 합성본이 실제 정답을 정확히 표현하면 직접 사용. `room-*`는 자동으로 표시할 추가 배경이 아니라 합성 대안이다. 앞선 검토에서 `cctv-room-04.png`와 `room-04-management.png`는 Git blob SHA 동일. 중복 렌더링하지 않으며 원본 삭제 금지. R03만 A′ 갱신. R03 시계는 A/B 동일 11:30, 출발 기준 10:00(01 기준), 그림의 숫자·바늘 확인 후 필요할 때만 최소 시계 레이어. CCTV 전체 모니터와 방의 명암 차이는 CCTV 영역 안에서만 연출. 기획 핵심 정답 외 불필요한 A/B 차이는 보고한다.

| 방 | 고정 일반 조사 대상(01 9장의 ID·대사를 그대로 구현) | 정답·비클릭 구분 |
|---|---|---|
| R01 | 서류 상자, 철제 선반, 손수레, 사다리, 캐비닛, 벽 안내문 | 물기 자국 1개; 카트 몸체와 분리. 형광등·벽 얼룩·타일 틈 제외 |
| R02 | 책상, 의자, 서랍장, 달력, 사물함, 머그컵, 탁상시계 | 책상 위 열쇠; 빈 걸이 무료. 블라인드·형광등 그림자·벽 얼룩 제외 |
| R03 | 테이블, 의자, 전자레인지, 종이컵 디스펜서, 싱크대, 수납장 | 가득 찬 물통; 벽시계·형광등·환풍구 제외 |
| R04 | 책상, 서류철, 전화기, 의자, 수납함, 화이트보드, 스탬프 패드 | 발자국 묶음 1개; 창문·벽시계·천장 그림자 제외 |
| R05 | 기록 파일 상자, 문서 선반, 카트, 서류함, 벽 게시판, 작은 스툴 | 적힌 메모지; 라벨·먼지·형광등 반사 제외 |

각 물체가 실제 그림에 존재하는지 확인하고 32개 일반/5개 핵심 영역을 눈에 보이는 사물에 설정. 없거나 의미가 바뀌면 보고하고 최소 수정 후보를 제시. 존재하지 않는 사물 위치에 가짜 클릭 영역 금지. 동일 구도에서 CCTV와 실제 물체의 위치·크기를 비교하여 합성한다.

## 3. 배경 전용 CCTV 이미지 (13개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/cctv-ambient-01.png` | 배경 전용 CCTV 소스 01. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-02.png` | 배경 전용 CCTV 소스 02. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-03.png` | 배경 전용 CCTV 소스 03. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-04.png` | 배경 전용 CCTV 소스 04. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-05.png` | 배경 전용 CCTV 소스 05. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-06.png` | 배경 전용 CCTV 소스 06. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-07.png` | 배경 전용 CCTV 소스 07. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-08.png` | 배경 전용 CCTV 소스 08. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-09.png` | 배경 전용 CCTV 소스 09. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-10.png` | 배경 전용 CCTV 소스 10. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-11.png` | 배경 전용 CCTV 소스 11. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-12.png` | 배경 전용 CCTV 소스 12. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |
| `images/cctv-ambient-13.png` | 배경 전용 CCTV 소스 13. 실제 장면 확인 후 비순찰 CAM 고정 매핑. 정답/순찰 시작/실패 카운트 없음. |

**20개 모니터 유지.** CAM04=R01, CAM06=R02, CAM13=R03, CAM17=R04, CAM20=R05는 기존 채택 기본값. 배경 CAM01·02·03·05·07·08·09·10·11·12·14·15·16·18·19 총 15개. 현재 독립 배경 이미지 13장뿐이므로 아래는 제안 기본값이지 과거 확정 배치가 아니다.

| 구분 | 초기 매핑 제안 |
|---|---|
| 배경 소스 01~13 | 위 배경 CAM 목록 앞 13개(CAM01~16 중 순찰 CAM 제외, 끝 CAM16)에 순서대로 배치하되 실제 이미지 구도·중복 검사 |
| CAM18, CAM19 | 확인된 비순찰 소스 두 장 재사용 또는 비순찰 부분 크롭. 실제 선택 파일/크롭 좌표 보고. 새 순찰 방·오브젝트 추가 금지 |

`cctv-ambient-14.png`, `cctv-ambient-15.png`가 있다고 가정하지 않는다. 2장 재사용이 부자연스러우면 사용자 추가 제작 필요 목록에 기록. 모니터 안 썸네일에 한해 별도 작은 파생 이미지 허용. Detail/Compare 원본 유지.

## 4. 물리 수첩·상태별 핵심 오브젝트 (12개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/notebook-closed.png` | ALIGNED, 이전 실측 3840×2160 RGBA. 작은 탑뷰 수첩 좌표 포함(직접 확인 기록). 집 배경 등록 확인 후 원점 정렬, 집기 후 숨김. HUD 아님. |
| `images/beer-can.png` | R01 A 맥주캔 레이어 후보. A에 이미 있으면 추가 금지. |
| `images/beer-can-trace.png` | R01 B 원형 물기 자국, 이전 실측 3840×2160 RGBA. 카트 상판 위치·알파 bbox 검사. B에 이미 있으면 추가 금지. |
| `images/key-on-hook.png` | R02 A 벽 걸이의 열쇠. 정렬 좌표 검사. |
| `images/key-on-desk.png` | R02 B 책상 위 열쇠, 이전 실측 3840×2160 RGBA. 열쇠 자체 정답 영역. |
| `images/water-bottle-low.png` | R03 A 거의 빈 물통, 동일 정수기 위치에 합성하는 대안. |
| `images/water-bottle-full.png` | R03 B/A′ 가득 찬 물통, 이전 실측 3840×2160 RGBA. 회상 전 A 노출 금지. |
| `images/wet-footprints.png` | R04 B 발자국, 이전 실측 3840×2160 RGBA. 발자국 전체 1개 정답. |
| `images/memo-blank.png` | R05 A 빈 메모지, 동일 위치·크기의 B 비교 기준. |
| `images/memo-written.png` | R05 B 적힌 메모지, 이전 실측 3840×2160 RGBA. 손글씨 가독성·정답 영역 확인. |
| `images/personal-notebook-on-cabinet.png` | ALIGNED, 이전 실측 3840×2160 RGBA. 화면 우측에 위치한 닫힌 수첩(직접 확인 기록). 캐비닛 위 배치 후보. 대응 방/상태 실제 합성 및 최신 기획 확인 필요. |
| `images/personal-notebook-on-desk.png` | ALIGNED, 이전 실측 3840×2160 RGBA. 화면 하단 쪽 닫힌 수첩(직접 확인 기록). 책상 위 배치 후보. 실제 대응 장면/역할 검수 필요. |

`personal-notebook-on-cabinet.png`, `personal-notebook-on-desk.png`는 실제 존재하고 배치 좌표가 들어 있지만 어느 장면의 전후 상태인지 앞선 자료/01에서 확정하지 못했다. 집의 필수 순찰 수첩과 무조건 동일시하거나 새 정답·실패 오브젝트·출근 조건으로 지정하지 않는다. 실제 방/기준/실제 이미지와 일치할 때 승인된 역할에만 반영하고 보고. 원본 4K 알파 여백을 잘라 배치하지 않는다. 01의 `clock-face.png`는 검토 기준 저장소에 없으므로 필요한 시계를 HTML/SVG 또는 기존 시계로 구현, 없는 경로 참조 금지.

## 5. 주인공 스프라이트·포즈·모델 시트 (26개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/character-model-sheet.png` | SHEET/REFERENCE. 주인공 외형·방향·복장 및 비율 검수, 통째로 움직이는 스프라이트 금지. |
| `images/guard-character-base.png` | REFERENCE/SPRITE 후보. 그림·알파·포즈 검사 후 필요한 파생용, 완성 보행 프레임 우선. |
| `images/guard-idle-front.png` | SPRITE. 정면/화면 아래 정지 프레임. 방향은 실제 파일 확인. 이전 실측 1024×1024 RGBA. |
| `images/guard-idle-back.png` | SPRITE. 후면/화면 위 정지 프레임. 방향은 실제 파일 확인. |
| `images/guard-idle-left.png` | SPRITE. 왼쪽 정지 프레임. 방향은 실제 파일 확인. |
| `images/guard-idle-right.png` | SPRITE. 오른쪽 정지 프레임. 방향은 실제 파일 확인. |
| `images/guard-walk-front-01.png` | SPRITE. 정면/화면 아래 보행 프레임 1/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-front-02.png` | SPRITE. 정면/화면 아래 보행 프레임 2/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-front-03.png` | SPRITE. 정면/화면 아래 보행 프레임 3/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-front-04.png` | SPRITE. 정면/화면 아래 보행 프레임 4/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-back-01.png` | SPRITE. 후면/화면 위 보행 프레임 1/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-back-02.png` | SPRITE. 후면/화면 위 보행 프레임 2/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-back-03.png` | SPRITE. 후면/화면 위 보행 프레임 3/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-back-04.png` | SPRITE. 후면/화면 위 보행 프레임 4/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-left-01.png` | SPRITE. 왼쪽 보행 프레임 1/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-left-02.png` | SPRITE. 왼쪽 보행 프레임 2/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-left-03.png` | SPRITE. 왼쪽 보행 프레임 3/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-left-04.png` | SPRITE. 왼쪽 보행 프레임 4/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-right-01.png` | SPRITE. 오른쪽 보행 프레임 1/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-right-02.png` | SPRITE. 오른쪽 보행 프레임 2/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-right-03.png` | SPRITE. 오른쪽 보행 프레임 3/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/guard-walk-right-04.png` | SPRITE. 오른쪽 보행 프레임 4/4. 프레임 순서 및 공통 발 앵커 정렬. |
| `images/top-pickup-sheet.png` | SHEET, 이전 실측 1672×941 RGBA. 수첩 집기 동작, 실제 프레임 rect 분리 후 사용. 시트 전체 단일 인물로 사용 금지. |
| `images/top-sit-sheet.png` | SHEET, 이전 실측 1672×941 RGBA. 경비실 의자 착석 동작, 프레임 분리/앵커 검사. |
| `images/memory-civilian-poses.png` | SHEET/REFERENCE. 회상 주인공 일상복 외형·자세 참고. 완성 회상 컷에 중복 인물 추가 금지. |
| `images/memory-guard-poses.png` | SHEET/REFERENCE. 회상 근무복 외형·자세 참고. 완성 회상 컷 우선. |

**동작 구현:** 독립 캐릭터 프레임은 전체 PNG와 실제 알파 영역을 구분. 방향별 시각적 신장, 발 위치, 접지점 공통 앵커 유지. 보행 4장 반복, 정지 시 해당 idle, 수첩 접근 완료 후 집기, 의자 접근 완료 후 착석. 시트 프레임 수·간격을 4등분이라고 추정하지 않고 실제 프레임 영역을 검사. 투명 여백은 좌표 데이터로 표시 범위를 맞추고 원본 변경 금지. 집/경비실/Bad에서만 이동 인물 사용. 1인칭에서는 보행 인물 없음.

## 6. 기능 UI PNG (11개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/settings.png` | 설정 톱니, Start/정상 플레이 우상단 또는 Start 버튼. |
| `images/notebook.png` | 수첩 HUD 아이콘, 물리 수첩 획득 후 등장. |
| `images/cctv.png` | Compare 기능 아이콘, 실제 순찰 방에서만. |
| `images/close.png` | X 모달 닫기, CCTV·수첩·확대/설정 공유. |
| `images/check.png` | 완료 방 모니터 체크, 기록 확정 및 귀환 이후. |
| `images/volume.png` | 사운드 설정/음량 상태. |
| `images/mute.png` | 음소거 표시. |
| `images/arrow-up.png` | 정면/위 방향 이동, 가능한 장면만. |
| `images/arrow-down.png` | 뒤/아래 방향 이동, 가능한 장면만. |
| `images/arrow-left.png` | 좌 방향 이동, 가능한 장면만. |
| `images/arrow-right.png` | 우 방향 이동, 가능한 장면만. |

아이콘 알파 bbox/여백 확인하여 동일 시각 크기로 배치. 전체 캔버스형은 핫스폿을 실제 그림에 맞춘다. 우상단 CCTV, 수첩, 설정 순. 버튼 텍스트·자막·붉은 활성 테두리·모달·엔딩 카드는 HTML/CSS로 선명하게 구현, 그림에 굽지 않는다.

## 7. 수첩 UI와 기억 삽화 (6개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/notebook-open.png` | BG/COMPOSITE. 펼친 수첩 팝업 바탕. 실제 양 페이지·중앙 접힘·여백에 좌측 2슬롯/우측 새 기록, 버튼·텍스트 별도 렌더링. |
| `images/m01-beer.png` | m01 잊혀진 대화 / 함께 있었지만 혼자였던 순간. |
| `images/m02-key.png` | m02 낯선 자리 / 분명히 그곳에 두었던 것 같은데. |
| `images/m03-water.png` | m03 사라진 시간 / 내가 보낸 시간이 기억나지 않는다. |
| `images/m04-footprint.png` | m04 나의 발자국 / 낯선 흔적은 내가 남긴 것이었다. |
| `images/m05-memo.png` | m05 잊지 않기 위해 / 내일의 나를 위해 오늘을 기록한다. |

## 8. 기억 회상 이미지 (20개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/memory-01-cut01.png` | m01 cut01 완성 컷. 01 콘티: 명절 식탁·주인공 첫 질문. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-01-cut02.png` | m01 cut02 완성 컷. 01 콘티: 동일 질문 반복, 같은 구도·미세한 변화. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-01-cut03.png` | m01 cut03 완성 컷. 01 콘티: 딸의 피로와 대화에서 소외. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-01-cut04.png` | m01 cut04 완성 컷. 01 콘티: 맥주캔·손·물기 흔적 매치. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-02-cut01.png` | m02 cut01 완성 컷. 01 콘티: 현관 빈 걸이와 열쇠를 찾는 주인공. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-02-cut02.png` | m02 cut02 완성 컷. 01 콘티: 딸이 거실 쪽을 알려 줌. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-02-cut03.png` | m02 cut03 완성 컷. 01 콘티: 신문 옆 열쇠, 주인공 망설임. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-02-cut04.png` | m02 cut04 완성 컷. 01 콘티: 열쇠 건네는 손/위치 메모 매치. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-03-cut01.png` | m03 cut01 완성 컷. 01 콘티: 교체할 물통을 준비하는 주인공. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-03-cut02.png` | m03 cut02 완성 컷. 01 콘티: 이미 가득 찬 정수기 앞에 멈춤. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-03-cut03.png` | m03 cut03 완성 컷. 주인공이 혼자 펼친 수첩을 읽는 모습. 화자와 장면에 맞춰 노트 확인 대사를 연결한다. |
| `images/memory-03-cut04.png` | m03 cut04 완성 컷. 01 콘티: 벽시계·기록지/원 표시. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-04-cut01.png` | m04 cut01 완성 컷. 01 콘티: 비 오는 아파트 복도와 발자국. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-04-cut02.png` | m04 cut02 완성 컷. 01 콘티: 이웃에게 누가 다녀갔는지 질문. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-04-cut03.png` | m04 cut03 완성 컷. 01 콘티: 이웃이 자신의 외출을 알려 줌. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-04-cut04.png` | m04 cut04 완성 컷. 01 콘티: 젖은 신발과 밑창 자국. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-05-cut01.png` | m05 cut01 완성 컷. 01 콘티: 늦은 밤 책상에서 기록. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-05-cut02.png` | m05 cut02 완성 컷. 01 콘티: 연필을 멈추고 기억을 떠올림. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-05-cut03.png` | m05 cut03 완성 컷. 01 콘티: 메모와 작은 동그라미 기록. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |
| `images/memory-05-cut04.png` | m05 cut04 완성 컷. 01 콘티: 손글씨 메모 클로즈업. 실제 이미지 내용·표정·구도 검수 후 시간 및 대사 연결. |

모든 기억은 원본 네 장을 파일명 순으로 표시한다. 진입 1초, 1–4초 CUT 01, 4–7.5초 CUT 02, 7.5–11초 CUT 03, 11–14초 CUT 04, 14–15초 복귀다. 이미지 사전 디코딩 뒤 타임라인을 시작한다. 회상 중 HUD·조작을 잠그고 R03은 회상 뒤 기준을 갱신한다. [최신 컷과 대사 매핑](memory-dialogue-timeline.md)

## 9. True Ending 전용 병실·환자·의사 및 컷신 (9개)

| 실제 프로젝트 루트 기준 경로 | 구현 역할·확인할 사항 |
|---|---|
| `images/hospital-background.png` | BG. 병실 빈 기본 배경 후보. 승인 병실과 실제 배치 확인. True 전용. |
| `images/hospital-patient-eyes-closed.png` | ALIGNED 후보, 이전 실측 3840×2160 RGBA. 병실 동일 좌표 눈감은 환자·침구/의료선 차이 레이어 제작 의도. 실제 배경 합성 검사. |
| `images/hospital-patient-eyes-open.png` | ALIGNED 후보, 이전 실측 3840×2160 RGBA. 눈뜬 환자로 동일 좌표 교체. 배경/침구 이동 금지, 합성 검사. |
| `images/doctor-top.png` | 이전 GitHub 실측 1672×941 RGBA, 수첩 든 독립 탑뷰 의사 확인 기록. 과거 4K 병실 정렬 레이어와 다른 유형. SPRITE 위치·크기 검증 또는 승인 컷 재사용. |
| `images/doctor-notebook-pose.png` | 이전 실측 1672×941 RGBA. 이름과 달리 회색 머리 경비복 남성이 펼친 수첩을 든 모습이라는 확인 기록. 의사 포즈 자동 사용 금지. 주인공 포즈/참고용 여부 검수. |
| `images/hospital-lying-awake.png` | 이전 실측 1672×941 RGBA. 별도 환자 포즈 후보. 눈뜬 정렬 레이어와 중복 사용 금지. |
| `images/ending-true-cut01.png` | True 완성 컷 01 후보. 실제 구도·인물·배경 검사 후 시나리오와 연결. 합성된 인물 중복 금지. |
| `images/ending-true-cut02.png` | True 완성 컷 02 후보. 실제 구도·인물·배경 검사, 자연스러운 눈뜸/대화 연결. |
| `images/ending-true-cut03.png` | 이전 실측 3840×2160 RGB. True 완성 컷 03 후보. 전체 배경/확대 컷 여부와 내용 실제 확인. |

### 병실 합성 주의 — 동명 파일의 실제 버전 차이

이전 승인 병실 세트는 기본 병실 + 눈감음/눈뜸 환자 차이 레이어 + 의사 차이 레이어를 3840×2160 동일 좌표 풀캔버스로 합성하는 제작 기록이 있었다. **그러나 앞선 GitHub 검토에서 `doctor-top.png`는 1672×941 독립 인물 이미지였다.** 동일 이름만 보고 4K 전체 레이어로 합성하지 않는다. 환자 두 PNG는 헤더상 4K RGBA였지만 배경 정합 픽셀까지 검증하지 못했다. 합성 시 침대·의료선·침구 및 최신 파일 버전을 확인. 기존 승인 세트와 다르면 검증된 완성 컷 사용 또는 별도 승인 정렬 레이어가 필요할 수 있다. 부족한 경우에도 원본에 의자/인물을 생성·삭제·변형하지 않는다.

- A. 완성 `ending-true-cut01~03`이 시나리오에 맞으면 우선 사용. 순서와 실제 내용이 다르면 확인 결과 보고 및 적절한 타임라인 적용. 배경·인물과 별도 레이어 중복 금지.
- B. 실시간 병실 눈뜸 합성: 기본 병실→눈감은 환자→같은 위치 눈뜬 환자 교체. 정렬 RGBA는 전체 원점, 독립 의사는 실제 배치 좌표·크기. 의사 포즈 역할을 실제 외형으로 검증. 환자·의사·의자·침상·의료선 겹침 및 이음새 검사.
- C. 의사 대사는 최종 수첩 두 슬롯 ID에 따라 동적으로 표시. 조합별 완성 이미지 10세트 신규 제작 불필요. Bad는 집 배경·수첩·보행 프레임 재사용. 병실은 Start/Bad/정상 순찰 노출 금지. 엔딩 타이틀과 창작물 안내 HTML/CSS.

정확한 컷별 배치와 의사 위치는 실제 이미지 확인 전 임의 확정하지 않는다.

## 10. 사운드와 폰트의 실파일 현황

검토 기준 main에 BGM 세 파일이 존재한다(파일 크기 확인, 청취·디코딩·큐는 구현 시 검수).

| 실제 경로 | 파일 크기 | 재생 역할 |
|---|---:|---|
| `audio/bgm/main-theme.mp3` | 4,010,446 B | Start, 집, Bad, 경비실 진입 시 페이드아웃 |
| `audio/bgm/memory-theme.mp3` | 3,294,243 B | 15초 회상마다 처음부터 한 번 재생하며 14초부터 페이드 |
| `audio/bgm/ending-theme.mp3` | 4,016,025 B | True, 조용한 병실과 자막 중심 |

환경음·효과음·폰트 파일은 검토 트리에 없었다. 최신 main 재검사 후 신규 파일 실제 생성·합성 또는 런타임 음향으로 관리. **04-audio-design.md 상세 명세 유지.** 아래 경로는 이미 존재하는 파일이 아니라 필요 역할이다. OGG는 실제 해당 코덱으로 출력, 다른 포맷이면 확장자·코드·목록 변경. 동일 기능의 합법적 소스 재사용 가능, 더빙 없음.

| 환경음 예정 파일 | 역할 |
|---|---|
| `audio/ambient/home.ogg` | 집/Bad 동일 루프 |
| `audio/ambient/guard.ogg` | 경비실 장비 |
| `audio/ambient/hallway.ogg` | H01~H06 공통 루프 |
| `audio/ambient/room-base.ogg` | 순찰 방 실내 기본 |
| `audio/ambient/rain.ogg` | R04/m04 빗소리 |
| `audio/ambient/family-room.ogg` | m01 생활음 |
| `audio/ambient/hospital.ogg` | True에서만 병실 |

효과음(예정 경로 `audio/sfx/`, 정확한 길이·트리거는 04 표):

| 파일명 | 기능 |
|---|---|
| `ui-click.ogg` | 기능 버튼 수락 |
| `object-tap.ogg` | 일반 1~3/핵심 조사 동일 기본음 |
| `scene-transition.ogg` | 1인칭 화면 이동 |
| `footstep-01.ogg`, `footstep-02.ogg` | 탑뷰 보행 교대 |
| `cloth-rustle.ogg` | Bad에서 탑뷰 이동 시작 시 옷감 스치는 소리 |
| `notebook-pickup.ogg` | 수첩 획득 |
| `door-handle.ogg`, `door-open.ogg` | 현관 접근 완료/문 열기, Bad 재사용 |
| `chair-sit.ogg` | 의자 접근 뒤 CCTV 전환이 시작되는 순간 |
| `clock-tick.ogg` | 낮은 초침 |
| `fluorescent-hum.ogg` | 형광등 루프 |
| `cctv-select.ogg`, `cctv-noise.ogg` | 선택·비교/간헐 CCTV 노이즈 |
| `metal-cart.ogg` | R01 카트 일반 조사 |
| `can-lift.ogg` | m01 캔 소리 |
| `key-jingle.ogg` | m02 열쇠 |
| `water-drop.ogg` | R03/m03 물방울 |
| `phone-static.ogg` | R04 전화기 일반 조사 선택 |
| `pencil-write.ogg`, `paper-turn.ogg` | 회상 05, 수첩 기록·열람 |
| `memory-transition.ogg` | 회상 진입/복귀 |
| `record-fade.ogg` | 유지/교체 확정 시 소실 |
| `bad-fade.ogg` | Bad 확정 후 암전 |
| `medical-beep.ogg` | 처음 희미하게, True 명료하게 같은 모티프 |

`fonts/`: 권한 확인된 IBM Plex Mono, 마루부리, Pretendard(또는 Noto Sans KR), 나눔손글씨 펜. 미확보 시 시스템 대체 글꼴 및 교체 필요 보고. 외부 CDN·무단 폰트 금지.

## 11. 실제 이미지 데이터 및 검수 형식

`js/game-data.js` 또는 `js/assets.js`, `js/hotspots.js`에 다음 정보 등록. 실제 좌표는 로컬 이미지를 열어 측정하고 미측정 수치를 확정값으로 입력하지 않는다.

```js
// 4K 정렬 레이어는 전체 논리 캔버스. 실제 배경과 정합 검증 후 사용.
const layerExample = {
  id: 'r01-trace', path: 'images/beer-can-trace.png',
  type: 'aligned-overlay', sourceWidth: 3840, sourceHeight: 2160,
  rect: [0, 0, 1920, 1080], pointerEvents: 'none'
};
// hotspot은 실제 불투명 단서 영역을 별도 측정 후 입력한다.
// 예: {id, roomId, role: 'core'|'general'|'navigation', polygon, dialogueId}
// sprite는 실제 알파 bbox, 원본 크기, 논리 anchor 및 프레임 rect 기록.
```

- PNG별 경로·크기·포맷·알파 유무/경계·원본/파생·역할/장면·실제 사용 여부. 정합은 배경과 합성 캡처로 확인. 동일 SHA는 문서에 명시하되 원본 삭제 금지.
- `full-background`, `aligned-overlay`, `sprite`, `sheet`, `ui-icon`, `composite-cut`, `reference` 구분. 정렬 레이어와 독립 이미지 CSS 혼용 금지. 모니터 마스크/클릭 영역, R01~05 각 일반/정답, 집 walkable/collision 및 의자, 6개 복도 문/화살표, 수첩 슬롯·버튼 실제 rect/polygon 등록.
- 원본 URL 로딩·정확한 겹침·선명도·색감, 일반/핵심 핫스폿 겹침 없음. 16:9/비16:9·전체 화면·고DPR에서 캡처 및 클릭 테스트. 고해상도 decode·메모리, 다음 장면 사전 로딩, 오류 fallback 확인. 완성 원본을 다운스케일 파일로 대체 금지. 모니터용 파생은 별도 디렉터리 및 출처 기록.
- 실제 PNG 부재 시 임의 경로 로딩 금지, `missing` 또는 `temporary` 기록. 필요한 정답이 안 보이면 인수 테스트 미완료. `docs/asset-status.md`에 실제 경로/크기/타입/사용 위치/교체 경로/검수 결과를 이미지별 작성.
- `docs/05-implementation-spec.md`에는 승인된 장면별 매핑/좌표/렌더링·상태 규칙 및 코드 위치를 기록하고, `docs/06-development-log.md`에는 변경 근거·테스트·관련 커밋을 남긴다. 이 문서의 검토 기준 인벤토리와 이후 실제 현황은 구분하며 최신 자료를 코드와 함께 정상 반영한다.

## 12. 앞선 검토의 차이 및 Codex 필수 확인 항목

| 구분 | 확인 결과 및 처리 |
|---|---|
| 폴더/확장자 | 검토 시 flat PNG 123개. 구버전 하위 폴더·WebP 경로 폐기. 내부 앱 루트 상대 경로. |
| H06 | `images/hallway-06-security-return.png` 존재. 귀환 화면으로 사용, 전환 위치 실제 그림 검수. |
| CCTV 배경 | 13장 확인. 15개 배경 모니터 중 2곳 재사용/크롭은 제안 기본값. 총 20개 유지. |
| 동일 파일 | 이전 확인: `cctv-room-03-updated.png` = `patrol-room-03-actual.png`, `cctv-room-04.png` = `room-04-management.png`(동일 blob SHA). 최신 파일 확인 후 역할 분리, 중복 합성/삭제 금지. |
| 투명 수첩/오브젝트 | 일부 4K RGBA 확인 기록, 전체 좌표 포함. 배경 정합·알파 bbox 실측. 개인 수첩 2종 실제 방/상태 미확정. |
| 인물 | guard-idle-front 1024×1024, 집기/착석 시트 1672×941 RGBA 확인 기록. 실제 프레임 rect/보행 앵커 실측. |
| 병실 | 환자 눈감음/눈뜸 4K RGBA, doctor-top 독립 1672×941; doctor-notebook-pose 외형상 주인공이라는 검토 기록. 승인 4K 의사 레이어와 차이 재검수, 실제 합성 또는 완성 컷 적용. |
| BGM/음향/폰트 | 3곡 존재, 환경음·효과음·폰트는 검토 시 미확인. 04대로 실제 생성/합성/대체·보고. |
| 코드 | 검토 트리에 index.html/css/js 없었음. 최신 main 재검사 후 구현. |
| 전체 픽셀 | 전체 PNG의 내부 색/구도/정답/좌표/병실 컷 및 프레임 정합 미전수검증. 로컬 시각 검사 및 브라우저 테스트 필수. |
| GitHub 및 문서 | 05 통합 실무 명세와 06 개발 이력 생성, 실제 코드/상태 문서와 동기화, 검수 후 main에 정상 반영(제한 시 PR). |

`.DS_Store`, `.gitkeep`는 그래픽이 아니므로 표시 제외. 참조도 두 장은 `docs/references/`에 별도 존재하며 게임 장면으로 렌더링하지 않는다. 이 명세는 실제 파일과 기획 연결 기준이며 원본 그래픽 제작 또는 코드 구현 자체의 완료 보고가 아니다.
