import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { render } from '../evaluation/facts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PAGE = 'demo/evaluation';
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
const load = (file) => { const window = {}; vm.runInNewContext(read(file), { window }); return JSON.parse(JSON.stringify(window)); };
const MIN_GAP = 0.15;

const { EVALUATION } = load(`${PAGE}/script.js`);
const { EVALUATION_VOICE: voices } = load(`${PAGE}/sound/voice.js`);
const captions = JSON.parse(execFileSync('node', [path.join(ROOT, 'demo/sound/captions.mjs')], { encoding: 'utf8' }));
const scenes = captions.evaluation;
const sources = readdirSync(path.join(ROOT, PAGE)).filter((name) => /^(scenes-\d|frame|closing)\.js$/.test(name)).map((name) => read(`${PAGE}/${name}`)).join('\n');

/** docs/EVALUATION.md §5.2의 문항. 코드 표시(`)만 뺀다. */
const original = [...read('docs/EVALUATION.md').split('### 5.2')[1].split('### 5.3')[0].matchAll(/^\| (\d-\d) \| (.+?) \|/gm)]
  .map(([, id, question]) => ({ id, question: question.replaceAll('`', '') }));

/** m4a의 길이(초)를 mvhd 상자에서 읽는다 */
function secondsOf(file) {
  const bytes = readFileSync(path.join(ROOT, file));
  const at = bytes.indexOf('mvhd') + 4;
  return bytes.readUInt32BE(at + 16) / bytes.readUInt32BE(at + 12);
}

test('문항 수, 번호, 질문이 원문과 같다', () => {
  assert.equal(original.length, 15);
  assert.deepEqual(EVALUATION.items.map(({ id, question }) => ({ id, question })), original);
});

test('문항마다 장면, 답변, 근거 파일이 있다', () => {
  assert.deepEqual(scenes.map(({ name }) => name), [EVALUATION.intro.name, ...original.map(({ id }) => id), EVALUATION.closing.name]);
  EVALUATION.items.forEach(({ id, lines, basis }) => {
    assert.ok(lines.length >= 3, id);
    assert.ok(basis.length > 0, id);
    basis.forEach((file) => assert.ok(existsSync(path.join(ROOT, file)), `${id}: ${file}`));
  });
});

test('화면에 나오는 코드와 숫자가 현재 소스와 같다', () => {
  assert.equal(read(`${PAGE}/data.js`), render(), 'node demo/evaluation/facts.mjs를 다시 실행해야 합니다');
});

test('대본에 적은 개수가 실제 코드와 같다', () => {
  const { counts, scripts } = load(`${PAGE}/data.js`).EVALUATION_DATA;
  const answer = (id) => EVALUATION.items.find((item) => item.id === id).lines.join(' ');
  assert.equal(scripts.length, 7);
  assert.ok(answer('2-1').includes('JS 파일 일곱 개'));
  assert.ok(answer('2-3').includes(`변수 ${counts.tokens}개`) && answer('2-3').includes(`변수 ${counts.dark}개`));
  assert.deepEqual([counts.onclick, counts.listeners, counts.maxWidth], [0, 12, 0]);
  assert.ok(answer('2-4').includes('열두 곳'));
});

test('요청한 레시피 8개를 모두 쓴다', () => {
  ['element-body-moves', 'glass-pill-dictation-typing', 'graze-face-tour', 'integration-hub-map', 'list-stack-press', 'typewriter-moves', 'vertical-word-roll-blur-cycle', 'word-relay-filmstrip']
    .forEach((name) => assert.ok(sources.includes(name), name));
});

test('나레이션 문구와 음성이 하나씩 짝을 이룬다', () => {
  const texts = scenes.flatMap(({ lines }) => lines.map(([, text]) => text));
  assert.deepEqual([...new Set(texts)].sort(), Object.keys(voices).sort());
  const files = Object.values(voices).map(([file]) => file);
  assert.deepEqual([...new Set(files)].sort(), readdirSync(path.join(ROOT, PAGE, 'sound/voice')).filter((file) => file.endsWith('.m4a')).sort());
});

