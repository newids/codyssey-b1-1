// 사용법: PLAYWRIGHT=<playwright-core 경로> node demo/player/record/index.mjs
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRecorder } from './recorder.mjs';
import { codeChapters } from './scenario-code.mjs';
import { demoChapters } from './scenario-demo.mjs';
import { startServer } from './server.mjs';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(OUT, '../..');
const shotsDir = path.join(OUT, 'shots');
const stagingDir = path.join(OUT, '.shots-new'); // 끝까지 성공했을 때만 기존 기록과 바꾼다
const API = 'https://api.github.com/users/newids/repos?per_page=100&sort=updated';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core');
/* 화면에 나오는 저장소 목록은 기록하는 시점의 실제 응답이다 */
const response = await fetch(API);
if (!response.ok) throw new Error(`GitHub API가 ${response.status}를 돌려주었습니다`);
const repos = await response.json();

const server = await startServer(ROOT);
const browser = await chromium.launch();
try {
  rmSync(stagingDir, { recursive: true, force: true });
  mkdirSync(stagingDir);
  const recorder = await createRecorder({ browser, origin: server.origin, root: ROOT, shotsDir: stagingDir, repos });
  const programs = [
    { name: '기능 시연', chapters: await Promise.all(demoChapters(recorder)) },
    { name: '코드 설명', chapters: await Promise.all(codeChapters(recorder, ROOT)) },
  ];
  rmSync(shotsDir, { recursive: true, force: true });
  renameSync(stagingDir, shotsDir);
  const recordedAt = new Date().toISOString().slice(0, 10);
  writeFileSync(path.join(OUT, 'data.js'), `/* record/index.mjs가 만든 파일. 직접 고치지 않는다. */\nwindow.DEMO = ${JSON.stringify({ recordedAt, programs })};\n`);
  const steps = programs.map(({ name, chapters }) => `${name} ${chapters.flatMap((c) => c.actions).flat().length}단계`);
  console.log(`${steps.join(', ')}, 화면 ${readdirSync(shotsDir).length}장`);
} finally {
  rmSync(stagingDir, { recursive: true, force: true });
  await browser.close();
  await server.close();
}
