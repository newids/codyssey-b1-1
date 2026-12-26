/* 마무리: 소개에서 스쳐 지나간 문항 카드를 위에서 내려다보며 하나씩 표시한다. */
(() => {
  const { EASE, lerp, seg, h, css, define } = window.FILM;
  const { items, closing, schedule, board, label, wall } = window.ANSWER;
  const START = schedule(closing.lines, 1.1), CHECK = (i) => 1 + i * 0.12;
  define({
    name: closing.name, mix: '질문', tone: 'ink', dur: START.end + 1.6, wipe: true, hold: true,
    caps: closing.lines.map((text, i) => [START.at[i], text]), voices: closing.lines.map((text, i) => [START.at[i], text]),
    cues: [[0, 'whoosh'], ...items.map((_, i) => [CHECK(i), 'pop', i % 6, 0.6]), [CHECK(items.length) + 0.1, 'shimmer']],
    build(root) {
      const b = board(root), board3d = wall(), cards = [...board3d.children];
      b.put(h('div', 'wall-camera', board3d), 0, 0, 1920, 1080);
      b.show(b.put(label('평가 문항 15개, 답변 15개', 64, 'serif'), 160, 90, 1600), 0.3);
      b.show(b.put(label('newids.github.io/codyssey-b1-1', 36, 'mono glow'), 160, 194, 1600), START.at[1]);
      b.on((t) => {
        const p = seg(t, 0, 1.6, EASE.out);
        css(board3d, { transform: `translate3d(960px, 610px, 0) rotateX(${lerp(48, 0, p)}deg) rotateZ(${lerp(8, 0, p)}deg) scale(${lerp(1.3, 0.94, p)}) translate(-850px, -330px)` });
        cards.forEach((card, i) => { const k = seg(t, CHECK(i), CHECK(i) + 0.3, EASE.back); css(card.lastChild, { opacity: k > 0 ? 1 : 0, transform: `scale(${k})` }); });
      });
      return b.update;
    },
  });
})();
