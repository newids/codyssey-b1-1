/* 문항 4-1, 4-2. 구역 제목의 괄호가 참고한 video-shotcraft 레시피 이름이다. */
(() => {
  const { F, EASE, clamp, lerp, seg, pulse, h, css, setText } = window.FILM;
  const { DATA, label, picture, code, box, answer } = window.ANSWER;
  const { counts, text } = DATA;
  const example = (lines, size = 25) => css(h('div', 'source', h('p', '', '비교용 예시'), h('ol', 'plain', ...lines.map((line) => h('li', '', h('code', '', line))))), { fontSize: `${size}px` });

  /* ---- 4-1: 같은 변경을 두 방식으로 한다 ---- */
  answer('4-1', {
    cues: (at) => [[at[0] + 0.3, 'pop', 0], [at[1] + 0.3, 'error'], [at[2] + 0.4, 'move'], [at[2] + 1.6, 'chime', 3], [at[3] + 0.3, 'ok']],
    build(b, at) {
      const changed = at[1] + 0.3, fixed = at[2] + 1.6;
      [['낱개 변수', 100, at[0]], ['state 객체와 setState', 1000, at[2]]].forEach(([name, x, start]) => b.show(b.put(label(name, 38, 'bold'), x, 200, 820), start - 0.2));
      const loose = example(["let status = 'loading';", "status = 'success';", '// render()를 부르지 않음']);
      b.show(b.put(loose, 100, 264, 820, 210), at[0]);
      b.lit(loose.querySelectorAll('li')[2], at[0] + 2, at[2]);
      const set = code('setState', 25), save = code('save', 24);
      b.show(b.put(set.node, 1000, 264, 820, 238), at[2]);
      b.lit(set.find('render()'), at[2] + 0.6, at[3]);
      b.show(b.put(save.node, 1000, 518, 820, 108), at[3] - 0.1);
      b.lit(save.rows[0], at[3] + 0.2);
      const pair = (x, start, valueAt, okAt) => {
        const value = h('b', '', "'loading'"), row = b.show(b.put(box('state', h('code', '', 'status'), value), x, 646, 330, 100), start), ok = picture('video/shots/api-ok');
        b.on((t) => setText(value, t < valueAt ? "'loading'" : "'success'"));
        b.lit(row, valueAt, valueAt + 2);
        b.show(b.put(h('div', 'window', picture('video/shots/api-loading'), ok), x + 360, 646, 450, 285), start, { rise: 40 });
        b.on((t) => css(ok, { opacity: Number.isFinite(okAt) ? seg(t, okAt, okAt + 0.3) : 0 }));
      };
      pair(100, at[0] + 0.3, changed, Infinity);
      pair(1000, at[2] + 0.2, fixed - 0.2, fixed);
      b.show(b.put(label('화면은 그대로', 30, 'chip bad'), 100, 770, 330), changed + 0.6, { rise: 16 });
      b.show(b.put(label('화면도 바뀜', 30, 'chip good'), 1000, 770, 330), fixed + 0.3, { rise: 16 });
    },
  });

  /* ---- 4-2: 규칙이 좁은 화면 위에 한 겹씩 쌓인다 (list-stack-press) ---- */
  const LAYERS = [['기본', '375px', `.hero-inner { ${text.column} }`, 'w375', 0, 0.4], ['768px부터', '768px', '.nav-toggle { display: none; }', 'w768', 1, 0.3], ['1024px부터', '1024px', `.hero-inner { ${text.hero} }`, 'w1024', 1, 1.8]];
  answer('4-2', {
    cues: (at) => [...LAYERS.map(([, , , , line, late], i) => [at[line] + late, 'thud', i * 2]), [at[2] + 0.4, 'error', 0, 0.7], [at[2] + 1.4, 'pop', 1], [at[3] + 0.4, 'chime', 4]],
    build(b, at) {
      const lands = LAYERS.map(([, , , , line, late]) => at[line] + late), H = 148;
      LAYERS.forEach(([name, , rule], i) => {
        const row = b.put(box('layer-card', h('b', '', name), h('code', '', rule)), 100, 548 - i * (H + 18), 960, H);
        b.on((t) => {
          const p = clamp((t - lands[i] + 0.6) / 0.6), z = 1 - EASE.out(p), press = lands.slice(i + 1).reduce((sum, land) => sum + 8 * pulse(t, land, land + 4 * F, land + 10 * F), 0);
          css(row, { opacity: seg(p, 0, 0.3), transform: `translateY(${-200 * z + press}px) scale(${1 + 0.04 * z})`, boxShadow: `0 ${lerp(2, 40, z)}px ${lerp(5, 60, z)}px rgb(29 34 45 / ${lerp(0.06, 0.22, z)})` });
          row.classList.toggle('is-lit', t >= lands[i] && t < (lands[i + 1] ?? at[2]));
        });
      });
      const shots = LAYERS.map(([, , , name], i) => { const node = picture(`video/shots/${name}`); if (i) b.fade(node, lands[i]); return node; });
      const view = b.show(b.put(h('div', 'window', ...shots), 0, 216, 10, 480), at[0], { rise: 50 }), size = h('b', 'mono');
      b.on((t) => { const width = [375, 768, 1024].reduce((w, next, i) => (i ? lerp(w, next, seg(t, lands[i], lands[i] + 0.6)) : next), 0) * 480 / 900; css(view, { left: `${1470 - width / 2}px`, width: `${width}px` }); setText(size, LAYERS.findLast((_, i) => t >= lands[i] || i === 0)[1]); });
      b.fade(b.put(h('p', 'label center', size), 1170, 704, 600), at[0]);
      css(size, { fontSize: '36px' });
      b.show(b.put(box('compare', h('span', '', '좁은 화면부터'), h('b', '', '덧붙이는 규칙')), 100, 770, 840, 74), at[2] + 0.2);
      b.lit(b.show(b.put(box('compare', h('span', '', '넓은 화면부터'), h('code', '', 'display: block; width: auto; …')), 100, 856, 840, 74), at[2] + 0.4), at[2] + 0.5, at[3]);
      [['min-width', counts.minWidth], ['max-width', counts.maxWidth]].forEach(([name, value], i) => b.lit(b.show(b.put(box('fact', h('span', 'mono', `@media ${name}`), h('b', '', `${value}개`)), 1140 + i * 350, 790, 330, 130), at[3] + i * 0.3), at[3] + 0.3 + (i ? 0 : 99)));
    },
  });
})();
