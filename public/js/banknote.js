// A banknote that is only yours. The answers of the money test engrave the medallion, the score is its value, the pledge is its promise,
// the badges sit on the foil strip and the serial number counts the days you kept your word. All of it is drawn from numbers, with no picture inside.
import { MEDALS } from './medals.js';

export const W = 1720, H = 800;
const TAU = Math.PI * 2, GREEN = '#0c4a3a', RED = '#c4122f', MID = { x: 456, y: 412, r: 300 }, FOIL = { x: 846, w: 92 };
// Each answer has its own band of the medallion, from the middle outwards, with two long ones that tie it together.
const BANDS = [[0.05, 0.3, 9], [0.2, 0.44, 12], [0.1, 0.62, 6], [0.38, 0.6, 18], [0.5, 0.74, 14], [0.42, 0.97, 8], [0.68, 0.88, 26], [0.82, 1, 36]];
const LINES = [2, 6, 13]; // no points, one, two: a careful answer is engraved finely

const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const path = (g, n, at) => { g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };

function base(k) {
  const c = sheet(W * k, H * k), g = c.getContext('2d');
  g.scale(k, k);
  // Two inks that run into each other, the way banknote paper is printed.
  const tint = g.createLinearGradient(0, 0, W, 0);
  for (const [at, color] of [[0, '#d3e8dc'], [0.26, '#f7efe4'], [0.5, '#e3efe6'], [0.78, '#f9e6e3'], [1, '#d6e9de']]) tint.addColorStop(at, color);
  g.fillStyle = tint; g.fillRect(0, 0, W, H);
  // The field: lines that bend around the medallion and the value like contours around hills.
  const ink = g.createLinearGradient(0, 0, W, 0);
  for (const [at, color] of [[0, 'rgba(12,90,68,.42)'], [0.45, 'rgba(12,90,68,.26)'], [0.8, 'rgba(196,18,47,.27)'], [1, 'rgba(12,90,68,.36)']]) ink.addColorStop(at, color);
  g.strokeStyle = ink; g.lineWidth = 0.9;
  const hill = (x, y, cx, cy, s, h) => h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
  for (let y0 = -160; y0 < H + 160; y0 += 7.5) path(g, 240, (t) => { const x = t * W; return [x, y0 + 13 * Math.sin(x / 74 + y0 / 60) + 9 * Math.sin(x / 31 - y0 / 38) + hill(x, y0, 1390, 250, 190, 120) * Math.sin((y0 - 250) / 95) - hill(x, y0, 456, 412, 260, 90) * Math.cos((y0 - 412) / 120)]; });
  // The braid around the edge.
  const inX = 40, inY = 40, w = W - 80, h = H - 80, around = 2 * (w + h), edge = (d) => {
    d = ((d % around) + around) % around;
    if (d < w) return [inX + d, inY, 0, 1]; if ((d -= w) < h) return [inX + w, inY + d, -1, 0];
    if ((d -= h) < w) return [inX + w - d, inY + h, 0, -1]; return [inX, inY + h - (d - w), 1, 0];
  };
  g.fillStyle = 'rgba(255,255,255,.62)'; g.fillRect(16, 16, W - 32, 48); g.fillRect(16, H - 64, W - 32, 48); g.fillRect(16, 64, 48, H - 128); g.fillRect(W - 64, 64, 48, H - 128);
  g.lineWidth = 1.5;
  for (let l = 0; l < 9; l++) {
    g.strokeStyle = l % 3 === 2 ? RED : GREEN;
    const shift = (l / 9) * TAU, lean = 0.45 + 0.55 * Math.abs(Math.cos(shift / 2));
    path(g, 3400, (t) => { const d = t * around, [x, y, nx, ny] = edge(d), off = 19 * lean * Math.sin((d / around) * TAU * 86 + shift); return [x + nx * off, y + ny * off]; });
  }
  g.strokeStyle = GREEN; g.lineWidth = 2.5; g.strokeRect(14, 14, W - 28, H - 28); g.lineWidth = 1.4; g.strokeRect(67, 67, W - 134, H - 134);
  // Corners.
  for (const [cx, cy] of [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]]) { g.fillStyle = '#f7f3ea'; g.beginPath(); g.arc(cx, cy, 44, 0, TAU); g.fill(); g.strokeStyle = GREEN; g.lineWidth = 1.1; for (let l = 0; l < 7; l++) path(g, 160, (t) => { const a = t * TAU, r = 27 + 16 * Math.cos((l / 7) * Math.PI) * Math.sin(8 * a + (l / 7) * TAU); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); }
  // A quiet place for the medallion.
  const calm = g.createRadialGradient(MID.x, MID.y, 60, MID.x, MID.y, MID.r + 26); calm.addColorStop(0, 'rgba(255,252,246,.96)'); calm.addColorStop(0.88, 'rgba(255,252,246,.78)'); calm.addColorStop(1, 'rgba(255,252,246,0)');
  g.fillStyle = calm; g.beginPath(); g.arc(MID.x, MID.y, MID.r + 26, 0, TAU); g.fill();
  return c;
}

