// 나레이션이 읽을 문구를 화면 자료에서 뽑아 JSON으로 출력한다.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const DEMO = new URL('../', import.meta.url);
const run = (file, context) => vm.runInNewContext(readFileSync(new URL(file, DEMO), 'utf8'), context);

/** 재생기: 장 제목과 단계 설명. 코드 기호가 섞인 문구는 say에 읽을 말을 따로 적는다. */
const window = {};
run('player/data.js', { window });
const player = window.DEMO.programs.flatMap(({ chapters }) => chapters.flatMap(({ title, actions }) => [title, ...actions.flat().map(({ cap }) => cap)]));

/** 모션 그래픽: 장면 자막. 장면을 그리지 않고 정의만 읽는다. */
const film = {};
run('video/data.js', { window: film });
run('video/engine.js', { window: film });
['build', 'motion', 'result'].forEach((name) => run(`video/scenes-${name}.js`, { window: film }));
const scenes = film.FILM.scenes.map(({ name, dur, caps, voices, cues }) => ({ name, dur, lines: voices ?? caps, cues }));

/** 평가 답변 영상: 음성 길이로 장면 시각을 정하므로 sound/voice.js가 있으면 함께 읽는다. */
const answers = {};
const VOICE = 'evaluation/sound/voice.js';
['evaluation/script.js', ...(existsSync(new URL(VOICE, DEMO)) ? [VOICE] : []), 'evaluation/data.js', 'video/engine.js', 'evaluation/frame.js', ...[1, 2, 3, 4].map((n) => `evaluation/scenes-${n}.js`), 'evaluation/closing.js']
  .forEach((file) => run(file, { window: answers }));
const evaluation = answers.FILM.scenes.map(({ name, mix, dur, voices, cues }) => ({ name, mix, dur, lines: voices, cues }));
/** 소리를 만든 뒤 대본이나 시각, 효과음을 고쳤는지 알아보는 값 */
const stamp = createHash('sha1').update(JSON.stringify(evaluation)).digest('hex');
/** 문항마다 영상에서 시작하는 시각(초) */
const round = (seconds) => Math.round(seconds * 100) / 100;
const chapters = {
  duration: round(evaluation.reduce((sum, { dur }) => sum + dur, 0)),
  items: answers.EVALUATION.items.map(({ id, name }, i) => ({ id, name, start: round(evaluation.slice(0, i + 1).reduce((sum, { dur }) => sum + dur, 0)) })),
};

console.log(JSON.stringify({ player: [...new Set(player)], film: scenes, evaluation, stamp, chapters }));
