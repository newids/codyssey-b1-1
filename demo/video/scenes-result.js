/* 연결, 결과, 배포. 구역 제목의 괄호가 참고한 video-shotcraft 레시피 이름이다. */
(() => {
  const { F, EASE, clamp, lerp, seg, pulse, mix, h, svg, css, place, shot, reveal, define } = window.FILM;

  /* ---- 연결: 정적인 페이지가 뒤집히고 JS 파일 일곱 개가 동시에 이어진다 (integration-hub-map) ---- */
  const MODULES = [['theme.js', '다크 모드'], ['nav.js', '햄버거 메뉴'], ['typing.js', '타이핑 효과'], ['github.js', 'GitHub API'], ['contactForm.js', '폼 검증'], ['reveal.js', '스크롤 애니메이션'], ['scrollTop.js', '‘맨 위로’ 버튼']];
  const HUB = { x: 960, y: 500, w: 560, h: 380 }, CARD = { w: 360, h: 116 };
  const SPOTS = [[300, 290], [300, 500], [300, 710], [1620, 290], [1620, 500], [1620, 710], [960, 830]];
  const FLIP = 3.8, FLIP_LEN = 35 * F, JOIN = FLIP + FLIP_LEN + 3 * F, PIPE = JOIN + 10 * F;
  const EDGE = FLIP + FLIP_LEN * (1 - Math.cbrt(0.5)); // 카드가 옆면을 보이는 순간
  const pipePath = ([x, y]) => {
    if (x === HUB.x) return `M${x} ${y - CARD.h / 2} L${x} ${HUB.y + HUB.h / 2}`;
    const side = x < HUB.x ? 1 : -1, from = x + side * CARD.w / 2, to = HUB.x - side * HUB.w / 2, end = HUB.y + (y - HUB.y) * 0.5;
    return `M${from} ${y} C${from + side * 100} ${y} ${to - side * 100} ${end} ${to} ${end}`;
  };

  define({
    name: '연결', phase: '연결', title: '한 페이지로 합친다', file: '<script defer>', dur: 13.8,
    cues: [[FLIP, 'whoosh'], ...MODULES.map((_, i) => [JOIN + i * 0.02, 'pop', i, 0.4]), [PIPE, 'thud', 2], [PIPE, 'chime', 5]],
    caps: [[0.5, 'HTML과 CSS만 쓰면 정적인 페이지입니다.'], [FLIP + 0.5, 'JS 파일 일곱 개를 defer로 연결하면 페이지에 동작이 추가됩니다.'], [FLIP + 5.5, '파일마다 기능 하나만 담고 다른 파일의 변수를 쓰지 않습니다.']],
    build(root) {
      const lines = SPOTS.map((spot) => ['tube', 'core', 'flow-light'].map((name) => svg('path', { class: name, d: pipePath(spot), pathLength: 1 })));
      const board = svg('svg', { class: 'pipes', viewBox: '0 0 1920 1080' }, ...lines.flat());
      const front = h('div', 'face front', h('p', '', 'index.html'), h('p', '', 'css/style.css'), h('span', '', '구조와 색'));
      const badge = h('span', '', 'JS 파일 7개 연결됨');
      const back = h('div', 'face back', h('p', '', '움직이는'), h('p', '', '포트폴리오'), badge);
      const card = h('div', 'flip', front, back), flash = h('i', 'flash');
      const holder = place(h('div', 'flip-camera', card, flash), HUB.x - HUB.w / 2, HUB.y - HUB.h / 2, HUB.w, HUB.h);
      const icons = MODULES.map(([file, role], i) => place(h('div', 'module', h('code', '', file), h('span', '', role)), SPOTS[i][0] - CARD.w / 2, SPOTS[i][1] - CARD.h / 2, CARD.w, CARD.h));
      root.append(board, holder, ...icons);
      return (t) => {
        const turn = 180 * seg(t, FLIP, FLIP + FLIP_LEN, EASE.outCubic), windup = -8 * pulse(t, FLIP - 0.45, FLIP - 0.1, FLIP + 0.06);
        const breath = 1 + 0.012 * Math.sin((t - PIPE) * 2.4) * seg(t, PIPE + 0.5, PIPE + 1.2);
        css(holder, { opacity: seg(t, 0.2, 0.6) });
        css(card, { transform: `rotateY(${turn + windup}deg) scale(${lerp(0.94, 1, seg(t, 0.2, 0.7, EASE.out)) * breath})` });
        css(flash, { opacity: pulse(t, EDGE - F, EDGE + F, EDGE + 4 * F) });
        /* 첫 박자에 카드 일곱 장, 둘째 박자에 관 일곱 개가 동시에 나온다 */
        const pop = clamp((t - JOIN) / (10 * F));
        icons.forEach((node) => css(node, { opacity: seg(t, JOIN, JOIN + 0.1), transform: `scale(${pop ? EASE.back(pop) : 0})` }));
        const grow = seg(t, PIPE, PIPE + 9 * F, EASE.out), stream = seg(t, PIPE + 0.35, PIPE + 0.6);
        lines.forEach(([tube, core, light], i) => {
          [tube, core].forEach((path) => css(path, { strokeDasharray: `${grow} 2`, opacity: grow > 0 ? 1 : 0 }));
          css(light, { opacity: stream, strokeDasharray: '0.12 0.38', strokeDashoffset: String(-(t * 0.55 + i * 0.13)) });
        });
        reveal(badge, t, PIPE + 0.4, { rise: 16 });
      };
    },
  });

  /* ---- 결과: 실제 화면이 한 칸씩 넘어가고 동사가 바뀐다 (word-relay-filmstrip) ---- */
  const REEL = { x: 100, w: 900, h: 570, gap: 90, cy: 540 };
  const PROOFS = [
    { verb: '불러옵니다', say: 'GitHub 저장소를 불러와 카드로 보여 줍니다.', note: 'GitHub 저장소를 카드와 언어 필터로', images: ['api-ok'] },
    { verb: '유지합니다', say: '새로고침해도 다크 모드를 유지합니다.', note: '새로고침해도 그대로인 다크 모드', images: ['hero-dark'], isDark: true },
    { verb: '표시합니다', say: '무엇을 고쳐야 하는지 바로 표시합니다.', note: '무엇을 고쳐야 하는지 입력칸 바로 아래에', images: ['form-error'] },
    { verb: '맞춰집니다', say: '어떤 화면 폭에도 맞춰집니다.', note: '320px부터 1440px까지 가로 스크롤 없이', images: ['w375', 'phone-projects', 'phone-contact'], isDark: true },
  ];
  const CUT = PROOFS.map((_, i) => i * 2.7), PITCH = REEL.h + REEL.gap;

  define({
    name: '결과', dur: CUT.at(-1) + 3.3, caps: [],
    cues: CUT.flatMap((cut, i) => [...(i ? [[cut - 8 * F, 'move']] : []), [cut + (i ? 7 * F : 0.55), 'chime', i * 2, 0.7]]),
    voices: PROOFS.map(({ say }, i) => [CUT[i] + 0.4, say]),
    build(root) {
      const cards = PROOFS.map(({ images, isDark }) => {
        const veil = h('i', 'veil');
        return { veil, node: place(h('div', `proof${isDark ? ' dark' : ''}${images.length > 1 ? ' phones' : ''}`, ...images.map((name) => shot(name)), veil), REEL.x, REEL.cy - REEL.h / 2, REEL.w, REEL.h) };
      });
      const leader = place(h('i', 'leader'), REEL.x + REEL.w, REEL.cy - 2, 120, 4);
      const stem = place(h('p', 'relay-stem', '이 페이지는'), 1150, REEL.cy - 130, 700, 130);
      const words = PROOFS.map(({ verb }) => {
        const letters = [...verb].map((ch) => h('span', '', ch));
        return { node: place(h('p', 'relay-word', ...letters), 1150, REEL.cy, 740, 140), letters };
      });
      const notes = PROOFS.map(({ note }, i) => ({ index: place(h('p', 'relay-index', `${i + 1} / ${PROOFS.length}`), 1154, REEL.cy - 210, 300), note: place(h('p', 'relay-note', note), 1154, REEL.cy + 176, 660) }));
      root.append(...cards.map(({ node }) => node), leader, stem, ...words.map(({ node }) => node), ...notes.flatMap(({ index, note }) => [index, note]));
      return (t) => {
        /* 동사가 바뀌는 순간에만 정확히 한 칸 움직인다 */
        const position = CUT.slice(1).reduce((sum, cut) => sum + seg(t, cut - 8 * F, cut + 10 * F), 0);
        const enter = seg(t, 0.05, 0.6, EASE.out);
        cards.forEach(({ node, veil }, i) => {
          const d = Math.min(1, Math.abs(i - position));
          css(node, { opacity: enter, transform: `translateY(${(i - position) * PITCH + (1 - enter) * 80}px) scale(${1 - 0.06 * d})`, filter: d > 0.02 ? `blur(${3 * d}px)` : 'none' });
          css(veil, { opacity: 0.68 * d });
        });
        const now = CUT.findLastIndex((cut) => t >= cut), next = CUT[now + 1] ?? Infinity;
        const line = Math.min(seg(t, CUT[now] + 10 * F, CUT[now] + 26 * F), 1 - seg(t, next - 8 * F, next - 2 * F));
        css(leader, { transform: `scaleX(${line})` });
        reveal(stem, t, 0.3);
        words.forEach(({ node, letters }, i) => {
          const start = CUT[i] + (i ? 7 * F : 0.55), end = CUT[i + 1] ?? Infinity;
          const isSeen = t >= start && t < end;
          css(node, { visibility: isSeen ? 'visible' : 'hidden', color: mix('#b8602a', '#8d8a83', seg(t, end - 14 * F, end - 7 * F)) });
          const leave = seg(t, end - 8 * F, end, EASE.fall);
          letters.forEach((letter, j) => css(letter, { transform: `translateY(${((1 - seg(t, start + j * 1.4 * F, start + (j * 1.4 + 16) * F, EASE.out)) - leave) * 105}%)` }));
          const label = seg(t, start, start + 0.3) * (1 - seg(t, end - 10 * F, end - 2 * F));
          css(notes[i].index, { opacity: label });
          css(notes[i].note, { opacity: label });
        });
      };
    },
  });

  /* ---- Phase 6~7: 배포하고 확인한다 ---- */
  const PUSH = 'git push origin main', PUSHED = 0.7 + PUSH.length * 2 * F, LIVE = PUSHED + 0.9;
  const FACTS = [['외부 라이브러리', '0개'], ['이벤트, 상태, 화면으로 이어지는 흐름', '4개'], ['평가 문항', '15개를 시연 재생기로 확인']];

  define({
    name: '배포', tone: 'ink', dur: 11.4, wipe: true,
    cues: [[0, 'whoosh'], ...[...PUSH].map((_, i) => [0.7 + (i + 1) * 2 * F, 'key', i]), [LIVE, 'shimmer']],
    caps: [[0.4, 'main에 올리면 GitHub Pages로 배포됩니다.'], [LIVE + 1.2, '순수 HTML, CSS, JavaScript로 만든 포트폴리오가 완성됐습니다.']],
    build(root) {
      const typed = h('span'), caret = h('i', 'caret');
      const prompt = place(h('p', 'prompt', h('b', '', '$ '), typed, caret), 160, 190, 1000);
      const url = place(h('p', 'live-url', 'newids.github.io/codyssey-b1-1'), 160, 330, 1600);
      const phase = place(h('p', 'live-phase', 'Phase 6 · 7   배포와 문서'), 160, 130, 900);
      const list = place(h('dl', 'finish', ...FACTS.map(([name, value]) => h('div', '', h('dt', '', name), h('dd', '', value)))), 160, 530, 860);
      const view = place(h('div', 'window', shot('hero-light')), 1120, 500, 680, 680 * 760 / 1200);
      root.append(phase, prompt, url, list, view);
      return (t) => {
        reveal(phase, t, 0.2);
        typed.textContent = PUSH.slice(0, Math.floor(clamp((t - 0.7) / (PUSHED - 0.7)) * PUSH.length + 1e-6));
        css(caret, { visibility: t < PUSHED + 0.5 ? 'visible' : 'hidden' });
        reveal(url, t, LIVE, { rise: 50, length: 0.7 });
        [...list.children].forEach((node, i) => reveal(node, t, LIVE + 1.1 + i * 0.25));
        reveal(view, t, LIVE + 0.5, { rise: 70, length: 0.9 });
      };
    },
  });
})();
