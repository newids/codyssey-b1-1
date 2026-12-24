/* 만드는 과정 뒷부분: 인터랙션, API, 폼. 구역 제목의 괄호가 참고한 video-shotcraft 레시피 이름이다. */
(() => {
  const { F, EASE, clamp, lerp, seg, pulse, mix, h, svg, css, place, shot, reveal, setText, shadowPair, define, data } = window.FILM;

  /* ---- Phase 3: 완성된 화면 위를 낮게 날면 요소가 제자리에 내려앉는다 (graze-face-tour) ---- */
  const HOVER = 130, DROP = 1.15;
  const SLOW = 1.42; // 나레이션을 들을 수 있도록 비행을 늦추는 배율
  const PATH = [
    [0, { x: 900, y: 150, rx: 57, rz: -22, s: 2 }], [3, { x: 480, y: 420, rx: 54, rz: -12, s: 1.75 }], [6, { x: 560, y: 1130, rx: 52, rz: 10, s: 1.6 }],
    [9.4, { x: 620, y: 3260, rx: 50, rz: 13, s: 1.6 }], [12.2, { x: 600, y: 3560, rx: 16, rz: 0, s: 1.02 }], [14, { x: 600, y: 3570, rx: 12, rz: 0, s: 1.04 }],
  ].map(([at, view]) => [at * SLOW, view]);
  /** 지점마다 멈추지 않도록 이웃한 지점의 기울기를 이어서 지난다 */
  function flightAt(t) {
    const end = PATH.length - 1, i = clamp(PATH.findLastIndex(([at]) => at <= t), 0, end - 1), length = PATH[i + 1][0] - PATH[i][0];
    const u = clamp((t - PATH[i][0]) / length), u2 = u * u, u3 = u2 * u;
    const slope = (j, key) => (j === 0 || j === end ? 0 : (PATH[j + 1][1][key] - PATH[j - 1][1][key]) / (PATH[j + 1][0] - PATH[j - 1][0]));
    return Object.fromEntries(Object.keys(PATH[0][1]).map((key) => [key,
      (2 * u3 - 3 * u2 + 1) * PATH[i][1][key] + (u3 - 2 * u2 + u) * length * slope(i, key) + (3 * u2 - 2 * u3) * PATH[i + 1][1][key] + (u3 - u2) * length * slope(i + 1, key)]));
  }
  /** 카메라가 먼저 지나는 요소부터 내려앉는다. 낙하 시간은 서로 겹친다. */
  const LANDING = { '#navMenu': 1.7, '#themeToggle': 1.4, '.logo': 2.2, '.hero-title': 3, '.hero-role': 3.4, '.hero-facts': 3.7, '.hero-actions': 4, '.about-photo': 5.4, '#aboutTitle': 5.8, '.about-text': 5.8, '.skill-card': 7.6, '#filterBar': 8.6, '.project-card': 9.2 };

  const TOP_AT = 12.2;

  define({
    name: '인터랙션', phase: 'Phase 3', tone: 'ink', dur: 14.3 * SLOW, wipe: true,
    cues: [[0, 'whoosh'], ...Object.values(LANDING).map((at, i) => [at * SLOW, 'thud', i % 6, 0.7]), ...[1, 2, 3].map((i) => [LANDING['.skill-card'] * SLOW + i * 0.16, 'thud', i, 0.4]), ...Array.from({ length: 8 }, (_, i) => [LANDING['.project-card'] * SLOW + (i + 1) * 0.16, 'thud', i, 0.4]), [TOP_AT, 'pop', 5]],
    caps: [[0.3, '메뉴와 테마 버튼에 addEventListener로 동작을 연결합니다.'], [4.3, '소개 문구는 async 함수로 한 글자씩 표시합니다.'], [7.8, '요소는 20%가 화면에 들어오면 나타납니다.'], [11.2, '스크롤이 300px을 넘으면 ‘맨 위로’ 버튼이 나타납니다.'], [15.2, '상태와 내용은 JS로 바꾸고, 전환 효과는 CSS로 처리합니다.']],
    build(root) {
      const { width, height, items } = data.tour;
      const camera = h('div', 'tour-camera'), plane = place(h('div', 'plane', shot('tour-base')), 0, 0, width, height);
      const count = new Map();
      const flyers = items.map(({ selector, x, y, w, h: tall, r }) => {
        const order = count.get(selector) ?? 0;
        count.set(selector, order + 1);
        const shade = shadowPair(x, y, w, tall, r);
        const node = css(place(h('i', 'flyer'), x, y, w, tall), { backgroundImage: 'url(shots/tour.webp)', backgroundSize: `${width}px ${height}px`, backgroundPosition: `${-x}px ${-y}px`, borderRadius: `${r}px` });
        plane.append(...shade.nodes, node);
        return { node, shade, land: LANDING[selector] * SLOW + order * 0.16 };
      });
      camera.append(plane);
      const haze = h('div', 'haze');
      const label = h('p', 'tour-label', 'Phase 3   동작을 연결한다'), topButton = h('i', 'top-button', '↑');
      root.append(camera, haze, h('div', 'tour-floor'), label, topButton);
      return (t) => {
        const { x, y, rx, rz, s } = flightAt(t);
        css(plane, { transform: `translate3d(960px, 520px, 0) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${s}) translate(${-x}px, ${-y}px)` });
        flyers.forEach(({ node, shade, land }) => {
          const k = 1 - EASE.fall(clamp((t - land + DROP) / DROP));
          css(node, { transform: `translateZ(${2 + HOVER * k}px)`, filter: k > 0.01 ? `brightness(${1 + 0.06 * k})` : 'none' });
          shade.nodes.forEach((shadow) => css(shadow, { visibility: k > 0.004 ? 'visible' : 'hidden' }));
          shade.update(k, Math.min(1, k * 6));
        });
        css(haze, { opacity: 1 - seg(t, 10 * SLOW, 11.8 * SLOW) });
        reveal(label, t, 0.5);
        reveal(topButton, t, TOP_AT);
      };
    },
  });

  /* ---- Phase 4: 응답이 오면 저장소가 한 장씩 쌓이며 더미를 누른다 (list-stack-press) ---- */
  const { shown, total } = data.repos;
  const REPLY = 4.6, FLY = 22 * F;
  const LAND = shown.map((_, i) => REPLY + 1.1 + i * 0.6 - i * i * 0.012);
  const STACKED = LAND.at(-1), FOUR = STACKED + 1.9;
  const STATUS = ["'idle'", "'loading'", "'success'"];
  const STATES = [['loading', '불러오는 중', 'api-loading'], ['success', '카드 목록', 'api-ok'], ['error', '원인과 다시 시도 버튼', 'api-error'], ['success', '저장소가 0개일 때', 'api-empty']];
  const DIGITS = [...'01234567890123456789'];

  define({
    name: 'API', phase: 'Phase 4', title: '저장소를 불러온다', file: 'js/github.js', dur: FOUR + 5,
    cues: [[1.4, 'pop', 0], [REPLY, 'chime', 2], ...LAND.map((at, i) => [at, 'thud', i]), ...STATES.map(([status], i) => [FOUR + 0.05 + i * 0.14, status === 'error' ? 'error' : 'pop', i + 2, 0.6])],
    caps: [[0.5, 'GitHub에 요청을 보내고 기다리는 동안 빈 카드를 보여 줍니다.'], [REPLY, '응답이 오면 상태를 success로 바꾸고 화면을 다시 그립니다.'], [REPLY + 4.1, 'map으로 저장소 객체를 하나씩 카드로 바꿉니다.'], [FOUR, '실패하거나 결과가 없을 때의 화면도 따로 만듭니다.']],
    build(root) {
      const values = h('span', 'status-values', ...STATUS.map((value) => h('b', '', value)));
      const code = place(h('div', 'state-card', h('p', '', h('code', '', 'state.status'), h('span', 'status-mask', values)), h('p', '', h('code', '', 'state.repos'), h('b', 'repo-count'))), 100, 270, 640);
      const request = place(h('p', 'request', h('b', '', 'GET'), h('code', '', '/users/newids/repos'), h('span')), 100, 560, 640);
      const reel = h('span', 'digit-reel', ...DIGITS.map((digit) => h('i', '', digit)));
      const counter = place(h('p', 'counter', h('span', 'digit', reel), h('small', '', `저장소 ${total}개 중 화면에 표시`)), 100, 664, 640);
      const skeletons = [0, 1, 2].map((i) => place(h('div', 'skeleton-row', h('i'), h('i')), 860, 262 + i * 74, 900, 62));
      const rows = shown.map(({ name, language, date }, i) => place(h('div', 'repo-row', h('b', '', name), h('span', '', language), h('time', '', date)), 860, 250 + i * 74, 900, 64));
      const left = h('div', 'layer', code, request, counter, ...skeletons, ...rows);
      const panels = STATES.map(([status, label, image], i) => place(h('figure', 'state-view', h('div', '', shot(image)), h('figcaption', '', h('code', '', `'${status}'`), label)), 180 + (i % 2) * 800, 212 + Math.floor(i / 2) * 366, 760, 350));
      root.append(left, ...panels);
      return (t) => {
        css(left, { opacity: 1 - seg(t, FOUR - 0.4, FOUR) });
        [code, request].forEach((node, i) => reveal(node, t, 0.5 + i * 0.25));
        const step = seg(t, 1.2, 1.55) + seg(t, REPLY + 0.3, REPLY + 0.65);
        css(values, { transform: `translateY(${-step * 100 / STATUS.length}%)` });
        setText(code.querySelector('.repo-count'), t < REPLY + 0.45 ? '[ ]' : `[ ${total}개 ]`);
        setText(request.lastChild, t < REPLY ? '응답 대기' : '200 OK');
        request.lastChild.classList.toggle('is-ok', t >= REPLY);
        skeletons.forEach((node, i) => {
          css(node, { opacity: seg(t, 1.4 + i * 0.08, 1.7 + i * 0.08) * (1 - seg(t, REPLY + 0.35, REPLY + 0.65)), backgroundPosition: `${120 - ((t * 90) % 240)}% 0` });
        });
        /* 새 카드가 닿을 때마다 이미 쌓인 카드가 눌렸다가 돌아온다 */
        const press = LAND.reduce((sum, land, i) => sum + (i ? 9 * pulse(t, land, land + 4 * F, land + 10 * F) : 0), 0);
        const landed = LAND.filter((land) => t >= land).length;
        rows.forEach((node, i) => {
          const p = clamp((t - LAND[i] + FLY) / FLY), z = 1 - EASE.out(p);
          const isDown = i < landed - 1;
          css(node, { opacity: p > 0 ? 1 : 0, transform: `translateY(${z * 620 + (isDown ? press : 0)}px) rotate(${(i % 2 ? 2 : -2) * z}deg) scale(${1 + 0.06 * z})`, boxShadow: `0 ${lerp(2, 40, z)}px ${lerp(6, 60, z)}px rgb(29 34 45 / ${lerp(0.08, 0.24, z)})` });
          /* 언어 표시는 카드가 멈춘 뒤에 따라 나온다 */
          css(node.children[1], { opacity: seg(t, LAND[i] + 3 * F, LAND[i] + 8 * F), transform: `scaleX(${0.6 + 0.4 * seg(t, LAND[i] + 3 * F, LAND[i] + 9 * F, EASE.out)})` });
        });
        /* 첫 카드보다 숫자판이 먼저 나와 시선을 모은다 */
        const ready = seg(t, REPLY + 0.5, REPLY + 0.8, EASE.out);
        css(counter, { opacity: ready, transform: `scale(${lerp(0.94, 1, ready)})` });
        const position = LAND.reduce((sum, land) => sum + seg(t, land, land + 8 * F, EASE.out), 0);
        css(reel, { transform: `translateY(${-position * 100 / DIGITS.length}%)` });
        panels.forEach((node, i) => reveal(node, t, FOUR + 0.05 + i * 0.14, { rise: 44 }));
      };
    },
  });

  /* ---- Phase 5: 이메일을 치는 동안 입력창의 빛이 꺼진다 (glass-pill-dictation-typing) ---- */
  const MAIL = 'hong@example.com', PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // js/contactForm.js의 EMAIL_PATTERN과 같다
  const POP = 0.6, KEY_AT = 3.1, KEY_LEN = 0.26, KEY_END = KEY_AT + MAIL.length * KEY_LEN;
  const VALID_AT = KEY_AT + [...MAIL].findIndex((_, i) => PATTERN.test(MAIL.slice(0, i + 1))) * KEY_LEN + KEY_LEN;
  const ERROR_TEXT = '올바른 이메일 형식이 아닙니다.';

  define({
    name: '폼', phase: 'Phase 5', title: '입력하는 동안 검사한다', file: 'js/contactForm.js', dur: 14.4,
    cues: [[POP, 'move'], ...[...MAIL].map((_, i) => [KEY_AT + (i + 1) * KEY_LEN, 'key', i]), [KEY_AT + KEY_LEN, 'error', 0, 0.7], [VALID_AT, 'ok']],
    caps: [[0.5, '보내기를 누를 때까지 기다리지 않습니다.'], [KEY_AT, '글자를 칠 때마다 형식을 검사하고 결과를 상태에 저장합니다.'], [KEY_END, '형식이 맞는 순간 오류 문구가 사라집니다.'], [KEY_END + 3, '다크 모드, API, 언어 필터도 같은 순서로 이어집니다.']],
    build(root) {
      const sun = place(h('i', 'sun'), 960, 200, 800, 420);
      const glow = h('i', 'pill-glow'), text = h('span'), caret = h('i', 'caret');
      const button = h('span', 'pill-button', '@');
      const pill = place(h('div', 'pill', glow, h('p', '', text, caret), button), 340, 290, 1240, 132);
      const chain = [['이벤트', 'input', 'contactEmail의 값이 바뀜'], ['상태', 'formState.errors.email', ''], ['화면', '#contactEmailError', '']].map(([name, target, value]) => h('li', '', h('span', '', name), h('code', '', target), h('b', '', value)));
      const flow = place(h('ol', 'flow', ...chain), 160, 560, 1600);
      root.append(sun, pill, flow);
      return (t) => {
        const p = seg(t, POP, POP + 20 * F, EASE.snappy), light = 1 - seg(t, KEY_AT, KEY_END);
        css(pill, { opacity: seg(t, POP, POP + 2 * F, EASE.line), transform: `scale(${lerp(1.25, 1, p)})`, filter: p < 0.98 ? `blur(${6 * (1 - p)}px)` : 'none' });
        css(sun, { opacity: seg(t, POP, POP + 0.3) * (0.08 + 0.75 * light) });
        css(glow, { opacity: light });
        const typed = MAIL.slice(0, Math.floor(clamp((t - KEY_AT) / KEY_LEN, 0, MAIL.length) + 1e-6));
        setText(text, typed);
        css(caret, { visibility: t > POP + 0.2 && t < KEY_END + 0.4 ? 'visible' : 'hidden' });
        css(button, { backgroundColor: `rgb(184 96 42 / ${light})`, borderColor: mix('#b9b2a4', '#b8602a', light), color: mix('#5b6270', '#fdfcf9', light) });
        const isEmpty = typed === '', isValid = PATTERN.test(typed);
        setText(button, isValid ? '✓' : '@');
        const [, stateNode, viewNode] = chain;
        setText(stateNode.lastChild, isEmpty || isValid ? "''" : `'${ERROR_TEXT}'`);
        setText(viewNode.lastChild, isEmpty ? '아직 표시 없음' : isValid ? '오류 문구 없음' : ERROR_TEXT);
        [stateNode, viewNode].forEach((node) => { node.classList.toggle('is-bad', !isEmpty && !isValid); node.classList.toggle('is-good', isValid); });
        /* 한 글자마다 세 칸이 차례로 켜진다 */
        const beat = clamp((t - KEY_AT) / KEY_LEN, 0, MAIL.length) % 1;
        chain.forEach((node, i) => {
          reveal(node, t, 0.9 + i * 0.12);
          node.classList.toggle('is-lit', t > KEY_AT && t < KEY_END && Math.floor(beat * 3) === i);
        });
      };
    },
  });
})();
