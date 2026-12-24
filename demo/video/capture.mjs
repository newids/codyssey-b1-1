// 모션 그래픽에 쓰는 화면과 측정값을 실제 페이지에서 뽑는다.
// 사용법: PLAYWRIGHT=<playwright-core 경로> node demo/video/capture.mjs
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../player/record/server.mjs';
import { createEncoder } from '../player/record/webp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SHOTS = path.join(HERE, 'shots');
const STAGING = path.join(HERE, '.shots-new'); // 끝까지 성공했을 때만 기존 화면과 바꾼다
const API = 'https://api.github.com/users/newids/repos?per_page=100&sort=updated';
const PAGE_WIDTH = 1200;
/** 둘러보기 장면에서 떠 있다가 내려앉는 요소 */
const FLYERS = ['.logo', '#navMenu', '#themeToggle', '.hero-title', '.hero-role', '.hero-actions', '.hero-facts', '.about-photo', '#aboutTitle', '.about-text', '.skill-card', '#filterBar', '.project-card'];
const TOKENS = ['--color-bg', '--color-text', '--color-accent', '--color-border'];

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core');
const response = await fetch(API);
if (!response.ok) throw new Error(`GitHub API가 ${response.status}를 돌려주었습니다`);
const repos = await response.json();
const server = await startServer(ROOT);
const browser = await chromium.launch();
const encode = await createEncoder(browser);

/** 창을 열어 API 응답을 정한 뒤 run에 넘긴다 */
async function withPage({ width = PAGE_WIDTH, height = 760, scheme = 'light', api = 'ok', scale = 1.5 }, run) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce', colorScheme: scheme, locale: 'ko-KR' });
  const page = await context.newPage();
  let open;
  const gate = new Promise((resolve) => { open = resolve; });
  await page.route('https://api.github.com/**', async (route) => {
    if (api === 'loading') await gate;
    if (api === 'error' || api === 'loading') return route.abort('internetdisconnected');
    return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(api === 'empty' ? [] : repos) });
  });
  await page.goto(server.origin);
  await page.evaluate(() => document.fonts.ready);
  if (api !== 'loading') await page.locator('.project-card, .status-panel').first().waitFor();
  /* 움직임 줄이기에서는 역할 문구가 한 줄로 이어지므로 원래 화면처럼 하나만 남긴다 */
  await page.evaluate(() => { document.querySelector('#heroRole').textContent = ROLES[0]; });
  const result = await run(page);
  open();
  await context.close();
  return result;
}
async function save(page, name, options = {}) {
  writeFileSync(path.join(STAGING, `${name}.webp`), await encode(await page.screenshot({ animations: 'disabled', caret: 'hide', ...options })));
}
const scrollTo = (page, selector) => page.locator(selector).evaluate((node) => node.scrollIntoView({ behavior: 'instant' }));

const captureTour = () => withPage({ scale: 2 }, async (page) => {
  const height = await page.evaluate(() => Math.ceil(document.querySelector('#projectsGrid').getBoundingClientRect().bottom + window.scrollY + 40));
  const clip = { x: 0, y: 0, width: PAGE_WIDTH, height };
  const items = await page.evaluate((selectors) => selectors.flatMap((selector) => [...document.querySelectorAll(selector)].map((node) => {
    const { x, y, width: w, height: h } = node.getBoundingClientRect();
    return { selector, x, y: y + window.scrollY, w, h, r: parseFloat(getComputedStyle(node).borderRadius) || 0 };
  })), FLYERS);
  await page.evaluate(() => { document.querySelector('#scrollTopBtn').style.visibility = 'hidden'; });
  await save(page, 'tour', { clip, fullPage: true });
  await page.evaluate((selectors) => document.querySelectorAll(selectors.join()).forEach((node) => { node.style.visibility = 'hidden'; }), FLYERS);
  await save(page, 'tour-base', { clip, fullPage: true });
  const tags = await page.evaluate(() => Object.fromEntries(['header.site-header', 'nav', 'main', 'section', 'main .skills-grid article', 'footer.site-footer'].map((s) => [s.split(/[ .]/).at(0) === 'main' && s !== 'main' ? 'article' : s.split('.')[0], document.querySelectorAll(s).length])));
  return { tour: { width: PAGE_WIDTH, height, items }, tags };
});

const captureTheme = (scheme) => withPage({ scheme }, async (page) => {
  await save(page, `hero-${scheme}`);
  const toggle = await page.locator('#themeToggle').boundingBox();
  const values = await page.evaluate((names) => names.map((name) => [name, getComputedStyle(document.documentElement).getPropertyValue(name).trim()]), TOKENS);
  return { [scheme]: Object.fromEntries(values), toggle: [toggle.x + toggle.width / 2, toggle.y + toggle.height / 2] };
});

const captureWidth = (width) => withPage({ width, height: 900 }, async (page) => {
  await save(page, `w${width}`);
  const facts = await page.evaluate(() => ({
    columns: getComputedStyle(document.querySelector('#projectsGrid')).gridTemplateColumns.split(' ').length,
    isMenuFolded: getComputedStyle(document.querySelector('#navToggle')).display !== 'none',
  }));
  if (width === 375) {
    for (const [name, selector] of [['phone-projects', '#projectsGrid'], ['phone-contact', '#contactForm']]) {
      await scrollTo(page, selector);
      await save(page, name);
    }
  }
  return { width, ...facts };
});

const captureApi = (api) => withPage({ api }, async (page) => {
  await scrollTo(page, '#projects');
  await save(page, `api-${api}`);
});
const captureForm = () => withPage({}, async (page) => {
  await scrollTo(page, '#contact');
  await page.locator('#contactForm button[type="submit"]').click();
  await page.locator('#contactEmail').pressSequentially('abc');
  await save(page, 'form-error');
});

try {
  rmSync(STAGING, { recursive: true, force: true });
  mkdirSync(STAGING);
  const [tour, light, dark, widths] = await Promise.all([
    captureTour(), captureTheme('light'), captureTheme('dark'), Promise.all([375, 768, 1024, 1440].map(captureWidth)),
    ...['loading', 'ok', 'error', 'empty'].map(captureApi), captureForm(),
  ]);
  const own = repos.filter(({ fork }) => !fork);
  const data = {
    ...tour, widths,
    tokens: TOKENS.map((name) => ({ name, light: light.light[name], dark: dark.dark[name] })), toggle: light.toggle,
    repos: { total: own.length, shown: own.slice(0, 9).map(({ name, language, updated_at: at }) => ({ name, language: language ?? '—', date: at.slice(0, 10).replaceAll('-', '.') })) },
  };
  rmSync(SHOTS, { recursive: true, force: true });
  renameSync(STAGING, SHOTS);
  writeFileSync(path.join(HERE, 'data.js'), `/* capture.mjs가 만든 파일. 직접 고치지 않는다. */\nwindow.FILM_DATA = ${JSON.stringify(data)};\n`);
  console.log(JSON.stringify({ tags: data.tags, widths, tokens: data.tokens, height: data.tour.height, items: data.tour.items.length, total: own.length }));
} finally {
  rmSync(STAGING, { recursive: true, force: true });
  await browser.close();
  await server.close();
}