test('나레이션이 겹치지 않고 효과음이 장면 안에서 시작한다', () => {
  scenes.forEach(({ name, dur, lines, cues }) => {
    lines.forEach(([start, text], i) => assert.ok(start + voices[text][1] + MIN_GAP <= (lines[i + 1]?.[0] ?? dur), `${name}: ${text}`));
    assert.ok(cues.length > 0, name);
    cues.forEach(([at, kind]) => assert.ok(at >= 0 && at < dur, `${name}: ${kind} ${at}`));
  });
});

test('대본이나 장면 시각을 고친 뒤 소리를 다시 만들었다', () => {
  assert.equal(JSON.parse(read(`${PAGE}/sound/stamp.json`)).stamp, captions.stamp, 'demo/sound/build.py evaluation을 다시 실행해야 합니다');
  assert.ok(Math.abs(secondsOf(`${PAGE}/sound/film.m4a`) - captions.chapters.duration) < 0.1);
});

test('읽는 규칙을 고친 뒤 음성을 다시 만들었다', () => {
  const script = 'import json,sys; from voice import clip_name; print(json.dumps([clip_name(t) for t in json.load(sys.stdin)]))';
  const names = execFileSync('python3', ['-c', script], { cwd: path.join(ROOT, 'demo/sound'), input: JSON.stringify(Object.keys(voices)), encoding: 'utf8' });
  assert.deepEqual(JSON.parse(names), Object.values(voices).map(([file]) => file));
});

test('문항별 시작 시각 파일이 영상과 같다', () => {
  assert.deepEqual(JSON.parse(read(`${PAGE}/chapters.json`)), captions.chapters);
  assert.equal(captions.chapters.items.length, 15);
});

test('영상이 부르는 그림이 모두 있다', () => {
  const window = {}, asked = new Set();
  const node = () => ({ style: {}, children: [], classList: { toggle() {}, add() {} }, append(...kids) { this.children.push(...kids); }, setAttribute() {}, querySelectorAll: () => [], querySelector: () => node(), set src(value) { asked.add(value); } });
  const document = { createElement: node, createElementNS: node, createTextNode: node };
  const context = vm.createContext({ window, document });
  ['evaluation/script.js', 'evaluation/sound/voice.js', 'evaluation/data.js', 'video/engine.js', 'evaluation/frame.js', ...[1, 2, 3, 4].map((n) => `evaluation/scenes-${n}.js`), 'evaluation/closing.js']
    .forEach((file) => vm.runInContext(read(`demo/${file}`), context));
  window.FILM.scenes.forEach(({ build }) => build(node()));
  assert.ok(asked.size >= 15, `그림 ${asked.size}개`);
  asked.forEach((src) => assert.ok(existsSync(path.join(ROOT, PAGE, src)), src));
});

test('재생기, 가이드 영상, 평가 답변 영상이 서로 연결된다', () => {
  const page = read(`${PAGE}/index.html`);
  ['../player/index.html', '../video/index.html', 'https://github.com/newids/codyssey-b1-1'].forEach((href) => assert.ok(page.includes(`href="${href}"`), href));
  ['demo/player/index.html', 'demo/video/index.html'].forEach((file) => assert.match(read(file), /<a href="\.\.\/evaluation\/index\.html">평가 답변 영상<\/a>/));
});

test('영상 파일은 올리지 않고 개인 정보가 없다', () => {
  assert.match(read('.gitignore'), /^demo\/evaluation\/\*\.mp4$/m);
  const published = ['script.js', 'data.js', 'index.html', 'page.js'].map((name) => read(`${PAGE}/${name}`)).join('\n') + sources;
  assert.doesNotMatch(published, /[\w.]+@(gmail|naver|daum|kakao)\.|이력서/);
});
