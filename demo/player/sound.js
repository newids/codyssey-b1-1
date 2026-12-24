/* 재생기의 소리. 단계 설명을 읽는 나레이션, 단계가 바뀔 때의 효과음, 배경 음악을 재생한다. 음성 목록(window.VOICE)은 demo/sound/build.py가 만든다. */
window.PLAYER_SOUND = (() => {
  const FOLDER = 'sound/';
  const EFFECTS = ['click', 'pop', 'ok', 'error', 'chime', 'move'];
  const EFFECT_VOLUME = 0.5;
  const MUSIC_VOLUME = 0.32, MUSIC_UNDER_VOICE = 0.12;
  const CLICK_DELAY_MS = 950; // player.js의 커서가 버튼에 닿아 파문이 시작되는 시각
  const AFTER_VOICE_MS = 500; // 말이 끝난 뒤 다음 단계로 넘어가기까지

  const create = (file) => Object.assign(new Audio(), { preload: 'auto', src: `${FOLDER}${file}` });
  const effects = new Map(EFFECTS.map((name) => [name, Object.assign(create(`${name}.m4a`), { volume: EFFECT_VOLUME })]));
  const music = Object.assign(create('music.m4a'), { loop: true, volume: MUSIC_VOLUME });
  const voice = new Audio();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let effectTimer = 0;
  let isOn = false;
  let onBlocked = () => {};

  const textOf = ({ isIntro, chapter, step }) => (isIntro ? chapter.title : step.cap);
  const clipOf = (frame) => window.VOICE[textOf(frame)];

  /** 재생 도중 멈춰서 생긴 AbortError는 오류가 아니다. 재생을 막은 경우에만 소리를 끄고 버튼에 표시한다. */
  function start(audio) {
    audio.play().catch((error) => {
      if (error.name === 'AbortError') return;
      console.warn('소리를 재생하지 못했습니다', error);
      setOn(false);
      onBlocked();
    });
  }
  function setOn(next) {
    if (next && !window.VOICE) console.warn('음성 목록(sound/voice.js)을 받지 못해 소리를 켜지 않습니다');
    isOn = next && Boolean(window.VOICE);
    if (!isOn) stop();
  }
  function stop() {
    clearTimeout(effectTimer);
    [voice, music, ...effects.values()].forEach((audio) => audio.pause());
  }

  function effectOf({ isIntro, step }) {
    if (isIntro) return 'move';
    if (step.op === '이벤트') return step.click ? 'click' : 'pop';
    const next = (step.changes ?? []).map(([, , to]) => String(to)).join(' ');
    if (/error|올바른|입력해/.test(next)) return 'error';
    if (/success/.test(next)) return 'ok';
    return step.op === '화면' ? 'chime' : 'pop';
  }

  /** 효과음은 없어도 시연에 지장이 없으므로 실패하면 기록만 남긴다 */
  function playEffect(name, rate) {
    const effect = effects.get(name);
    clearTimeout(effectTimer);
    effectTimer = setTimeout(() => {
      effect.currentTime = 0;
      effect.play().catch((error) => { if (error.name !== 'AbortError') console.warn(`효과음 ${name}을 재생하지 못했습니다`, error); });
    }, name === 'click' && !calm.matches ? CLICK_DELAY_MS / rate : 0);
  }

  /** 새 단계로 넘어갈 때: 효과음을 내고 설명을 읽는다 */
  function enter(frame, rate) {
    if (!isOn) return;
    playEffect(effectOf(frame), rate);
    voice.src = `${FOLDER}voice/${clipOf(frame)[0]}`;
    voice.playbackRate = rate;
    start(voice);
  }
  /** 재생과 일시 정지. 듣던 문장은 멈춘 곳에서 이어진다. */
  function setPlaying(isPlaying) {
    if (!isOn) return;
    if (!isPlaying) return stop();
    start(music);
    if (voice.src && !voice.ended) start(voice);
  }
  const setRate = (rate) => { voice.playbackRate = rate; };
  /** 지금 단계의 말이 끝날 때까지 남은 시간(ms) */
  const timeLeft = (frame, rate) => (isOn ? (Math.max(0, clipOf(frame)[1] - voice.currentTime) * 1000) / rate + AFTER_VOICE_MS : 0);

  voice.addEventListener('playing', () => { music.volume = MUSIC_UNDER_VOICE; });
  ['ended', 'pause'].forEach((name) => voice.addEventListener(name, () => { music.volume = MUSIC_VOLUME; }));

  return { setOn, enter, setPlaying, setRate, timeLeft, isOn: () => isOn,
    whenBlocked: (callback) => { onBlocked = callback; },
    /* 음성을 늦게 받으면 말이 시작된 때부터 다시 잰다 */
    whenVoiceStarts: (callback) => voice.addEventListener('playing', callback),
  };
})();
