// 나레이션이 읽을 문구를 화면 자료에서 뽑아 JSON으로 출력한다.
import { readFileSync } from 'node:fs';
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

console.log(JSON.stringify({ player: [...new Set(player)], film: scenes }));
