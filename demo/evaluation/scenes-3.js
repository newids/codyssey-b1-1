/* 문항 3-1 ~ 3-4. 구역 제목의 괄호가 참고한 video-shotcraft 레시피 이름이다. */
(() => {
  const { F, EASE, clamp, lerp, seg, pulse, h, svg, css, setText } = window.FILM;
  const { DATA, label, picture, code, box, answer } = window.ANSWER;
  const { repos, text } = DATA;

  /* ---- 3-1: 이벤트, 상태, 화면이 차례로 켜지고 코드의 같은 줄이 함께 켜진다 ---- */
  answer('3-1', {
    cues: (at) => [[at[0] + 1.6, 'click'], [at[1] + 0.2, 'move'], [at[1] + 0.5, 'ok'], [at[2] + 0.2, 'whoosh', 0, 0.8], [at[3], 'chime', 3]],
    build(b, at) {
      const steps = [['이벤트', '테마 버튼 클릭', at[0]], ['상태', "data-theme, 저장값 = 'dark'", at[1]], ['화면', 'CSS 변수의 값이 바뀜', at[2]]];
      steps.forEach(([name, value, start], i) => {
        b.lit(b.show(b.put(box('step', h('span', '', name), h('b', '', value)), 100 + i * 600, 204, 520, 150), at[0] - 0.3 + i * 0.15), start, steps[i + 1]?.[2] ?? at[3]);
        if (i) b.fade(b.put(label('→', 52, 'accent center'), 20 + i * 600, 240, 80), start - 0.1);
      });
      const { node, find } = code('clickTheme', 24);
      b.show(b.put(node, 100, 392, 1010, 366), at[0]);
      b.lit(find('addEventListener'), at[0], at[1]);
      [["const nextTheme", at[1]], ['applyTheme(', at[1] + 1], ['localStorage', at[1] + 1]].forEach(([part, start]) => b.lit(find(part), start, at[2]));
      const dark = picture('video/shots/hero-dark'), turn = at[2] + 0.2;
      b.show(b.put(h('div', 'window', picture('video/shots/hero-light'), dark), 1150, 392, 670, 424), at[0] + 0.1, { rise: 50 });
      b.on((t) => css(dark, { clipPath: `circle(${seg(t, turn, turn + 1) * 800}px at 613px 20px)` }));
      const mark = b.put(h('i', 'mark'), 1739, 388, 48, 48);
      b.on((t) => css(mark, { opacity: pulse(t, at[0] + 1.1, at[0] + 1.6, at[0] + 2.6) }));
      const token = DATA.tokens[0], value = h('b', '', token.light);
      const row = b.show(b.put(box('state', h('code', '', token.name), value), 1150, 840, 670, 88), at[2] - 0.1);
      b.on((t) => setText(value, t < turn + 0.4 ? token.light : token.dark));
      b.lit(row, turn + 0.4);
      b.show(b.put(label('JS가 바꾸는 것: 속성과 저장값', 32, 'chip'), 100, 800, 640), at[3], { rise: 16 });
    },
  });

  /* ---- 3-2: 코드의 줄과 갈림길을 함께 따라간다 ---- */
  answer('3-2', {
    cues: (at) => [[at[0] + 0.4, 'pop', 0], [at[1] + 0.3, 'move'], [at[1] + 3, 'error', 0, 0.7], [at[2] + 0.3, 'chime', 2], [at[3] + 0.4, 'error'], [at[3] + 1.6, 'pop', 3], [at[3] + 2, 'pop', 4]],
    build(b, at) {
      const { node, find } = code('loadRepos', 21, 66);
      b.show(b.put(node, 100, 204, 1110, 728), at[0] - 0.3);
      [["status: 'loading'", 0], ['await fetch', 0], ['!response.ok', 1], ['throw new Error', 1], ['response.json', 2], ['data.filter', 2], ["status: 'success'", 2], ['catch (error)', 3], ['instanceof TypeError', 3], ['const errorMessage', 3], ["status: 'error'", 3]]
        .forEach(([part, i]) => b.lit(find(part), at[i], at[i + 1]));
      const card = (name, status, y, start, end) => b.lit(b.show(b.put(box('outcome', h('code', '', status), h('span', '', name)), 1270, y, 550, 110), start), start + 0.1, end);
      card('응답을 기다림', "'loading'", 204, at[0], at[1]);
      card('response.ok 검사', '403, 404 → throw', 344, at[1] + 0.3, at[2]);
      card('목록과 상태를 함께 저장', "'success'", 484, at[2], at[3]);
      card('문구를 정해 저장', "'error'", 624, at[3], Infinity);
      [['네트워크 오류', text.offline, 1.4], ['HTTP 403', text.limit, 1.8]].forEach(([name, message, late], i) => b.show(b.put(h('p', 'message', h('b', '', name), h('span', '', message)), 1270, 762 + i * 88, 550), at[3] + late, { rise: 16 }));
    },
  });

  /* ---- 3-3: 저장소가 단계마다 걸러지고 카드가 된다 (list-stack-press) ---- */
  const RAW = [repos.shown[0], { name: 'fork한 저장소', isFork: true }, repos.shown[3], repos.shown[5], { name: 'fork한 저장소', isFork: true }, repos.shown[7]];
  answer('3-3', {
    cues: (at) => [...RAW.map((_, i) => [at[0] - 0.1 + i * 0.1, 'thud', i, 0.5]), [at[0] + 1.6, 'move'], ...[0, 1, 2, 3, 4, 5].map((i) => [at[1] + 1 + i * 0.12, 'thud', i, 0.6]), [at[2] + 0.4, 'pop', 2], [at[2] + 1.4, 'chime', 2], [at[3] + 0.5, 'whoosh', 0, 0.6], [at[3] + 1.2, 'ok']],
    build(b, at) {
      const X = (i) => 100 + i * 440, W = 400;
      [['1. fork 빼기', text.own], ['2. 고르고 자르기', text.slice], ['3. 카드로 바꾸기', text.map], ['4. 이어서 넣기', `${text.map}\n${text.join}`]].forEach(([name, source], i) => {
        const head = b.show(b.put(box('stage-head', h('b', '', name), h('code', '', source)), X(i), 204, W, 160), at[i] - 0.2);
        b.lit(head, at[i], at[i + 1]);
      });
      const chip = ({ name, language, isFork }) => h('div', `chip-row${isFork ? ' is-fork' : ''}`, h('b', '', name), h('span', '', isFork ? 'fork' : language));
      const gone = at[0] + 1.6, land = (i) => at[1] + 1 + i * 0.12;
      RAW.forEach((repo, i) => {
        const node = b.put(chip(repo), X(0), 392 + i * 74, W, 62), rank = RAW.slice(0, i).filter(({ isFork }) => !isFork).length;
        b.on((t) => css(node, { opacity: seg(t, at[0] - 0.3 + i * 0.1, at[0] + i * 0.1) * (repo.isFork ? 1 - seg(t, gone, gone + 0.5) : 1), transform: `translate(${repo.isFork ? -60 * seg(t, gone, gone + 0.5) : 0}px, ${repo.isFork ? 0 : -(i - rank) * 74 * seg(t, gone + 0.4, gone + 0.9)}px)` }));
      });
      repos.shown.slice(0, 6).forEach((repo, i) => {
        const node = b.put(chip(repo), X(1), 392 + i * 74, W, 62);
        b.on((t) => { const p = clamp((t - land(i) + 0.5) / 0.5); css(node, { opacity: p, transform: `translate(${-200 * (1 - EASE.out(p))}px, ${i < 5 ? 5 * pulse(t, land(i + 1), land(i + 1) + 4 * F, land(i + 1) + 10 * F) : 0}px)` }); });
      });
      b.show(b.put(label(`${repos.total}개 중 ${repos.shown.length}개`, 34, 'chip'), X(1), 852, 300), at[1] + 1.9, { rise: 16 });
      const [first] = repos.shown;
      b.show(b.put(box('object', h('code', '', `{ name: '${first.name}',`), h('code', '', `  language: '${first.language}',`), h('code', '', '  … }')), X(2), 392, W, 170), at[2] + 0.3);
      b.fade(b.put(label('↓', 54, 'accent center'), X(2), 566, W), at[2] + 1);
      b.show(b.put(box('mini-card', h('small', '', first.date), h('b', '', first.name), h('span', '', first.language)), X(2), 652, W, 190), at[2] + 1.3);
      const view = b.show(b.put(h('div', 'window tall', picture('video/shots/api-ok')), X(3), 392, W, 440), at[3] + 0.5, { rise: 50 });
      css(view, { background: '#f8f5ef' });
      b.show(b.put(label(`state.repos: ${repos.total}개 그대로`, 32, 'chip'), 1340, 852, 480), at[3] + 2.2, { rise: 16 });
    },
  });

  /* ---- 3-4: 위는 한 줄, 아래는 격자. 폭을 줄이면 브라우저 계산식대로 열이 바뀐다 ---- */
  const MIN = 280, GAP = 20, SCALE = 0.86;
  answer('3-4', {
    cues: (at) => [[at[0], 'pop', 0], [at[1] + 0.4, 'move'], [at[1] + 0.9, 'ok'], ...[0, 1, 2, 3, 4, 5].map((i) => [at[2] + i * 0.08, 'pop', i, 0.6]), [at[3] + 1.1, 'move', 1], [at[3] + 2.6, 'move', 3]],
    build(b, at) {
      const nav = code('navbar', 20), grid = code('grid', 20);
      b.show(b.put(label('Flexbox  한 줄', 36, 'bold'), 100, 200, 600), at[0] - 0.2);
      b.show(b.put(h('div', 'demo-bar'), 100, 262, 940, 104), at[0]);
      const parts = ['로고', 'About', 'Skills', 'Projects', 'Contact'].map((name) => b.put(h('i', 'demo-cell', name), 0, 282, name === '로고' ? 130 : 128, 64));
      b.on((t) => { const spread = seg(t, at[1] + 0.4, at[1] + 0.9, EASE.back); parts.forEach((node, i) => css(node, { left: `${120 + (i ? 144 + (i - 1) * 140 + spread * 210 : 0)}px`, opacity: seg(t, at[0] + 0.1 + i * 0.06, at[0] + 0.4 + i * 0.06) })); });
      const space = b.put(label('남는 공간', 26, 'accent center'), 258, 380, 206);
      b.on((t) => css(space, { opacity: seg(t, at[1] + 0.9, at[1] + 1.2) }));
      b.show(b.put(nav.node, 1100, 200, 720, 352), at[0]);
      b.lit(nav.find('display: flex'), at[0], at[1]); b.lit(nav.find('space-between'), at[1], at[2]);

      b.show(b.put(label('Grid  행과 열', 36, 'bold'), 100, 470, 600), at[2] - 0.2);
      const frame = b.show(b.put(h('div', 'demo-grid'), 100, 532, 940, 396), at[2]);
      const cells = Array.from({ length: 6 }, (_, i) => { const node = h('i', 'demo-cell', `카드 ${i + 1}`); frame.append(node); return node; });
      const badge = b.show(b.put(label('', 34, 'mono chip'), 1100, 862, 460), at[3] - 0.1, { rise: 16 });
      const layout = (width) => { const columns = Math.max(1, Math.floor((width + GAP) / (MIN + GAP))); return { columns, w: (width - GAP * (columns - 1)) / columns }; };
      const widthAt = (t) => lerp(lerp(1040, 700, seg(t, at[3] + 0.6, at[3] + 1.6)), 340, seg(t, at[3] + 2.2, at[3] + 3.1));
      b.on((t) => {
        const width = widthAt(t), { columns, w } = layout(width), rows = Math.ceil(cells.length / columns), tall = Math.min(170, (356 - 12 * (rows - 1)) / rows);
        css(frame, { width: `${width * SCALE + 46}px` });
        cells.forEach((node, i) => css(node, { left: `${22 + (i % columns) * (w + GAP) * SCALE}px`, top: `${18 + Math.floor(i / columns) * (tall + 12)}px`, width: `${w * SCALE}px`, height: `${tall}px`, opacity: seg(t, at[2] + i * 0.08, at[2] + 0.3 + i * 0.08) }));
        setText(badge, `폭 ${Math.round(width)}px → ${columns}열`);
      });
      b.show(b.put(grid.node, 1100, 576, 720, 264), at[2]);
      b.lit(grid.find('display: grid'), at[2], at[3]); b.lit(grid.find('auto-fit'), at[3]);
    },
  });
})();
