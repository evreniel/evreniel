import { mulberry32, range } from "./random.mjs";
import { circle, n, panel, svgDoc } from "./svg.mjs";

function spiralPath(radius, turns, offset) {
  const steps = 240;
  const tMax = turns * Math.PI * 2;
  const growth = Math.log(radius / 6) / tMax;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tMax;
    const r = 6 * Math.exp(growth * t);
    const angle = t + offset;
    points.push(`${n(Math.cos(angle) * r)} ${n(Math.sin(angle) * r)}`);
  }
  return `M${points.join("L")}`;
}

function cloud(points) {
  return points.map(([x, y]) => `M${n(x)} ${n(y)}h.01`).join("");
}

function dot(points, width, opacity, color, scale = 1) {
  if (!points.length) return "";
  return `<path d="${cloud(points)}" stroke="${color}" stroke-width="${n(width * scale)}" stroke-linecap="round" opacity="${opacity}"/>`;
}

function body(rng, {
  radius, turns, armWidth, dots, disk, core,
  dotScale = 1, gradient, dotColor, coreColor, coreGradient, haloGradient,
}) {
  const tMax = turns * Math.PI * 2;
  const growth = Math.log(radius / 6) / tMax;
  const coreRadius = Math.max(6, radius * 0.11);
  const arms = [];
  for (let i = 0; i < 4; i++) {
    const d = spiralPath(radius, turns, i * Math.PI / 2);
    const fade = i % 2 ? 0.55 : 1;
    arms.push(`<path d="${d}" fill="none" stroke="url(#${gradient})" stroke-width="${armWidth * 2}" opacity="${0.05 * fade}" filter="url(#wide)"/>`);
    arms.push(`<path d="${d}" fill="none" stroke="url(#${gradient})" stroke-width="${armWidth * 0.8}" opacity="${0.12 * fade}" filter="url(#soft)"/>`);
    arms.push(`<path d="${d}" fill="none" stroke="url(#${gradient})" stroke-width="${armWidth * 0.22}" opacity="${0.28 * fade}"/>`);
  }
  const armDots = [];
  for (let i = 0; i < dots; i++) {
    const t = rng() ** 0.8 * tMax;
    const r = 6 * Math.exp(growth * t);
    const angle = t + (i % 4) * Math.PI / 2;
    const spread = (14 + 70 * (r / radius)) * ((rng() + rng() + rng() - 1.5) / 1.5);
    armDots.push([Math.cos(angle) * r - Math.sin(angle) * spread, Math.sin(angle) * r + Math.cos(angle) * spread]);
  }
  const diskDots = [];
  for (let i = 0; i < disk; i++) {
    const angle = rng() * Math.PI * 2;
    const r = radius * rng() ** 1.5;
    diskDots.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }
  const coreDots = [];
  for (let i = 0; i < core; i++) {
    const angle = rng() * Math.PI * 2;
    const r = coreRadius * rng() ** 1.8;
    coreDots.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }
  const fine = Math.floor(dots * 0.75);
  const mid = Math.floor(dots * 0.93);
  const halo = `url(#${haloGradient})`;
  const center = `url(#${coreGradient})`;
  return `<ellipse rx="${radius * 1.2}" ry="${radius * 0.58}" fill="${halo}" opacity="0.13"/><ellipse rx="${radius * 0.9}" ry="${radius * 0.42}" fill="${halo}" opacity="0.2"/><ellipse rx="${radius * 0.78}" ry="${radius * 0.34}" fill="${center}" opacity="0.09"/>`
    + arms.join("")
    + dot([...diskDots, ...armDots.slice(0, fine)], 1.3, 0.42, dotColor, dotScale)
    + dot(armDots.slice(fine, mid), 2, 0.7, dotColor, dotScale)
    + dot(armDots.slice(mid), 3, 1, dotColor, dotScale)
    + dot(coreDots, 1.8, 0.9, coreColor, dotScale)
    + dot(coreDots.filter((_, i) => i % 3 === 0), 2.8, 1, coreColor, dotScale)
    + `<ellipse rx="${radius * 0.55}" ry="${radius * 0.28}" fill="${halo}" opacity="0.18"/><ellipse rx="${radius * 0.32}" ry="${radius * 0.16}" fill="${center}" opacity="0.25"/><ellipse rx="${radius * 0.18}" ry="${radius * 0.09}" fill="${center}" opacity="0.55"/><ellipse rx="${radius * 0.13}" ry="${radius * 0.075}" fill="${center}"/>`
    + `<ellipse rx="${radius * 0.33}" ry="${radius * 0.18}" fill="${halo}" opacity="0.3"/><ellipse rx="${radius * 0.22}" ry="${radius * 0.11}" fill="${center}" opacity="0.28"/>`
    + `<circle r="${Math.max(1.5, radius * 0.008)}" fill="${coreColor}"/>`;
}

