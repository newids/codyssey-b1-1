/* 장면을 이어 붙이고 재생한다. */
(() => {
  const { scenes, h, css, seg, clamp, elapsed, setText, EASE } = window.FILM;
  const WIPE = 0.7;
  /* 평가 답변 영상(demo/evaluation)도 이 파일로 재생한다. 다른 점만 FILM_OPTIONS로 받는다.
   * poster: 멈춰 있을 때 보여 줄 시각. 기본값은 제목이 완성된 시각이다. images: 배경으로만 쓰여 따로 받아 둘 그림 */
  const { poster = (now) => (now === 0 ? 7.6 : now), images: backgrounds = ['shots/tour.webp'] } = window.FILM_OPTIONS ?? {};
  const stage = document.getElementById('stage');
  const $ = (id) => document.getElementById(id);

  /** 장면마다 바탕, 제목, 자막을 붙이고 시작 시각을 정한다 */
  const reel = scenes.reduce((list, scene) => {
    const at = list.length ? list.at(-1).at + list.at(-1).dur : 0;
    const root = h('section', `scene ${scene.tone ?? 'paper'}`);
    const body = h('div', 'body');
    const caption = h('p', 'caption');
    root.append(body);
    const update = scene.build(body);
    const head = scene.title ? h('header', 'head', h('span', 'phase', scene.phase), h('h2', '', scene.title), h('code', '', scene.file)) : null;
    if (head) root.append(head);
    root.append(caption);
    stage.append(root);
    return [...list, { ...scene, at, root, body, head, caption, update }];
  }, []);
  const duration = reel.at(-1).at + reel.at(-1).dur;
  const indexAt = (t) => reel.findLastIndex(({ at }) => at <= t);
  const captionAt = (scene, t) => scene.caps.findLast(([start]) => start <= t);

  function draw(scene, t) {
    const last = scene === reel.at(-1);
    scene.update(t);
    css(scene.body, { opacity: (scene.wipe ? 1 : seg(t, 0, 0.35)) * (last || scene.hold ? 1 : 1 - seg(t, scene.dur - 0.35, scene.dur)) });
    if (scene.head) {
      const p = seg(t, 0.1, 0.7, EASE.out);
      css(scene.head, { opacity: p, transform: `translateY(${(1 - p) * 40}px)` });
    }
    const line = captionAt(scene, t);
    setText(scene.caption, line?.[1] ?? '');
    if (line) {
      const p = seg(t, line[0], line[0] + 0.4, EASE.out);
      css(scene.caption, { opacity: p * (last || scene.hold ? 1 : 1 - seg(t, scene.dur - 0.35, scene.dur)), transform: `translateY(${(1 - p) * 16}px)` });
    }
  }

  function render(time) {
    const t = clamp(time, 0, duration - 1e-4);
    const index = indexAt(t), scene = reel[index], local = t - scene.at;
    const isWiping = Boolean(scene.wipe) && index > 0 && local < WIPE;
    reel.forEach(({ root }, i) => css(root, { display: i === index || (isWiping && i === index - 1) ? 'block' : 'none', zIndex: i === index ? 2 : 1, clipPath: 'none' }));
    /* 어두운 화면과 밝은 화면이 만나는 곳은 아래에서 밀어 올려 넘긴다 */
    if (isWiping) {
      draw(reel[index - 1], reel[index - 1].dur - 0.4);
      css(scene.root, { clipPath: `inset(${(1 - EASE.inOut(local / WIPE)) * 100}% 0 0 0)` });
    }
    draw(scene, local);
  }

  /* ---- 재생 ---- */
  const format = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let state = { now: 0, isPlaying: false };
  let last = 0;

  /* 소리를 켜면 소리의 재생 위치를 시계로 써서 화면과 어긋나지 않게 한다. 브라우저는 누르기 전에 소리를 막으므로 처음에는 꺼 둔다. */
  const sound = new Audio('sound/film.m4a');
  sound.preload = 'auto';
  let isSoundOn = false;
  function syncSound() {
    if (!isSoundOn || !state.isPlaying) return sound.pause();
    if (Math.abs(sound.currentTime - state.now) > 0.08) sound.currentTime = state.now;
    return sound.play().catch((error) => {
      if (error.name === 'AbortError') return; // 재생이 시작되기 전에 멈춘 경우
      console.warn('소리를 재생하지 못했습니다', error);
      setSound(false);
    });
  }
  function setSound(isOn) {
    isSoundOn = isOn;
    $('sound').setAttribute('aria-pressed', String(isOn));
    setText($('sound'), isOn ? '소리 끄기' : '소리 켜기');
    syncSound();
  }
  /** 소리를 받는 동안에는 화면도 기다린다 */
  function nextTime(moved) {
    if (!isSoundOn) return moved;
    if (sound.ended) return Math.max(moved, sound.currentTime); // 다른 탭에 있는 동안 소리가 끝난 경우
    const isRunning = !sound.paused && !sound.seeking && sound.readyState > 2;
    return isRunning ? Math.max(state.now, sound.currentTime) : state.now;
  }

  /* 미디어 키나 전화처럼 바깥에서 소리를 멈추면 화면도 멈춘다. 소리를 받다가 끊기면 소리 없이 이어 간다. */
  sound.addEventListener('pause', () => { if (isSoundOn && state.isPlaying && sound.paused && !sound.ended) toggle(false); });
  sound.addEventListener('error', () => { if (isSoundOn) setSound(false); });

  const bars = reel.map((scene) => {
    const button = h('button', '', h('i', '', h('b')), scene.name);
    button.type = 'button';
    css(button, { flexGrow: String(scene.dur) });
    button.addEventListener('click', () => go(scene.at));
    return button;
  });
  $('track').replaceChildren(...bars);

  function show() {
    const { now, isPlaying } = state;
    render(isPlaying ? now : poster(now));
    const scene = reel[indexAt(Math.min(now, duration - 1e-4))];
    bars.forEach((button, i) => {
      css(button.querySelector('b'), { width: `${clamp((now - reel[i].at) / reel[i].dur) * 100}%` });
      button.setAttribute('aria-current', String(reel[i] === scene));
    });
    setText($('time'), `${format(now)} / ${format(duration)}`);
    setText($('play'), isPlaying ? '일시 정지' : now >= duration ? '다시 보기' : '재생');
    setText($('live'), captionAt(scene, now - scene.at)?.[1] ?? '');
    stage.dispatchEvent(new CustomEvent('film', { detail: { now, index: reel.indexOf(scene) } }));
  }
  function tick(stamp) {
    if (!state.isPlaying) return;
    const moved = state.now + elapsed(stamp, last);
    const now = Math.min(duration, nextTime(moved));
    last = stamp;
    state = { now, isPlaying: now < duration };
    show();
    if (state.isPlaying) requestAnimationFrame(tick);
    else syncSound();
  }
  function toggle(isPlaying = !state.isPlaying) {
    const wasPlaying = state.isPlaying;
    state = { now: isPlaying && state.now >= duration ? 0 : state.now, isPlaying };
    last = performance.now();
    syncSound();
    show();
    if (isPlaying && !wasPlaying) requestAnimationFrame(tick);
  }
  /** 장면의 첫 화면은 비어 있으므로 옮긴 뒤 바로 재생한다 */
  function go(t) {
    state = { ...state, now: clamp(t, 0, duration) };
    toggle(true);
  }
  /** 재생 여부는 그대로 두고 위치만 옮긴다 */
  function seek(t) {
    state = { ...state, now: clamp(t, 0, duration) };
    syncSound();
    show();
  }
  function jump(delta) {
    const index = indexAt(Math.min(state.now, duration - 1e-4));
    const isRewind = delta < 0 && state.now - reel[index].at > 1.5;
    go(reel[isRewind ? index : clamp(index + delta, 0, reel.length - 1)].at);
  }
  function fit() {
    const { clientWidth, clientHeight } = $('screen');
    css(stage, { transform: `translate(-50%, -50%) scale(${Math.min(clientWidth / 1920, clientHeight / 1080)})` });
  }

  $('sound').addEventListener('click', () => { setSound(!isSoundOn); if (isSoundOn && !state.isPlaying) toggle(true); });
  $('play').addEventListener('click', () => toggle());
  $('screen').addEventListener('click', () => toggle());
  $('prev').addEventListener('click', () => jump(-1));
  $('next').addEventListener('click', () => jump(1));
  $('full').hidden = !document.fullscreenEnabled;
  $('full').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()));
  addEventListener('click', (event) => { if (event.detail > 0) event.target.closest?.('button')?.blur(); });
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === ' ' && !event.target.closest?.('button, a')) { event.preventDefault(); toggle(); }
    if (event.key.toLowerCase() === 'm') setSound(!isSoundOn);
    if (event.key === 'ArrowLeft') jump(-1);
    if (event.key === 'ArrowRight') jump(1);
  });
  addEventListener('resize', fit);

  /* 배경으로만 쓰는 그림은 따로 받아 둔다. 글꼴은 뒤 장면에서만 쓰는 굵기까지 미리 받는다. */
  const extra = backgrounds.map((src) => Object.assign(new Image(), { src }));
  const images = [...extra, ...stage.querySelectorAll('img')].map((image) => image.decode());
  const text = stage.textContent;
  const fonts = ['500 1em Hahmlet', '600 1em Hahmlet', '700 1em Hahmlet', ...[400, 500, 600, 700].map((w) => `${w} 1em "IBM Plex Sans KR"`), ...[400, 500, 600].map((w) => `${w} 1em "IBM Plex Mono"`)].map((font) => document.fonts.load(font, text));
  const ready = Promise.all([...images, ...fonts]);
  window.film = { duration, render, ready, go, seek, scenes: reel.map(({ name, at, dur }) => ({ name, at, dur })) };
  fit();
  show();
  /* 그림이나 글꼴 하나를 못 받아도 재생은 한다. 녹화할 때는 film.ready의 실패를 그대로 받아 멈춘다. */
  ready.catch((error) => console.warn('일부 자료를 받지 못했습니다', error)).then(() => { if (location.hash !== '#still' && !matchMedia('(prefers-reduced-motion: reduce)').matches) toggle(true); });
})();
