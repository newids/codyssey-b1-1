/* 그리기 도구. 모든 화면은 시각 t(초)만으로 정해진다. 그래서 어느 지점으로든 바로 옮기고, 녹화해도 결과가 같다. */
window.FILM = (() => {
  const F = 1 / 30; // 참고한 레시피의 시간 단위(30fps 프레임)
  const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
  /** 지난 프레임부터 흐른 초. requestAnimationFrame이 주는 시각은 재생을 시작한 시각보다 앞설 수 있어 0보다 작아지지 않게 한다 */
  const elapsed = (stamp, last) => clamp((stamp - last) / 1000, 0, 0.1);
  const lerp = (a, b, p) => a + (b - a) * p;
  const EASE = {
    line: (p) => p,
    inOut: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
    out: (p) => 1 - (1 - p) ** 4,
    outCubic: (p) => 1 - (1 - p) ** 3,
    snappy: (p) => 1 - (1 - p) ** 5,
    fall: (p) => p * p * (1.9 - 0.9 * p),
    back: (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2,
  };
  /** 시각 t가 a~b 구간에서 얼마나 지났는지 0~1로 돌려준다. 끝이 없는 구간(Infinity)은 시작하지 않은 것으로 본다. */
  const seg = (t, a, b, ease = EASE.inOut) => (Number.isFinite(a) ? ease(clamp((t - a) / (b - a))) : 0);
  /** a에서 올라가 b에서 최고, c에서 끝나는 값 */
  const pulse = (t, a, b, c) => (t < b ? seg(t, a, b, EASE.outCubic) : 1 - seg(t, b, c));
  const mix = (from, to, p) => {
    const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const [a, b] = [parse(from), parse(to)];
    return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], p))).join(' ')})`;
  };

  /** 요소를 만든다. kids에는 글자나 요소를 넣는다. */
  function h(tag, className = '', ...kids) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...kids);
    return node;
  }
  function svg(tag, attributes = {}, ...kids) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    node.append(...kids);
    return node;
  }
  const css = (node, style) => { Object.assign(node.style, style); return node; };
  const place = (node, x, y, w, height) => css(node, { left: `${x}px`, top: `${y}px`, width: `${w}px`, ...(height === undefined ? {} : { height: `${height}px` }) });
  const shot = (name, className = 'shot') => { const node = h('img', className); node.src = `${window.FILM_OPTIONS?.shots ?? 'shots/'}${name}.webp`; node.alt = ''; return node; };
  /** 아래에서 올라오며 나타나고, 정한 시각에 사라진다 */
  const reveal = (node, t, start, { end = Infinity, rise = 30, length = 0.5 } = {}) => {
    const p = seg(t, start, start + length, EASE.out);
    css(node, { opacity: p * (1 - seg(t, end, end + 0.35)), transform: `translateY(${(1 - p) * rise}px)` });
  };
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  /** 바닥에 남는 그림자 두 겹. 높이 뜰수록 넓고 흐리고 옅어지며 빛의 반대쪽으로 밀린다. */
  function shadowPair(x, y, w, height, radius) {
    const nodes = [h('i', 'shade'), h('i', 'shade')].map((node) => css(place(node, x, y, w, height), { borderRadius: `${radius}px` }));
    const update = (k, alpha = 1, strength = 1) => {
      css(nodes[0], { opacity: alpha * strength * lerp(0.09, 0.22, k), filter: `blur(${lerp(10, 42, k) * strength}px)`, transform: `translate3d(${lerp(6, 34, k)}px, ${lerp(10, 54, k)}px, 1px) scale(${1 + 0.05 * k})` });
      css(nodes[1], { opacity: alpha * lerp(0.3, 0.13, k), filter: `blur(${lerp(3, 20, k)}px)`, transform: `translate3d(${lerp(2, 15, k)}px, ${lerp(3, 28, k)}px, 1.5px) scale(${1 + 0.03 * k})` });
    };
    return { nodes, update };
  }

  const scenes = [];
  const define = (scene) => scenes.push(scene);
  return { F, EASE, clamp, elapsed, lerp, seg, pulse, mix, h, svg, css, place, shot, reveal, setText, shadowPair, define, scenes, data: window.FILM_DATA };
})();