function starfield(rng, width, height, count, colors) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    const opacity = range(rng, 0.1, 0.55);
    const duration = range(rng, 3, 9);
    const delay = range(rng, -9, 0);
    const roll = ((i * 37) % 100) / 100;
    const color = roll < 0.06 ? colors.tertiary : roll < 0.14 ? colors.crimson : roll < 0.34 ? colors.secondary : colors.foreground;
    stars.push(`<circle class="star" cx="${n(range(rng, 2, width - 2))}" cy="${n(range(rng, 2, height - 2))}" r="${n(range(rng, 0.3, 1.2))}" fill="${color}" style="--o:${opacity.toFixed(2)};--d:${duration.toFixed(1)}s;--delay:${delay.toFixed(1)}s"/>`);
  }
  for (let i = 0; i < 6; i++) {
    const x = range(rng, 40, width - 40);
    const y = range(rng, 24, height - 24);
    stars.push(circle(x, y, range(rng, 3.5, 5.5), "url(#halo)", { opacity: 0.5 }));
    stars.push(circle(x, y, range(rng, 0.7, 1.2), colors.highlight, { opacity: 0.7 }));
  }
  return stars.join("");
}

function meteors(rng, count, width, colors) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = range(rng, -140, width * 0.55);
    const y = range(rng, -60, 18);
    const dx = range(rng, width * 0.6, width * 0.95);
    const dy = range(rng, 220, 360);
    const length = range(rng, 46, 84);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const duration = range(rng, 11, 18);
    const delay = -range(rng, 0, 20);
    out.push(`<g transform="translate(${n(x)} ${n(y)})"><g class="meteor" style="--dx:${n(dx)}px;--dy:${n(dy)}px;--d:${duration.toFixed(1)}s;--delay:${delay.toFixed(1)}s"><g transform="rotate(${n(angle)})"><path d="M0 0 L${n(-length)} -1.5 L${n(-length * 0.55)} 0 L${n(-length)} 1.5 Z" fill="url(#meteor)"/><circle r="4" fill="url(#halo)" opacity="0.7"/><circle r="1.4" fill="${colors.highlight}"/></g></g></g>`);
  }
  return out.join("");
}

