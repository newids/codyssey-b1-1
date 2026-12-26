/* 소개와 문항 1-1 ~ 1-5. 구역 제목의 괄호가 참고한 video-shotcraft 레시피 이름이다. */
(() => {
  const { EASE, clamp, lerp, seg, pulse, h, svg, css, setText, define } = window.FILM;
  const { F, DATA, items, intro, schedule, board, label, picture, code, box, typed, answer } = window.ANSWER;

  /* ---- 소개: 끝말이 굴러가고(vertical-word-roll-blur-cycle) 카메라가 문항 카드 위를 낮게 지난다(graze-face-tour) ---- */
  const TAILS = ['잘 동작하나요?', '왜 나눴나요?', '어떻게 이어지나요?', '왜 이렇게 만들었나요?'];
  const ROW = 150, START = schedule(intro.lines, 0.9), TURN = [1.7, 3.2, 4.7].map((at) => at + 0.3);
  const settle = (u) => 0.7 * EASE.snappy(u) + 0.3 * EASE.back(u);
  const turnAt = (t) => TURN.reduce((sum, at) => sum + settle(clamp((t - at) / 0.62)), 0);
  /** 문항 카드 열다섯 장을 5열로 깐다. 소개와 마무리에서 함께 쓴다. */
  window.ANSWER.wall = () => h('div', 'wall', ...items.map(({ id, name }) => h('div', 'wall-card', h('b', '', id), h('span', '', name), h('i', '', '✓'))));

  define({
    name: intro.name, mix: '질문', tone: 'ink', dur: Math.max(START.end, 8.4), hold: true,
    caps: intro.lines.map((text, i) => [START.at[i], text]), voices: intro.lines.map((text, i) => [START.at[i], text]),
    cues: [[0.3, 'whoosh', 0, 0.6], ...TURN.map((at, i) => [at, 'move', i, 0.8]), [START.at[1], 'chime', 2]],
    build(root) {
      const b = board(root), wall = window.ANSWER.wall(), camera = h('div', 'wall-camera', wall);
      b.put(camera, 0, 0, 1920, 1080);
      b.put(h('div', 'wall-shade'), 0, 0, 1920, 520);
      b.put(h('div', 'wall-shade is-below'), 0, 820, 1920, 260);
      b.show(b.put(label('B1-1 평가 답변', 40, 'glow'), 160, 120, 900), 0.2);
      b.show(b.put(h('p', 'intro-stem', '이 페이지는'), 160, 236, 700, ROW), 0.35);
      const words = TAILS.map((text) => h('span', '', text));
      const blurs = words.map((node, i) => {
        const blur = svg('feGaussianBlur', { stdDeviation: '0 0' });
        root.append(svg('svg', { class: 'defs' }, svg('filter', { id: `tail${i}`, x: '-10%', y: '-100%', width: '120%', height: '300%' }, blur)));
        css(node, { filter: `url(#tail${i})` });
        return blur;
      });
      const reel = b.fade(b.put(h('div', 'intro-reel', ...words), 760, 236 - ROW / 2, 1100, ROW * 2), 0.5);
      b.on((t) => {
        const p = turnAt(t), speed = Math.abs(turnAt(t + F / 2) - turnAt(t - F / 2)) * 34;
        words.forEach((node, i) => {
          const far = Math.abs(i - p);
          css(node, { transform: `translateY(${ROW / 2 + (i - p) * ROW}px)`, opacity: clamp(1 - far * 1.15) });
          blurs[i].setAttribute('stdDeviation', `0 ${Math.min(9, far * 4 + speed).toFixed(2)}`);
        });
        css(reel, { visibility: 'visible' });
        const fly = seg(t, 0, START.end, EASE.line);
        css(wall, { transform: `translate3d(960px, 760px, 0) rotateX(${lerp(62, 50, fly)}deg) rotateZ(${lerp(-16, 6, fly)}deg) scale(1.35) translate(${-lerp(420, 1250, fly)}px, ${-lerp(260, 420, fly)}px)` });
      });
      b.put(h('p', 'note', '나레이션은 AI 음성입니다'), 960, 1030, 860);
      return b.update;
    },
  });

  /* ---- 1-1: 같은 페이지를 네 폭에서 나란히 연다 ---- */
  const VIEW_H = 380, FRAMES = [...DATA.widths].reverse();
  answer('1-1', {
    cues: (at) => [...FRAMES.map((_, i) => [at[0] - 0.2 + i * 0.16, 'pop', i]), [at[1] + 0.6, 'ok'], ...FRAMES.map((_, i) => [at[2] + 0.2 + i * 0.5, 'pop', i + 2, 0.7]), [at[3] + 0.4, 'chime', 3]],
    build(b, at) {
      const unit = VIEW_H / 900, gap = (1720 - FRAMES.reduce((sum, { width }) => sum + width * unit, 0)) / (FRAMES.length - 1);
      FRAMES.reduce((x, { width, columns, isMenuFolded }, i) => {
        const w = width * unit, start = at[0] - 0.2 + i * 0.16, center = Math.min(1580, x + w / 2 - 120);
        b.show(b.put(h('div', 'window', picture(`video/shots/w${width}`)), x, 270, w, VIEW_H), start, { rise: 50 });
        b.show(b.put(label(`${width}px`, 44, 'mono center'), center, 196, 240), start);
        const menu = b.show(b.put(box('fact', h('span', '', '메뉴'), h('b', '', isMenuFolded ? '햄버거 버튼' : '가로 메뉴')), center, 680, 240, 106), at[1] + i * 0.12);
        if (isMenuFolded) b.lit(menu, at[1] + 0.6, at[2]);
        b.lit(b.show(b.put(box('fact', h('span', '', '프로젝트 카드'), h('b', '', `${columns}열`)), center, 800, 240, 106), at[2] + i * 0.12), at[2] + 0.2 + i * 0.5, at[2] + 0.7 + i * 0.5);
        return x + w + gap;
      }, 100);
      b.show(b.put(label('320px: 가로 스크롤 없음', 32, 'chip'), 1410, 918, 410), at[3] + 0.4, { rise: 16 });
    },
  });

  /* ---- 1-2: 처음, 누른 뒤, 새로고침한 뒤 ---- */
  const VIEW = { w: 540, h: 342, y: 256 }, TOGGLE = [1098 / 1200 * VIEW.w, 35.5 / 1200 * VIEW.w];
  answer('1-2', {
    cues: (at) => [[at[0] + 0.5, 'click'], [at[0] + 0.7, 'whoosh', 0, 0.7], [at[1] + 0.3, 'ok'], [at[2] + 0.2, 'move'], [at[2] + 1.6, 'chime', 3], [at[3], 'pop', 1]],
    build(b, at) {
      const click = at[0] + 0.5, reload = at[2] + 0.2, back = reload + 1.4;
      const dark = picture('video/shots/hero-dark'), after = picture('video/shots/hero-dark'), spin = h('i', 'spin');
      const views = [['처음', [picture('video/shots/hero-light')], at[0] - 0.4], ['버튼을 누른 뒤', [picture('video/shots/hero-light'), dark], at[0] - 0.2], ['새로고침한 뒤', [after, spin], reload - 0.1]];
      views.forEach(([name, kids, start], i) => {
        b.show(b.put(label(name, 32), 100 + i * 590, 200, VIEW.w), start);
        b.show(b.put(h('div', 'window', ...kids), 100 + i * 590, VIEW.y, VIEW.w, VIEW.h), start, { rise: 50 });
      });
      b.on((t) => {
        css(dark, { clipPath: `circle(${seg(t, click + 0.2, click + 1.2) * 640}px at ${TOGGLE[0]}px ${TOGGLE[1]}px)` });
        css(after, { opacity: seg(t, back, back + 0.15) });
        css(spin, { opacity: 1 - seg(t, back, back + 0.15), transform: `translate(-50%, -50%) rotate(${t * 400}deg)` });
      });
      const ring = b.put(h('i', 'mark'), 690 + TOGGLE[0] - 24, VIEW.y + TOGGLE[1] - 24, 48, 48);
      b.on((t) => css(ring, { opacity: pulse(t, click - 0.5, click, click + 0.9), transform: `scale(${lerp(1.8, 1, seg(t, click - 0.5, click))})` }));
      const state = (name, start, next, y, from) => {
        const value = h('b', '', from), node = b.show(b.put(box('state', h('code', '', name), value), 100, y, 780, 84), start);
        b.on((t) => setText(value, t < next ? from : "'dark'"));
        b.lit(node, next, next + 2.4);
      };
      state('data-theme', at[0] - 0.1, click + 0.2, 640, "'light'");
      state("localStorage['portfolio-theme']", at[1] - 0.1, at[1] + 0.3, 740, '없음');
      const { node, rows } = code('readTheme', 20);
      b.show(b.put(node, 910, 640, 910, 296), at[2] - 0.1);
      b.lit(rows[1], at[2] + 0.4, at[3]);
      b.lit(rows[2], at[2] + 0.4, at[3]);
      b.lit(rows[3], at[3]);
    },
  });

  /* ---- 1-3: 세 동작을 한 칸씩 ---- */
  answer('1-3', {
    cues: (at) => [[at[0] + 1, 'click'], [at[0] + 1.1, 'move'], [at[1] + 1.7, 'chime', 1], [at[2] + 1.5, 'pop', 4], [at[3] + 0.4, 'click'], [at[3] + 0.6, 'whoosh', 0, 0.6]],
    build(b, at) {
      const open = at[0] + 1, seen = at[1] + 1.7, pass = at[2] + 1.5, top = at[3] + 0.5;
      [['햄버거 메뉴', 100, at[0]], ['스크롤 애니메이션', 520, at[1]], ['맨 위로 버튼', 1120, at[2]]].forEach(([name, x, start]) => b.show(b.put(label(name, 38, 'bold'), x, 196, 600), start - 0.3));
      const menu = b.fade(picture('player/shots/7d337185fc'), open + 0.1);
      b.show(b.put(h('div', 'window', picture('player/shots/e4ea36ee93'), menu), 100, 264, 340, 662), at[0] - 0.2, { rise: 50 });
      const mark = b.put(h('i', 'mark'), 384, 272, 48, 48);
      b.on((t) => css(mark, { opacity: pulse(t, open - 0.5, open, open + 0.8) }));

      const card = h('div', 'riser', h('b', '', '화면에 들어오는 요소'), h('span', '', 'data-reveal')), ratio = h('b', 'mono');
      b.show(b.put(h('div', 'viewport', card), 520, 264, 520, 470), at[1] - 0.2, { rise: 50 });
      const readout = b.show(b.put(box('fact', h('span', '', '보이는 비율'), ratio), 520, 760, 520, 120), at[1]);
      b.on((t) => {
        const share = clamp((t - at[1] - 0.5) / (seen - at[1] - 0.5)) * 0.2 + seg(t, seen, seen + 1.2) * 0.8;
        setText(ratio, `${Math.round(share * 100)}%`);
        const isSeen = t >= seen;
        css(card, { transform: `translateY(${470 - share * 220 - seg(t, seen, seen + 1.2) * 110}px)`, opacity: 0.25 + 0.75 * seg(t, seen, seen + 0.6) });
        [card, readout].forEach((node) => node.classList.toggle('is-lit', isSeen && t < at[2]));
      });

      const low = picture('player/shots/b121581b91'), home = picture('video/shots/hero-light'), meter = h('b', 'mono');
      b.fade(low, pass); b.fade(home, top + 0.5);
      b.show(b.put(h('div', 'window', picture('player/shots/c01a72b27f'), low, home), 1120, 264, 700, 443), at[2] - 0.2, { rise: 50 });
      const scroll = b.lit(b.show(b.put(box('fact', h('span', '', '스크롤 위치'), meter), 1120, 760, 700, 120), at[2]), pass, top + 0.6);
      b.on((t) => { setText(meter, `${Math.round(lerp(lerp(0, 300, seg(t, at[2] + 0.2, pass, EASE.line)), 420, seg(t, pass, pass + 0.7)) * (1 - seg(t, top, top + 0.7)))}px`); css(scroll, {}); });
      const button = b.put(h('i', 'mark'), 1742, 646, 60, 60);
      b.on((t) => css(button, { opacity: pulse(t, pass, pass + 0.4, pass + 1.6) + pulse(t, top - 0.5, top, top + 0.4) }));
    },
  });

  /* ---- 1-4: 화면이 한 칸씩 넘어가고 상태 이름이 바뀐다 (word-relay-filmstrip) ---- */
  const STATES = [["'loading'", '불러오는 중', 'api-loading'], ["'success'", '카드 목록', 'api-ok'], ["'error'", '원인과 다시 시도 버튼', 'api-error'], ["'success'", '저장소가 0개일 때', 'api-empty']];
  answer('1-4', {
    cues: (at) => [...STATES.map((_, i) => [at[0] + 0.5 + i * 0.35, 'pop', i]), ...[2, 3, 4].flatMap((i) => [[at[i] - 0.25, 'move', i], [at[i] + 0.25, i === 3 ? 'error' : 'ok', 0, 0.8]])],
    build(b, at) {
      const W = 1000, H = 633, PITCH = H + 150, cuts = at.slice(2);
      const strip = b.put(h('div', 'strip'), 100, 210, W, 720);
      const frames = STATES.map(([, , name]) => h('div', 'window', picture(`video/shots/${name}`)));
      strip.append(...frames);
      b.fade(strip, at[0] - 0.2);
      b.on((t) => {
        const position = cuts.reduce((sum, cut) => sum + seg(t, cut - 0.3, cut + 0.3), 0);
        frames.forEach((node, i) => { const d = Math.min(1, Math.abs(i - position)); css(node, { left: '0', top: '40px', width: `${W}px`, height: `${H}px`, transform: `translateY(${(i - position) * PITCH}px) scale(${1 - 0.05 * d})`, opacity: 1 - 0.7 * d }); });
      });
      b.show(b.put(label('state.status', 40, 'mono'), 1180, 250, 640), at[0] - 0.1);
      STATES.forEach(([status, text], i) => {
        const row = b.show(b.put(box('status', h('code', '', status), h('span', '', text)), 1180, 326 + i * 142, 640, 122), at[0] + 0.5 + i * 0.35, { rise: 24 });
        b.lit(row, at[i + 1], at[i + 2]);
      });
    },
  });

  /* ---- 1-5: 실제 폼과, 글자를 치는 입력칸 (glass-pill-dictation-typing) ---- */
  const WRONG = 'abc', RIGHT = 'hong@example.com', KEY = 0.17;
  answer('1-5', {
    cues: (at) => [[at[0] + 0.3, 'click'], [at[0] + 0.5, 'error'], [at[1] + 0.2, 'pop', 2], ...[...WRONG].map((_, i) => [at[2] + 0.4 + i * 0.3, 'key', i]), [at[2] + 0.75, 'error', 0, 0.6], ...[...RIGHT].map((_, i) => [at[3] - 0.9 + i * KEY * 0.6, 'key', i]), [at[3] + 0.9, 'ok']],
    build(b, at) {
      const sent = at[0] + 0.45, wrong = at[2] + 0.7, retype = at[3] - 0.9, right = retype + RIGHT.length * KEY * 0.6 + 0.1;
      const shots = [['64d155c9be', 0], ['e0517733bc', sent], ['9a006006d7', wrong], ['81689d5849', right]].map(([name, from]) => { const node = picture(`player/shots/${name}`); if (from) b.fade(node, from, Infinity, 0.2); return node; });
      const view = b.show(b.put(h('div', 'window crop', ...shots), 100, 210, 800, 720), at[0] - 0.4, { rise: 50 });
      css(view, { background: '#f8f5ef' });
      /* 화면 캡처 사이에 치는 글자를 같은 입력칸 자리에 이어서 보여 준다 */
      const field = b.put(h('p', 'field'), 136, 492, 576, 46);
      const focus = b.put(h('i', 'mark square'), 124, 296, 702, 82);
      b.on((t) => css(focus, { opacity: pulse(t, at[1], at[1] + 0.4, at[1] + 3) }));
      const { noName, noMail, badMail, noMessage } = DATA.text;
      const cells = [['이름', noName], ['이메일', noMail], ['메시지', noMessage]].map(([name, text], i) => {
        const value = h('b', '', '');
        const node = b.show(b.put(box('state', h('span', '', name), value), 960, 256 + i * 112, 860, 92), at[0] - 0.2 + i * 0.1);
        b.on((t) => setText(value, t < sent ? '검사 전' : i !== 1 || t < wrong ? text : t < right ? badMail : '오류 없음'));
        b.on((t) => { const isFine = i === 1 && t >= right; node.classList.toggle('is-bad', t >= sent && !isFine); node.classList.toggle('is-good', isFine); });
        return node;
      });
      b.show(b.put(label('formState.errors', 32, 'mono muted'), 960, 204, 860), at[0] - 0.3);
      const text = h('span'), caret = h('i', 'caret'), glow = h('i', 'pill-glow'), sign = h('span', 'pill-button', '@');
      const pill = b.put(h('div', 'pill', glow, h('p', '', text, caret), sign), 960, 700, 860, 130);
      b.show(b.put(label('이메일 입력', 32, 'muted'), 960, 640, 860), at[2] - 0.2);
      b.on((t) => {
        const p = seg(t, at[2] - 0.2, at[2] + 0.4, EASE.snappy), isRight = t >= right;
        css(pill, { opacity: seg(t, at[2] - 0.2, at[2]), transform: `scale(${lerp(1.15, 1, p)})` });
        css(field, { visibility: t >= at[2] + 0.4 && t < right + 0.2 ? 'visible' : 'hidden' });
        setText(text, t < retype ? typed(WRONG, t, at[2] + 0.4, 0.3) : typed(RIGHT, t, retype, KEY * 0.6));
        setText(field, text.textContent);
        css(glow, { opacity: 1 - seg(t, retype, right) });
        css(caret, { visibility: t < right + 0.4 ? 'visible' : 'hidden' });
        setText(sign, isRight ? '✓' : '@');
        css(sign, { backgroundColor: isRight ? '#e6f1e8' : '#b8602a', borderColor: isRight ? '#286a40' : '#b8602a', color: isRight ? '#286a40' : '#fdfcf9' });
        cells[1].classList.toggle('is-lit', t >= at[2] && t < at[3] + 2);
      });
    },
  });
})();
