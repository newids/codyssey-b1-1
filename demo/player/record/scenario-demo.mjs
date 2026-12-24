/** 기능 시연: 평가 문항 1-1 ~ 1-5와 보너스를 실제 페이지에서 조작한다. */
import { DESKTOP, MOBILE } from './recorder.mjs';

const THEME = 'js/theme.js', NAV = 'js/nav.js', API = 'js/github.js', FORM = 'js/contactForm.js', CSS = 'css/style.css';

/** 화면 폭마다 브라우저가 계산한 값을 읽는다 */
function measureLayout() {
  const columns = getComputedStyle(document.querySelector('#projectsGrid')).gridTemplateColumns.split(' ').length;
  const hasToggle = getComputedStyle(document.querySelector('#navToggle')).display !== 'none';
  const hasOverflow = document.documentElement.scrollWidth > window.innerWidth;
  return [['window.innerWidth', null, `${window.innerWidth}px`], ['햄버거 버튼', null, hasToggle ? '보임' : '숨김'], ['프로젝트 카드', null, `${columns}열`], ['가로 스크롤', null, hasOverflow ? '있음' : '없음']];
}

export function demoChapters({ chapter }) {
  return [
    chapter({ id: 'responsive', label: '1-1 반응형', title: '창을 줄이면 배치가 바뀐다', desc: '같은 HTML을 네 가지 폭에서 엽니다. 폭마다 브라우저가 계산한 열 수와 가로 스크롤 여부를 함께 확인합니다.', check: '1-1. 브라우저 창 크기를 줄이면 모바일 레이아웃으로 바뀌는가' }, { viewport: { width: 1440, height: 900 } }, async (s) => {
      await s.open();
      await s.show({ op: '1440px', cap: '넓은 화면에서는 소개와 숫자가 좌우로 나란히 놓입니다', why: '1024px 이상에서 Hero가 8:4 두 열로 바뀝니다.', look: [['.hero-facts', '오른쪽 열']], facts: measureLayout, code: { file: CSS, from: '@media (min-width: 1024px)', to: 'grid-template-columns: 8fr 4fr', hot: ['@media (min-width: 1024px)', 'grid-template-columns: 8fr 4fr'] } });
      await s.page.setViewportSize({ width: 768, height: 900 });
      await s.show({ op: '768px', cap: '768px에서는 소개가 한 열이 되고 가로 메뉴는 남습니다', why: '햄버거 버튼은 이 폭부터 숨깁니다.', look: [['#navMenu', '가로 메뉴']], facts: measureLayout, code: { file: CSS, from: '@media (min-width: 768px)', to: 'display: none', hot: ['display: none'] } });
      await s.page.setViewportSize({ width: 375, height: 760 });
      await s.show({ op: '375px', cap: '375px에서는 메뉴가 접히고 햄버거 버튼이 나타납니다', why: '기본 규칙이 모바일 화면입니다. 이 폭에서는 미디어 쿼리가 적용되지 않습니다.', look: [['#navToggle', '햄버거 버튼']], facts: measureLayout, code: { file: CSS, from: '.nav-menu {', to: 'visibility: hidden', hot: ['visibility: hidden'] } });
      await s.scrollTo('#projectsGrid');
      await s.show({ op: '카드 1열', cap: '프로젝트 카드도 한 줄에 하나씩 놓입니다', why: 'auto-fit과 minmax로 열 수를 정하므로 카드용 미디어 쿼리는 없습니다.', look: [['.project-card', '1열']], facts: measureLayout, code: { file: CSS, from: '.projects-grid {', to: '}', hot: ['repeat(auto-fit'] } });
      await s.page.setViewportSize({ width: 320, height: 760 });
      await s.scrollTo('#projectsGrid');
      await s.show({ op: '320px', cap: '가장 좁은 320px에서도 가로 스크롤이 생기지 않습니다', why: 'min(100%, 280px)이 카드의 최소 폭을 화면 폭 안으로 제한합니다.', look: [['.project-card', '화면 폭 안']], facts: measureLayout, code: { file: CSS, from: '.projects-grid {', to: '}', hot: ['min(100%, 280px)'] } });
    }),

    chapter({ id: 'theme', label: '1-2 테마', title: '다크 모드는 새로고침해도 유지된다', desc: '토글을 누를 때 바뀌는 속성 하나와 저장되는 값 하나를 확인한 뒤 페이지를 새로 엽니다.', check: '1-2. 테마 토글로 다크·라이트가 바뀌고 새로고침 후에도 유지되는가' }, {}, async (s) => {
      await s.open();
      await s.act({ target: '#themeToggle', name: 'click · #themeToggle',
        event: { cap: '오른쪽 위의 테마 버튼을 누릅니다', why: 'addEventListener로 등록한 클릭 처리기가 실행됩니다.', label: '클릭', code: { file: THEME, from: "themeToggleBtn.addEventListener('click'", to: '});', hot: ["themeToggleBtn.addEventListener('click'"] } },
        state: { cap: 'data-theme 속성과 저장값이 dark로 바뀝니다', why: 'JS에는 색을 바꾸는 코드가 없습니다. 색은 이 속성에 따라 CSS에서 바뀝니다.', code: { file: THEME, from: "themeToggleBtn.addEventListener('click'", to: '});', hot: ['applyTheme(nextTheme)', 'localStorage.setItem'] } },
        screen: { cap: '같은 이름의 CSS 변수가 어두운 값으로 바뀌어 화면 전체가 달라집니다', why: '규칙은 그대로 두고 [data-theme=dark]에서 변수 값만 다시 정의했습니다.', look: [['#themeToggle', '아이콘도 해로 바뀜']], code: { file: CSS, from: "[data-theme='dark'] {", to: '--color-accent:', hot: ['--color-bg:', '--color-text:', '--color-accent:'] } } });
      await s.act({ name: '새로고침', press: async (page) => { await page.reload(); await page.locator('.project-card').first().waitFor(); },
        event: { cap: '이 상태에서 페이지를 새로고침합니다', why: 'HTML에는 테마 정보가 없습니다. 저장값을 읽지 않으면 밝은 화면으로 돌아갑니다.' },
        screen: { cap: '새로 열어도 다크 모드가 그대로입니다', why: '스크립트가 실행되자마자 localStorage의 값을 읽어 적용합니다.', look: [['#themeToggle', '다크 유지']], facts: () => [["localStorage['portfolio-theme']", null, `'${localStorage.getItem('portfolio-theme')}'`], ['html[data-theme]', null, `'${document.documentElement.dataset.theme}'`]], code: { file: THEME, from: 'const readInitialTheme', to: 'applyTheme(readInitialTheme());', hot: ['localStorage.getItem', 'applyTheme(readInitialTheme());'] } } });
      await s.act({ target: '#themeToggle', name: 'click · #themeToggle',
        event: { cap: '한 번 더 누릅니다', why: '현재 속성값을 읽어 반대 값을 고릅니다.', label: '클릭', code: { file: THEME, from: "themeToggleBtn.addEventListener('click'", to: '});', hot: ['const nextTheme'] } },
        screen: { cap: '라이트 모드로 돌아오고 저장값도 light가 됩니다', why: '저장값이 있으므로 이제 시스템 설정보다 사용자의 선택이 우선합니다.', look: [['#themeToggle', '달 아이콘']] } });
    }),

    chapter({ id: 'menu', label: '1-3 메뉴', title: '햄버거 메뉴를 열고 닫는다', desc: '모바일 폭에서 메뉴를 열고 링크와 Esc 키로 닫습니다. 화면과 함께 aria-expanded 값도 바뀝니다.', check: '1-3. 햄버거 메뉴가 동작하는가' }, { viewport: MOBILE }, async (s) => {
      const toggle = { file: NAV, from: "navToggle.addEventListener('click'", to: '});', hot: ['classList.toggle', 'setMenuOpen(isOpen)'] };
      const sync = { file: NAV, from: 'const setMenuOpen', to: '};', hot: ["navMenu.classList.toggle('is-open'", "'aria-expanded'"] };
      await s.open();
      await s.act({ target: '#navToggle', name: 'click · #navToggle',
        event: { cap: '햄버거 버튼을 누릅니다', why: '768px보다 좁은 화면에서만 보이는 버튼입니다.', label: '클릭', code: toggle },
        state: { cap: '메뉴에 is-open 클래스가 붙습니다', why: '보이는 방식은 CSS에 정의하고, JS에서는 열림 여부만 바꿉니다.', code: sync },
        screen: { cap: '메뉴가 펼쳐지고 버튼은 X 모양이 됩니다', why: 'aria-expanded도 true로 바뀌어 화면 낭독기에도 열림 상태가 전달됩니다.', look: [['#navMenu', '메뉴 펼침']], code: { file: CSS, from: '.nav-menu.is-open {', to: '}', hot: ['opacity', 'visibility'] } } });
      await s.act({ target: '.nav-link[href="#about"]', name: 'click · .nav-link',
        event: { cap: 'About을 누릅니다', why: '링크 다섯 개에 forEach로 같은 처리기를 등록했습니다.', label: '클릭', code: { file: NAV, from: 'navLinks.forEach', to: '});', hot: ['setMenuOpen(false)'] } },
        screen: { cap: 'About 섹션으로 이동하면서 메뉴가 닫힙니다', why: '이동은 앵커 링크의 기본 동작입니다. JS에서는 메뉴만 닫습니다.', look: [['#aboutTitle', '제목이 헤더에 가려지지 않음']], code: { file: CSS, from: 'html {', to: '}', hot: ['scroll-behavior', 'scroll-padding-top'] } } });
      await s.prepare((page) => page.locator('#navToggle').click());
      await s.act({ name: 'keydown · Escape', press: (page) => page.keyboard.press('Escape'),
        event: { cap: '메뉴를 다시 연 상태에서 Esc 키를 누릅니다', why: '마우스 없이도 메뉴를 닫을 수 있어야 합니다.', code: { file: NAV, from: "document.addEventListener('keydown'", to: '});', hot: ["key === 'Escape'"] } },
        screen: { cap: '메뉴가 닫히고 포커스가 햄버거 버튼으로 돌아옵니다', why: '키보드 사용자가 같은 위치에서 이어서 조작할 수 있습니다.', look: [['#navToggle', '포커스 복귀']], code: { file: NAV, from: "document.addEventListener('keydown'", to: '});', hot: ['navToggle.focus()'] } } });
    }),

    chapter({ id: 'scroll', label: '1-3 스크롤', title: '스크롤 위치에 따라 화면이 바뀐다', desc: '60px에서 헤더 배경이, 300px에서 ‘맨 위로’ 버튼이 나타납니다. 요소는 20%가 보일 때 떠오릅니다.', check: '1-3. 스크롤 애니메이션과 ‘맨 위로’ 버튼이 동작하는가' }, { motion: 'no-preference' }, async (s) => {
      const wheel = (y) => async (page) => { await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y); await page.waitForTimeout(700); };
      await s.open();
      await s.page.waitForTimeout(700);
      await s.act({ name: 'scroll · window', press: wheel(80),
        event: { cap: '맨 위에서는 헤더 배경이 투명합니다. 아래로 80px 스크롤합니다', why: '스크롤 처리기는 passive로 등록해 스크롤을 막지 않습니다.', code: { file: NAV, from: 'const updateHeaderStyle', to: "window.addEventListener('scroll'", hot: ["window.addEventListener('scroll'"] } },
        screen: { cap: '60px을 넘어 헤더에 배경과 그림자가 생겼습니다', why: '기준값은 NAV_SCROLL_THRESHOLD 상수에 있습니다.', look: [['#siteHeader', 'is-scrolled']], code: { file: NAV, from: 'const updateHeaderStyle', to: '};', hot: ["toggle('is-scrolled'"] } } });
      await s.act({ name: 'scroll · window', press: wheel(420),
        event: { cap: '420px까지 더 내려갑니다', why: '‘맨 위로’ 버튼의 기준은 300px입니다.', code: { file: 'js/scrollTop.js', from: 'const SCROLL_TOP_THRESHOLD', hot: ['300'] } },
        screen: { cap: '오른쪽 아래에 ‘맨 위로’ 버튼이 나타났습니다', why: '조건식의 결과를 classList.toggle의 두 번째 값으로 넘깁니다.', look: [['#scrollTopBtn', 'is-visible']], code: { file: 'js/scrollTop.js', from: 'const updateScrollTopVisibility', to: '};', hot: ["toggle('is-visible'"] } } });
      const reveal = { file: 'js/reveal.js', from: 'const REVEAL_THRESHOLD', to: '{ threshold: REVEAL_THRESHOLD }' };
      const experience = await s.page.locator('#experience').evaluate((node) => node.offsetTop - 560);
      await s.act({ name: 'IntersectionObserver', press: async (page) => { await wheel(experience + 420)(page); },
        event: { cap: '경력 섹션까지 계속 내려갑니다', why: '스크롤 이벤트 대신 IntersectionObserver로 요소가 보이는 순간을 감지합니다.', code: { ...reveal, hot: ['new IntersectionObserver'] } },
        screen: { cap: '20% 이상 보인 항목부터 아래에서 떠오릅니다', why: '한 번 나타난 요소는 unobserve로 관찰을 끝냅니다.', look: [['.timeline-item', 'is-visible']], code: { ...reveal, hot: ['isIntersecting', "add('is-visible')", 'unobserve', 'threshold:'] } } });
      await s.act({ target: '#scrollTopBtn', name: 'click · #scrollTopBtn', press: async (page) => { await page.locator('#scrollTopBtn').click(); await page.waitForFunction(() => window.scrollY === 0); await page.waitForTimeout(300); },
        event: { cap: '‘맨 위로’ 버튼을 누릅니다', why: '움직임 줄이기를 켠 사용자를 위해 CSS에서 전환 시간도 따로 줄입니다.', label: '클릭', code: { file: 'js/scrollTop.js', from: "scrollTopBtn.addEventListener('click'", to: '});', hot: ['window.scrollTo'] } },
        screen: { cap: '맨 위로 이동하고 버튼과 헤더 배경이 함께 사라집니다', why: '두 처리기에서 같은 scrollY 값을 각각 확인합니다.', look: [['#siteHeader', '다시 투명']], code: { file: 'js/scrollTop.js', from: 'const updateScrollTopVisibility', to: '};', hot: ["toggle('is-visible'"] } } });
    }),

    chapter({ id: 'api', label: '1-4 API 성공', title: 'GitHub 저장소를 카드로 그린다', desc: '응답을 기다리는 동안과 받은 뒤의 화면을 나눠서 봅니다. 저장소 목록은 기록할 때 받은 실제 GitHub 응답입니다.', check: '1-4. GitHub API 데이터가 표시되고 로딩 상태가 구분되는가' }, {}, async (s) => {
      s.hold();
      await s.open();
      await s.scrollTo('#projects');
      await s.show({ op: '요청', cap: '페이지가 열리면 바로 저장소 목록을 요청합니다', why: '응답을 일부러 지연시켰습니다. status는 loading입니다.', request: true, look: [['#projectsStatus', "status: 'loading'"]], facts: () => [['state.status', null, `'${state.status}'`], ['state.repos.length', null, String(state.repos.length)]], code: { file: API, from: 'async function loadRepos', to: 'await fetch', hot: ["status: 'loading'", 'await fetch'] } });
      await s.show({ isNew: false, op: '화면', cap: '로딩 중에는 스피너와 빈 카드 세 장을 보여 줍니다', why: '카드가 들어갈 자리를 미리 표시해 화면이 비어 보이지 않습니다.', look: [['#projectsGrid', '스켈레톤 3장']], facts: () => [['state.status', null, `'${state.status}'`]], code: { file: API, from: 'const renderLoading', to: '};', hot: ['SKELETON_COUNT'] } });
      await s.act({ name: '응답 도착', request: true, press: async (page) => { s.release(); await page.locator('.project-card').first().waitFor(); },
        event: { cap: '지연시킨 응답을 보냅니다', why: 'await에서 멈춰 있던 loadRepos가 다음 줄부터 이어서 실행됩니다.', code: { file: API, from: 'const response = await fetch', to: "status: 'success'", hot: ['if (!response.ok)', 'await response.json()'] } },
        state: { cap: 'fork를 뺀 목록을 저장하고 status를 success로 바꿉니다', why: '두 값을 setState 한 번으로 함께 바꿉니다.', code: { file: API, from: 'const data = await response.json()', to: "status: 'success'", hot: ['filter(({ fork })', "status: 'success'"] } },
        screen: { cap: '저장소 객체가 카드로 바뀌어 화면에 표시됩니다', why: 'map으로 객체 하나를 HTML 문자열 하나로 바꾸고 join으로 이어 붙입니다.', look: [['#projectsGrid', 'map(createRepoCard)']], code: { file: API, from: 'const shownRepos', to: 'shownRepos.map', hot: ['slice(0, MAX_VISIBLE_REPOS)', 'map(createRepoCard)'] } } });
    }),

    chapter({ id: 'fail', label: '1-4 API 실패', title: '실패와 빈 결과도 화면으로 알린다', desc: '네트워크를 끊고, 403 응답을 보내고, 결과가 0건인 상황을 만듭니다. 원인마다 문구가 다릅니다.', check: '1-4. 에러와 빈 상태가 UI로 구분되는가' }, {}, async (s) => {
      const caught = { file: API, from: '} catch (error) {', to: "status: 'error'" };
      const failed = '.status-error';
      s.api.mode = 'offline';
      await s.open();
      await s.scrollTo('#projects');
      await s.show({ op: '연결 실패', request: true, cap: '네트워크가 끊기면 연결을 확인하라고 안내합니다', why: 'fetch 자체가 실패하면 TypeError가 발생합니다. 이 종류로 네트워크 문제를 구분합니다.', look: [[failed, "status: 'error'"]], facts: () => [['state.status', null, `'${state.status}'`], ['state.errorMessage', null, `'${state.errorMessage}'`]], code: { ...caught, hot: ['error instanceof TypeError', "status: 'error'"] } });
      s.api.mode = 403;
      await s.act({ target: '#retryBtn', name: 'click · #retryBtn', request: true, press: async (page) => { await page.locator('#retryBtn').click(); await page.getByText('시간당 60회').waitFor(); },
        event: { cap: '다시 시도를 누릅니다. 이번에는 403 응답을 보냅니다', why: '인증 없이 한 시간에 60번 넘게 요청했을 때 GitHub가 보내는 응답입니다.', label: '클릭', code: { file: API, from: "document.getElementById('retryBtn')", hot: ['loadRepos'] } },
        screen: { cap: '요청 한도를 넘었다는 문구로 바뀝니다', why: 'fetch는 403 응답에도 실패하지 않습니다. response.ok를 확인해 직접 오류를 발생시킵니다.', look: [[failed, '다른 원인, 다른 문구']], code: { file: API, from: 'if (!response.ok)', to: '}', hot: ['throw new Error'] } } });
      s.api.mode = 'ok';
      await s.act({ target: '#retryBtn', name: 'click · #retryBtn', request: true, press: async (page) => { await page.locator('#retryBtn').click(); await page.locator('.project-card').first().waitFor(); },
        event: { cap: '요청 한도가 풀린 뒤 다시 시도합니다', why: '재시도 버튼을 눌러도 처음 페이지를 열 때와 같은 loadRepos가 실행됩니다.', label: '클릭' },
        screen: { cap: '새로고침 없이 목록이 복구됩니다', why: 'status가 loading을 거쳐 success가 되고 render에서 카드를 다시 그립니다.', look: [['#projectsGrid', "status: 'success'"]], code: { file: API, from: 'function render() {', to: 'renderSuccess();', hot: ['renderLoading()', 'renderSuccess()'] } } });
      await s.act({ name: "콘솔 · setState({ filter: 'COBOL' })", press: (page) => page.evaluate(() => setState({ filter: 'COBOL' })),
        event: { cap: '콘솔에서 목록에 없는 언어로 필터를 바꿉니다', why: '필터 버튼은 응답에 있는 언어로만 만들어져 0건이 될 수 없습니다. 그래서 상태를 직접 바꿉니다.', code: { file: API, from: 'const setState', to: '};', hot: ['render()'] } },
        screen: { cap: '표시할 프로젝트가 없다는 문구가 나옵니다', why: '요청은 성공했지만 결과가 0건인 경우입니다. 에러와 다른 화면을 씁니다.', look: [['.status-empty', '빈 상태']], code: { file: API, from: 'const renderSuccess', to: 'return;', hot: ['visibleRepos.length === 0', 'renderEmpty()'] } } });
    }),

    chapter({ id: 'form', label: '1-5 폼', title: '잘못된 입력을 바로 알려 준다', desc: '빈 폼을 보내고, 형식이 틀린 이메일을 넣고, 모두 고쳐서 다시 보냅니다. 실제로 전송되는 곳은 없습니다.', check: '1-5. 필수값 누락과 이메일 형식 오류에 즉시 피드백이 나오는가' }, {}, async (s) => {
      const input = { file: FORM, from: "input.addEventListener('input'", to: '});' };
      const submit = { file: FORM, from: "contactForm.addEventListener('submit'", to: 'return;' };
      const send = '#contactForm button[type="submit"]';
      await s.open();
      await s.scrollTo('#contact');
      await s.act({ target: send, name: 'submit · #contactForm',
        event: { cap: '아무것도 쓰지 않고 보내기를 누릅니다', why: 'preventDefault로 페이지 이동을 막고 직접 검사합니다.', label: '클릭', code: { ...submit, hot: ['event.preventDefault()'] } },
        state: { cap: '세 필드의 오류 문구가 formState.errors에 들어갑니다', why: 'validators 객체에서 필드 이름으로 규칙을 찾아 검사합니다.', code: { ...submit, hot: ['Object.fromEntries', 'setFormState'] } },
        screen: { cap: '필드 아래에 문구가 나오고 첫 번째 필드로 포커스가 갑니다', why: 'renderForm은 formState만 읽어 필드 세 개를 다시 그립니다.', look: [['#contactNameError', '오류 문구']], code: { file: FORM, from: 'const renderField', to: '};', hot: ["toggle('is-invalid'", 'error.textContent'] } } });
      await s.act({ name: 'input · #contactEmail', press: (page) => page.locator('#contactEmail').pressSequentially('abc'),
        event: { cap: '이메일 칸에 abc를 입력합니다', why: '제출할 때까지 기다리지 않고 글자를 칠 때마다 검사합니다.', code: { ...input, hot: ["input.addEventListener('input'"] } },
        screen: { cap: '문구가 형식 오류로 바뀝니다', why: '빈 값과 잘못된 형식을 구분해서 알려 줍니다.', look: [['#contactEmailError', '형식 오류']], code: { file: FORM, from: 'email: (value) => {', to: '},', hot: ['EMAIL_PATTERN.test'] } } });
      await s.act({ name: 'input · #contactEmail', press: async (page) => { await page.locator('#contactEmail').fill(''); await page.locator('#contactEmail').pressSequentially('hong@example.com'); },
        event: { cap: '올바른 주소로 고쳐 씁니다', why: '한 필드의 오류만 바꾸고 나머지 오류는 그대로 복사합니다.', code: { ...input, hot: ['...formState.errors'] } },
        screen: { cap: '이메일의 오류 표시만 바로 사라집니다', why: '이름과 메시지는 아직 비어 있으므로 그대로 남습니다.', look: [['#contactEmail', '오류 해제']] } });
      await s.prepare(async (page) => { await page.locator('#contactName').fill('홍길동'); await page.locator('#contactMessage').fill('포트폴리오를 잘 보았습니다.'); });
      await s.scrollTo('.form-footer', 'center');
      await s.act({ target: send, name: 'submit · #contactForm',
        event: { cap: '이름과 메시지도 채우고 다시 보냅니다', why: '이번에는 세 검사 결과가 모두 빈 문자열입니다.', label: '클릭', code: { ...submit, hot: ['const hasError'] } },
        screen: { cap: '성공 문구가 나오고 입력칸이 비워집니다', why: '전송 서비스는 연결하지 않았습니다. 미션 범위인 검증과 화면 표시까지만 구현했습니다.', look: [['#formSuccess', 'isSubmitted: true']], code: { file: FORM, from: 'contactForm.reset();', to: 'isSubmitted: true', hot: ['contactForm.reset()', 'isSubmitted: true'] } } });
    }),

    chapter({ id: 'bonus', label: '보너스', title: '언어 필터, 타이핑, 시스템 다크 모드', desc: '선택 과제 네 가지 가운데 구현한 세 가지입니다. 폼 실제 전송은 구현하지 않았습니다.', check: '보너스 과제: array.filter() 필터링, 타이핑 효과, prefers-color-scheme 감지' }, { viewport: DESKTOP, motion: 'no-preference', scheme: 'dark' }, async (s) => {
      const role = (length) => s.page.waitForFunction((n) => document.querySelector('#heroRole').textContent.length === n, length, { polling: 20 });
      await s.open();
      await s.page.waitForTimeout(700);
      await s.show({ op: '시스템 설정', cap: '시스템이 다크 모드이면 처음부터 어둡게 열립니다', why: '저장값이 없을 때만 prefers-color-scheme을 따릅니다.', look: [['#themeToggle', '누르지 않은 상태']], facts: () => [["localStorage['portfolio-theme']", null, String(localStorage.getItem('portfolio-theme'))], ['html[data-theme]', null, `'${document.documentElement.dataset.theme}'`]], code: { file: THEME, from: 'const readInitialTheme', to: '};', hot: ['systemDarkQuery.matches'] } });
      await role(4);
      await s.show({ op: '타이핑', cap: 'Hero의 역할 문구가 한 글자씩 나타납니다', why: 'async 함수에서 90ms씩 기다리며 slice로 한 글자씩 늘립니다.', look: [['.hero-role', '타이핑 중']], code: { file: 'js/typing.js', from: 'const typeText', to: '};', hot: ['text.slice(0, index)', 'await wait(TYPE_DELAY)'] } });
      await s.scrollTo('#projects');
      await s.page.waitForTimeout(700);
      await s.act({ target: '[data-filter="TypeScript"]', name: 'click · [data-filter]',
        event: { cap: '언어 필터에서 TypeScript를 누릅니다', why: '버튼마다 처리기를 달지 않고 부모인 filterBar에 클릭 처리기 하나만 등록했습니다.', label: '클릭', code: { file: API, from: "filterBar.addEventListener('click'", to: '});', hot: ["target.closest('[data-filter]')"] } },
        state: { cap: 'state.filter만 바뀝니다', why: '원본 목록인 state.repos는 그대로 두므로 전체로 되돌릴 수 있습니다.', code: { file: API, from: "filterBar.addEventListener('click'", to: '});', hot: ['setState({ filter'] } },
        screen: { cap: 'TypeScript 저장소만 남고 개수 문구도 바뀝니다', why: '다시 그릴 때마다 filter로 보여 줄 목록을 새로 계산합니다.', look: [['[data-filter="TypeScript"]', '선택됨']], code: { file: API, from: 'const getVisibleRepos', to: 'state.repos.filter', hot: ['state.repos.filter'] } } });
    }),
  ];
}
