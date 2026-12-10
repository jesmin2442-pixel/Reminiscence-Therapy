# Reminiscence Therapy · 회상 치료

출근을 준비하는 경비원이 CCTV와 실제 공간을 비교하며 자신이 남긴 흔적을 마주하는 2D 웹 게임입니다. 다섯 곳의 순찰 순서는 게임을 시작할 때마다 섞입니다. 집에서 순찰 수첩을 챙긴 뒤 경비실로 나가세요.

## 실행

Git 저장소 안의 앱 폴더 `Reminiscence-Therapy/`에서 정적 서버를 실행합니다.

```sh
cd Reminiscence-Therapy
python3 -m http.server 8000
```

브라우저에서 [http://localhost:8000/](http://localhost:8000/)을 엽니다. Windows에서는 `py -m http.server 8000`을 사용할 수 있습니다. VS Code의 Live Server는 앱 폴더를 루트로 열거나 저장소 루트에서 앱 폴더 경로로 접근하면 됩니다. HTML, CSS, ES 모듈, 이미지, 글꼴과 사운드를 모두 프로젝트 내부에서 불러옵니다. GitHub Pages와 같은 정적 호스트에서는 앱이 하위 경로에 있을 때도 같은 상대 경로로 작동합니다.

## 조작

- 집과 경비실 탑뷰에서는 바닥을 클릭해 움직이고, 물건과 의자를 클릭해 다가갑니다.
- CCTV에서 붉은 테두리의 화면을 열어 목적지를 확인합니다. 복도에서는 화살표와 문을 사용하고, 순찰 방에서는 우상단의 CCTV 아이콘으로 기준 화면을 봅니다.
- 우상단 수첩은 챙긴 뒤부터 열 수 있습니다. 설정에서는 음악 및 효과음 음량·음소거, 전체 화면, 진행 중 타이틀 복귀를 이용할 수 있습니다. 진행은 세션 단위이며 음량 설정만 브라우저에 보관됩니다.

## 파일 구조

```text
Reminiscence-Therapy/
├── index.html
├── README.md
├── css/style.css
├── js/
│   ├── script.js, game-state.js, game-data.js
│   ├── assets.js, hotspots.js, sprite-data.js
│   ├── opening.js, navigation.js, cctv.js, patrol.js
│   └── memory.js, notebook.js, ending.js, audio.js, ui.js
├── images/
│   ├── 원본 PNG 123개
│   └── derived/cctv-thumbnails/
├── audio/
│   ├── bgm/ (사용자 제공 MP3 3곡)
│   ├── ambient/ 및 sfx/ (합성 Vorbis 파일)
│   └── generate.py
├── fonts/ (로컬 글꼴과 라이선스)
├── docs/ (제작 명세, 원본 현황, 검수 보고, references/)
└── tests/ (브라우저 게임 진행과 상태 검사, CCTV 파생 생성)
```

## 제작 및 검수

- [통합 실무 제작 명세서](docs/05-implementation-spec.md)에서 기획, 원본 매핑, 논리 좌표, 대사, 상태와 변경 절차를 확인할 수 있습니다.
- [개발 이력](docs/06-development-log.md), [이미지 현황](docs/asset-status.md), [사운드 현황](docs/audio-status.md), [구현 및 플레이 테스트 보고](docs/implementation-report.md)를 함께 확인하세요.
- Chromium으로 다섯 방 완주, 두 엔딩, 수첩 선택, 자막과 실제 클릭 영역, 창 크기·전체 화면, 무음과 에셋 로딩 복구를 검수했습니다. 추가 검수 명령은 구현 보고서에 있습니다.

## 글꼴 출처

| 로컬 파일 | 출처 및 이용조건 |
|---|---|
| `fonts/ibm-plex-mono.ttf` | IBM Plex Mono Regular, SIL Open Font License 1.1. [원본](https://github.com/google/fonts/tree/main/ofl/ibmplexmono) · [라이선스](fonts/ibm-plex-mono-license.txt) |
| `fonts/maru-buri.woff2` | 네이버 마루 부리 Regular, 네이버 글꼴 오픈 라이선스. [배포처](https://hangeul.naver.com/font/maru) · [라이선스](fonts/maru-buri-license.txt) |
| `fonts/pretendard-regular.woff2` | Pretendard Regular, SIL Open Font License 1.1. [배포처](https://github.com/orioncactus/pretendard) · [라이선스](fonts/pretendard-license.txt) |
| `fonts/nanum-pen.ttf` | 나눔손글씨 펜, SIL Open Font License 1.1. [원본](https://github.com/google/fonts/tree/main/ofl/nanumpenscript) · [라이선스](fonts/nanum-pen-license.txt) |
