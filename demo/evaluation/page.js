/* 문항 목록과 답변 글. 재생은 ../video/film.js가 맡고, 여기서는 위치를 옮기고 따라 표시한다. */
(() => {
  const { film, FILM: { h }, EVALUATION: { groups, items, intro, closing } } = window;
  const FILES = 'https://github.com/newids/codyssey-b1-1/blob/main/';
  const texts = [intro, ...items, closing];
  const scenes = film.scenes.map((scene, i) => ({ ...scene, ...texts[i], lines: window.FILM.scenes[i].caps }));
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const button = (action, ...kids) => { const node = h('button', '', ...kids); node.type = 'button'; node.addEventListener('click', action); return node; };
  const mark = (node, isOn) => (isOn ? node.setAttribute('aria-current', 'true') : node.removeAttribute('aria-current'));
  const link = (href, text) => Object.assign(h('a', '', text), { href, target: '_blank', rel: 'noopener noreferrer' });

  const chapters = scenes.map(({ id, name, at }) => button(() => {
    history.replaceState(null, '', id ? `#${id}` : location.pathname);
    film.go(at);
    document.getElementById('screen').scrollIntoView({ block: 'nearest' }); // 좁은 화면에서는 목록이 영상 아래에 있다
  }, h('b', '', id ?? ''), h('span', '', name), h('time', '', clock(at))));
  document.getElementById('chapters').append(...scenes.flatMap(({ id }, i) => [...(id?.endsWith('-1') ? [h('h2', '', `${id[0]}. ${groups[id[0] - 1]}`)] : []), chapters[i]]));

  let shown = -1, lines = [];
  function showAnswer(index) {
    shown = index;
    const { id, name, question, at, basis = [], note } = scenes[index];
    lines = scenes[index].lines.map(([start, text]) => button(() => film.go(at + start), text));
    const panel = document.getElementById('answer'), hadFocus = panel.contains(document.activeElement);
    panel.replaceChildren(
      h('h2', '', ...(id ? [h('b', '', id)] : []), question ?? name), h('ol', '', ...lines.map((line) => h('li', '', line))),
      ...(basis.length ? [h('p', 'basis', '근거', ...basis.map((file) => link(FILES + file, file)))] : []), ...(note ? [h('p', 'basis', note)] : []));
    if (hadFocus) panel.focus({ preventScroll: true }); // 읽던 문장이 사라져도 키보드 위치를 잃지 않는다
    chapters.forEach((node, i) => mark(node, i === index));
    if (/^#\d-\d$/.test(location.hash)) history.replaceState(null, '', id ? `#${id}` : location.pathname);
  }
  function follow({ now, index }) {
    if (index !== shown) showAnswer(index);
    const current = scenes[index].lines.findLastIndex(([start]) => start <= now - scenes[index].at);
    lines.forEach((line, i) => mark(line, i === current));
  }
  /** 주소의 #2-3처럼 문항 번호가 있으면 그 질문부터 시작한다 */
  const linked = () => scenes.find(({ id }) => id && `#${id}` === location.hash);
  document.getElementById('stage').addEventListener('film', ({ detail }) => follow(detail));
  addEventListener('hashchange', () => { const scene = linked(); if (scene) film.seek(scene.at); });
  film.seek(linked()?.at ?? 0);
})();
