/* 문항 2-1 ~ 2-4. 구역 제목의 괄호가 참고한 video-shotcraft 레시피 이름이다. */
(() => {
  const { F, EASE, clamp, lerp, seg, pulse, h, svg, css, place, setText, mix, shadowPair } = window.FILM;
  const { DATA, label, code, box, typed, answer } = window.ANSWER;
  const { counts } = DATA;

  /* ---- 2-1: HTML을 가운데 두고 이름으로 잇는다 (integration-hub-map) ---- */
  const FILES = DATA.scripts.map((name, i) => ({ name, x: 1300 + (i % 2) * 270, y: 290 + Math.floor(i / 2) * 116 }));
  const ROLES = { 'contactForm.js': '폼 검증', 'github.js': 'GitHub API', 'nav.js': '메뉴', 'reveal.js': '스크롤 효과', 'scrollTop.js': '맨 위로', 'theme.js': '다크 모드', 'typing.js': '타이핑 효과' };
  answer('2-1', {
    cues: (at) => [[at[0], 'pop', 0], [at[0] + 1.5, 'pop', 2], ...FILES.map((_, i) => [at[0] + 2.6 + i * 0.05, 'pop', i, 0.4]), [at[1] + 0.2, 'move'], [at[1] + 2.4, 'move', 2], [at[2] + 0.2, 'thud', 2], [at[2] + 0.4, 'chime', 4], [at[3] + 0.4, 'ok']],
    build(b, at) {
      const line = (d) => ['tube', 'core', 'flow-light'].map((name) => svg('path', { class: name, d, pathLength: 1 }));
      const pipes = [line('M500 480 L690 480'), line('M1110 480 L1290 480')], grow = at[2] + 0.2;
      b.put(svg('svg', { class: 'pipes', viewBox: '0 0 1920 1080' }, ...pipes.flat()), 0, 0, 1920, 1080);
      b.on((t) => pipes.forEach(([tube, core, light], i) => {
        const p = seg(t, grow, grow + 0.4, EASE.out);
        [tube, core].forEach((path) => css(path, { strokeDasharray: `${p} 2`, opacity: p > 0 ? 1 : 0 }));
        css(light, { opacity: seg(t, grow + 0.4, grow + 0.7), strokeDasharray: '0.2 0.4', strokeDashoffset: String((i ? -1 : 1) * t * 0.6) });
      }));
      const css1 = b.show(b.put(box('file', h('span', '', '모양'), h('code', '', 'css/style.css'), h('b', '', '색, 간격, 배치')), 100, 350, 400, 260), at[0] + 1.5);
      const html = b.show(b.put(box('file', h('span', '', '내용과 구조'), h('code', '', 'index.html'), h('b', '', '태그와 문구')), 690, 350, 420, 260), at[0]);
      b.show(b.put(label('동작', 30, 'accent bold'), 1300, 226, 500), at[0] + 2.6);
      const files = FILES.map(({ name, x, y }, i) => b.show(b.put(box('module', h('code', '', name), h('span', '', ROLES[name])), x, y, 254, 100), at[0] + 2.6 + i * 0.05, { rise: 16 }));
      b.lit(html, at[0], at[0] + 1.5); b.lit(css1, at[0] + 1.5, at[0] + 2.6);
      b.lit(css1, at[1] + 0.2, at[1] + 2.4);
      b.lit(files[DATA.scripts.indexOf('contactForm.js')], at[1] + 2.4, at[2]);
      [['배치 변경', at[1] + 0.2, 100], ['검증 규칙 변경', at[1] + 2.4, 1300]].forEach(([text, start, x]) => b.show(b.put(label(`${text} → 이 파일만`, 30, 'chip'), x, x === 100 ? 640 : 770, 400), start, { rise: 16, end: at[2] - 0.2 }));
      [['class, data-theme', 100, at[2] + 0.5], ['id, class, data-reveal', 1300, at[2] + 0.7]].forEach(([text, x, start]) => b.show(b.put(label(text, 30, 'mono chip'), x, x === 100 ? 640 : 770, 440), start, { rise: 16, end: at[3] - 0.2 }));
      b.lit(html, at[3], Infinity);
      b.show(b.put(label('고친 파일만 다시 받음', 30, 'chip'), 690, 640, 420), at[3] + 0.2, { rise: 16 });
      [100, 1300].forEach((x, i) => b.show(b.put(label('캐시 재사용 가능', 30, 'chip quiet'), x, x === 100 ? 640 : 770, 320), at[3] + 0.8 + i * 0.15, { rise: 16 }));
    },
  });

  /* ---- 2-2: 질문이 떠올랐다가 태그를 얻고 내려앉는다 (element-body-moves) ---- */
  const RULES = [
    ['페이지의 큰 영역인가', 'header  main  footer', '영역 3곳', 1, 0], ['제목이 있는 주제인가', 'section', `${counts.section}개`, 2, 0], ['따로 떼어도 뜻이 통하는가', 'article', `기술 카드 ${counts.article}개, 저장소 카드`, 2, 1.8],
    ['순서에 의미가 있는가', 'ol', '경력', 3, 0], ['이름과 값의 짝인가', 'dl', '경력 연수, 학력', 3, 1.4],
  ];
  const LANDMARKS = [['header', '머리글'], ['nav', '주요 내비게이션'], ['main', '본문'], ['section', '제목이 있는 영역'], ['footer', '바닥글']];
  answer('2-2', {
    cues: (at) => [...RULES.map(([, , , line, late], i) => [at[line] + late + 0.9, 'thud', i]), ...LANDMARKS.map((_, i) => [at[4] + 0.2 + i * 0.18, 'pop', i, 0.7])],
    build(b, at) {
      RULES.forEach(([ask, tag, use, line, late], i) => {
        const y = 216 + i * 144, start = at[line] + late, shade = shadowPair(100, y, 1130, 122, 10), name = h('code', '', tag), where = h('span', '', use);
        const row = place(box('rule', h('b', '', ask), name, where), 100, y, 1130, 122);
        b.root.append(...shade.nodes, row);
        b.on((t) => {
          const seen = seg(t, at[0] - 0.2 + i * 0.12, at[0] + 0.3 + i * 0.12, EASE.out), local = t - start;
          const height = local < 0 ? 0 : local < 0.75 ? seg(local, 0, 0.36, EASE.out) : 1 - EASE.fall(clamp((local - 0.75) / 0.2));
          shade.update(height, seen);
          css(row, { opacity: seen, transform: `translateY(${-26 * height + (1 - seen) * 30}px) scale(${1 + 0.03 * height - 0.01 * pulse(local, 0.95, 1.02, 1.2)})` });
          [name, where].forEach((node) => css(node, { opacity: seg(t, start + 0.4, start + 0.7) }));
        });
        b.lit(row, start + 0.4, start + 2.6);
      });
      b.show(b.put(label('태그로 알 수 있는 영역', 34, 'bold'), 1310, 222, 510), at[4] - 0.1);
      LANDMARKS.forEach(([tag, text], i) => b.show(b.put(box('state', h('code', '', tag), h('b', '', text)), 1310, 290 + i * 104, 510, 88), at[4] + 0.2 + i * 0.18, { rise: 20 }));
    },
  });

  /* ---- 2-3: 값 하나를 지우고 다시 친다 (typewriter-moves) ---- */
  const OLD = '#b8602a', NEW = '#2f6f9f', DARK = Object.fromEntries(DATA.tokens.map(({ name, light, dark }) => [name, { light, dark }]));
  answer('2-3', {
    cues: (at) => [[at[0] + 0.6, 'pop', 1], ...[...OLD].map((_, i) => [at[1] + 0.4 + i * 0.07, 'key', i]), ...[...NEW].map((_, i) => [at[1] + 1 + i * 0.12, 'key', i]), [at[1] + 1.9, 'chime', 3], [at[2] + 0.4, 'whoosh', 0, 0.7], [at[3] + 0.3, 'pop', 3]],
    build(b, at) {
      const erase = at[1] + 0.4, type = at[1] + 1, done = at[1] + 1.9, night = at[2] + 0.4;
      const root = code('root', 25), dark = code('dark', 25), hot = root.find('--color-accent:'), value = hot.lastChild;
      b.show(b.put(root.node, 100, 216, 760, 460), at[0] - 0.3);
      b.fade(b.put(dark.node, 100, 216, 760, 460), night);
      b.on((t) => {
        const now = t < erase ? OLD : t < type ? OLD.slice(0, Math.max(0, OLD.length - Math.floor((t - erase) / 0.07))) : typed(NEW, t, type, 0.12);
        setText(value, `  --color-accent: ${t < at[2] ? now : OLD};`);
      });
      b.lit(hot, at[1], at[2]);
      [[`:root ${counts.tokens}개`, at[0] + 0.6, 100], [`dark ${counts.dark}개`, at[2] + 0.6, 490]].forEach(([text, start, x]) => b.show(b.put(label(text, 40, 'mono chip'), x, 706, 370), start, { rise: 16 }));

      const sample = b.show(b.put(h('div', 'sample', h('small', '', 'PROJECTS'), h('b', '', 'GitHub 저장소'), h('p', '', '코드로 풀어 온 문제들을 모았습니다.'), h('div', '', h('i', 'sample-button', '프로젝트 보기'), h('i', 'sample-link', 'GitHub에서 보기 →'))), 940, 216, 880, 460), at[0] - 0.1, { rise: 50 });
      b.on((t) => {
        const blue = seg(t, done, done + 0.4) * (1 - seg(t, at[2] - 0.1, at[2])), p = seg(t, night + 0.1, night + 0.7);
        const accent = p > 0 ? mix(OLD, DARK['--color-accent'].dark, p) : mix(OLD, NEW, blue);
        [['--sample-bg', 'bg'], ['--sample-text', 'text'], ['--sample-line', 'border']].forEach(([name, key]) => sample.style.setProperty(name, mix(DARK[`--color-${key}`].light, DARK[`--color-${key}`].dark, p)));
        sample.style.setProperty('--sample-accent', accent);
      });
      b.show(b.put(label(`var(--color-accent)를 쓰는 곳 ${counts.accent}곳`, 32, 'chip'), 940, 706, 660), at[1] + 0.2, { rise: 16, end: at[2] - 0.2 });
      b.show(b.put(box('compare', h('code', '', OLD), h('span', '', '값만 보면 용도를 알 수 없음')), 100, 820, 760, 108), at[3]);
      b.lit(b.show(b.put(box('compare', h('code', '', '--color-accent'), h('span', '', '강조색')), 940, 820, 880, 108), at[3] + 0.3), at[3] + 0.6);
    },
  });

  /* ---- 2-4: 비교 항목이 한 줄씩 쌓이며 더미를 누른다 (list-stack-press) ---- */
  const ROWS = [['이 저장소에서 쓴 곳', `${counts.onclick}곳`, `${counts.listeners}곳`, 0, 1.2], ['코드 위치', 'HTML 안', 'JS 파일', 0, 2.6], ['처리기 수', '하나', '여러 개', 1, 1], ['옵션', '없음', 'passive, once 등', 2, 0.6]];
  answer('2-4', {
    cues: (at) => [...ROWS.map(([, , , line, late], i) => [at[line] + late, 'thud', i]), [at[2] + 1, 'pop', 2], [at[3], 'pop', 4]],
    build(b, at) {
      const lands = ROWS.map(([, , , line, late]) => at[line] + late);
      b.show(b.put(h('div', 'versus head-row', h('b', '', '비교'), h('code', '', 'onclick 속성'), h('code', '', 'addEventListener')), 100, 204, 1720, 72), at[0] - 0.2);
      const rows = ROWS.map(([name, left, right]) => b.put(box('versus', h('b', '', name), h('span', '', left), h('span', '', right)), 100, 0, 1720, 84));
      b.on((t) => rows.forEach((row, i) => {
        const p = clamp((t - lands[i] + 0.6) / 0.6), z = 1 - EASE.out(p);
        const press = lands.slice(i + 1).reduce((sum, land) => sum + 7 * pulse(t, land, land + 4 * F, land + 10 * F), 0);
        css(row, { opacity: p > 0 ? seg(p, 0, 0.4) : 0, top: `${286 + i * 94}px`, transform: `translateY(${z * 160 + press}px) scale(${1 + 0.04 * z})`, boxShadow: `0 ${lerp(1, 40, z)}px ${lerp(3, 60, z)}px rgb(29 34 45 / ${lerp(0.05, 0.22, z)})` });
        row.classList.toggle('is-lit', t >= lands[i] && t < (lands[i + 1] ?? at[3]) - 0.6);
      }));
      const passive = code('passive', 22), delegate = code('delegate', 21);
      b.lit(b.show(b.put(passive.node, 100, 690, 1720, 110), at[2] + 1), at[2] + 1, at[3]);
      b.on((t) => css(passive.node, { opacity: seg(t, at[2] + 1, at[2] + 1.4) * (1 - seg(t, at[3] - 0.4, at[3] - 0.1)) }));
      b.show(b.put(delegate.node, 100, 690, 1000, 240), at[3]);
      b.lit(delegate.find('closest'), at[3] + 0.8);
      b.show(b.put(box('state', h('span', '', '클릭'), h('b', '', '필터 버튼')), 1160, 700, 660, 92), at[3] + 0.3);
      b.lit(b.show(b.put(box('state', h('span', '', '처리'), h('code', '', 'filterBar')), 1160, 820, 660, 92), at[3] + 0.8), at[3] + 1.2);
    },
  });
})();
