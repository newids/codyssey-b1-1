import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { diffState, excerpt, summarizeDom } from '../player/record/model.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
/** data.js처럼 window에 값을 넣는 파일을 읽는다 */
const load = (file) => { const window = {}; vm.runInNewContext(read(file), { window }); return JSON.parse(JSON.stringify(window)); };

const { DEMO } = load('demo/player/data.js');
const { FILM_DATA } = load('demo/video/data.js');
const chapters = DEMO.programs.flatMap((program) => program.chapters);
const steps = chapters.flatMap(({ id, actions }) => actions.flat().map((step) => ({ id, ...step })));
const film = ['scenes-build.js', 'scenes-motion.js', 'scenes-result.js'].map((name) => read(`demo/video/${name}`)).join('\n');

test('diffState는 바뀐 값만 이전 값과 함께 돌려준다', () => {
  assert.deepEqual(diffState({ a: '1', b: '2' }, { a: '1', b: '3' }), [['b', "'2'", "'3'"]]);
  assert.deepEqual(diffState({ a: '1' }, { a: '1' }), []);
});

test('summarizeDom은 변화가 없으면 빈 목록을 돌려준다', () => {
  assert.deepEqual(summarizeDom([]), []);
});

test('excerpt는 범위와 행 번호를 지키고 강조할 줄을 표시한다', () => {
  const { lines } = excerpt('a\nb\nc\nd', { file: 'x.js', from: 'b', to: 'c', hot: ['c'] });
  assert.deepEqual(lines.map(({ n, text, hot }) => [n, text, Boolean(hot)]), [[2, 'b', false], [3, 'c', true]]);
});

test('excerpt는 소스에 없는 글을 찾으면 멈춘다', () => {
  assert.throws(() => excerpt('a\nb', { file: 'x.js', from: '없는 줄', to: 'b', hot: [] }));
});

test('재생기의 코드가 현재 소스와 같은 행에 있다', () => {
  steps.filter(({ code }) => code).forEach(({ id, code: { file, lines } }) => {
    const source = read(file).split('\n');
    const base = source[lines[0].n - 1].length - lines[0].text.length;
    lines.forEach(({ n, text }) => assert.equal(source[n - 1].slice(base).trimEnd(), text.trimEnd(), `${id}: ${file}:${n}이 달라졌습니다. 기록을 다시 만들어야 합니다.`));
  });
});

test('재생기가 쓰는 화면이 모두 있고 쓰지 않는 화면은 없다', () => {
  const used = [...new Set(steps.map(({ shot }) => shot).filter(Boolean))].sort();
  assert.deepEqual(readdirSync(path.join(ROOT, 'demo/player/shots')).sort(), used);
});

test('평가 문항 15개를 모두 다룬다', () => {
  const items = [...read('docs/EVALUATION.md').split('### 5.2')[1].split('### 5.3')[0].matchAll(/^\| (\d-\d) \|/gm)].map(([, item]) => item);
  const covered = chapters.map(({ check }) => check).join(' ');
  assert.equal(items.length, 15);
  items.forEach((item) => assert.ok(covered.includes(item), `${item} 문항이 빠졌습니다`));
});

test('이벤트로 시작한 동작은 화면으로 끝난다', () => {
  chapters.flatMap(({ actions }) => actions).filter(([first]) => first.op === '이벤트').forEach((action) => assert.equal(action.at(-1).op, '화면'));
});

test('모션 그래픽이 요청한 레시피 8개를 모두 쓴다', () => {
  ['element-body-moves', 'glass-pill-dictation-typing', 'graze-face-tour', 'integration-hub-map', 'list-stack-press', 'typewriter-moves', 'vertical-word-roll-blur-cycle', 'word-relay-filmstrip']
    .forEach((name) => assert.ok(film.includes(`(${name})`), name));
});

test('모션 그래픽의 숫자와 정규식이 실제 코드와 같다', () => {
  const html = read('index.html');
  const style = read('css/style.css');
  const scripts = [...html.matchAll(/<script[^>]+src="js\/([^"]+)"/g)].map(([, name]) => name);
  assert.equal(scripts.length, 7);
  scripts.forEach((name) => assert.ok(film.includes(`'${name}'`), name));
  assert.ok(film.includes(read('js/contactForm.js').match(/EMAIL_PATTERN = (.+);/)[1]));
  FILM_DATA.tokens.forEach(({ name, light, dark }) => [light, dark].forEach((value) => assert.ok(style.includes(`${name}: ${value}`), `${name} ${value}`)));
  assert.equal((html.match(/<section\b/g) ?? []).length, FILM_DATA.tags.section);
});

test('프레임 시각이 재생을 시작한 시각보다 앞서도 시간이 뒤로 가지 않는다', () => {
  const window = {};
  vm.runInNewContext(read('demo/video/engine.js'), { window });
  const { elapsed } = window.FILM;
  assert.equal(elapsed(1000, 1008), 0);
  assert.equal(elapsed(1016, 1000), 0.016);
  assert.equal(elapsed(9000, 1000), 0.1);
});

test('모션 그래픽이 쓰는 화면이 모두 있다', () => {
  const names = [...film.matchAll(/shot\('([^']+)'\)|'(api-[a-z]+|hero-[a-z]+|form-error|w375|phone-[a-z]+)'/g)].map(([, a, b]) => a ?? b);
  assert.ok(names.length > 8);
  names.forEach((name) => assert.ok(existsSync(path.join(ROOT, `demo/video/shots/${name}.webp`)), name));
});

test('공개하는 자료에 이메일 주소와 이력서가 없다', () => {
  const published = ['demo/player/data.js', 'demo/video/data.js', 'demo/player/index.html', 'demo/video/index.html'].map(read).join('\n') + film;
  assert.doesNotMatch(published, /[\w.]+@(gmail|naver|daum|kakao)\.|이력서/);
});

test('첫 화면, 재생기, 영상이 서로 연결되고 재생기와 영상에 저장소 링크가 있다', () => {
  const [home, player, video] = ['index.html', 'demo/player/index.html', 'demo/video/index.html'].map(read);
  assert.match(home, /<a href="demo\/player\/index\.html"[^>]*>시연 재생기<\/a>/);
  assert.match(player, /<a href="\.\.\/video\/index\.html"[^>]*>가이드 영상<\/a>/);
  assert.match(video, /<a href="\.\.\/player\/index\.html"[^>]*>시연 재생기<\/a>/);
  [player, video].forEach((page) => assert.match(page, /<a class="repo" href="https:\/\/github\.com\/newids\/codyssey-b1-1" target="_blank" rel="noopener noreferrer" aria-label="GitHub 저장소">/));
});
