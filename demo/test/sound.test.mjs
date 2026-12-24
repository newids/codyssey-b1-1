import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const DEMO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIN_GAP = 0.15;
const load = (file) => { const window = {}; vm.runInNewContext(readFileSync(path.join(DEMO, file), 'utf8'), { window }); return window; };

const captions = JSON.parse(execFileSync('node', [path.join(DEMO, 'sound/captions.mjs')], { encoding: 'utf8' }));
const { VOICE } = load('player/sound/voice.js');
const { FILM_VOICE } = load('video/sound/voice.js');
const filmLines = captions.film.flatMap(({ lines }) => lines.map(([, text]) => text));

/** m4a의 길이(초)를 mvhd 상자에서 읽는다 */
function secondsOf(file) {
  const bytes = readFileSync(path.join(DEMO, file));
  const at = bytes.indexOf('mvhd') + 4;
  return bytes.readUInt32BE(at + 16) / bytes.readUInt32BE(at + 12);
}

[['재생기', captions.player, VOICE, 'player/sound/voice'], ['모션 그래픽', filmLines, FILM_VOICE, 'video/sound/voice']].forEach(([name, texts, voices, folder]) => {
  test(`${name}의 문구와 음성이 하나씩 짝을 이룬다`, () => {
    assert.deepEqual([...new Set(texts)].sort(), Object.keys(voices).sort());
    const files = Object.values(voices).map(([file]) => file);
    files.forEach((file) => assert.ok(existsSync(path.join(DEMO, folder, file)), file));
    assert.deepEqual([...new Set(files)].sort(), readdirSync(path.join(DEMO, folder)).filter((file) => file.endsWith('.m4a')).sort());
  });
});

test('나레이션은 다음 자막이 나오기 전에 끝난다', () => {
  captions.film.forEach(({ name, dur, lines }) => lines.forEach(([start, text], i) => {
    const end = lines[i + 1]?.[0] ?? dur;
    assert.ok(start + FILM_VOICE[text][1] + MIN_GAP <= end, `${name}: ${text}`);
  }));
});

test('효과음은 모두 자기 장면 안에서 시작한다', () => {
  captions.film.forEach(({ name, dur, cues }) => {
    assert.ok(cues.length > 0, name);
    cues.forEach(([at, kind]) => assert.ok(Number.isFinite(at) && at < dur, `${name}: ${kind} ${at}`));
  });
});

test('합친 소리의 길이가 모션 그래픽과 같다', () => {
  const duration = captions.film.reduce((sum, { dur }) => sum + dur, 0);
  assert.ok(Math.abs(secondsOf('video/sound/film.m4a') - duration) < 0.1);
});

test('재생기가 쓰는 효과음과 음악 파일이 있다', () => {
  const names = readFileSync(path.join(DEMO, 'player/sound.js'), 'utf8').match(/EFFECTS = \[(.+)\]/)[1].match(/\w+/g);
  [...names, 'music'].forEach((name) => assert.ok(existsSync(path.join(DEMO, 'player/sound', `${name}.m4a`)), name));
});
