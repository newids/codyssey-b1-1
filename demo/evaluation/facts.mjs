// 답변에 나오는 코드와 숫자를 지금 소스에서 뽑아 data.js에 저장한다.
// 사용법: node demo/evaluation/facts.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { excerpt } from '../player/record/model.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
const STYLE = 'css/style.css', API = 'js/github.js', THEME = 'js/theme.js', NAV = 'js/nav.js';

const CODE = {
  readTheme: { file: THEME, from: 'const readInitialTheme', to: 'return systemDarkQuery' },
  clickTheme: { file: THEME, from: "themeToggleBtn.addEventListener('click'", to: '});' },
  root: { file: STYLE, from: ':root {', to: '--color-accent:' },
  dark: { file: STYLE, from: "[data-theme='dark'] {", to: '--color-accent:' },
  passive: { file: NAV, from: "window.addEventListener('scroll'" },
  delegate: { file: API, from: "filterBar.addEventListener('click'", to: 'button.dataset.filter', after: 1 },
  loadRepos: { file: API, from: 'async function loadRepos()', to: "setState({ status: 'error'" },
  setState: { file: API, from: 'const setState =', to: '};' },
  save: { file: API, from: "setState({ status: 'success'" },
  navbar: { file: STYLE, from: '.navbar {', to: '}' },
  grid: { file: STYLE, from: '.projects-grid {', to: '}' },
};
/** 화면에 일부만 적는 코드. 소스에 그대로 있어야 한다. */
const FRAGMENTS = {
  own: [API, 'data.filter(({ fork }) => !fork)'], visible: [API, 'language === state.filter'], slice: [API, 'visibleRepos.slice(0, MAX_VISIBLE_REPOS)'],
  map: [API, 'shownRepos.map(createRepoCard)'], join: [API, ".join('')"], hero: [STYLE, 'grid-template-columns: 8fr 4fr;'], column: [STYLE, 'flex-direction: column;'],
  limit: [API, 'GitHub API 요청 한도(시간당 60회)를 넘었습니다.'], offline: [API, '네트워크에 연결할 수 없습니다.'],
  noName: ['js/contactForm.js', '이름을 입력해주세요.'], noMail: ['js/contactForm.js', '이메일을 입력해주세요.'], badMail: ['js/contactForm.js', '올바른 이메일 형식이 아닙니다.'], noMessage: ['js/contactForm.js', '메시지를 입력해주세요.'],
};

/** after만큼 뒤의 줄을 더 가져온다. 닫는 괄호처럼 같은 글이 안쪽에도 있는 줄에 쓴다. */
function pick({ after = 0, ...spec }) {
  const source = read(spec.file), cut = excerpt(source, spec), last = cut.lines.at(-1).n;
  return { ...cut, lines: [...cut.lines, ...source.split('\n').slice(last, last + after).map((text, i) => ({ n: last + i + 1, text }))] };
}
const count = (text, pattern) => (text.match(pattern) ?? []).length;
const block = (style, selector) => style.split(`${selector} {`)[1].split('\n}')[0];
function dedent({ file, lines }) {
  const base = lines[0].text.search(/\S/);
  return { file, line: lines[0].n, lines: lines.map(({ text }) => text.slice(base).trimEnd()) };
}

export function collect() {
  const html = read('index.html'), style = read(STYLE);
  const scripts = readdirSync(path.join(ROOT, 'js')).filter((name) => name.endsWith('.js')).sort();
  const js = scripts.map((name) => read(`js/${name}`)).join('\n');
  const window = {};
  vm.runInNewContext(read('demo/video/data.js'), { window });
  const { widths, repos, tokens } = window.FILM_DATA;
  Object.values(FRAGMENTS).forEach(([file, text]) => { if (!read(file).includes(text)) throw new Error(`${file}에서 찾지 못한 코드: ${text}`); });
  return {
    code: Object.fromEntries(Object.entries(CODE).map(([name, spec]) => [name, dedent(pick(spec))])),
    text: Object.fromEntries(Object.entries(FRAGMENTS).map(([name, [, text]]) => [name, text])),
    counts: {
      tokens: count(block(style, ':root'), /^\s+--/gm), dark: count(block(style, "[data-theme='dark']"), /^\s+--/gm), accent: count(style, /var\(--color-accent\)/g),
      listeners: count(js, /addEventListener\(/g), onclick: count(html + js, /onclick/gi), minWidth: count(style, /@media[^{]*min-width/g), maxWidth: count(style, /@media[^{]*max-width/g),
      ...Object.fromEntries(['header', 'nav', 'main', 'section', 'article', 'footer', 'ol', 'dl'].map((tag) => [tag, count(html, new RegExp(`<${tag}\\b`, 'g'))])),
    },
    scripts, widths, repos, tokens,
  };
}
export const render = () => `/* facts.mjs가 만든 파일. 직접 고치지 않는다. */\nwindow.EVALUATION_DATA = ${JSON.stringify(collect())};\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(path.join(HERE, 'data.js'), render());
