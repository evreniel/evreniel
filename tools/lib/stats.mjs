import { mulberry32 } from "./random.mjs";
import { circle, formatNumber, panel, rect, svgDoc, text } from "./svg.mjs";

const STARS = [
  [90, 42, 1.2, 0.2], [142, 30, 1, 0.12], [252, 44, 1.4, 0.18],
  [318, 88, 1, 0.1], [70, 202, 1.2, 0.16], [238, 214, 1, 0.1],
  [330, 172, 1.4, 0.14], [438, 32, 1, 0.12], [524, 214, 1.2, 0.14],
  [612, 30, 1, 0.1], [720, 214, 1.2, 0.14], [836, 32, 1, 0.12],
  [948, 214, 1, 0.1], [1042, 40, 1.4, 0.16], [1124, 210, 1, 0.12],
  [1160, 56, 1, 0.08], [36, 112, 1, 0.1], [1160, 176, 1, 0.1],
];

function level(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

function heatGrid(days, config, width) {
  const { cell: requested, gap } = config.stats;
  const { colors } = config;
  const pad = new Date(`${days[0][0]}T00:00:00Z`).getUTCDay();
  const cols = Math.ceil((pad + days.length) / 7);
  const available = width - 96;
  const cell = Math.max(1, Math.min(requested, Math.floor((available - gap * (cols - 1)) / cols)));
  const gridWidth = cols * (cell + gap) - gap;
  const x0 = (width - gridWidth) / 2;
  const y0 = 158;
  const cells = days.map(([date, count], index) => {
    const slot = pad + index;
    const x = x0 + Math.floor(slot / 7) * (cell + gap);
    const y = y0 + (slot % 7) * (cell + gap);
    return rect(x, y, cell, cell, colors.heat[level(count)], { rx: 1 });
  }).join("");
  const firstYear = days[0][0].slice(0, 4);
  const lastYear = days[days.length - 1][0].slice(0, 4);
  return {
    body: cells,
    width: gridWidth,
    x0,
    labels: text(x0, 214, 9, firstYear, { fill: colors.secondary, weight: 500 })
      + text(x0 + gridWidth, 214, 9, lastYear, { fill: colors.secondary, weight: 500, anchor: "end" }),
  };
}

export function renderStats({ stats, config }) {
  const { width, height } = config.stats;
  const { colors } = config;
  const grid = heatGrid(stats.days, config, width);
  const rng = mulberry32((config.seed ^ 0x51a7) >>> 0);
  const dust = STARS.map(([x, y, r, opacity], index) =>
    circle(x + (rng() - 0.5) * 8, y + (rng() - 0.5) * 8, r, index % 4 === 0 ? colors.crimson : colors.foreground, { opacity })
  ).join("");

  const metrics = [
    [632, "CURRENT STREAK", formatNumber(stats.currentStreak)],
    [832, "STARS", formatNumber(stats.stars)],
    [1012, "ACTIVE REPOS", formatNumber(stats.activeRepos)],
  ];
  const metricMarkup = metrics.map(([x, label, value]) =>
    text(x, 58, 10, label, { fill: colors.muted, spacing: 1.2 })
    + text(x, 96, 26, value, { fill: colors.foreground, weight: 600 })
  ).join("");

  const desc = `Nocturne Crimson panel with ${formatNumber(stats.total)} contributions since ${stats.since}, `
    + `a ${formatNumber(stats.currentStreak)} day streak, ${formatNumber(stats.stars)} stars, `
    + `and ${stats.activeRepos} active public repositories.`;

  const body = [
    panel(width, height, colors.background, colors.border),
    dust,
    text(48, 58, 10, `CONTRIBUTIONS SINCE ${stats.since}`, { fill: colors.muted, spacing: 1.4 }),
    text(44, 132, 76, formatNumber(stats.total), { fill: colors.crimson, weight: 600 }),
    metricMarkup,
    text(1152, 30, 9, "GITHUB STATISTICS", { fill: colors.secondary, anchor: "end", spacing: 1.6, family: "mono" }),
    `<line x1="48" y1="145" x2="1152" y2="145" stroke="${colors.border}"/>`,
    grid.body,
    grid.labels,
  ].join("");

  return svgDoc({
    id: "stats",
    title: `GitHub statistics: ${formatNumber(stats.total)} contributions since ${stats.since}`,
    desc,
    width,
    height,
    body,
  });
}
