/** 실제 페이지를 조작하며 단계마다 화면, 상태, DOM 변화, 코드를 기록한다. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { diffState, excerpt, summarizeDom } from './model.mjs';
import { createEncoder } from './webp.mjs';

const SETTLE_MS = 80;
const MIN_VISIBLE_PX = 4;
export const DESKTOP = { width: 1200, height: 760 };
export const MOBILE = { width: 390, height: 760 };

/** 페이지보다 먼저 실행된다. DOM 변화를 모으고, 지금 상태를 읽는 함수를 둔다. */
function installProbe() {
  const log = [];
  const nameOf = (node) => (node.id ? `#${node.id}` : node.classList?.length ? `.${node.classList[0]}` : node.localName);
  const observer = new MutationObserver((records) => records.forEach(({ type, target, attributeName, oldValue }) => {
    if (target.id === 'heroRole') return;
    if (type === 'attributes') log.push({ type, node: nameOf(target), name: attributeName, from: oldValue, to: target.getAttribute(attributeName) });
    else log.push({ type, node: nameOf(target), count: target.childElementCount, text: target.childElementCount ? '' : target.textContent.trim() });
  }));
  observer.observe(document, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'data-theme', 'aria-expanded', 'aria-pressed', 'aria-invalid'] });
  window.__drain = () => log.splice(0);
}

/** state와 formState는 js/github.js, js/contactForm.js가 선언한 실제 상수다. */
function readState() {
  /* global state, formState */
  const has = (selector, name) => document.querySelector(selector).classList.contains(name);
  return {
    'html[data-theme]': document.documentElement.dataset.theme,
    "localStorage['portfolio-theme']": localStorage.getItem('portfolio-theme'),
    '메뉴 is-open': has('#navMenu', 'is-open'),
    'scrollY ≥ 60': window.scrollY >= 60,
    'scrollY ≥ 300': window.scrollY >= 300,
    'state.status': state.status,
    'state.repos.length': state.repos.length,
    'state.filter': state.filter,
    'state.errorMessage': state.errorMessage,
    'formState.errors.name': formState.errors.name,
    'formState.errors.email': formState.errors.email,
    'formState.errors.message': formState.errors.message,
    'formState.isSubmitted': formState.isSubmitted,
  };
}

export async function createRecorder({ browser, origin, root, shotsDir, repos }) {
  const encode = await createEncoder(browser);

  async function saveShot(page) {
    const bytes = await encode(await page.screenshot({ animations: 'disabled', caret: 'hide' }));
    const name = `${createHash('sha1').update(bytes).digest('hex').slice(0, 10)}.webp`;
    writeFileSync(path.join(shotsDir, name), bytes);
    return name;
  }

  const readCode = (code) => (code ? excerpt(readFileSync(path.join(root, code.file), 'utf8'), code) : null);

  /** 창 하나를 열고 그 안에서 한 장을 기록한다 */
  async function chapter(info, { viewport = DESKTOP, motion = 'reduce', scheme = 'light' } = {}, run) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1.5, reducedMotion: motion, colorScheme: scheme, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
    const page = await context.newPage();
    const errors = [];
    const actions = [];
    const api = { mode: 'ok', gate: null, last: null };
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(installProbe);
    await page.route('https://api.github.com/**', async (route) => {
      const { mode } = api;
      api.last = '응답 대기';
      await api.gate?.promise;
      if (mode === 'offline') { api.last = '연결 실패'; return route.abort('internetdisconnected'); }
      const status = mode === 'ok' ? 200 : mode;
      api.last = String(status);
      return route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(status === 200 ? repos : { message: 'error' }) });
    });

    let before = {};
    let shot = null;
    const size = () => page.viewportSize();

    async function rectOf(selector) {
      const box = await page.locator(selector).first().boundingBox();
      const { width, height } = size();
      if (!box) throw new Error(`화면에 없는 대상: ${selector}`);
      const x = Math.max(0, box.x), y = Math.max(0, box.y);
      const w = Math.min(width, box.x + box.width) - x, h = Math.min(height, box.y + box.height) - y;
      if (w < MIN_VISIBLE_PX || h < MIN_VISIBLE_PX) throw new Error(`창 밖에 있는 대상: ${selector}`);
      return [x / width, y / height, w / width, h / height].map((n) => Number(n.toFixed(4)));
    }
    const spotsOf = (look = []) => Promise.all(look.map(async ([selector, label]) => ({ rect: await rectOf(selector), label })));
    const push = (step) => actions.at(-1).push({ request: null, event: null, changes: [], dom: [], spots: [], click: null, ...step, size: [size().width, size().height] });
    const drain = async () => {
      await page.waitForTimeout(SETTLE_MS);
      if (errors.length) throw new Error(errors.join('\n'));
      const after = await page.evaluate(readState);
      const changes = diffState(before, after);
      before = after;
      return { changes, dom: summarizeDom(await page.evaluate(() => window.__drain())) };
    };

    const session = {
      page, api,
      hold() { let open; const promise = new Promise((resolve) => { open = resolve; }); api.gate = { promise, open }; },
      release() { api.gate?.open(); api.gate = null; },
      async open(url = '/') {
        await page.goto(origin + url);
        await page.evaluate(() => document.fonts.ready);
        if (!api.gate) await page.locator('.project-card, .status-panel').first().waitFor();
        await drain();
      },
      /** 준비 동작. 기록에 남기지 않는다. */
      async prepare(act) { await act(page); await drain(); },
      async scrollTo(selector, block = 'start') {
        await page.locator(selector).first().evaluate((node, where) => node.scrollIntoView({ block: where, behavior: 'instant' }), block);
        await drain();
      },
      /** 화면만 보여 주는 단계 */
      async show({ op = '화면', cap, why, look, code, facts, isNew = true, request = false }) {
        if (isNew) actions.push([]);
        const result = await drain();
        shot = await saveShot(page);
        push({ op, cap, why, shot, spots: await spotsOf(look), changes: facts ? await page.evaluate(facts) : result.changes, dom: result.dom, code: readCode(code), request: request ? api.last : null });
      },
      /** 이벤트 → 상태 → 화면. 상태 단계는 다시 그리기 직전이므로 앞 화면을 그대로 둔다. */
      async act({ target, name, press, event, state, screen, request = false }) {
        actions.push([]);
        await drain();
        shot = await saveShot(page);
        push({ op: '이벤트', cap: event.cap, why: event.why, shot, event: name, click: target ? await rectOf(target) : null, spots: event.label ? await spotsOf([[target, event.label]]) : [], code: readCode(event.code) });
        await (press ? press(page) : page.locator(target).first().click());
        const drained = await drain();
        /* 새로고침처럼 페이지 전체가 바뀌면 DOM 변화 대신 읽은 값을 보여 준다 */
        const { changes, dom } = screen.facts ? { changes: await page.evaluate(screen.facts), dom: [] } : drained;
        if (state) push({ op: '상태', cap: state.cap, why: state.why, shot, event: name, changes, code: readCode(state.code) });
        shot = await saveShot(page);
        push({ op: '화면', cap: screen.cap, why: screen.why, shot, event: name, changes, dom, spots: await spotsOf(screen.look), code: readCode(screen.code ?? state?.code), request: request ? api.last : null });
      },
      code({ cap, why, code }) { actions.push([{ op: '코드', cap, why, code: readCode(code) }]); },
    };
    await run(session);
    await context.close();
    return { ...info, actions };
  }
  return { chapter, readCode };
}
