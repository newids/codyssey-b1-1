/** 기록한 값을 읽기 좋게 정리하는 순수 함수들 */
const quote = (value) => (typeof value === 'string' ? `'${value}'` : String(value));

/** 직전 상태와 달라진 값만 [이름, 이전, 이후]로 돌려준다 */
export function diffState(before, after) {
  return Object.keys(after)
    .filter((key) => key in before && before[key] !== after[key])
    .map((key) => [key, quote(before[key]), quote(after[key])]);
}

const words = (text) => (text ?? '').split(/\s+/).filter(Boolean);

/** 같은 요소의 변화는 처음 값과 마지막 값으로 합치고, 사람이 읽을 문장으로 바꾼다 */
export function summarizeDom(records) {
  const merged = records.reduce((map, record) => {
    const key = `${record.type}|${record.node}|${record.name ?? ''}`;
    const old = map.get(key);
    return new Map(map).set(key, old ? { ...record, from: old.from, times: old.times + 1 } : { ...record, times: 1 });
  }, new Map());
  const lines = [...merged.values()].flatMap(({ type, node, name, from, to, count, text }) => {
    if (type !== 'attributes') return [count ? `${node} 안의 요소 ${count}개` : text ? `${node} 글자 "${text}"` : `${node} 비움`];
    if (name !== 'class') return from === to ? [] : [`${node} ${name}="${to}"`];
    const old = words(from), now = words(to);
    return [...now.filter((c) => !old.includes(c)).map((c) => `${node} 클래스 ${c} 추가`), ...old.filter((c) => !now.includes(c)).map((c) => `${node} 클래스 ${c} 제거`)];
  });
  const counts = lines.reduce((map, line) => new Map(map).set(line, (map.get(line) ?? 0) + 1), new Map());
  return [...counts].map(([line, times]) => (times > 1 ? `${line} (${times}곳)` : line));
}

/** 소스에서 from이 있는 줄부터 to가 있는 줄까지 잘라 줄 번호를 붙인다 */
export function excerpt(source, { file, from, to = from, hot = [] }) {
  const lines = source.split('\n');
  const find = (text, start) => {
    const index = lines.findIndex((line, i) => i >= start && line.includes(text));
    if (index < 0) throw new Error(`${file}에서 찾지 못한 코드: ${text}`);
    return index;
  };
  const first = find(from, 0), last = find(to, first);
  const marked = hot.map((text) => find(text, first));
  if (marked.some((index) => index > last)) throw new Error(`${file}: 강조할 줄이 범위 밖입니다 (${from})`);
  return { file, lines: lines.slice(first, last + 1).map((text, i) => ({ n: first + i + 1, text, hot: marked.includes(first + i) })) };
}
