// The chart's ink and paper, and the few ways text is ever set on it. Everything drawn in
// the game takes its colour from here, so the whole entry reads as one hand's work: a
// vellum sheet from the Cartographers' Hall, worked in iron-gall ink and thin washes.

export const PAPER = {
  vellum: '#efe3c6',
  vellumDeep: '#e3d2ab',
  vellumEdge: '#d6c196',
  panel: '#f5ecd6',
  panelEdge: '#bda87c',
  shadow: 'rgba(72, 56, 32, 0.16)',
};

export const INK = {
  main: '#2b2219',
  soft: '#6d5f49',
  faint: '#9c8d72',
  red: '#b0472f',
  blue: '#2f5f86',
  green: '#44743a',
  gold: '#a8822f',
  violet: '#7a4a78',
  sea: '#2f6f6a',
};

/** The three faces the chart is lettered in. */
export const FACE = {
  hand: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  plain: '"Avenir Next", "Segoe UI", Helvetica, Arial, sans-serif',
  figures: '"Avenir Next", "Segoe UI", Helvetica, Arial, sans-serif',
};

/** Set the context up for one run of text and return the width it will take. */
export function setType(ctx, { size, face = FACE.plain, weight = '400', ink = INK.main, track = 0, align = 'left', baseline = 'alphabetic' }) {
  ctx.font = `${weight} ${size}px ${face}`;
  ctx.fillStyle = ink;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.letterSpacing = `${track}px`;
  return ctx;
}

/** One run of text, with optional letter tracking. Returns the width it took. */
export function text(ctx, string, x, y, style) {
  setType(ctx, style);
  ctx.fillText(string, x, y);
  const width = ctx.measureText(string).width;
  ctx.letterSpacing = '0px';
  return width;
}

/** A small-caps label: the header of every panel on the sheet. */
export function label(ctx, string, x, y, ink = INK.soft, size = 11) {
  return text(ctx, string.toUpperCase(), x, y, { size, weight: '700', track: 1.4, ink, face: FACE.plain });
}

/** A figure, set large: the only thing on the sheet that is ever bigger than the headline. */
export function figure(ctx, string, x, y, size, ink = INK.main, align = 'left') {
  return text(ctx, string, x, y, { size, weight: '700', ink, align, face: FACE.figures, track: -0.5 });
}

/** A number with thousands separators. */
export function num(n) {
  return Math.round(n).toLocaleString('en-US');
}

/** A rectangle with the panel's paper, its rule and its soft drop shadow. */
export function panel(ctx, x, y, w, h, { fill = PAPER.panel, edge = PAPER.panelEdge, radius = 3, shadow = true } = {}) {
  ctx.save();
  if (shadow) {
    ctx.fillStyle = PAPER.shadow;
    roundRect(ctx, x + 1.5, y + 2.5, w, h, radius);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.stroke();
  ctx.restore();
}

/** A rounded rectangle path. */
export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** A hairline rule across a panel. */
export function rule(ctx, x1, y, x2, ink = PAPER.panelEdge) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y + 0.5);
  ctx.lineTo(x2, y + 0.5);
  ctx.stroke();
  ctx.restore();
}

/** Shorten a string to fit `width` at the given style, with an ellipsis if it must. */
export function fit(ctx, string, width, style) {
  setType(ctx, style);
  if (ctx.measureText(string).width <= width) return string;
  let cut = string;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut}…`;
}