/** One band of the medallion. part runs from 0 to 1 while it is being engraved. */
function band(g, i, points, part = 1) {
  const [from, to, waves] = BANDS[i], lines = LINES[points], mid = ((from + to) / 2) * MID.r, swing = ((to - from) / 2) * MID.r, steps = Math.ceil(waves * 22 * part);
  const ink = g.createLinearGradient(MID.x - MID.r, MID.y - MID.r, MID.x + MID.r, MID.y + MID.r), warm = i % 3 === 1;
  ink.addColorStop(0, warm ? '#e0364f' : '#0f6a50'); ink.addColorStop(0.55, warm ? RED : GREEN); ink.addColorStop(1, warm ? '#8f0f24' : '#147a86');
  g.strokeStyle = ink; g.lineWidth = points === 2 ? 1.25 : 1.6;
  g.setLineDash(points ? [] : [3, 9]);
  for (let l = 0; l < lines; l++) {
    const shift = (l / lines) * TAU, lean = points ? Math.cos(shift / 2) : 1;
    path(g, Math.max(2, steps), (t) => { const a = t * part * TAU - Math.PI / 2, r = mid + swing * lean * Math.sin(waves * a + shift); return [MID.x + Math.cos(a) * r, MID.y + Math.sin(a) * r]; });
  }
  g.setLineDash([]);
}

