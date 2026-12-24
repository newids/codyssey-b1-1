/** 코드 설명: 평가 문항 2-1 ~ 4-2의 답변 순서에 맞춰 실제 소스를 보여 준다. */
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const API = 'js/github.js', CSS = 'css/style.css', HTML = 'index.html';

/** docs/EVALUATION.md 3장의 확인 명령을 실제로 실행한다. grep은 찾지 못하면 1로 끝난다. */
const CHECKS = [
  ['외부 라이브러리 없음', ['-rniE', 'react|vue|jquery|bootstrap|tailwind|cdn\\.jsdelivr|unpkg|cdnjs', 'index.html', 'css/', 'js/']],
  ['var 없음', ['-rnw', 'var', 'js/']],
  ['인라인 이벤트 없음', ['-rniE', 'on(click|submit|input|scroll|change|load)=', 'index.html', 'js/']],
  ['HTML 인라인 스타일 없음', ['-n', 'style="', 'index.html']],
];
function runCheck(root, [name, args]) {
  let output = '';
  try {
    output = execFileSync('grep', args, { cwd: root, encoding: 'utf8' });
  } catch (error) {
    if (error.status !== 1) throw error;
  }
  const command = `grep ${args.map((arg) => (/[|"(\\]/.test(arg) ? `'${arg}'` : arg)).join(' ')}`;
  return { name, command, count: output.split('\n').filter(Boolean).length };
}

