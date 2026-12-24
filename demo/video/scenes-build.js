/* 만드는 과정 앞부분: 소개, 구조, 토큰, 반응형.
 * 연출은 video-shotcraft(https://github.com/Vincentwei1021/video-shotcraft, Apache-2.0)의 레시피 문서를 참고해 새로 구현했다.
 * 구역 제목의 괄호가 참고한 레시피 이름이다. */
(() => {
  const { F, EASE, clamp, lerp, seg, pulse, mix, h, svg, css, place, shot, reveal, setText, shadowPair, define, data } = window.FILM;

  /* ---- 소개: 썼다 지우고 고쳐 쓰는 제목 (typewriter-moves) ---- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  /** 한글을 자판으로 치는 순서(초성, 중성, 종성)로 나눈 중간 모습들 */
  const keystrokes = (text) => [...text].reduce(({ head, all }, ch) => {
    const code = ch.charCodeAt(0) - 0xac00, jong = code % 28;
    const forms = code < 0 || code > 11171 ? [ch] : [CHO[Math.floor(code / 588)], String.fromCharCode(0xac00 + code - jong), ...(jong ? [ch] : [])];
    return { head: head + ch, all: [...all, ...forms.map((form) => head + form)] };
  }, { head: '', all: [''] }).all;
  const PLAIN = '템플릿으로 만듭니다', PITCH = '처음부터 만듭니다';
  const DRAFT = keystrokes(PLAIN), FINAL = keystrokes(PITCH);
  const TYPE = (() => {
    const start = 1.3, typed = start + DRAFT.length * 2 * F, erase = typed + 18 * F, retype = erase + PLAIN.length * 1.8 * F, done = retype + FINAL.length * 1.5 * F;
    return { start, typed, erase, retype, done };
  })();
  function headline(t) {
    if (t < TYPE.typed) return DRAFT[Math.floor(clamp((t - TYPE.start) / (TYPE.typed - TYPE.start)) * (DRAFT.length - 1))];
    if (t < TYPE.erase) return PLAIN;
    if (t < TYPE.retype) return PLAIN.slice(0, PLAIN.length - Math.floor(((t - TYPE.erase) / (TYPE.retype - TYPE.erase)) * PLAIN.length));
    return FINAL[Math.floor(clamp((t - TYPE.retype) / (TYPE.done - TYPE.retype)) * (FINAL.length - 1))];
  }
  const isBlinkOn = (t, from) => Math.floor((t - from) / (4 * F)) % 2 === 0;

  define({
    name: '소개', tone: 'ink', dur: 9.7, caps: [[TYPE.done + 0.5, '미션 가이드의 단계를 따라 만드는 과정과 결과를 봅니다.']],
    cues: [
      ...DRAFT.map((_, i) => [TYPE.start + i * 2 * F, 'key', i]), ...[...PLAIN].map((_, i) => [TYPE.erase + i * 1.8 * F, 'key', i, 0.6]),
      ...FINAL.map((_, i) => [TYPE.retype + i * 1.5 * F, 'key', i]), [TYPE.done, 'ok'], ...[0, 1, 2].map((i) => [TYPE.done + 0.35 + i * 0.12, 'pop', i + 2, 0.6]),
    ],
    voices: [[0.5, '나를 소개하는 웹페이지를 처음부터 만듭니다.'], [TYPE.done + 0.5, '미션 가이드의 단계를 따라 만드는 과정과 결과를 봅니다.']],
    build(root) {
      const first = h('p', 'title', '나를 소개하는 웹페이지를');
      const typed = h('span'), caret = h('i', 'caret');
      const second = h('p', 'title', typed, caret);
      const rule = h('ul', 'tools', ...['HTML', 'CSS', 'JavaScript'].map((name) => h('li', '', name)));
      const note = h('p', 'title-note', '외부 라이브러리는 쓰지 않습니다.');
      root.append(place(first, 160, 280, 1600), place(second, 160, 430, 1600), place(rule, 160, 660, 1200), place(note, 160, 770, 1200));
      return (t) => {
        reveal(first, t, 0.4, { rise: 40 });
        setText(typed, t < TYPE.start ? '' : headline(t));
        const isBusy = t < TYPE.typed || (t >= TYPE.erase && t < TYPE.done);
        const isOn = t > 0.9 && (isBusy || (t < TYPE.erase ? isBlinkOn(t, TYPE.typed) : t < TYPE.done + 16 * F && isBlinkOn(t, TYPE.done)));
        css(caret, { visibility: isOn ? 'visible' : 'hidden' });
        [...rule.children].forEach((item, i) => reveal(item, t, TYPE.done + 0.35 + i * 0.12));
        reveal(note, t, TYPE.done + 0.85);
      };
    },
  });

  /* ---- Phase 0: 책상 위의 상자가 하나씩 떠올랐다가 이름을 얻고 내려앉는다 (element-body-moves) ---- */
  const BLOCKS = [
    { tag: 'header', role: '머리글', box: [0, 0, 1180, 96] },
    { tag: 'nav', role: '섹션으로 가는 링크 묶음', box: [640, 16, 516, 64] },
    { tag: 'main', role: '이 페이지의 본문', box: [0, 120, 1180, 430], isFrame: true },
    { tag: 'section', role: '제목이 있는 내용 묶음', box: [32, 188, 540, 330] },
    { tag: 'article', role: '따로 떼어도 뜻이 통하는 카드', box: [608, 188, 540, 330] },
    { tag: 'footer', role: '저작권과 링크', box: [0, 574, 1180, 86] },
  ];
  const LIFT_AT = (i) => 3.1 + i * 1.32, LIFT_LEN = 1.24, LIFT_Z = 104;
  /** 떠오른 높이(0~1)와 착지할 때 눌리는 크기 */
  function bodyAt(t, i) {
    const local = t - LIFT_AT(i), down = LIFT_LEN - 8 * F;
    const height = local < 0 || local > LIFT_LEN ? 0 : local < down ? seg(local, 0, 0.36, EASE.out) : 1 - EASE.fall(clamp((local - down) / (8 * F)));
    return { height, scale: 1 + 0.05 * height - 0.012 * pulse(local, LIFT_LEN, LIFT_LEN + 2 * F, LIFT_LEN + 7 * F) };
  }

  define({
    name: '구조', phase: 'Phase 0', title: '태그로 뼈대를 세운다', file: 'index.html', dur: 14.5, wipe: true,
    cues: [[0, 'whoosh'], ...BLOCKS.flatMap((_, i) => [[LIFT_AT(i), 'move', i, 0.5], [LIFT_AT(i) + LIFT_LEN, 'thud', i]])],
    caps: [[0.5, '처음에는 모두 뜻이 없는 div 상자입니다.'], [3.1, '상자마다 역할에 맞는 태그로 바꿉니다.'], [7.3, '모양과 관계없이 내용의 역할로 고릅니다.'], [10.5, '브라우저와 화면 낭독기가 페이지의 구조를 알 수 있습니다.']],
    build(root) {
      const camera = h('div', 'desk-camera'), desk = h('div', 'desk');
      const cards = BLOCKS.map(({ tag, box: [x, y, w, height], isFrame }) => {
        const shade = shadowPair(x, y, w, height, 10);
        const before = h('code', 'tag-old', '<div>'), after = h('code', 'tag-new', `<${tag}>`);
        const card = place(h('div', `block ${isFrame ? 'frame' : tag}`, before, after), x, y, w, height);
        desk.append(...shade.nodes, card);
        return { card, before, after, shade };
      });
      const list = place(h('ul', 'roles', ...BLOCKS.map(({ tag, role }) => h('li', '', h('code', '', tag), h('b', '', `${data.tags[tag]}개`), h('span', '', role)))), 1420, 250, 420);
      camera.append(desk);
      root.append(camera, list);
      return (t) => {
        css(desk, { transform: `rotateX(${lerp(30, 21, seg(t, 0, 14, EASE.line))}deg) rotateZ(${lerp(-3.5, -1, seg(t, 0, 14, EASE.line))}deg)` });
        cards.forEach(({ card, before, after, shade }, i) => {
          const { height, scale } = bodyAt(t, i), named = seg(t, LIFT_AT(i) + 0.42, LIFT_AT(i) + 0.72);
          const seen = seg(t, 0.25 + i * 0.07, 0.75 + i * 0.07, EASE.out);
          shade.update(height, seen, BLOCKS[i].isFrame ? 0.5 : 1);
          css(card, { opacity: seen, transform: `translateZ(${2 + i * 0.6 + LIFT_Z * height}px) scale(${scale})`, borderColor: mix('#b9b2a4', '#b8602a', named), color: mix('#5b6270', '#9a4d1f', named), backgroundColor: BLOCKS[i].isFrame ? `rgb(253 252 249 / ${1 - 0.6 * height})` : mix('#efeae0', '#fdfcf9', named) });
          css(before, { opacity: 1 - named, transform: `translateY(${-30 * named}px)` });
          css(after, { opacity: named, transform: `translateY(${30 * (1 - named)}px)` });
          reveal(list.children[i], t, LIFT_AT(i) + LIFT_LEN, { rise: 18, length: 0.35 });
        });
      };
    },
  });

  /* ---- Phase 1: 변수 값만 바뀌면 화면 전체가 바뀐다 ---- */
  const CLICK = 5.1, SCREEN = { x: 860, y: 236, w: 960 };
  const UNIT = SCREEN.w / 1200;
  define({
    name: '토큰', phase: 'Phase 1', title: '색에 이름을 붙인다', file: 'css/style.css', dur: 13.9,
    cues: [...data.tokens.map((_, i) => [0.6 + i * 0.16, 'pop', i, 0.5]), [CLICK, 'click'], [CLICK + 0.45, 'whoosh', 0, 0.8], [CLICK + 2.5, 'chime', 3]],
    caps: [[0.5, '색상 값에 용도를 나타내는 이름을 붙여 CSS 변수에 모읍니다.'], [CLICK, '버튼을 누르면 색을 직접 바꾸지 않고 data-theme 속성과 저장값을 바꿉니다.'], [CLICK + 5.4, '같은 이름의 값이 바뀌어 화면 전체가 달라집니다.']],
    build(root) {
      const selector = h('code', 'selector', ':root'), selectorDark = h('code', 'selector', "[data-theme='dark']");
      const rows = data.tokens.map(({ name, light, dark }) => {
        const swatch = h('i', 'swatch'), a = h('span', '', light), b = h('span', '', dark);
        return { row: h('li', '', swatch, h('code', '', name), h('em', '', a, b)), swatch, a, b, light, dark };
      });
      const list = place(h('ul', 'tokens', ...rows.map(({ row }) => row)), 100, 356, 700);
      const dark = shot('hero-dark');
      const view = place(h('div', 'window', shot('hero-light'), dark), SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.w * 760 / 1200);
      const cursor = svg('svg', { class: 'cursor', viewBox: '0 0 24 24' }, svg('path', { d: 'M4 2l16 11-7 1.2 3.5 7.3-3.2 1.5-3.4-7.700L4 20z' }));
      const ring = h('i', 'ring');
      const saved = place(h('p', 'chip-line', h('code', '', "localStorage['portfolio-theme'] = 'dark'"), h('span', '', '새로고침해도 유지됩니다')), 100, 770, 720);
      root.append(place(selector, 100, 270, 700), place(selectorDark, 100, 270, 700), list, view, ring, cursor, saved);
      const [tx, ty] = [SCREEN.x + data.toggle[0] * UNIT, SCREEN.y + data.toggle[1] * UNIT];
      return (t) => {
        const turned = seg(t, CLICK + 0.25, CLICK + 0.55);
        css(selector, { opacity: seg(t, 0.4, 0.8) * (1 - turned) });
        css(selectorDark, { opacity: turned });
        rows.forEach(({ row, swatch, a, b, light, dark: to }, i) => {
          const p = seg(t, CLICK + 0.35 + i * 0.1, CLICK + 0.8 + i * 0.1);
          reveal(row, t, 0.6 + i * 0.16);
          css(swatch, { backgroundColor: mix(light, to, p) });
          css(a, { transform: `translateY(${-p * 100}%)`, opacity: 1 - p });
          css(b, { transform: `translateY(${(1 - p) * 100}%)`, opacity: p });
        });
        reveal(view, t, 0.5, { rise: 50, length: 0.8 });
        const radius = seg(t, CLICK + 0.45, CLICK + 1.75) * 1250;
        css(dark, { clipPath: `circle(${radius}px at ${data.toggle[0] * UNIT}px ${data.toggle[1] * UNIT}px)` });
        const go = seg(t, CLICK - 1.5, CLICK - 0.15), press = pulse(t, CLICK - 0.1, CLICK, CLICK + 0.18);
        css(cursor, { opacity: seg(t, CLICK - 1.6, CLICK - 1.3) * (1 - seg(t, CLICK + 1.6, CLICK + 2)), transform: `translate(${lerp(tx - 420, tx - 4, go)}px, ${lerp(ty + 420, ty - 2, go)}px) scale(${1 - 0.2 * press})` });
        const wave = seg(t, CLICK, CLICK + 0.6, EASE.outCubic);
        css(ring, { opacity: t < CLICK ? 0 : 1 - wave, transform: `translate(${tx - 60}px, ${ty - 60}px) scale(${0.2 + wave})` });
        reveal(saved, t, CLICK + 2.5);
      };
    },
  });

  /* ---- Phase 2: 화면 폭이 세로로 굴러가고 창이 따라 넓어진다 (vertical-word-roll-blur-cycle) ---- */
  const ROW = 128, ROLL_AT = [4, 7, 10], ROLL_LEN = 0.62;
  /** 빠르게 돌다가 살짝 지나친 뒤 멈춘다 */
  const settle = (u) => 0.7 * EASE.snappy(u) + 0.3 * EASE.back(u);
  const rollAt = (t) => ROLL_AT.reduce((sum, start) => sum + settle(clamp((t - start) / ROLL_LEN)), 0);
  const VIEW_H = 700, VIEW_UNIT = VIEW_H / 900, VIEW_CX = 1290;

  define({
    name: '반응형', phase: 'Phase 2', title: '좁은 화면부터 넓혀 간다', file: 'css/style.css', dur: 13.5,
    cues: ROLL_AT.flatMap((at, i) => [[at, 'move', i, 0.9], [at + ROLL_LEN * 0.7, 'pop', i + 2]]),
    caps: [[0.5, '기본 규칙은 가장 좁은 모바일 화면에 맞춰 씁니다.'], [ROLL_AT[0], '768px부터 가로 메뉴를 펼칩니다.'], [ROLL_AT[1], '1024px부터 소개를 두 열로 나눕니다.'], [ROLL_AT[2], '카드의 열 수는 Grid로 화면 폭에 맞춰 정합니다.']],
    build(root) {
      const words = data.widths.map(({ width }, i) => {
        const blur = svg('feGaussianBlur', { stdDeviation: '0 0' });
        const filter = svg('svg', { class: 'defs' }, svg('filter', { id: `roll${i}`, x: '-10%', y: '-100%', width: '120%', height: '300%' }, blur));
        return { node: css(h('span', '', `${width}px`), { filter: `url(#roll${i})` }), blur, filter };
      });
      const reel = h('div', 'reel-list', ...words.map(({ node }) => node));
      const mask = place(h('div', 'reel', reel), 96, 330, 520, ROW * 3);
      const stem = place(h('p', 'stem', '화면 폭'), 100, 262, 400);
      const facts = data.widths.map(({ columns, isMenuFolded }) => h('p', '', h('span', '', '메뉴'), h('b', '', isMenuFolded ? '햄버거 버튼' : '가로 메뉴'), h('span', '', '프로젝트 카드'), h('b', '', `${columns}열`)));
      const panel = place(h('div', 'width-facts', ...facts), 100, 760, 520, 120);
      const shots = data.widths.map(({ width }) => shot(`w${width}`));
      const view = h('div', 'window', ...shots);
      root.append(...words.map(({ filter }) => filter), stem, mask, panel, view);
      return (t) => {
        const p = rollAt(t), speed = Math.min(5, Math.abs(rollAt(t + F / 2) - rollAt(t - F / 2)) * ROW * 0.22);
        reveal(stem, t, 0.4);
        css(mask, { opacity: seg(t, 0.5, 0.9) });
        css(reel, { transform: `translateY(${ROW - p * ROW}px)` });
        words.forEach(({ node, blur }, i) => {
          const d = Math.abs(i - p);
          blur.setAttribute('stdDeviation', `0 ${((d < 1 ? 5 * d : 5 + 3 * Math.min(d - 1, 1)) + speed).toFixed(2)}`);
          css(node, { opacity: d < 1 ? 1 - 0.65 * d : Math.max(0.1, 0.35 - 0.23 * (d - 1)), color: mix('#8d8a83', '#b8602a', clamp(1 - 2.4 * d)), transform: `scaleY(${1 - 0.14 * Math.min(1, d / 1.4)})` });
        });
        facts.forEach((node, i) => css(node, { opacity: seg(t, 0.8, 1.2) * clamp(1 - Math.abs(i - p) * 2.5) }));
        const from = clamp(Math.floor(p + 1e-6), 0, 2), k = clamp(p - from, 0, 1.03);
        const width = lerp(data.widths[from].width, data.widths[from + 1].width, k) * VIEW_UNIT;
        const seen = seg(t, 0.4, 1.1, EASE.out);
        css(view, { left: `${VIEW_CX - width / 2}px`, top: '226px', width: `${width}px`, height: `${VIEW_H}px`, opacity: seen, transform: `translateY(${(1 - seen) * 60}px)` });
        shots.forEach((image, i) => css(image, { opacity: i === from ? 1 : i === from + 1 ? seg(k, 0.35, 0.65) : 0 }));
      };
    },
  });
})();