function rows(g, text, max) {
  const out = [''];
  for (const w of text.split(/\s+/)) { const longer = `${out.at(-1)} ${w}`.trim(); if (g.measureText(longer).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = longer; }
  return out;
}
const FACE = 'Anek, Mukta, "Noto Sans", sans-serif';

/** The value, filled with engraved lines. */
function value(g, k, text, x, y, size) {
  const c = sheet(700 * k, 380 * k), p = c.getContext('2d');
  p.scale(k, k); p.textAlign = 'right'; p.font = `640 ${size}px ${FACE}`; p.letterSpacing = '-12px';
  p.fillStyle = '#000'; p.fillText(text, 680, 300);
  p.globalCompositeOperation = 'source-in'; p.fillStyle = '#f9e6e3'; p.fillRect(0, 0, 700, 380);
  p.globalCompositeOperation = 'source-atop'; p.strokeStyle = GREEN; p.lineWidth = 3;
  for (let y0 = 0; y0 < 400; y0 += 6.4) path(p, 90, (t) => [t * 700, y0 + 7 * Math.sin(t * 15 + y0 / 26)]);
  p.globalCompositeOperation = 'source-over'; p.strokeStyle = GREEN; p.lineWidth = 5; p.lineJoin = 'round'; p.strokeText(text, 680, 300);
  g.drawImage(c, x - 680, y - 300, 700, 380);
}

function strip(g, seals) {
  const { x, w } = FOIL, foil = g.createLinearGradient(x, 60, x + w, H - 60);
  for (const [at, color] of [[0, '#c9d6cf'], [0.18, '#f4f7f3'], [0.34, '#a9c4b8'], [0.5, '#f7e9e6'], [0.66, '#b7cfc3'], [0.82, '#fbfcfa'], [1, '#b2c7bd']]) foil.addColorStop(at, color);
  g.fillStyle = foil; g.fillRect(x, 67, w, H - 134);
  g.strokeStyle = 'rgba(12,74,58,.5)'; g.lineWidth = 1.2; g.strokeRect(x, 67, w, H - 134);
  g.lineWidth = 0.7; for (let y = 70; y < H - 68; y += 5) path(g, 24, (t) => [x + t * w, y + 2.4 * Math.sin(t * 9 + y / 14)]);
  const step = (H - 150) / MEDALS.length;
  MEDALS.forEach((m, i) => {
    const cy = 75 + step * (i + 0.5), cx = x + w / 2, got = seals.includes(m.id);
    if (got) { g.fillStyle = RED; g.beginPath(); for (let a = 0; a <= 64; a++) { const r = 25 + 1.8 * Math.sin((a / 64) * TAU * 16); g.lineTo(cx + Math.cos((a / 64) * TAU) * r, cy + Math.sin((a / 64) * TAU) * r); } g.fill(); }
    g.save(); g.translate(cx - 16, cy - 16); g.strokeStyle = got ? '#fff' : 'rgba(12,74,58,.55)'; g.lineWidth = got ? 2.6 : 2; g.lineCap = g.lineJoin = 'round';
    for (const [, d] of m.icon.matchAll(/ d="([^"]+)"/g)) g.stroke(new Path2D(d));
    for (const [, cx_, cy_, r] of m.icon.matchAll(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)) { g.beginPath(); g.arc(+cx_, +cy_, +r, 0, TAU); g.stroke(); }
    g.restore();
  });
}

const bases = new Map();
/**
 * n: { answers: up to eight scores of 0, 1 or 2, value, seals: ids, serial, stamp, words: { promise, foot }, sign: an image, name }
 */
export function drawNote(canvas, n) {
  const k = Math.min(2, canvas.width / W);
  const g = canvas.getContext('2d');
  if (!bases.has(canvas.width)) { if (bases.size > 3) bases.clear(); bases.set(canvas.width, base(k)); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(bases.get(canvas.width), 0, 0);
  g.setTransform(k, 0, 0, k, 0, 0);
  // The engraver's guide lines, until the answers cover them.
  if (n.answers.length < 8) { g.strokeStyle = 'rgba(12,74,58,.28)'; g.lineWidth = 1; for (const [from, to] of BANDS.slice(n.answers.length)) for (const r of [from, to]) { g.beginPath(); g.arc(MID.x, MID.y, r * MID.r, 0, TAU); g.stroke(); } for (let a = 0; a < 72; a++) path(g, 1, (t) => [MID.x + Math.cos((a / 72) * TAU) * MID.r * (1.015 + t * (a % 6 ? 0.02 : 0.045)), MID.y + Math.sin((a / 72) * TAU) * MID.r * (1.015 + t * (a % 6 ? 0.02 : 0.045))]); }
  n.answers.forEach((p, i) => band(g, i, p));
  strip(g, n.seals || []);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = GREEN;
  g.strokeStyle = RED; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.ellipse(1016, 122, 26, 16, -0.16, 0.5, TAU + 0.35); g.stroke();
  g.font = `560 46px ${FACE}`; g.fillText('Red Pen', 1056, 138);
  if (n.value !== undefined) { value(g, k, String(n.value), W - 104, 398, 330); g.textAlign = 'left'; }
  // The promise, over a line of print too small to copy.
  const words = n.words || {};
  if (words.promise) {
    let size = 50, lines;
    do { size -= 2; g.font = `540 ${size}px ${FACE}`; lines = rows(g, words.promise, 600); } while (lines.length * size * 1.16 > 118 && size > 24);
    g.fillStyle = '#10251f'; lines.forEach((l, i) => g.fillText(l, 988, 472 + i * size * 1.16));
  }
  g.strokeStyle = '#10251f'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(988, 688); g.lineTo(1350, 688); g.stroke();
  if (n.sign) g.drawImage(n.sign, 988, 566, 410, 128); else if (n.name) { g.fillStyle = RED; g.font = `700 74px Kalam, ${FACE}`; g.fillText(n.name, 996, 672, 400); }
  if (words.foot) { g.fillStyle = '#2f4a40'; g.font = `400 24px Mukta, ${FACE}`; g.fillText(words.foot, 988, 718, 420); }
  if (n.serial) { g.fillStyle = RED; g.font = '700 27px "Courier Prime", monospace'; g.fillText(n.serial, 92, 112); g.textAlign = 'right'; g.font = '700 32px "Courier Prime", monospace'; g.fillText(n.serial, W - 98, 708); }
  if (n.stamp) { g.save(); g.translate(MID.x, MID.y); g.rotate(-0.24); g.textAlign = 'center'; g.font = `700 124px ${FACE}`; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,252,246,.9)'; g.lineWidth = 20; g.strokeText(n.stamp, 0, 42, 660); g.fillStyle = RED; g.fillText(n.stamp, 0, 42, 660); g.restore(); }
}
/** The letters the note is printed with have to be there before it is drawn. */
export const inks = (text = '') => Promise.all([`560 46px Anek`, '700 74px Kalam', '700 34px "Courier Prime"', '400 24px Mukta'].map((f) => document.fonts.load(f, `Aa ${text}`)));
/** Engraves the newest answer in front of your eyes, until alive() says that something newer is being printed. */
export function engrave(canvas, n, alive = () => true, ms = 1100) {
  const last = n.answers.length - 1, under = sheet(canvas.width, canvas.height), g = canvas.getContext('2d'), k = Math.min(2, canvas.width / W);
  drawNote(under, { ...n, answers: n.answers.slice(0, last) });
  return new Promise((done) => {
    const from = performance.now(), step = (now) => {
      const t = Math.min(1, (now - from) / ms);
      if (!canvas.isConnected || !alive()) return done();
      if (t === 1) { drawNote(canvas, n); return done(); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(under, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
      band(g, last, n.answers[last], Math.max(0.004, 1 - (1 - t) ** 2.4));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
