import { mulberry32 } from "./random.mjs";
import { n, panel, svgDoc } from "./svg.mjs";

function level(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

function neighbors(cols, rows, index) {
  const c = index % cols;
  const r = Math.floor(index / cols);
  const out = [];
  if (c > 0) out.push(index - 1);
  if (c < cols - 1) out.push(index + 1);
  if (r > 0) out.push(index - cols);
  if (r < rows - 1) out.push(index + cols);
  return out;
}

function route(cols, rows, rng) {
  const total = cols * rows;
  const path = [];
  for (let c = 0; c < cols; c++) for (let k = 0; k < rows; k++) path.push((c % 2 === 0 ? k : rows - 1 - k) * cols + c);
  for (let i = 0; i < total * 8; i++) {
    const atEnd = rng() < 0.5;
    const endpoint = atEnd ? path[total - 1] : path[0];
    const options = neighbors(cols, rows, endpoint);
    const pick = options[Math.floor(rng() * options.length)];
    if (pick === path[atEnd ? total - 2 : 1]) continue;
    const j = path.indexOf(pick);
    if (j <= 0 || j >= total - 1) continue;
    if (atEnd) path.push(...path.splice(j + 1).reverse());
    else path.unshift(...path.splice(0, j).reverse());
  }
  return path;
}

function decorativeCounts(cols, rows, rng) {
  const counts = new Array(cols * rows).fill(0);
  for (let i = 0; i < counts.length; i++) counts[i] = Math.max(0, Math.round(rng() * 3 - 1));
  for (let burst = 0; burst < 55; burst++) {
    const cx = Math.floor(rng() * cols);
    const cy = Math.floor(rng() * rows);
    const power = 2 + Math.floor(rng() * 6);
    const radius = 1 + Math.floor(rng() * 3);
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const x = cx + dc;
        const y = cy + dr;
        const distance = Math.hypot(dc, dr);
        if (x < 0 || x >= cols || y < 0 || y >= rows || distance > radius) continue;
        counts[y * cols + x] += Math.max(0, Math.round(power * (1 - distance / (radius + 0.5))));
      }
    }
  }
  return counts;
}

function dataCounts(days, cols, rows) {
  const last = new Date(`${days.at(-1)[0]}T00:00:00Z`);
  const first = new Date(last);
  first.setUTCDate(last.getUTCDate() - (cols - 1) * 7 - last.getUTCDay());
  const lookup = new Map(days);
  const counts = new Array(cols * rows).fill(0);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const date = new Date(first);
      date.setUTCDate(first.getUTCDate() + c * 7 + r);
      if (date > last) continue;
      counts[r * cols + c] = lookup.get(date.toISOString().slice(0, 10)) ?? 0;
    }
  }
  return counts;
}

export function renderSnake({ config, seed, days = null }) {
  const { width, height, cols, rows, cell, gap, duration } = config.snake;
  const { colors } = config;
  const rng = mulberry32(seed ^ 0x5a4e);
  const total = cols * rows;
  const gridW = cols * cell + (cols - 1) * gap;
  const gridH = rows * cell + (rows - 1) * gap;
  const x0 = (width - gridW) / 2;
  const y0 = (height - gridH) / 2;
  const sx = (width - 80) / gridW;
  const sy = (height - 80) / gridH;
  const counts = days ? dataCounts(days, cols, rows) : decorativeCounts(cols, rows, rng);
  const path = route(cols, rows, rng);
  const order = new Array(total);
  path.forEach((index, k) => { order[index] = k; });
  const point = (index) => `${n(x0 + (index % cols) * (cell + gap) + cell / 2)} ${n(y0 + Math.floor(index / cols) * (cell + gap) + cell / 2)}`;
  const d = path.map((index, k) => `${k ? "L" : "M"}${point(index)}`).join("");

  const cells = counts.map((count, index) => {
    const k = order[index];
    const dim = 0.002 + (k / (total - 1)) * 0.92;
    const restore = 0.945 + rng() * 0.025;
    const times = `0;${dim.toFixed(4)};${(dim + 0.006).toFixed(4)};${restore.toFixed(4)};${(restore + 0.022).toFixed(4)};1`;
    const x = x0 + (index % cols) * (cell + gap);
    const y = y0 + Math.floor(index / cols) * (cell + gap);
    return `<rect x="${n(x)}" y="${n(y)}" width="${cell}" height="${cell}" rx="3" fill="${colors.heat[level(count)]}">`
      + `<animate attributeName="opacity" values="1;1;0.12;0.12;1;1" keyTimes="${times}" dur="${duration}s" repeatCount="indefinite"/></rect>`;
  }).join("");

  const defs = `<defs>
    <radialGradient id="ambient" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${colors.crimson}" stop-opacity="0.06"/><stop offset="100%" stop-color="${colors.crimson}" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo"><stop offset="0%" stop-color="${colors.crimson}" stop-opacity="0.75"/><stop offset="45%" stop-color="${colors.crimson}" stop-opacity="0.2"/><stop offset="100%" stop-color="${colors.crimson}" stop-opacity="0"/></radialGradient>
    <filter id="glow-wide" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="glow-mid" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="glow-head" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <path id="snake" d="${d}" pathLength="100" fill="none" stroke-dasharray="3.2 200" stroke-linecap="round" stroke-linejoin="round">
      <animate attributeName="stroke-dashoffset" values="3.2;-96.8;-96.8" keyTimes="0;0.923;1" dur="${duration}s" repeatCount="indefinite"/>
    </path>
  </defs>`;

  const body = `<g>
    <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.02;0.95;0.98;1" dur="${duration}s" repeatCount="indefinite"/>
    <use href="#snake" stroke="${colors.crimson}" stroke-width="34" opacity="0.2" filter="url(#glow-wide)"><animate attributeName="opacity" values="0.15;0.26;0.15" dur="4.5s" repeatCount="indefinite"/></use>
    <use href="#snake" stroke="${colors.crimson}" stroke-width="20" opacity="0.4" filter="url(#glow-mid)"/>
    <use href="#snake" stroke="${colors.crimson}" stroke-width="11" opacity="0.7"/>
    <use href="#snake" stroke="${colors.highlight}" stroke-width="7"/>
    <g>
      <circle r="48" fill="url(#halo)"><animate attributeName="r" values="46;50;46" dur="3s" repeatCount="indefinite"/></circle>
      <circle r="8.5" fill="${colors.highlight}" filter="url(#glow-head)"/>
      <circle r="4.5" fill="${colors.highlight}"/>
      <animateMotion dur="${duration}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.923;1" path="${d}"/>
    </g>
  </g>`;

  const scene = `<g transform="translate(${width / 2} ${height / 2}) scale(${n(sx)} ${n(sy)}) translate(${-width / 2} ${-height / 2})">
    <ellipse cx="${width / 2}" cy="${height / 2}" rx="${width * 0.45}" ry="${height * 0.43}" fill="url(#ambient)"/>
    ${cells}
    ${body}
  </g>`;

  return svgDoc({
    id: "snake",
    title: "Contribution grid with a crimson wandering snake",
    desc: "A crimson contribution grid. A glowing crimson snake with an ivory core follows a self avoiding route across every cell, dimming each cell it passes and restoring the grid before the loop.",
    width,
    height,
    body: `${defs}${panel(width, height, colors.background, colors.border)}${scene}`,
  });
}
