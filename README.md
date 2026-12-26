# JS Choi 포트폴리오 — 나를 소개하는 웹페이지 처음부터 만들기

순수 HTML / CSS / JavaScript(ES6+)만으로 만든 반응형 개인 포트폴리오입니다.
React·Vue·jQuery·Bootstrap·Tailwind 같은 외부 라이브러리 없이, 시맨틱 마크업 · CSS 변수 · Flexbox/Grid ·
바닐라 JS DOM 조작 · GitHub REST API 연동을 구현했습니다. (Codyssey B1-1 미션)

- **배포 URL**: https://newids.github.io/codyssey-b1-1/
- **저장소**: https://github.com/newids/codyssey-b1-1
- **디자인 캔버스(Claude Design)**: https://claude.ai/code/artifact/a96c9e55-c9b6-49f7-af60-e68cd0eea9ee
- **시연 재생기**: https://newids.github.io/codyssey-b1-1/demo/player/
- **모션 그래픽**: https://newids.github.io/codyssey-b1-1/demo/video/
- **평가 답변 영상**: https://newids.github.io/codyssey-b1-1/demo/evaluation/
- **문서**: [미션 수행 가이드](docs/GUIDE.md) · [평가 설명서](docs/EVALUATION.md) · [과제 목표 6개 상세 답변](docs/OBJECTIVES.md) · [초보 개발자용 5분 답변](docs/OBJECTIVES-BEGINNER.md)

## 문서

| 문서 | 내용 | 대상 |
| --- | --- | --- |
| [미션 수행 가이드](docs/GUIDE.md) | 미션 요구사항과 수행 절차 | 학습자 |
| [평가 설명서](docs/EVALUATION.md) | 요구사항 ↔ 구현 매핑, 제약 검증 명령, "이벤트 → 상태 → 화면" 흐름 증빙, 과제 목표 6개 30초 요약과 평가 문항 15개 대응표, 수동 QA 시나리오 32개 | 평가자 |
| [과제 목표 6개 상세 답변](docs/OBJECTIVES.md) | 여섯 목표를 원리 설명 → 소스 인용(`파일:행`) → 대안 비교 → 예상 질문 순으로 정리한 상세 버전. 절마다 ChatGPT · Gemini 인포그래픽 첨부 | 심화 학습 · 구술 평가 준비 |
| [초보 개발자용 5분 답변](docs/OBJECTIVES-BEGINNER.md) | 같은 여섯 목표를 처음 배우는 개발자 눈높이로 줄인 버전. 한 줄 답변 → 쉬운 설명 → 코드 한 조각 → 5분 답변 순서. 절마다 ChatGPT 인포그래픽 첨부 | 입문자 · 구술 답변 연습 |

## 스크린샷

| 데스크톱 | 모바일 | 다크 모드 |
| --- | --- | --- |
| ![데스크톱 화면](images/screenshots/desktop-light.jpg) | ![모바일 화면](images/screenshots/mobile-light.jpg) | ![다크 모드 화면](images/screenshots/desktop-dark.jpg) |

| Projects — GitHub API 성공 상태 + 언어 필터 |
| --- |
| ![Projects 섹션](images/screenshots/desktop-projects.jpg) |