export function codeChapters({ readCode }, root) {
  const chapter = (id, label, title, desc, check, steps) => ({
    id, label, title, desc, check,
    actions: steps.map(({ code, ...step }) => [{ op: '코드', ...step, code: code ? readCode(code) : null }]),
  });
  const files = ['index.html', 'css/style.css', ...readdirSync(path.join(root, 'js')).map((name) => `js/${name}`)];
  const roles = { 'index.html': '내용과 구조', 'css/style.css': '색, 간격, 배치, 전환', 'js/contactForm.js': '문의 폼 검증', 'js/github.js': 'GitHub API와 카드', 'js/nav.js': '햄버거 메뉴, 헤더 배경', 'js/reveal.js': '스크롤 애니메이션', 'js/scrollTop.js': '‘맨 위로’ 버튼', 'js/theme.js': '다크 모드', 'js/typing.js': '타이핑 효과' };

  return [
    chapter('files', '2-1 파일 분리', 'HTML, CSS, JS를 나눈 이유', '내용, 표현, 동작은 고치는 시점이 서로 다릅니다. JS는 기능마다 파일 하나로 다시 나눴습니다.', '2-1. 파일을 분리한 이유와 각 파일의 역할을 설명할 수 있는가', [
      { cap: '파일 아홉 개에 역할을 하나씩 나눴습니다', why: '색을 바꿀 때는 CSS만, 검증 규칙을 바꿀 때는 contactForm.js만 열면 됩니다.', table: files.map((file) => ({ name: file, value: roles[file] })) },
      { cap: 'HTML에 CSS 하나와 JS 일곱 개를 연결합니다', why: 'defer를 쓰면 HTML을 모두 읽은 뒤 스크립트가 적힌 순서대로 실행됩니다. 그래서 요소를 바로 찾을 수 있습니다.', code: { file: HTML, from: 'js/theme.js', to: 'js/contactForm.js', hot: ['js/theme.js', 'js/contactForm.js'] } },
    ]),
    chapter('semantic', '2-2 시맨틱', '태그를 고른 기준', '화면에 보이는 모양이 아니라 내용의 역할로 태그를 골랐습니다.', '2-2. 시맨틱 태그를 적절히 사용했고 선택 기준을 설명할 수 있는가', [
      { cap: '머리글 안에 내비게이션을 둡니다', why: 'nav에 aria-label을 붙여 화면 낭독기가 영역 이름을 읽을 수 있게 했습니다.', code: { file: HTML, from: '<header class="site-header"', to: 'class="logo"', hot: ['<header', '<nav'] } },
      { cap: '제목이 있는 묶음은 section, 따로 떼어도 뜻이 통하는 카드는 article입니다', why: 'aria-labelledby로 section과 제목을 연결했습니다.', code: { file: HTML, from: '<section id="skills"', to: '<h3>Blockchain</h3>', hot: ['<section', 'id="skillsTitle"', '<article'] } },
    ]),
    chapter('tokens', '2-3 CSS 변수', '색과 간격을 한곳에서 관리한다', '값에 이름을 붙이면 한 줄만 고쳐도 전체에 반영되고, 다크 모드도 값만 바꾸면 됩니다.', '2-3. :root 변수로 관리하면 어떤 이점이 있는가', [
      { cap: ':root에 라이트 모드의 값을 정의합니다', why: '#b8602a는 용도를 알 수 없지만 --color-accent는 이름에 용도가 드러납니다.', code: { file: CSS, from: ':root {', to: '--color-accent:', hot: ['--color-bg:', '--color-text:', '--color-accent:'] } },
      { cap: '다크 모드는 같은 이름에 다른 값을 넣습니다', why: '컴포넌트 규칙에서는 var(--color-bg)만 쓰므로 다크용으로 다시 쓸 필요가 없습니다.', code: { file: CSS, from: "[data-theme='dark'] {", to: '--color-accent:', hot: ['--color-bg:', '--color-text:', '--color-accent:'] } },
    ]),
    chapter('listener', '2-4 이벤트 연결', 'onclick 대신 addEventListener', 'HTML에 동작을 섞지 않고, onclick 속성으로는 할 수 없는 옵션과 위임을 씁니다.', '2-4. addEventListener를 쓴 이유와 두 방식의 차이를 설명할 수 있는가', [
      { cap: '스크롤 처리기에는 passive 옵션을 줍니다', why: '스크롤을 막지 않는다고 지정해 브라우저가 처리기 실행을 기다리지 않습니다. onclick 속성에는 옵션을 줄 수 없습니다.', code: { file: 'js/nav.js', from: 'const updateHeaderStyle', to: "window.addEventListener('scroll'", hot: ['passive: true'] } },
      { cap: '나중에 생기는 버튼의 클릭은 부모에서 처리합니다', why: '필터 버튼은 응답을 받은 뒤 만들어지고 다시 그릴 때마다 바뀝니다. 부모에 등록한 처리기는 그대로 남습니다.', code: { file: API, from: "filterBar.addEventListener('click'", to: '});', hot: ["filterBar.addEventListener('click'", 'closest'] } },
    ]),
    chapter('async', '3-1 · 3-2 비동기', '요청부터 화면 표시까지', '이벤트 처리기에서는 상태만 바꾸고, 화면은 상태를 읽어 그립니다. 성공과 실패를 모두 같은 순서로 처리합니다.', '3-1. 이벤트, 상태, 화면의 흐름을 짚을 수 있는가 / 3-2. async/await와 try/catch로 성공과 실패를 나누는가', [
      { cap: 'loadRepos는 상태만 바꿉니다. 화면을 고치는 코드가 없습니다', why: 'try에서는 success, catch에서는 error로 끝납니다.', code: { file: API, from: 'async function loadRepos', to: "status: 'error'", hot: ["status: 'loading'", 'throw new Error', "status: 'success'", '} catch (error) {', "status: 'error'"] } },
      { cap: 'setState는 값을 바꾼 뒤 항상 render를 호출합니다', why: 'React에서 setState가 자동으로 처리하는 부분을 이 한 줄로 직접 구현했습니다.', code: { file: API, from: 'const setState', to: '};', hot: ['render();'] } },
      { cap: 'render에서 status에 따라 그릴 화면을 정합니다', why: '어디서 호출하든 상태가 같으면 화면도 같습니다.', code: { file: API, from: 'function render() {', to: 'renderSuccess();', hot: ['renderLoading()', 'renderError()', 'renderSuccess()'] } },
    ]),
    chapter('arrays', '3-3 map · filter', '저장소 배열을 카드로 바꾼다', 'filter로 고르고 map으로 바꿉니다. 두 메서드 모두 원본 배열을 바꾸지 않습니다.', '3-3. map과 filter로 데이터를 카드 UI로 바꾸는 단계를 설명할 수 있는가', [
      { cap: '먼저 fork한 저장소를 뺍니다', why: '구조분해로 fork 값 하나만 꺼내 조건을 검사합니다.', code: { file: API, from: 'const data = await', to: 'const ownRepos', hot: ['data.filter'] } },
      { cap: '그릴 때마다 선택한 언어의 저장소만 고릅니다', why: 'state.repos는 그대로 있으므로 전체로 언제든 되돌릴 수 있습니다.', code: { file: API, from: 'const getVisibleRepos', to: 'state.repos.filter', hot: ['state.repos.filter'] } },
      { cap: '남은 객체를 map으로 카드 HTML로 바꾸고 하나로 잇습니다', why: 'join을 빠뜨리면 카드 사이에 쉼표가 보입니다.', code: { file: API, from: 'const shownRepos', to: 'projectsCount.textContent', hot: ["map(createRepoCard).join('')"] } },
    ]),
    chapter('layout', '3-4 Flex · Grid', '한 방향이면 Flexbox, 격자면 Grid', '메뉴는 항목을 한 줄에 늘어놓고, 카드 목록은 열 수가 바뀝니다. 이 차이로 골랐습니다.', '3-4. Flexbox와 Grid를 어디에, 왜 썼는지 비교할 수 있는가', [
      { cap: '내비게이션은 Flexbox입니다', why: '로고는 왼쪽, 나머지는 오른쪽에 두는 한 방향 배치입니다.', code: { file: CSS, from: '.navbar {', to: '}', hot: ['display: flex', 'justify-content'] } },
      { cap: '프로젝트 카드는 Grid입니다', why: '폭에 들어가는 만큼 열을 만들고 남는 폭은 1fr로 고르게 나눕니다.', code: { file: CSS, from: '.projects-grid {', to: '}', hot: ['display: grid', 'auto-fit'] } },
    ]),
    chapter('design', '4-1 · 4-2 설계', '상태 객체와 모바일 퍼스트', '상태를 한곳에 모아 갱신을 빠뜨리지 않게 하고, CSS는 가장 단순한 화면부터 씁니다.', '4-1. 상태 객체를 만든 이유 / 4-2. 모바일 퍼스트로 작성한 이유', [
      { cap: '화면을 정하는 값 네 개를 객체 하나에 모읍니다', why: '낱개 변수도 동작은 하지만, 값을 바꾼 뒤 render를 빠뜨려도 오류가 나지 않습니다.', code: { file: API, from: 'const state = {', to: 'render();', hot: ['status:', 'repos:', 'filter:', 'errorMessage:', 'render();'] } },
      { cap: '기본 규칙은 모바일, 넓은 화면은 미디어 쿼리로 더합니다', why: '넓은 화면부터 쓰면 좁은 화면에서 되돌리는 규칙이 필요합니다. 이 파일에는 max-width 쿼리가 없습니다.', code: { file: CSS, from: '@media (min-width: 768px)', to: 'margin-left: auto', hot: ['@media (min-width: 768px)'] } },
    ]),
    chapter('limits', '제약 확인', '금지 항목을 명령으로 확인한다', 'docs/EVALUATION.md 3장의 확인 명령을 이 저장소에서 실행한 결과입니다.', '제약 사항: 외부 라이브러리, var, 인라인 이벤트, 인라인 스타일 금지', [
      { cap: '찾은 줄 수를 그대로 보여 줍니다. 0이면 금지 항목이 없는 것입니다', why: 'CSS의 var(--이름)도 같은 검색에 걸리므로 var는 js 폴더에서만 찾습니다.', table: CHECKS.map((check) => runCheck(root, check)).map(({ name, command, count }) => ({ name, note: command, value: `${count}건`, isOk: count === 0 })) },
    ]),
  ];
}
