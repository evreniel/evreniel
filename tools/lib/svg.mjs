export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export function esc(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
}

export function svgDoc({ id, title, desc, width, height, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="${id}-title ${id}-desc"><title id="${id}-title">${esc(title)}</title><desc id="${id}-desc">${esc(desc)}</desc>${body}</svg>`;
}

export function panel(width, height, fill, stroke, radius = 18) {
  return `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${fill}" stroke="${stroke}"/>`;
}

export function text(x, y, size, content, options = {}) {
  const {
    fill = "#FFFFFF",
    anchor = "start",
    weight = 600,
    spacing = 0,
    opacity = 1,
    family = "sans",
  } = options;
  const letterSpacing = spacing ? ` letter-spacing="${spacing}"` : "";
  const alpha = opacity === 1 ? "" : ` opacity="${opacity}"`;
  return `<text x="${x}" y="${y}" font-family="${family === "mono" ? MONO : SANS}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${letterSpacing}${alpha}>${esc(content)}</text>`;
}

export function rect(x, y, width, height, fill, options = {}) {
  const { rx = 0, opacity = 1, stroke = "none" } = options;
  const alpha = opacity === 1 ? "" : ` opacity="${opacity}"`;
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}"${rx ? ` rx="${rx}"` : ""} fill="${fill}" stroke="${stroke}"${alpha}/>`;
}

export function circle(cx, cy, r, fill, options = {}) {
  const { opacity = 1, filter = "" } = options;
  const alpha = opacity === 1 ? "" : ` opacity="${opacity}"`;
  const glow = filter ? ` filter="url(#${filter})"` : "";
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${glow}${alpha}/>`;
}

export function n(value) {
  return Number(value).toFixed(1).replace(/\.0$/, "");
}

export function formatNumber(value) {
  return Number(value).toLocaleString("en-US");
}
