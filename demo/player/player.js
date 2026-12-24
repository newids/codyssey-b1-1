/* 기록(window.DEMO)을 한 단계씩 보여 준다. 화면, 상태, DOM 변화, 코드는 모두 기록에서 읽고 여기서는 그리기만 한다. */
(() => {
  const SPEEDS = [1, 1.5, 2, 0.75];
  const MS_PER_LETTER = 70;
  const BASE_MS = 1400;
  const CODE_LINE_MS = 90;
  const CODE_ONLY_LINE_MS = 260;
  const MAX_DOM_LINES = 4;
  const MIN_CODE_PX = 12;
  const NARROW_PX = 800;

  const sound = window.PLAYER_SOUND;
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  /** 장마다 소개 화면 하나와 동작의 단계들로 펼친다 */
  const programs = window.DEMO.programs.map((program) => ({
    ...program,
    frames: program.chapters.flatMap((chapter) => [
      { chapter, isIntro: true, isFirst: true, isLast: false },
      ...chapter.actions.flatMap((steps) => steps.map((step, i) => ({ chapter, steps, step, isFirst: i === 0, isLast: i === steps.length - 1 }))),
    ]),
  }));

  let state = { program: programs[0], index: 0, isPlaying: false, speed: 0, pausesPerAction: false };
  let timer = 0;
  const frameAt = (index = state.index) => state.program.frames[index];
  const firstFrameOf = (program, chapter) => program.frames.findIndex((frame) => frame.chapter === chapter);
  const animate = (element, frames, options) => { if (!calm.matches) element.animate(frames, { ...options, duration: options.duration / SPEEDS[state.speed] }); };

  /* ---- 오른쪽: 이벤트 → 상태 → 화면 → 코드 ---- */
  const quiet = (text) => `<p class="quiet">${text}</p>`;
  const row = (html) => `<p class="row">${html}</p>`;

  function setPanel(id, html, isActive) {
    const panel = $(id);
    const wasActive = panel.classList.contains('active');
    panel.classList.toggle('active', isActive);
    panel.lastElementChild.innerHTML = html;
    if (isActive && !wasActive) animate(panel.lastElementChild, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
  }

  const requestLine = (request) => (request ? row(`<b>GET</b> api.github.com/users/newids/repos <span class="new">${escape(request)}</span>`) : '');
  const changeLine = ([name, from, to]) => row(`<b>${escape(name)}</b>${from === null ? '' : `<span class="old">${escape(from)}</span><i>→</i>`}<span class="new">${escape(to)}</span>`);

  function drawChain({ op, event, changes, dom, request }) {
    const isEvent = op === '이벤트', isState = op === '상태';
    const more = dom.length - MAX_DOM_LINES;
    setPanel('p-event', (event ? row(escape(event)) : quiet('조작하지 않고 화면을 확인합니다.')) + requestLine(request), isEvent);
    setPanel('p-state', changes.length ? changes.map(changeLine).join('') : quiet(isEvent ? '아직 바뀌지 않았습니다.' : '바뀐 값이 없습니다.'), isState);
    const lines = dom.slice(0, MAX_DOM_LINES).map((line) => row(escape(line))).join('') + (more > 0 ? quiet(`그 밖에 ${more}건`) : '');
    setPanel('p-dom', lines || quiet(isEvent || isState ? '아직 다시 그리지 않았습니다.' : '기록된 DOM 변화가 없습니다.'), !isEvent && !isState);
  }

  const codeHtml = ({ file, lines }) => `<h2>${escape(file)}:${lines[0].n}</h2><ol>${lines.map(({ n, text, hot }) => `<li class="${hot ? 'hot' : ''}"><i>${n}</i><span>${escape(text) || ' '}</span></li>`).join('')}</ol>`;
  const tableHtml = (rows) => `<ul class="facts${rows[0].note ? '' : ' is-plain'}">${rows.map(({ name, note, value, isOk }) => `<li><b>${escape(name)}</b>${note ? `<code>${escape(note)}</code>` : ''}<span class="${isOk ? 'ok' : ''}">${escape(value)}</span></li>`).join('')}</ul>`;

  /** 코드가 남은 자리보다 길면 읽을 수 있는 크기까지만 줄인다 */
  function fitCode() {
    const box = $('code');
    box.style.removeProperty('--size');
    for (let size = parseFloat(getComputedStyle(box).getPropertyValue('--size')); size > MIN_CODE_PX && (box.scrollHeight > box.clientHeight + 1 || $('inside').scrollHeight > $('inside').clientHeight + 1); ) {
      size -= 0.5;
      box.style.setProperty('--size', `${size}px`);
    }
    /* 그래도 넘치면 강조한 줄이 보이게 옮긴다 */
    const hot = box.querySelectorAll('.hot');
    if (hot.length && box.scrollHeight > box.clientHeight + 1) box.scrollTop = hot[hot.length - 1].offsetTop - box.clientHeight / 2;
  }
  function drawCode({ code, table }) {
    $('code').hidden = !code && !table;
    $('code').innerHTML = code ? codeHtml(code) : table ? tableHtml(table) : '';
    $('code').scrollTop = 0;
    fitCode();
  }

  /* ---- 왼쪽: 기록한 화면 ---- */
  function fitPage([width, height]) {
    const { clientWidth, clientHeight } = $('screen');
    const scale = Math.min(clientWidth / width, clientHeight / height);
    Object.assign($('page').style, { width: `${width * scale}px`, height: `${height * scale}px` });
    $('page').classList.toggle('is-narrow', width < NARROW_PX || width * scale < clientWidth - 2);
  }

  function createSpot({ rect: [x, y, w, h], label }) {
    const spot = document.createElement('div');
    const tag = document.createElement('b');
    const centre = x + w / 2;
    tag.textContent = label;
    spot.className = ['spot', y < 0.08 ? (y + h > 0.9 ? 'inner' : 'below') : '', centre > 0.78 ? 'right' : centre < 0.22 ? 'left' : ''].join(' ');
    Object.assign(spot.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
    spot.append(tag);
    return spot;
  }

  function moveCursor(click, isAnimated) {
    const cursor = $('cursor');
    cursor.classList.toggle('on', Boolean(click));
    if (!click) return;
    const [x, y, w, h] = click;
    const spot = { left: `${(x + w / 2) * 100}%`, top: `${(y + h / 2) * 100}%` };
    Object.assign(cursor.style, spot);
    if (!isAnimated) return;
    animate(cursor, [{ transform: 'translate(-160px, 140px)' }, { transform: 'none', offset: 0.7 }, { transform: 'scale(.78)', offset: 0.84 }, { transform: 'none' }], { duration: 1200, easing: 'cubic-bezier(.3, 0, .2, 1)' });
    const ripple = document.createElement('i');
    ripple.className = 'ripple';
    Object.assign(ripple.style, spot);
    $('spots').append(ripple);
    animate(ripple, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 0.9, transform: 'scale(.3)', offset: 0.05 }, { opacity: 0, transform: 'scale(1.4)' }], { duration: 600, delay: 950 / SPEEDS[state.speed], easing: 'ease-out' });
  }

  function drawScreen(step, isAnimated) {
    const source = `shots/${step.shot}`;
    const previous = $('shot').getAttribute('src');
    fitPage(step.size);
    if (previous !== source) {
      if (previous) $('shotOld').src = previous;
      $('shot').src = source;
      if (isAnimated) animate($('shot'), [{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
    }
    $('shot').alt = `페이지 화면: ${step.cap}`;
    $('spots').replaceChildren(...step.spots.map(createSpot));
    [...$('spots').children].forEach((spot) => animate(spot, [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 250, fill: 'backwards', easing: 'cubic-bezier(.2, .7, .2, 1)' }));
    moveCursor(step.click, isAnimated);
  }

  /* ---- 진행 표시 ---- */
  function drawIntro({ chapter, isIntro }) {
    $('intro').hidden = !isIntro;
    $('introLabel').textContent = `${state.program.name} ${state.program.chapters.indexOf(chapter) + 1}장`;
    $('introTitle').textContent = chapter.title;
    $('introDesc').textContent = chapter.desc;
    $('introCheck').textContent = chapter.check;
    const shot = chapter.actions.flat().at(-1).shot;
    $('introShot').hidden = !shot;
    $('intro').classList.toggle('no-shot', !shot);
    if (shot) $('introShot').src = `shots/${shot}`;
  }

  function drawProgress(frame) {
    [...$('chapters').children].forEach((button, i) => {
      const chapter = state.program.chapters[i];
      const own = state.program.frames.filter((f) => f.chapter === chapter).length;
      const position = state.index - firstFrameOf(state.program, chapter) + 1;
      const isCurrent = chapter === frame.chapter;
      button.classList.toggle('done', position >= own);
      if (isCurrent) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      button.lastElementChild.textContent = isCurrent ? ` ${position}/${own}` : '';
    });
    $('count').textContent = `${state.index + 1} / ${state.program.frames.length}`;
  }

  function drawStep({ step, steps }, isAnimated) {
    const position = steps.indexOf(step);
    $('flow').innerHTML = steps.map(({ op }, i) => `<li class="${i < position ? 'done' : i === position ? 'now' : ''}">${escape(op)}</li>`).join('');
    $('cap').textContent = step.cap;
    $('why').textContent = step.why;
    if (step.shot) {
      drawScreen(step, isAnimated);
      drawChain(step);
    }
    drawCode(step);
  }

  function show(index, isAnimated = true) {
    state = { ...state, index: Math.max(0, Math.min(state.program.frames.length - 1, index)) };
    const frame = frameAt();
    $('stage').classList.toggle('is-intro', Boolean(frame.isIntro));
    $('stage').classList.toggle('is-code', !frame.isIntro && !frame.step.shot);
    $('inside').hidden = $('screen').hidden = Boolean(frame.isIntro);
    drawIntro(frame);
    if (!frame.isIntro) drawStep(frame, isAnimated);
    drawProgress(frame);
    if (location.hash !== `#${frame.chapter.id}`) history.replaceState(null, '', `#${frame.chapter.id}`);
    sound.enter(frame, SPEEDS[state.speed]);
    schedule();
  }

  /* ---- 재생 ---- */
  function readingTime({ isIntro, chapter, step }) {
    if (isIntro) return BASE_MS + (chapter.title.length + chapter.desc.length) * MS_PER_LETTER;
    const lines = (step.code?.lines ?? step.table ?? []).length * (step.shot ? CODE_LINE_MS : CODE_ONLY_LINE_MS);
    return BASE_MS + (step.cap.length + step.why.length) * MS_PER_LETTER + lines;
  }
  const isAtEnd = () => state.index === state.program.frames.length - 1;
  const isWaiting = () => state.pausesPerAction && frameAt().isLast;

  function schedule() {
    clearTimeout(timer);
    if (!state.isPlaying) return;
    const speed = SPEEDS[state.speed];
    timer = setTimeout(() => (isAtEnd() || isWaiting() ? setPlaying(false) : show(state.index + 1)), Math.max(readingTime(frameAt()) / speed, sound.timeLeft(frameAt(), speed)));
  }
  function setPlaying(isPlaying) {
    state = { ...state, isPlaying };
    $('play').textContent = isPlaying ? '일시 정지' : '재생';
    sound.setPlaying(isPlaying);
    schedule();
  }
  function togglePlay() {
    if (state.isPlaying) return setPlaying(false);
    const target = isAtEnd() ? 0 : isWaiting() ? state.index + 1 : null;
    setPlaying(true);
    if (target !== null) show(target);
  }
  function drawSoundButton() {
    $('sound').setAttribute('aria-pressed', String(sound.isOn()));
    $('sound').textContent = sound.isOn() ? '소리 끄기' : '소리 켜기';
  }
  /** 켜면 지금 단계의 설명부터 읽는다 */
  function toggleSound() {
    sound.setOn(!sound.isOn());
    drawSoundButton();
    if (sound.isOn()) {
      sound.enter(frameAt(), SPEEDS[state.speed]);
      if (state.isPlaying) sound.setPlaying(true);
    }
    schedule();
  }
  function move(delta) {
    setPlaying(false);
    show(state.index + delta);
  }
  function nextAction() {
    const next = state.program.frames.findIndex((frame, i) => i > state.index && frame.isFirst);
    if (next > 0) show(next);
  }
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());

  function open(program, index) {
    state = { ...state, program };
    [...$('programs').children].forEach((button, i) => button.setAttribute('aria-pressed', String(programs[i] === program)));
    $('chapters').replaceChildren(...program.chapters.map((chapter) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.append(chapter.label, document.createElement('small'));
      button.title = chapter.title;
      button.addEventListener('click', () => show(firstFrameOf(program, chapter)));
      return button;
    }));
    show(index, false);
  }
  function openFromHash() {
    const id = location.hash.slice(1);
    const program = programs.find(({ chapters }) => chapters.some((chapter) => chapter.id === id)) ?? programs[0];
    const chapter = program.chapters.find((c) => c.id === id) ?? program.chapters[0];
    open(program, firstFrameOf(program, chapter));
  }

  $('programs').replaceChildren(...programs.map((program) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = program.name;
    button.addEventListener('click', () => open(program, 0));
    return button;
  }));
  $('play').addEventListener('click', togglePlay);
  $('prev').addEventListener('click', () => move(-1));
  $('next').addEventListener('click', () => move(1));
  $('nextAction').addEventListener('click', nextAction);
  $('sound').addEventListener('click', toggleSound);
  sound.whenBlocked(drawSoundButton);
  sound.whenVoiceStarts(schedule);
  $('full').hidden = !document.fullscreenEnabled;
  $('full').addEventListener('click', toggleFull);
  $('pauseMode').addEventListener('click', ({ currentTarget }) => {
    state = { ...state, pausesPerAction: !state.pausesPerAction };
    currentTarget.setAttribute('aria-pressed', String(state.pausesPerAction));
  });
  $('speed').addEventListener('click', ({ currentTarget }) => {
    state = { ...state, speed: (state.speed + 1) % SPEEDS.length };
    currentTarget.textContent = `속도 ${SPEEDS[state.speed]}배`;
    sound.setRate(SPEEDS[state.speed]);
    schedule();
  });
  /* 마우스로 누른 버튼에 포커스가 남으면 Space가 그 버튼을 다시 누른다 */
  addEventListener('click', (event) => { if (event.detail > 0) event.target.closest?.('button')?.blur(); });
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const isOnControl = Boolean(event.target.closest?.('button, a, #code'));
    const run = { ArrowRight: () => move(1), ArrowLeft: () => move(-1), m: toggleSound, M: toggleSound, ...(isOnControl ? {} : { ' ': togglePlay, Enter: nextAction }) }[event.key];
    if (!run) return;
    event.preventDefault();
    run();
  });
  addEventListener('hashchange', () => { if (location.hash.slice(1) !== frameAt().chapter.id) openFromHash(); });
  addEventListener('resize', () => {
    const { step } = frameAt();
    if (!step) return;
    if (step.shot) fitPage(step.size);
    fitCode();
  });

  openFromHash();
  /* 화면이 바뀔 때 깜빡이지 않게 미리 받는다 */
  new Set(programs.flatMap(({ frames }) => frames.map(({ step }) => step?.shot).filter(Boolean))).forEach((shot) => { new Image().src = `shots/${shot}`; });
  if (!calm.matches) setPlaying(true);
})();
