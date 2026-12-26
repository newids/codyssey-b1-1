// 모션 그래픽을 1920x1080, 30fps 영상으로 녹화한다. Playwright와 ffmpeg가 필요하다.
// 사용법: PLAYWRIGHT=<playwright-core 경로> node demo/video/record.mjs [저장할 파일]
//         PLAYWRIGHT=<playwright-core 경로> node demo/video/record.mjs --page demo/evaluation [저장할 파일]
// 소리는 demo/sound/build.py가 만든 sound/film.m4a를 합친다.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cpus, tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const VIDEO = path.dirname(fileURLToPath(import.meta.url));
const { values, positionals } = parseArgs({ options: { page: { type: 'string', default: VIDEO } }, allowPositionals: true });
const HERE = path.resolve(values.page);
const FPS = 30;
const WORKERS = Math.max(2, Math.min(6, Math.floor(cpus().length / 2)));
const target = path.resolve(positionals[0] ?? path.join(HERE, HERE === VIDEO ? 'film.mp4' : `${path.basename(HERE)}.mp4`));
const SOUND = path.join(HERE, 'sound/film.m4a');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core');

const ffmpeg = (args, stdin = 'ignore') => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: [stdin, 'inherit', 'inherit'] });
async function finish(child) {
  const [code] = await once(child, 'close');
  if (code !== 0) throw new Error(`ffmpeg가 ${code}로 끝났습니다`);
}
async function openFilm(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1300 } });
  await page.goto(`${pathToFileURL(path.join(HERE, 'index.html'))}#still`);
  await page.addStyleTag({ content: '#screen{position:fixed!important;z-index:99;inset:0 auto auto 0;width:1920px;height:1080px;max-height:none!important;border-radius:0!important}footer{display:none!important}' });
  await page.evaluate(async () => { await window.film.ready; dispatchEvent(new Event('resize')); });
  return page;
}
async function recordPart(browser, from, to, file) {
  const page = await openFilm(browser);
  const encoder = ffmpeg(['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', file], 'pipe');
  const closed = finish(encoder);
  closed.catch(() => {}); // 실패는 아래의 await가 알린다
  encoder.stdin.on('error', () => {}); // ffmpeg가 먼저 끝난 경우도 closed가 알린다
  try {
    for (let frame = from; frame < to; frame += 1) {
      await page.evaluate((t) => window.film.render(t), frame / FPS);
      const image = await page.screenshot({ type: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: 1920, height: 1080 } });
      if (!encoder.stdin.write(image)) await Promise.race([once(encoder.stdin, 'drain'), closed]);
    }
    encoder.stdin.end();
    await closed;
  } catch (error) {
    encoder.kill();
    throw error;
  }
}

statSync(SOUND); // 소리 파일이 없으면 녹화하기 전에 멈춘다
const folder = mkdtempSync(path.join(tmpdir(), 'film-'));
const browser = await chromium.launch();
try {
  const page = await openFilm(browser);
  const total = Math.round((await page.evaluate(() => window.film.duration)) * FPS);
  const parts = Array.from({ length: WORKERS }, (_, i) => ({ from: Math.floor((total * i) / WORKERS), to: Math.floor((total * (i + 1)) / WORKERS), file: path.join(folder, `${i}.mp4`) }));
  await Promise.all(parts.map(({ from, to, file }) => recordPart(browser, from, to, file)));
  const list = path.join(folder, 'list.txt');
  writeFileSync(list, parts.map(({ file }) => `file '${file}'\n`).join(''));
  await finish(ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-i', SOUND, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', target]));
  console.log(`${target}: ${total}프레임, ${(total / FPS).toFixed(1)}초, ${(statSync(target).size / 1e6).toFixed(1)}MB`);
} finally {
  await browser.close();
  rmSync(folder, { recursive: true, force: true });
}
