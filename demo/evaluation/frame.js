/* 평가 답변 영상의 틀: 시각 계산, 질문 카드, 장면을 그리는 도구. 그리기 함수는 ../video/engine.js를 함께 쓴다. */
window.ANSWER = (() => {
  const { F, EASE, clamp, seg, h, css, place, reveal, setText, define } = window.FILM;
  const { groups, mixes, items, intro, closing } = window.EVALUATION;
  const DATA = window.EVALUATION_DATA, VOICE = window.EVALUATION_VOICE ?? {};
  const GAP = 0.5, TAIL = 1.4, LIFT = 0.5; // 문장 사이, 마지막 문장 뒤, 질문 카드가 올라가는 시간(초)
  const ASK_AT = 0.9, READ_PER_LETTER = 0.085;
  /** 음성을 아직 만들지 않은 문장은 글자 수로 어림한다. 소리를 만들 때는 늘 실제 길이를 쓴다. */
  const seconds = (text) => VOICE[text]?.[1] ?? text.length * 0.13;
  const round = (value) => Math.round(value * 100) / 100;

  /** 문장마다 시작 시각을 정한다. 음성 길이가 바뀌면 화면도 따라간다. */
  function schedule(lines, start) {
    const at = lines.reduce((list, text, i) => [...list, i ? round(list[i - 1] + seconds(lines[i - 1]) + GAP) : round(start)], []);
    return { at, end: round(at.at(-1) + seconds(lines.at(-1)) + TAIL) };
  }

  /** 장면 하나에 요소를 놓고, 시각마다 할 일을 모아 둔다 */
  function board(root) {
    const steps = [], litTimes = new Map();
    const on = (step) => { steps.push(step); };
    const put = (node, x, y, w, height) => { root.append(place(node, x, y, w, height)); return node; };
    const show = (node, at, options) => { on((t) => reveal(node, t, at, options)); return node; };
    /** from~until 동안만 진하게 칠한다. 한 요소에 여러 번 불러 구간을 더할 수 있다. */
    const lit = (node, from, until = Infinity) => {
      if (!litTimes.has(node)) on((t) => node.classList.toggle('is-lit', litTimes.get(node).some(([start, end]) => t >= start && t < end)));
      litTimes.set(node, [...(litTimes.get(node) ?? []), [from, until]]);
      return node;
    };
    const fade = (node, from, until = Infinity, length = 0.35) => { on((t) => css(node, { opacity: seg(t, from, from + length) * (1 - seg(t, until, until + length)) })); return node; };
    return { root, on, put, show, lit, fade, update: (t) => steps.forEach((step) => step(t)) };
  }
  const label = (text, size, className = '') => css(h('p', `label ${className}`, text), { fontSize: `${size}px` });
  const picture = (name, className = 'shot') => { const node = h('img', className); node.src = `../${name}.webp`; node.alt = ''; return node; };
  /** 저장소의 코드 조각. 파일 이름과 행 번호를 함께 보여 준다 */
  function code(name, size = 24, letters = 200) {
    const { file, line, lines } = DATA.code[name];
    const rows = lines.map((text, i) => h('li', '', h('i', '', String(line + i)), h('code', '', text.length > letters ? `${text.slice(0, letters)} …` : text)));
    const node = css(h('div', 'source', h('p', '', `${file}:${line}`), h('ol', '', ...rows)), { fontSize: `${size}px` });
    return { node, rows, find: (part) => rows[lines.findIndex((text) => text.includes(part))] };
  }
  const box = (className, ...kids) => h('div', `box ${className}`, ...kids);
  /** 글자를 하나씩 친다 */
  const typed = (text, t, at, each) => text.slice(0, Math.floor(clamp((t - at) / each, 0, text.length) + 1e-6));

  function questionCard({ id, question }, until) {
    const group = Number(id[0]), order = items.findIndex((item) => item.id === id);
    const small = place(h('p', 'ask-group', `${group}  ${groups[group - 1]}`), 160, 170, 900);
    const number = place(h('p', 'ask-number', id), 152, 230, 900);
    const text = place(h('p', 'ask-text', question), 160, 530, 1600);
    const dots = place(h('ol', 'ask-dots', ...items.map((_, i) => h('li', i === order ? 'now' : i < order ? 'done' : ''))), 160, 900, 1200);
    const card = h('div', 'ask', small, number, text, dots, place(h('p', 'ask-count', `${order + 1} / ${items.length}`), 1460, 882, 300));
    const update = (t) => {
      [small, number, text].forEach((node, i) => reveal(node, t, 0.35 + i * 0.12, { rise: 40 }));
      css(card, { visibility: t < until ? 'visible' : 'hidden', clipPath: `inset(0 0 ${seg(t, until - LIFT, until) * 100}% 0)` });
    };
    return { card, update };
  }

  /** 평가 문항 하나. build(b, at, end)는 답변 화면을 그리고 cues(at, end)는 효과음을 돌려준다. at[i]는 i번째 문장이 시작하는 시각이다. */
  function answer(id, { cues, build }) {
    const item = items.find((other) => other.id === id);
    const cardEnd = round(Math.max(ASK_AT + seconds(item.ask) + 0.9, 2 + item.question.length * READ_PER_LETTER));
    const { at, end } = schedule(item.lines, cardEnd + 0.45);
    define({
      name: id, mix: mixes[id[0] - 1], dur: end, wipe: true, hold: true, cardEnd,
      caps: item.lines.map((text, i) => [at[i], text]), voices: [[ASK_AT, item.ask], ...item.lines.map((text, i) => [at[i], text])],
      cues: [[0, 'whoosh'], [cardEnd - LIFT, 'move', 0, 0.8], ...cues(at, end)],
      build(root) {
        const b = board(root), { card, update } = questionCard(item, cardEnd);
        b.put(h('p', 'topic', h('b', '', id), item.question), 100, 62, 1720);
        if (item.note) b.put(h('p', 'note', item.note), 960, 1030, 860);
        build(b, at, end);
        root.append(card);
        return (t) => { b.update(t); update(t); };
      },
    });
  }
  return { F, EASE, DATA, items, groups, intro, closing, schedule, board, label, picture, code, box, typed, answer, setText };
})();