export function renderBanner({ config, seed }) {
  const rng = mulberry32(seed);
  const { width, height, galaxy, companion, stars, meteors: meteorCount } = config.banner;
  const { colors } = config;
  const css = `<style>
    .star { opacity: var(--o); animation: twinkle var(--d) ease-in-out infinite var(--delay); }
    .meteor { animation: meteor var(--d) linear infinite var(--delay); }
    .spin { animation: spin 180s linear infinite; transform-origin: 0 0; }
    .spin-reverse { animation: spin-reverse 240s linear infinite; transform-origin: 0 0; }
    @keyframes twinkle { 0%, 100% { opacity: var(--o); } 50% { opacity: calc(var(--o) * 0.18); } }
    @keyframes meteor { 0% { transform: translate(0, 0); opacity: 0; } 6% { opacity: 1; } 55% { opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)); opacity: 0; } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes spin-reverse { to { transform: rotate(-360deg); } }
    @media (prefers-reduced-motion: reduce) { .star, .spin, .spin-reverse { animation: none; } .meteor { display: none; } }
  </style>`;
  const defs = `<defs>
    <radialGradient id="sky" cx="46%" cy="42%" r="78%"><stop offset="0%" stop-color="${colors.sky}"/><stop offset="100%" stop-color="${colors.void}"/></radialGradient>
    <radialGradient id="core"><stop offset="0%" stop-color="${colors.highlight}" stop-opacity="0.95"/><stop offset="22%" stop-color="${colors.foreground}" stop-opacity="0.4"/><stop offset="58%" stop-color="${colors.crimson}" stop-opacity="0.11"/><stop offset="100%" stop-color="${colors.crimson}" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo"><stop offset="0%" stop-color="${colors.crimson}" stop-opacity="0.8"/><stop offset="30%" stop-color="${colors.crimson}" stop-opacity="0.14"/><stop offset="100%" stop-color="${colors.crimson}" stop-opacity="0"/></radialGradient>
    <radialGradient id="core-small"><stop offset="0%" stop-color="${colors.highlight}" stop-opacity="0.95"/><stop offset="22%" stop-color="${colors.foreground}" stop-opacity="0.4"/><stop offset="58%" stop-color="${colors.tertiary}" stop-opacity="0.11"/><stop offset="100%" stop-color="${colors.tertiary}" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo-small"><stop offset="0%" stop-color="${colors.tertiary}" stop-opacity="0.8"/><stop offset="30%" stop-color="${colors.tertiary}" stop-opacity="0.14"/><stop offset="100%" stop-color="${colors.tertiary}" stop-opacity="0"/></radialGradient>
    <radialGradient id="arm" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${galaxy.radius}"><stop offset="0%" stop-color="${colors.crimson}" stop-opacity="0.95"/><stop offset="18%" stop-color="${colors.crimson}" stop-opacity="0.55"/><stop offset="55%" stop-color="${colors.crimsonDeep}" stop-opacity="0.14"/><stop offset="100%" stop-color="${colors.crimsonDeep}" stop-opacity="0"/></radialGradient>
    <radialGradient id="arm-small" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${companion.radius}"><stop offset="0%" stop-color="${colors.tertiary}" stop-opacity="0.95"/><stop offset="18%" stop-color="${colors.tertiary}" stop-opacity="0.55"/><stop offset="55%" stop-color="${colors.secondary}" stop-opacity="0.14"/><stop offset="100%" stop-color="${colors.secondary}" stop-opacity="0"/></radialGradient>
    <linearGradient id="meteor" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${colors.crimson}" stop-opacity="0"/><stop offset="70%" stop-color="${colors.crimson}" stop-opacity="0.55"/><stop offset="100%" stop-color="${colors.highlight}" stop-opacity="0.95"/></linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4"/></filter>
    <filter id="wide" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
    <clipPath id="frame"><rect width="${width}" height="${height}" rx="18"/></clipPath>
  </defs>`;

  const scene = [
    `<g clip-path="url(#frame)">`,
    starfield(rng, width, height, stars, colors),
    `<g transform="translate(${galaxy.x} ${galaxy.y}) rotate(${galaxy.rotation}) scale(1 ${galaxy.tilt})"><g class="spin">${body(rng, { radius: galaxy.radius, turns: galaxy.turns, armWidth: galaxy.armWidth, dots: 7500, disk: 3500, core: 800, gradient: "arm", dotColor: colors.crimson, coreColor: colors.highlight, coreGradient: "core", haloGradient: "halo" })}</g></g>`,
    `<g transform="translate(${companion.x} ${companion.y}) rotate(${companion.rotation}) scale(1 ${companion.tilt})"><g class="spin-reverse" opacity="0.9">${body(rng, { radius: companion.radius, turns: companion.turns, armWidth: companion.armWidth, dots: 400, disk: 120, core: 80, dotScale: 0.65, gradient: "arm-small", dotColor: colors.tertiary, coreColor: colors.highlight, coreGradient: "core-small", haloGradient: "halo-small" })}</g></g>`,
    meteors(rng, meteorCount, width, colors),
    `</g>`,
  ].join("");

  return svgDoc({
    id: "banner",
    title: "A crimson spiral galaxy over a star field",
    desc: "An animated star field with a tilted crimson spiral galaxy, a small shark teal companion galaxy, and crimson meteors crossing the dark.",
    width,
    height,
    body: `${css}${defs}${panel(width, height, "url(#sky)", colors.border)}${scene}${panel(width, height, "none", colors.border)}`,
  });
}