> 배포 URL( https://newids.github.io/codyssey-b1-1/ )에서 캡쳐. 2026-09-04.

## 인포그래픽

과제 목표 6개를 주제별로 정리한 인포그래픽입니다. 각 주제마다 ChatGPT · Gemini 두 가지 버전이 있습니다. [과제 목표 6개 상세 답변](docs/OBJECTIVES.md)에는 두 버전이, [초보 개발자용 5분 답변](docs/OBJECTIVES-BEGINNER.md)에는 ChatGPT 버전이 각 절 끝에 실려 있습니다.

| 주제 | ChatGPT | Gemini |
| --- | --- | --- |
| Q1. 시맨틱 태그 | ![Q1 시맨틱 태그 인포그래픽 (ChatGPT)](infographic/1_시맨틱태그_ChatGPT.png) | ![Q1 시맨틱 태그 인포그래픽 (Gemini)](infographic/1_시맨틱태그_Gemini.png) |
| Q2. Flexbox / Grid | ![Q2 Flexbox / Grid 인포그래픽 (ChatGPT)](infographic/2_FlexboxGrid_ChatGPT.png) | ![Q2 Flexbox / Grid 인포그래픽 (Gemini)](infographic/2_FlexboxGrid_Gemini.png) |
| Q3. querySelector | ![Q3 querySelector 인포그래픽 (ChatGPT)](infographic/3_querySelector_ChatGPT.png) | ![Q3 querySelector 인포그래픽 (Gemini)](infographic/3_querySelector_Gemini.png) |
| Q4. 화살표 함수 | ![Q4 화살표 함수 인포그래픽 (ChatGPT)](infographic/4_화살표함수_ChatGPT.png) | ![Q4 화살표 함수 인포그래픽 (Gemini)](infographic/4_화살표함수_Gemini.png) |
| Q5. fetch · async/await | ![Q5 fetch · async/await 인포그래픽 (ChatGPT)](infographic/5_fetch_async_await_ChatGPT.png) | ![Q5 fetch · async/await 인포그래픽 (Gemini)](infographic/5_fetch_async_await_Gemini.png) |
| Q6. DOM Tree | ![Q6 DOM Tree 인포그래픽 (ChatGPT)](infographic/6_DOMTree_ChatGPT.png) | ![Q6 DOM Tree 인포그래픽 (Gemini)](infographic/6_DOMTree_Gemini.png) |

## 시연 자료

세 자료 모두 설치 없이 브라우저에서 열립니다. 포트폴리오 본체와 같이 외부 라이브러리를 쓰지 않았습니다.

### 시연 재생기 (`demo/player/`)

평가 문항 순서대로 동작을 한 단계씩 재생합니다. 왼쪽에는 실제 화면, 오른쪽에는 그 순간의 이벤트, 상태, DOM 변화와 코드가 나옵니다.

- **기능 시연**: 반응형, 다크 모드, 메뉴, 스크롤, API 성공과 실패, 폼, 보너스 (문항 1-1 ~ 1-5)
- **코드 설명**: 파일 분리부터 설계 이유, 제약 확인까지 (문항 2-1 ~ 4-2)
- **조작**: `Space` 재생과 일시 정지, `←` `→` 이전과 다음 단계, `Enter` 다음 동작. "동작마다 멈춤"을 켜면 설명하면서 넘길 수 있습니다.
- **소리**: "소리 켜기"나 `M`을 누르면 단계 설명을 읽는 나레이션, 효과음, 배경 음악이 나옵니다. 처음에는 꺼져 있습니다.
- 주소 끝에 `#theme`, `#api`, `#form`처럼 장 이름을 붙이면 그 장부터 시작합니다.

### 모션 그래픽 (`demo/video/`)

[미션 수행 가이드](docs/GUIDE.md)의 Phase 0~7과 결과를 약 2분 20초로 보여 줍니다. "소리 켜기"나 `M`을 누르면 나레이션, 효과음, 배경 음악이 나옵니다. 연출은 [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft)(Apache-2.0)의 레시피 8개를 참고해 새로 구현했습니다.

| 장면 | 내용 | 참고한 레시피 |
| --- | --- | --- |
| 소개 | 문구를 썼다 지우고 고쳐 쓰는 제목 | `typewriter-moves` |
| 구조 (Phase 0) | `div` 상자가 떠올랐다가 시맨틱 태그가 되어 내려앉음 | `element-body-moves` |
| 토큰 (Phase 1) | CSS 변수 값이 바뀌며 화면 전체가 어두워짐 | 없음 |
| 반응형 (Phase 2) | 화면 폭 숫자가 굴러가고 창이 넓어짐 | `vertical-word-roll-blur-cycle` |
| 인터랙션 (Phase 3) | 완성된 페이지 위를 낮게 날며 요소가 내려앉음 | `graze-face-tour` |
| API (Phase 4) | 저장소 카드가 쌓이며 숫자가 올라감 | `list-stack-press` |
| 폼 (Phase 5) | 이메일을 치는 동안 형식 검사 결과가 바뀜 | `glass-pill-dictation-typing` |
| 연결 | JS 파일 7개가 한 페이지에 동시에 연결됨 | `integration-hub-map` |
| 결과 | 실제 화면이 넘어가며 동사가 바뀜 | `word-relay-filmstrip` |
| 배포 (Phase 6~7) | 배포 주소와 정리 | 없음 |

### 평가 답변 영상 (`demo/evaluation/`)

평가 문항 15개를 하나씩 보여 주고 실제 화면과 저장소의 코드로 답합니다. 연출은 모션 그래픽과 같은 레시피 8개를 다른 장면으로 다시 구현했습니다.

- 오른쪽 목록에서 문항을 고를 수 있고, 화면 아래에 같은 답변이 글로 나옵니다.
- 주소 끝에 `#2-3`처럼 문항 번호를 붙이면 그 질문부터 시작합니다.
- 응답을 바꿔 재현한 화면이나 비교용 예시 코드는 화면에 따로 표시했습니다.
- 문항별 시작 시각은 `demo/evaluation/chapters.json`에 있습니다.

### 소리 (`demo/sound/`)

- **나레이션**: 사람이 녹음한 목소리가 아니라 공개 모델 Supertonic 3(OpenRAIL-M)으로 만든 AI 음성입니다. 화면 자막을 읽습니다.
- **배경 음악, 효과음**: 외부 음원 없이 Python(numpy)으로 합성했습니다.

### 다시 만들기

포트폴리오를 고치면 화면과 코드 기록도 다시 만들어야 합니다. Playwright가 필요하고, 소리와 영상 파일을 만들 때는 ffmpeg도 필요합니다. 소리는 [uv](https://docs.astral.sh/uv/)로 실행하며, 음성은 문구를 고친 문장만 새로 만듭니다.

```bash
export PLAYWRIGHT=<playwright-core 폴더 경로>
node demo/player/record/index.mjs   # 재생기의 화면과 상태 기록
node demo/video/capture.mjs         # 모션 그래픽에 쓰는 화면
uv run --python 3.13 --with supertonic --with soundfile --with numpy python demo/sound/build.py   # 나레이션, 음악, 효과음
node demo/video/record.mjs          # film.mp4 저장 (git에는 올리지 않음)
node demo/evaluation/facts.mjs      # 평가 답변 영상에 나오는 코드와 숫자
node demo/video/record.mjs --page demo/evaluation   # evaluation.mp4 저장 (git에는 올리지 않음)
node --test demo/test/*.test.mjs    # 기록과 현재 소스가 맞는지 검사 (Playwright 불필요)
python3 -m unittest discover -s demo/sound -p "test_*.py"   # 숫자와 영어를 읽는 규칙 검사
```

## 사용 기술

| 영역 | 내용 |
| --- | --- |
| HTML5 | `header / nav / main / section / article / footer` 시맨틱 구조, `label for-id` 매칭, 모든 이미지 `alt` |
| CSS3 | `:root` 디자인 토큰(색·폰트·간격), `[data-theme="dark"]` 다크 테마 토큰, Flexbox 내비게이션, Grid(`auto-fit`, `minmax`) 프로젝트 카드, 모바일 퍼스트 반응형(768 / 1024), `clamp()` 유동 타이포, `prefers-reduced-motion` 대응 |
| JavaScript | `const`/`let`, 화살표 함수, 템플릿 리터럴, 구조분해 할당, `map / filter / forEach`, `fetch` + `async/await` + `try/catch`, `IntersectionObserver`, `localStorage`, `matchMedia` |
| 외부 리소스 | Google Fonts (Hahmlet · IBM Plex Sans KR · IBM Plex Mono) — 아이콘은 인라인 SVG |

## 폴더 구조

```
index.html          메인 페이지 (모든 섹션)
css/style.css       디자인 토큰 · 레이아웃 · 반응형 · 다크 테마
js/theme.js         다크 모드 토글 + localStorage 저장 + 시스템 설정 감지
js/nav.js           햄버거 메뉴 토글, 스크롤 시 내비게이션 배경 변경
js/scrollTop.js     맨 위로 버튼
js/reveal.js        IntersectionObserver 스크롤 애니메이션
js/typing.js        Hero 타이핑 효과 (보너스)
js/github.js        GitHub API 호출, 로딩/성공/에러/빈 상태 렌더링, 언어별 필터 (보너스)
js/contactForm.js   문의 폼 유효성 검사
images/profile.jpg  프로필 사진
docs/GUIDE.md       미션 수행 가이드
docs/EVALUATION.md  평가 설명서 (요구사항 매핑 · QA · 평가 문항 대응표)
docs/OBJECTIVES.md  과제 목표 6개 상세 답변
docs/OBJECTIVES-BEGINNER.md  과제 목표 6개 초보 개발자용 5분 답변
demo/player/        시연 재생기 (record/는 화면과 상태를 기록하는 스크립트)
demo/video/         모션 그래픽
demo/evaluation/    평가 답변 영상
demo/sound/         나레이션, 배경 음악, 효과음을 만드는 스크립트
demo/test/          시연 자료 테스트
infographic/        과제 목표 6개 인포그래픽 (ChatGPT · Gemini 각 1장)
```

## 주요 기능과 기준값

| 기능 | 기준값 / 방식 | 구현 위치 |
| --- | --- | --- |
| 다크 모드 | 토글 → `data-theme` 속성 변경 → `localStorage('portfolio-theme')` 저장, 저장값이 없으면 `prefers-color-scheme` 따름 | `js/theme.js` |
| 햄버거 메뉴 | 768px 미만에서 표시, `classList.toggle('is-open')`, `aria-expanded` 동기화, Esc로 닫기 | `js/nav.js` |
| 내비게이션 배경 변경 | 스크롤 **60px** 이상에서 `.is-scrolled` 추가 | `js/nav.js` (`NAV_SCROLL_THRESHOLD`) |
| 맨 위로 버튼 | 스크롤 **300px** 이상에서 표시 | `js/scrollTop.js` (`SCROLL_TOP_THRESHOLD`) |
| 부드러운 스크롤 | CSS `scroll-behavior: smooth` + `scroll-padding-top` | `css/style.css` |
| 스크롤 애니메이션 | `IntersectionObserver` threshold **0.2**, 한 번 보이면 관찰 해제 | `js/reveal.js` |
| GitHub 프로젝트 | `https://api.github.com/users/newids/repos?per_page=100&sort=updated`, fork 제외, 최대 9개 표시 | `js/github.js` |
| API 상태 UI | `loading`(스피너 + 스켈레톤) · `success`(카드 grid) · `error`(메시지 + 재시도, 403 레이트리밋 안내) · `empty` | `js/github.js` `render()` |
| 언어 필터 (보너스) | 저장소 언어 목록을 `Set`으로 추출 → 필터 버튼 생성 → `array.filter()` | `js/github.js` |
| 문의 폼 | 필수값 · 이메일 정규식 검증, 필드 아래 에러 메시지, `preventDefault()` 후 성공 메시지 | `js/contactForm.js` |
| 타이핑 효과 (보너스) | Hero 역할 문구 타이핑/삭제 반복, `prefers-reduced-motion` 시 정적 표시 | `js/typing.js` |

## "이벤트 → 상태 변경 → 화면 업데이트" 흐름

1. **다크 모드**: 클릭 → `applyTheme(next)` → `data-theme` 변경 → CSS 변수 세트 교체로 전체 화면 스타일 변경
2. **GitHub API**: `loadRepos()` → `setState({status:'loading'})` → fetch 결과에 따라 `success` / `error` → `render()`가 상태별 마크업 출력
3. **폼 유효성**: `input` / `submit` → `setFormState({errors})` → `renderForm()`이 에러 메시지·`is-invalid` 클래스 표시/숨김
4. **언어 필터**: 필터 버튼 클릭 → `setState({filter})` → `getVisibleRepos()` 재계산 → 카드 목록 재렌더링

## 로컬 실행

1. 저장소를 클론합니다.
2. VS Code에서 열고 **Live Server** 확장으로 `index.html`을 엽니다. (또는 `python3 -m http.server 8080`)
3. 다른 GitHub 계정으로 바꾸려면 `js/github.js`의 `GITHUB_USERNAME`만 수정합니다.

> GitHub API는 인증 없이 **시간당 60회** 제한이 있습니다. 짧은 시간에 반복 새로고침하면 403이 나며,
> 이때 에러 상태 UI(재시도 버튼)가 표시됩니다.

## GitHub Pages 배포

1. GitHub에 저장소를 만들고 `main` 브랜치를 푸시합니다.
2. `Settings → Pages → Build and deployment`에서 Source를 **Deploy from a branch**, Branch를 `main` / `/ (root)`로 설정합니다.
3. 1~2분 뒤 `https://<계정>.github.io/<저장소>/` 에서 확인하고, 위 배포 URL을 채웁니다.
